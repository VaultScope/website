const LIST =
  (import.meta.env.VITE_LISTMONK_LIST_UUID as string | undefined) || '75f4bf59-4f9b-41ea-b636-7d4bdb062041';

/**
 * Puts an address on the newsletter list. Whether Listmonk first asks for a confirmation by email is a
 * setting of that list; `confirm` says if it did. Throws with the server's message, if it sent one.
 */
export async function subscribe(name: string, email: string): Promise<{ confirm: boolean }> {
  const res = await fetch('/api/listmonk/api/public/subscription', {
    method: 'POST',
    credentials: 'omit',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim(), name: name.trim(), list_uuids: [LIST] }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new NewsletterError(body?.message);
  return { confirm: body?.data?.has_optin === true };
}

/** The server answered, but refused. */
export class NewsletterError extends Error {}
