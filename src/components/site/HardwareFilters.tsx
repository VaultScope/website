import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { ChevronDown, X } from 'lucide-react';
import { useLanguage } from '../../i18n';
import { scrollPage } from '../../lib/smoothScroll';
import { fill } from './catalog';
import { DDR, DISKS, euros, MAKERS, matches, NO_FILTER, places, priceSteps, size, speed, steps, uplinkSpeeds, type Hardware, type HardwareFilter, type Range } from './hardware';
import { Btn, Px } from './index';
import { still, useGlide, useSmoothHeight, useSmoothHeightOn } from './smooth';

/** One line of pills above a server list. They share one panel, which glides from pill to pill. */

const spring = { type: 'spring', stiffness: 420, damping: 38 } as const;

/* ── Slider ────────────────────────────────────────────────────────────────── */

interface SliderProps {
  name: string;
  /** Smallest first: the handles stop only there. */
  stops: number[];
  value: Range;
  onChange: (value: Range) => void;
  show: (value: number) => string;
}

/** Two handles on one line. A handle at the end of the line means "no limit". */
function Slider({ name, stops, value, onChange, show }: SliderProps) {
  const text = useLanguage().t.hardware;
  const line = useRef<HTMLDivElement>(null);
  const [held, setHeld] = useState(false);
  const dragged = useRef<'min' | 'max' | null>(null);
  /** Where the pointer came down, and what was chosen then. */
  const began = useRef({ x: 0, value });
  const last = stops.length - 1;
  // The closest stop: the stops can change under a chosen value when the catalogue arrives.
  const stopAt = (limit: number) => stops.reduce((best, stop, i) => (Math.abs(stop - limit) < Math.abs(stops[best] - limit) ? i : best), 0);
  const at = [value[0] === null ? 0 : stopAt(value[0]), value[1] === null ? last : stopAt(value[1])];
  const percent = (i: number) => (i / last) * 100;

  const set = (end: 'min' | 'max', i: number) => {
    const next = end === 'min' ? [Math.min(i, at[1]), at[1]] : [at[0], Math.max(i, at[0])];
    if (next[0] === at[0] && next[1] === at[1]) return;
    onChange([next[0] === 0 ? null : stops[next[0]], next[1] === last ? null : stops[next[1]]]);
  };
  const stopUnder = (x: number) => {
    const box = line.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (x - box.left) / box.width)) * last;
  };
  // The pointer moves the handle closer to where it came down. Lying on each other, the direction decides.
  const follow = (e: PointerEvent) => {
    const place = stopUnder(e.clientX);
    if (!dragged.current) {
      const start = at[0] === at[1] ? place : stopUnder(began.current.x);
      const [toMin, toMax] = [Math.abs(start - at[0]), Math.abs(start - at[1])];
      if (at[0] === at[1] && toMin < 0.5) return;
      dragged.current = toMin < toMax || (toMin === toMax && start < at[0]) ? 'min' : 'max';
    }
    set(dragged.current, Math.round(place));
  };
  const drop = () => {
    dragged.current = null;
    setHeld(false);
  };

  return (
    <div
      className="s-slider"
      data-held={held ? '' : undefined}
      onPointerDown={(e) => {
        if (e.button) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        began.current = { x: e.clientX, value };
        setHeld(true);
        // A finger may be about to scroll the page. It moves a handle by going sideways, or by a tap.
        if (e.pointerType !== 'touch') follow(e);
      }}
      onPointerMove={(e) => held && follow(e)}
      onPointerUp={(e) => {
        if (held && !dragged.current) follow(e);
        drop();
      }}
      onPointerCancel={() => {
        if (dragged.current) onChange(began.current.value);
        drop();
      }}
    >
      <div ref={line} className="s-line" style={{ '--a': `${percent(at[0])}%`, '--b': `${percent(at[1])}%` } as CSSProperties}>
        {stops.map((stop, i) => <i key={stop} style={{ left: `${percent(i)}%` }} data-in={i >= at[0] && i <= at[1] ? '' : undefined} />)}
        {/* The inputs are for the keyboard and screen readers; the pointer is handled above. */}
        {(['min', 'max'] as const).map((end, n) => (
          <span key={end} className="s-knob" data-end={end}>
            <input
              type="range"
              min={0}
              max={last}
              value={at[n]}
              aria-label={fill(end === 'min' ? text.atLeast : text.atMost, { name })}
              aria-valuetext={show(stops[at[n]])}
              onChange={(e) => set(end, Number(e.target.value))}
            />
          </span>
        ))}
      </div>
      <p className="s-ends" aria-hidden="true"><span>{show(stops[0])}</span><span>{show(stops[last])}</span></p>
    </div>
  );
}

