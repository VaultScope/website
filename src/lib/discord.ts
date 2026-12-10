const DISCORD_AUTHORIZE = 'https://discord.com/oauth2/authorize?';

/** Only ever send the browser to Discord's own authorization page. */
export function isDiscordAuthorizeUrl(url: unknown): url is string {
  return typeof url === 'string' && url.startsWith(DISCORD_AUTHORIZE);
}
