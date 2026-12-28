import { t } from '../i18n/pair';
import { api } from './api';
import { count } from './format';
import { changed } from './live';
import { Told } from './problem';

/** Apps that belong together. */
export interface Group {
  id: string;
  name: string;
  service_ids?: string[];
}
export const GROUPS = '/storefront/ocd/groups';

const SAID = {
  start: (apps: string) => t(`Starting ${apps}.`, `${apps} werden gestartet.`),
  stop: (apps: string) => t(`Stopping ${apps}.`, `${apps} werden gestoppt.`),
  restart: (apps: string) => t(`Restarting ${apps}.`, `${apps} werden neu gestartet.`),
};
export type GroupPower = keyof typeof SAID;

/** Starts, stops or restarts all apps of a group, and says what happens now. */
export async function powerGroup(id: string, action: GroupPower): Promise<string> {
  const res = await api.post<{ affected_instances?: number; total_instances?: number }>(`${GROUPS}/${id}/action`, { action });
  changed('/storefront/ocd/glances');
  const [done, all] = [Number(res?.affected_instances ?? 0), Number(res?.total_instances ?? 0)];
  if (done < all) throw new Told(t(`That worked for ${done} of ${count(all, 'app')}. The others are paused or did not respond.`, `Das hat bei ${done} von ${all} Apps geklappt. Die anderen sind pausiert oder haben nicht geantwortet.`));
  return all === 1 ? t('One moment, the app is processing that.', 'Einen Moment, die App verarbeitet das gerade.') : SAID[action](count(all, 'app', t('apps', 'Apps')));
}
