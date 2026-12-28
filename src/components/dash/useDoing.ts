import { useState } from 'react';
import { t } from '../../i18n/pair';
import { load } from '../../lib/live';
import { problem } from '../../lib/problem';
import { serverPath } from '../../lib/server';
import { useToast } from '../Toast';

/** Asks the server's data centre to do something, and shows right away what it does. */
export function useDoing(id: string) {
  const { success, error: failed } = useToast();
  const [busy, setBusy] = useState('');
  const run = async <T,>(what: string, work: () => Promise<T>, said?: string): Promise<T | undefined> => {
    setBusy(what);
    try {
      const answer = await work();
      await load(serverPath(id)).catch(() => {});
      if (said) success(said);
      return answer;
    } catch (e) {
      failed(problem(e, t('That did not work. Try again in a moment.', 'Das hat nicht geklappt. Bitte versuchen Sie es gleich noch einmal.')));
    } finally {
      setBusy('');
    }
  };
  return { busy, run };
}
