import { createContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ensureRefreshToken, fetchMe, loginRequest, logoutRequest, signupRequest } from '@/services/api';
import { clearToken, hasSession, writeSession } from '@/services/storage';
import type { AuthUser, Organisation, Role } from '@/types/models';

interface AuthContextValue {
  user: AuthUser | null;
  organisation: Organisation | null;
  ready: boolean;
  login: (email: string, password: string, role: Role) => Promise<AuthUser>;
  signup: (input: {
    name: string;
    email: string;
    password: string;
    role: Role;
    organisationId?: string;
    organisationName?: string;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  setOrganisation: (organisation: Organisation) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [organisation, setOrganisation] = useState<Organisation | null>(null);
  const [ready, setReady] = useState(() => !hasSession());

  useEffect(() => {
    const color = organisation?.primaryColor ?? '#9a7340';
    document.documentElement.style.setProperty('--org-color', color);
  }, [organisation?.primaryColor]);

  useEffect(() => {
    if (!hasSession()) return;
    let active = true;
    let attempt = 0;

    const load = () => {
      ensureRefreshToken()
        .catch(() => undefined)
        .then(() => fetchMe())
        .then((profile) => {
          if (!active) return;
          setUser(profile.user);
          setOrganisation(profile.organisation);
          setReady(true);
        })
        .catch(() => {
          if (!active) return;
          if (!hasSession()) {
            setUser(null);
            setOrganisation(null);
            setReady(true);
            return;
          }
          if (attempt < 2) {
            attempt += 1;
            window.setTimeout(load, 400 * attempt);
            return;
          }
          setReady(true);
        });
    };

    load();
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      organisation,
      ready,
      async login(email, password, role) {
        const result = await loginRequest(email, password, role);
        writeSession(result.token, result.refreshToken);
        setUser(result.user);
        setOrganisation(result.organisation);
        setReady(true);
        return result.user;
      },
      async signup(input) {
        const result = await signupRequest(input);
        writeSession(result.token, result.refreshToken);
        setUser(result.user);
        setOrganisation(result.organisation);
        setReady(true);
        return result.user;
      },
      async logout() {
        try {
          await logoutRequest();
        } catch {
          clearToken();
        }
        clearToken();
        setUser(null);
        setOrganisation(null);
      },
      setOrganisation,
    }),
    [user, organisation, ready],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
