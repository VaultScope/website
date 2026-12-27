import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from './api';
import { isAuthenticated } from './auth';
import { getStoredUsername, setStoredUsername } from './quickNav';

/** Who is posting in the forum: always the signed-in account, never a name typed into a form. */
export function useForumUser() {
  const { pathname } = useLocation();
  const signedIn = isAuthenticated();
  const [username, setUsername] = useState(() => (signedIn ? getStoredUsername() : ''));

  // Sessions from before the username was stored at sign-in.
  useEffect(() => {
    if (!signedIn || username) return;
    let gone = false;
    api
      .get<{ username?: string }>('/storefront/profile')
      .then((profile) => {
        if (gone || !profile.username) return;
        setStoredUsername(profile.username);
        setUsername(profile.username);
      })
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [signedIn, username]);

  /** Sign-in that leads back to this page. */
  const signIn = (query = '') => `/login?redirect=${encodeURIComponent(pathname + query)}`;
  return { signedIn, username, signIn };
}