/* ── Filters ───────────────────────────────────────────────────────────────── */

/** The inside of the panel. When another group comes in, its height follows. */
function Inside({ content, children }: { content: RefObject<HTMLDivElement | null>; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useSmoothHeight(box, content);
  return (
    <div ref={box} className="s-pop-clip">
      <div ref={content} className="relative">{children}</div>
    </div>
  );
}

type RangeKey = 'price' | 'cores' | 'ram' | 'storage';
type ListKey = Exclude<keyof HardwareFilter, RangeKey>;

interface Props {
  kind: 'dedicated' | 'vps';
  /** Empty while the catalogue loads, or if it has none: the filters are there all the same. */
  all: Hardware[];
  shown: number;
  /** What to say in place of the number of servers when there are none. */
  status: string;
  filter: HardwareFilter;
  setFilter: (filter: HardwareFilter) => void;
}

export function HardwareFilters({ kind, all, shown, status, filter, setFilter }: Props) {
  const { t, locale } = useLanguage();
  const text = t.hardware;
  const isDe = locale === 'de';
  const id = useId();
  const bar = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const pills = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [place, setPlace] = useState({ x: 0, y: 0 });
  const beforeMove = useGlide(pills);
  useSmoothHeightOn(filter, line, pills);

  const change = (next: HardwareFilter) => {
    beforeMove();
    setFilter(next);
  };
  /* Building blocks of the panel */

  const range = (key: RangeKey, name: string, stops: number[], write: (n: number) => string) => {
    const same = stops.length === 1 && all.every((h) => matches(h, { ...NO_FILTER, [key]: [stops[0], stops[0]] }));
    if (stops.length < 2 && !same) return null;
    return (
      <div className="s-set">
        <p><b>{name}</b><span>{same ? text.same : between(filter[key], write) || text.any}</span></p>
        {same ? <p className="s-price">{write(stops[0])}</p> : <Slider name={name} stops={stops} value={filter[key]} onChange={(value) => change({ ...filter, [key]: value })} show={write} />}
      </div>
    );
  };
  const between = ([min, max]: Range, write: (n: number) => string) =>
    min === null && max === null ? '' : min === max ? write(min!) : max === null ? fill(text.from, { value: write(min!) }) : min === null ? fill(text.upTo, { value: write(max) }) : fill(text.between, { min: write(min), max: write(max) });

  const chips = (key: ListKey, name: string, values: readonly (readonly [value: string, label: string])[]) => (
    <div className="s-set">
      <p><b>{name}</b></p>
      <div className="s-chips" role="group" aria-label={name}>
        {values.map(([value, label]) => {
          const on = filter[key].includes(value);
          // How many there would be with only this one chosen here.
          const count = all.filter((h) => matches(h, { ...filter, [key]: [value] })).length;
          // Not `disabled`: one that is switched off and then has none left would lose the focus.
          const none = !on && !count && all.length > 0;
          return (
            <button key={value} type="button" className="s-chip" aria-pressed={on} aria-disabled={none || undefined} onClick={() => none || change({ ...filter, [key]: on ? filter[key].filter((v) => v !== value) : [...filter[key], value] })}>
              {label}{all.length > 0 && <> <small>{count}</small></>}
            </button>
          );
        })}
      </div>
    </div>
  );
  const same = (values: readonly string[]) => values.map((value) => [value, value] as const);

  const cores = kind === 'vps' ? text.vcpu : text.cores;
  const ram = (n: number) => size(n, isDe, 1024);
  const drives = (n: number) => size(n, isDe);
  const price = (n: number) => euros(n, isDe);
  const uplinks = uplinkSpeeds(kind, all).map((n) => [String(n), speed(n, isDe)] as const);
  const locations = places(all);
  const gpus = [['yes', text.gpuYes], ['no', text.gpuNo]] as const;
  const labels = (key: ListKey, values: readonly (readonly [string, string])[]) => values.filter(([value]) => filter[key].includes(value)).map(([, label]) => label);

  // `named`: a size alone wouldn't tell what it is the size of. Everything else speaks for itself.
  const groups: { id: string; name: string; named?: boolean; keys: (keyof HardwareFilter)[]; chosen: string[]; content: ReactNode }[] = [
    { id: 'price', name: text.price, keys: ['price'], chosen: [between(filter.price, price)], content: range('price', text.monthly, priceSteps(kind, all), price) },
    ...(locations.length ? [{ id: 'location', name: text.location, keys: ['location' as const], chosen: filter.location, content: chips('location', text.location, same(locations)) }] : []),
    {
      id: 'cpu', name: text.maker, keys: ['maker', 'cores'],
      chosen: [...filter.maker, between(filter.cores, (n) => fill(kind === 'vps' ? text.nVcpu : text.nCores, { n }))],
      content: <>{range('cores', cores, steps(kind, all, 'cores'), String)}{chips('maker', text.brand, same(MAKERS))}</>,
    },
    {
      id: 'ram', name: text.ram, named: true, keys: ['ram', 'ddr'],
      chosen: [between(filter.ram, ram), ...filter.ddr],
      content: <>{range('ram', text.size, steps(kind, all, 'ramGb'), ram)}{chips('ddr', text.type, same([...new Set([...DDR, ...all.flatMap((h) => h.ddr ?? [])])].sort()))}</>,
    },
    {
      id: 'storage', name: text.storage, named: true, keys: ['storage', 'disk'],
      chosen: [between(filter.storage, drives), ...filter.disk],
      content: <>{range('storage', text.size, steps(kind, all, 'storageGb'), drives)}{chips('disk', text.type, same(DISKS))}</>,
    },
    { id: 'uplink', name: text.uplink, keys: ['uplink'], chosen: labels('uplink', uplinks), content: chips('uplink', text.speed, uplinks) },
    { id: 'gpu', name: text.gpu, keys: ['gpu'], chosen: labels('gpu', gpus), content: chips('gpu', text.gpu, gpus) },
  ];
  const now = groups.find((g) => g.id === open);
  const active = groups.some((g) => g.chosen.some(Boolean));
  const clear = (keys: (keyof HardwareFilter)[]) => change({ ...filter, ...Object.fromEntries(keys.map((key) => [key, NO_FILTER[key]])) });
  const pill = (group: string) => document.getElementById(`${id}-${group}`);
  const focusPill = (group: string) => pill(group)?.focus({ preventScroll: true });

  /** Below its pill, but never past the right edge. */
  const measure = (group: string) => {
    const [button, box] = [pill(group)?.parentElement, bar.current];
    if (!button || !box) return;
    const x = Math.max(0, Math.min(button.offsetLeft, box.clientWidth - (panel.current?.offsetWidth ?? 380)));
    const y = button.offsetTop + button.offsetHeight + 8;
    setPlace((old) => (old.x === x && old.y === y ? old : { x, y }));
  };
  // Then it stays there, under the pointer, even if the pill grows into the next line.
  const below = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (open && open !== below.current) measure(open);
    below.current = open;
  });

  // On phones the pills are one line to swipe: the open one stays in full view, also when its text grows.
  const label = now?.chosen.join();
  useEffect(() => {
    const [row, button] = [pills.current, open && document.getElementById(`${id}-${open}`)?.parentElement];
    if (row && button) row.scrollTo?.({ left: button.offsetLeft - row.offsetLeft - (row.clientWidth - button.offsetWidth) / 2, behavior: still() ? 'instant' : 'smooth' });
  }, [open, label, id]);

  useEffect(() => {
    if (!open) return;
    panel.current?.focus({ preventScroll: true });
    // The page makes room for what sticks out below the window, as long as the pill stays in view.
    const button = pill(open)!.getBoundingClientRect();
    const hidden = button.bottom + 8 + (inner.current?.offsetHeight ?? 0) + 16 - window.innerHeight;
    if (hidden > 0) scrollPage(Math.min(hidden, button.top - 84));

    const away = (e: Event) => {
      if (!bar.current?.contains(e.target as Node)) setOpen(null);
    };
    // A finger outside may only want to scroll. Then it never "lifts off", as far as the page is told.
    const press = (e: globalThis.PointerEvent) => {
      if ((e.pointerType === 'touch') === (e.type === 'pointerup')) away(e);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(null);
      focusPill(open);
    };
    const resize = () => measure(open);
    document.addEventListener('pointerdown', press);
    document.addEventListener('pointerup', press);
    document.addEventListener('focusin', away);
    document.addEventListener('keydown', key);
    window.addEventListener('resize', resize);
    return () => {
      document.removeEventListener('pointerdown', press);
      document.removeEventListener('pointerup', press);
      document.removeEventListener('focusin', away);
      document.removeEventListener('keydown', key);
      window.removeEventListener('resize', resize);
    };
    // The functions of this component used here only read refs and set state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, id]);

  return (
    <div className="s-hw">
      <div ref={bar} className="s-picks" role="group" aria-label={text.filters}>
        <div ref={line} className="s-lines">
          <div ref={pills} className="s-pills">
            {groups.map((group) => {
              const chosen = group.chosen.filter(Boolean).join(', ');
              return (
                <div key={group.id} className="s-pick" data-on={chosen ? '' : undefined} data-open={open === group.id ? '' : undefined}>
                  <button
                    type="button"
                    id={`${id}-${group.id}`}
                    aria-haspopup="dialog"
                    aria-expanded={open === group.id}
                    aria-controls={open === group.id ? `${id}-panel` : undefined}
                    onClick={() => {
                      if (open !== group.id) measure(group.id);
                      setOpen(open === group.id ? null : group.id);
                    }}
                  >
                    {chosen ? <Px>{group.named ? `${group.name} ` : <span className="sr-only">{group.name}: </span>}{chosen}</Px> : group.name}
                    {!chosen && <ChevronDown aria-hidden="true" />}
                  </button>
                  {chosen && (
                    <button
                      type="button"
                      aria-label={fill(text.clear, { name: group.name })}
                      onClick={() => {
                        clear(group.keys);
                        focusPill(group.id);
                      }}
                    >
                      <X aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <AnimatePresence>
          {now && (
            <m.div
              ref={panel}
              id={`${id}-panel`}
              className="s-pop"
              role="dialog"
              aria-label={now.name}
              tabIndex={-1}
              initial={{ opacity: 0, y: place.y - 10, x: place.x }}
              animate={{ opacity: 1, y: place.y, x: place.x }}
              exit={{ opacity: 0, y: place.y - 6, transition: { duration: 0.14 } }}
              transition={{ ...spring, opacity: { duration: 0.16 } }}
            >
              <Inside content={inner}>
                <AnimatePresence mode="popLayout" initial={false}>
                  <m.div key={now.id} className="s-pop-in" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
                    {now.content}
                    <div className="s-pop-done"><Btn small onClick={() => setOpen(null)}>{!all.length ? text.done : fill(shown === 1 ? text.showOne : text.showAll, { n: shown })}</Btn></div>
                  </m.div>
                </AnimatePresence>
              </Inside>
            </m.div>
          )}
        </AnimatePresence>
      </div>
      <div className="s-count">
        <p role="status">{!all.length ? status : active ? <>{fill(text.count, { shown, all: all.length })}<span className="sr-only"> {text.counted}</span></> : all.length === 1 ? text.countOne : fill(text.countAll, { all: all.length })}</p>
        {active && (
          <button
            type="button"
            className="s-link"
            onClick={() => {
              change(NO_FILTER);
              focusPill(groups[0].id);
            }}
          >
            {text.reset}
          </button>
        )}
      </div>
    </div>
  );
}
