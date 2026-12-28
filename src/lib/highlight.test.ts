import { describe, expect, it } from 'vitest';
import { highlight, languageOf, type Kind, type Language } from './highlight';

const ALL_LANGUAGES: readonly Language[] = [
  'yaml',
  'json',
  'properties',
  'env',
  'toml',
  'ini',
  'xml',
];

function joinParts(parts: { text: string; kind?: Kind }[]): string {
  return parts.map((p) => p.text).join('');
}

function assertMerged(parts: { text: string; kind?: Kind }[]): void {
  for (let i = 1; i < parts.length; i++) {
    expect(parts[i].kind).not.toBe(parts[i - 1].kind);
  }
}

/** Deterministic PRNG (mulberry32) so fuzz tests reproduce identically on every run. */
function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('highlight', () => {
  it('detects languages from file names case-insensitively', () => {
    for (const [name, expected] of [
      ['config.yml', 'yaml'],
      ['docker-compose.YAML', 'yaml'],
      ['package.json', 'json'],
      ['tsconfig.jsonc', 'json'],
      ['settings.JSON5', 'json'],
      ['pack.mcmeta', 'json'],
      ['server.properties', 'properties'],
      ['.env', 'env'],
      ['.env.production', 'env'],
      ['app.env', 'env'],
      ['path/to/.ENV.Local', 'env'],
      ['Cargo.toml', 'toml'],
      ['php.ini', 'ini'],
      ['nginx.conf', 'ini'],
      ['my.cnf', 'ini'],
      ['game.cfg', 'ini'],
      ['pom.xml', 'xml'],
      ['index.HTML', 'xml'],
      ['logo.svg', 'xml'],
      ['README.md', null],
      ['env', null],
      ['', null],
    ] as const) {
      expect(languageOf(name)).toBe(expected);
    }
  });

  it('colours keys, strings, numbers, words, sections, and comments across languages', () => {
    const jsonParts = highlight('{"a": 1, "b": true, "c": "x // y"} // end\n/* block */', 'json');
    expect(joinParts(jsonParts)).toBe('{"a": 1, "b": true, "c": "x // y"} // end\n/* block */');
    assertMerged(jsonParts);
    expect(jsonParts).toContainEqual({ text: '"a"', kind: 'key' });
    expect(jsonParts).toContainEqual({ text: '1', kind: 'number' });
    expect(jsonParts).toContainEqual({ text: 'true', kind: 'word' });
    expect(jsonParts).toContainEqual({ text: '"x // y"', kind: 'string' });
    expect(jsonParts).toContainEqual({ text: '// end', kind: 'comment' });
    expect(jsonParts).toContainEqual({ text: '/* block */', kind: 'comment' });

    const yamlParts = highlight('name: "a # b"\nurl: http://x#y # note\nflag: yes\ncount: 42\nbody: |\n  plain', 'yaml');
    expect(joinParts(yamlParts)).toBe('name: "a # b"\nurl: http://x#y # note\nflag: yes\ncount: 42\nbody: |\n  plain');
    assertMerged(yamlParts);
    expect(yamlParts).toContainEqual({ text: 'name', kind: 'key' });
    expect(yamlParts).toContainEqual({ text: '"a # b"', kind: 'string' });
    expect(yamlParts).toContainEqual({ text: '# note', kind: 'comment' });
    expect(yamlParts).toContainEqual({ text: 'yes', kind: 'word' });
    expect(yamlParts).toContainEqual({ text: '42', kind: 'number' });

    const envParts = highlight('export PORT=8080 # port\nCOLOR=#fff\nMSG="a # b"\nOK=on', 'env');
    expect(joinParts(envParts)).toBe('export PORT=8080 # port\nCOLOR=#fff\nMSG="a # b"\nOK=on');
    assertMerged(envParts);
    expect(envParts).toContainEqual({ text: 'PORT', kind: 'key' });
    expect(envParts).toContainEqual({ text: '8080', kind: 'number' });
    expect(envParts).toContainEqual({ text: '# port', kind: 'comment' });
    expect(envParts).toContainEqual({ text: '"a # b"', kind: 'string' });
    expect(envParts).toContainEqual({ text: 'on', kind: 'word' });
    expect(envParts.some((p) => p.text === '#fff' && p.kind === 'comment')).toBe(false);

    const tomlParts = highlight('[server]\nhost = "localhost" # comment\nport = 8080\ntls = false', 'toml');
    expect(joinParts(tomlParts)).toBe('[server]\nhost = "localhost" # comment\nport = 8080\ntls = false');
    assertMerged(tomlParts);
    expect(tomlParts).toContainEqual({ text: '[server]', kind: 'section' });
    expect(tomlParts).toContainEqual({ text: 'host', kind: 'key' });
    expect(tomlParts).toContainEqual({ text: '"localhost"', kind: 'string' });
    expect(tomlParts).toContainEqual({ text: '# comment', kind: 'comment' });
    expect(tomlParts).toContainEqual({ text: 'false', kind: 'word' });

    const iniParts = highlight('; header\n[db]\nretries = 3 ; inline\nactive = off', 'ini');
    expect(joinParts(iniParts)).toBe('; header\n[db]\nretries = 3 ; inline\nactive = off');
    assertMerged(iniParts);
    expect(iniParts).toContainEqual({ text: '; header', kind: 'comment' });
    expect(iniParts).toContainEqual({ text: '[db]', kind: 'section' });
    expect(iniParts).toContainEqual({ text: 'retries', kind: 'key' });
    expect(iniParts).toContainEqual({ text: '3', kind: 'number' });
    expect(iniParts).toContainEqual({ text: '; inline', kind: 'comment' });
    expect(iniParts).toContainEqual({ text: 'off', kind: 'word' });

    const propParts = highlight('! bang comment\napp.name: demo\nenabled = true', 'properties');
    expect(joinParts(propParts)).toBe('! bang comment\napp.name: demo\nenabled = true');
    assertMerged(propParts);
    expect(propParts).toContainEqual({ text: '! bang comment', kind: 'comment' });
    expect(propParts).toContainEqual({ text: 'app.name', kind: 'key' });
    expect(propParts).toContainEqual({ text: 'enabled', kind: 'key' });
    expect(propParts).toContainEqual({ text: 'true', kind: 'word' });

    const xmlParts = highlight('<!-- note --><tag id="1">hi</tag>', 'xml');
    expect(joinParts(xmlParts)).toBe('<!-- note --><tag id="1">hi</tag>');
    assertMerged(xmlParts);
    expect(xmlParts).toContainEqual({ text: '<!-- note -->', kind: 'comment' });
    expect(xmlParts).toContainEqual({ text: 'tag', kind: 'section' });
    expect(xmlParts).toContainEqual({ text: 'id', kind: 'key' });
    expect(xmlParts).toContainEqual({ text: '"1"', kind: 'string' });
  });

  it('round-trips random inputs with merged spans for every language', () => {
    const alphabet = '"\'#:=[]<>!-/*\\ \n\r\tabc019';
    const rand = makeRng(0x5eed1234);

    for (const lang of ALL_LANGUAGES) {
      expect(highlight('', lang)).toEqual([]);
      for (let trial = 0; trial < 25; trial++) {
        const len = Math.floor(rand() * 200) + 1;
        let input = '';
        for (let i = 0; i < len; i++) {
          input += alphabet[Math.floor(rand() * alphabet.length)];
        }
        const parts = highlight(input, lang);
        expect(joinParts(parts)).toBe(input);
        assertMerged(parts);
      }
    }
  });

  it('runs in linear time on 300 KB pathological inputs for every language', () => {
    const samples = [
      '"'.repeat(300_000),
      ' '.repeat(300_000),
      '<'.repeat(300_000),
      ':'.repeat(300_000),
      '['.repeat(300_000),
    ];

    for (const lang of ALL_LANGUAGES) {
      for (const sample of samples) {
        const t0 = performance.now();
        const parts = highlight(sample, lang);
        const elapsed = performance.now() - t0;
        expect(joinParts(parts)).toBe(sample);
        assertMerged(parts);
        expect(elapsed).toBeLessThan(1000);
      }
    }
  });
});
