/** Phiên đăng nhập, thông tin tài khoản và danh mục dùng chung toàn app. */
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getAccessToken } from 'zmp-sdk/apis';
import { api, errorText, setSessionToken, setUnauthorizedHandler } from './api';

export type Quota = {
  connections_used: number; connections_max: number; connections_left: number; near_limit: boolean;
  invites_per_day: number; sent_today: number; invites_left: number; received_today: number;
};
export type Account = {
  zalo_id: string; name: string; role: 'guest' | 'member' | 'ctv' | 'admin' | 'owner'; member_code: string;
  status?: string; expires_at?: string; active?: boolean; gender?: string; profile_status?: string;
  terms_ok?: boolean; quota?: Quota; notify?: string; lead_status?: string;
};
export type CatalogItem = { code: string; label: string; parent: string };
export type Meta = {
  catalogs: Record<string, CatalogItem[]>;
  packages: { package_code: string; name: string; days: number; price: number; note: string }[];
  terms_version: string; club_name: string; limits: Record<string, number>; [k: string]: any;
};

type Ctx = {
  ready: boolean; error: string; account: Account | null; meta: Meta | null;
  refresh: () => Promise<void>; relogin: () => Promise<void>;
  label: (catalog: string, code: string) => string;
  isStaff: boolean; isAdmin: boolean;
};

const SessionContext = createContext<Ctx>(null as any);
export const useSession = () => useContext(SessionContext);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [account, setAccount] = useState<Account | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);

  const login = useCallback(async () => {
    setError('');
    try {
      const accessToken = await getAccessToken();
      const [res, m] = await Promise.all([
        api<{ session_token: string; account: Account }>('auth.login', { access_token: accessToken }),
        api<Meta>('meta.catalogs'),
      ]);
      setSessionToken(res.session_token);
      setAccount(res.account);
      setMeta(m);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setReady(true);
    }
  }, []);

  const refresh = useCallback(async () => {
    const me = await api<Account>('auth.me');
    setAccount(me);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => { login(); });
    login();
  }, [login]);

  const label = useCallback((catalog: string, code: string) => {
    const list = meta?.catalogs?.[catalog] || [];
    return list.find(x => x.code === String(code))?.label || '';
  }, [meta]);

  const role = account?.role || 'guest';
  const value: Ctx = {
    ready, error, account, meta, refresh, relogin: login, label,
    isStaff: ['ctv', 'admin', 'owner'].includes(role),
    isAdmin: ['admin', 'owner'].includes(role),
  };
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
