/** "Deploy on OCD" README buttons for the press kit (src/pages/PressKit.tsx). */

export interface DeployButton {
  id: string;
  /** README size, 40 px tall: Markdown shows images at their natural size. */
  src: string;
  /** Twice the size, for the HTML snippet (shown at height 40) on high-density screens. */
  src2x: string;
  /** Full-resolution original, offered as a download. */
  original: string;
  labelEn: string;
  labelDe: string;
  /** Preview surface that shows the button as it will look in a README. */
  backdrop: 'dark' | 'light';
}

/**
 * "Deploy on OCD" buttons for READMEs. Add a variant here and it shows up in the selector.
 * The sized files are made from the original with sharp: transparent padding trimmed, then
 * scaled to 40 px and 80 px tall.
 */
export const DEPLOY_BUTTONS: DeployButton[] = [
  {
    id: 'deploy-on-ocd',
    src: '/assets/dev-buttons/deploy-on-ocd.png',
    src2x: '/assets/dev-buttons/deploy-on-ocd@2x.png',
    original: '/assets/dev-buttons/github_deploy.png',
    labelEn: 'Deploy on OCD',
    labelDe: 'Deploy on OCD',
    backdrop: 'light',
  },
];

export const DEPLOY_BUTTON_ALT = 'Deploy on VaultScope OCD';

/** Keeps a pasted link from breaking the Markdown or HTML around it. */
function sanitizeSnippetLink(raw: string): string {
  return raw.trim().replace(/\s/g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/"/g, '%22').replace(/</g, '%3C').replace(/>/g, '%3E');
}

/**
 * The README snippet for a deploy button. The link stays empty unless one is given, so
 * people can point it at their own deploy link.
 */
export function buildDeployButtonSnippet(button: DeployButton, format: 'markdown' | 'html', link = ''): string {
  const imageUrl = `https://vaultscope.de${button.src}`;
  const href = sanitizeSnippetLink(link);
  if (format === 'html') {
    return `<a href="${href}"><img src="https://vaultscope.de${button.src2x}" alt="${DEPLOY_BUTTON_ALT}" height="40"></a>`;
  }
  return `[![${DEPLOY_BUTTON_ALT}](${imageUrl})](${href})`;
}
