import { useState } from 'react';
import { Panel } from '../../../components/dash';
import { Btn, To } from '../../../components/site';
import { useToast } from '../../../components/Toast';
import { t } from '../../../i18n/pair';
import { api } from '../../../lib/api';
import { DISCORD_INVITE, roleNames, startDiscordLink, type DiscordStatus } from '../../../lib/discord';
import { put, useData } from '../../../lib/live';
import { problem } from '../../../lib/problem';

const DISCORD = '/storefront/discord';

/** The Discord account that belongs to this one, for the roles on our server. */
export function DiscordPanel() {
  const { success, error: failed } = useToast();
  const { data } = useData<DiscordStatus>(DISCORD);
  const [busy, setBusy] = useState(false);
  const link = data?.link;
  if (!data || (!data.available && !link)) return null;

  const start = async () => {
    setBusy(true);
    try {
      await startDiscordLink();
    } catch (e) {
      failed(problem(e, t('Discord could not be opened.', 'Discord konnte nicht geöffnet werden.')));
      setBusy(false);
    }
  };
  const end = async () => {
    setBusy(true);
    try {
      await api.delete(DISCORD);
      put<DiscordStatus>(DISCORD, (d) => ({ ...d, link: null }));
      success(t('Discord is no longer linked.', 'Discord ist nicht mehr verknüpft.'));
    } catch (e) {
      failed(problem(e, t('Discord could not be unlinked.', 'Die Verknüpfung konnte nicht aufgehoben werden.')));
    } finally {
      setBusy(false);
    }
  };

  const roles = roleNames(link?.synced);
  return (
    <Panel
      title="Discord"
      text={link ? undefined : t('Link your account to get your roles on our Discord server.', 'Verknüpfen Sie Ihr Konto, um auf unserem Discord-Server Ihre Rollen zu erhalten.')}
      side={
        link ? (
          <Btn small soft onClick={end} disabled={busy}>{t('Unlink', 'Trennen')}</Btn>
        ) : (
          <Btn small soft onClick={start} disabled={busy}>{busy ? t('Opening Discord…', 'Discord wird geöffnet …') : t('Link', 'Verknüpfen')}</Btn>
        )
      }
    >
      {link && (
        <>
          <p><b>{link.discord_username}</b></p>
          <p className="s-dim">
            {/not a member/i.test(link.last_error ?? '') ? (
              <>{t('You are not on our Discord server yet. ', 'Sie sind noch nicht auf unserem Discord-Server. ')}<To href={DISCORD_INVITE} className="s-link">{t('Join it', 'Treten Sie bei')}</To>{t(', and your roles will be assigned within about ten minutes.', ', dann erhalten Sie Ihre Rollen innerhalb von etwa zehn Minuten.')}</>
            ) : link.last_error || !link.synced ? (
              t('Your roles couldn’t be assigned yet. We retry every ten minutes.', 'Ihre Rollen konnten noch nicht zugewiesen werden. Wir versuchen es alle zehn Minuten noch einmal.')
            ) : roles.length ? (
              `${t('Your roles:', 'Ihre Rollen:')} ${roles.join(', ')}`
            ) : (
              t('You get roles as soon as a service is running.', 'Rollen erhalten Sie, sobald ein Dienst läuft.')
            )}
          </p>
        </>
      )}
    </Panel>
  );
}
