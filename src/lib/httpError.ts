/** HTTP status of an error thrown by `api` (lib/api.ts), if it came from a response. */
export function errorStatus(err: unknown): number | undefined {
  const status = (err as { status?: unknown } | null)?.status;
  return typeof status === 'number' ? status : undefined;
}

/** An error that already says in the reader's language what went wrong. */
export class Told extends Error {}
