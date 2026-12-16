/** Phiên đăng nhập, thông tin tài khoản và danh mục dùng chung toàn app. */
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getAccessToken, getUserID, nativeStorage } from 'zmp-sdk/apis';
import { api, errorText, setSessionToken, setUnauthorizedHandler } from './api';
import defaultMeta from './meta-default.json';

export type Quota = {
  connections_used: number; connections_max: number; connections_left: number; near_limit: boolean;
  invites_per_day: number; sent_today: number; invites_left: number; received_today: number;
};
export type Account = {
  zalo_id: string; name: string; role: 'guest' | 'member' | 'ctv' | 'admin' | 'owner'; member_code: string;
  status?: string; expires_at?: string; active?: boolean; gender?: string; profile_status?: string;
  terms_ok?: boolean; quota?: Quota; notify?: string; lead_status?: string;
  elevated?: boolean; pin_set?: boolean; notify_code?: string; package_code?: string;
};
export type CatalogItem = { code: string; label: string; parent: string };
export type Meta = {
  catalogs: Record<string, CatalogItem[]>;
  packages: { package_code: string; name: string; days: number }[];
  terms_version: string; club_name: string; limits: Record<string, number>; [k: string]: any;
};

type Ctx = {
  ready: boolean; error: string; account: Account | null; meta: Meta | null;
  /** true khi đang chờ máy chủ xác nhận tài khoản lần đầu (app vẫn hiện màn khách) */
  connecting: boolean;
  refresh: () => Promise<void>; relogin: () => Promise<void>; setAccountData: (a: Account) => void;
  label: (catalog: string, code: string) => string;
  isStaff: boolean; isAdmin: boolean;
};

const SessionContext = createContext<Ctx>(null as any);

/** Lưu phiên và danh mục trên máy để mở app lần sau hiện ngay, không chờ máy chủ. */
const KEY = 'gkn_session_v1';
const META_TTL = 6 * 3600 * 1000;
type Saved = { token: string; account: Account; meta: Meta | null; metaAt: number };
function readSaved(): Saved | null {
  try { const raw = nativeStorage.getItem(KEY); return raw ? JSON.parse(raw) : null; } catch (e) {
    try { const raw = window.localStorage.getItem(KEY); return raw ? JSON.parse(raw) : null; } catch (e2) { return null; }
  }
}
/** Dữ liệu lưu từ bản cũ hoặc bị hỏng thì bỏ, để app không lỗi khi mở. */
function loadSaved(): Saved | null {
  const v = readSaved();
  if (!v || typeof v !== 'object' || typeof v.token !== 'string' || !v.account || typeof v.account !== 'object') return null;
  if (v.meta && (typeof v.meta !== 'object' || !v.meta.catalogs || typeof v.meta.catalogs !== 'object')) v.meta = null;
  return v;
}
function save(v: Saved | null) {
  const raw = v ? JSON.stringify(v) : '';
  try { if (v) nativeStorage.setItem(KEY, raw); else nativeStorage.removeItem(KEY); } catch (e) {
    try { if (v) window.localStorage.setItem(KEY, raw); else window.localStorage.removeItem(KEY); } catch (e2) { /* bỏ qua */ }
  }
}
export const useSession = () => useContext(SessionContext);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const saved = React.useRef<Saved | null>(loadSaved());
  const s0 = saved.current;
  // Mở app hiện ngay: dùng phiên đã lưu, hoặc màn khách với danh mục có sẵn trong app, trong lúc chờ máy chủ.
  const [ready, setReady] = useState(true);
  const [connecting, setConnecting] = useState(!(s0 && s0.token && s0.account));
  const [error, setError] = useState('');
  const [account, setAccount] = useState<Account | null>(s0 && s0.account ? s0.account : { zalo_id: '', name: '', role: 'guest', member_code: '' });
  const [meta, setMeta] = useState<Meta | null>((s0 && s0.meta) || (defaultMeta as any));
  useState(() => { if (s0 && s0.token) setSessionToken(s0.token); return 0; });

  const persist = (token: string, acc: Account, m: Meta | null, metaAt?: number) => {
    saved.current = { token, account: acc, meta: m, metaAt: metaAt || (saved.current && m === saved.current.meta ? saved.current.metaAt : Date.now()) };
    save(saved.current);
  };

  /** Đăng nhập đầy đủ bằng access token Zalo. */
  const login = useCallback(async () => {
    setError(''); setConnecting(true);
    try {
      // Zalo chặn xác minh token từ máy chủ ngoài Việt Nam, nên gửi ID người dùng lấy trên máy.
      const userId = await getUserID({});
      let accessToken = '';
      try { accessToken = await getAccessToken(); } catch (e) { /* không bắt buộc */ }
      const cachedMeta = saved.current && saved.current.meta && Date.now() - saved.current.metaAt < META_TTL ? saved.current.meta : null;
      const [res, m] = await Promise.all([
        api<{ session_token: string; account: Account }>('auth.login', { user_id: userId, access_token: accessToken }),
        cachedMeta ? Promise.resolve(cachedMeta) : api<Meta>('meta.catalogs'),
      ]);
      setSessionToken(res.session_token);
      setAccount(res.account);
      setMeta(m);
      persist(res.session_token, res.account, m, cachedMeta ? saved.current!.metaAt : Date.now());
    } catch (e) {
      save(null); saved.current = null;
      setError(errorText(e));
    } finally {
      setConnecting(false);
    }
  }, []);

  /** Mở app: có phiên đã lưu thì hiện ngay, cập nhật ngầm; hết phiên thì đăng nhập lại. */
  const start = useCallback(async () => {
    const s0 = saved.current;
    if (!s0 || !s0.token || !s0.account) return login();
    try {
      const needMeta = !s0.meta || Date.now() - s0.metaAt > META_TTL;
      const [me, m] = await Promise.all([api<Account>('auth.me'), needMeta ? api<Meta>('meta.catalogs') : Promise.resolve(s0.meta)]);
      setAccount(me); setMeta(m);
      persist(s0.token, me, m, needMeta ? Date.now() : s0.metaAt);
    } catch (e: any) {
      if (e && e.code === 'UNAUTHORIZED') { return login(); }
      // Lỗi mạng tạm thời: giữ dữ liệu đã lưu
    }
  }, [login]);

  const refresh = useCallback(async () => {
    const me = await api<Account>('auth.me');
    setAccount(me);
    if (saved.current) persist(saved.current.token, me, saved.current.meta, saved.current.metaAt);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => { save(null); saved.current = null; login(); });
    start();
  }, [login, start]);

  const label = useCallback((catalog: string, code: string) => {
    const list = meta?.catalogs?.[catalog] || [];
    return list.find(x => x.code === String(code))?.label || '';
  }, [meta]);

  const role = account?.role || 'guest';
  const value: Ctx = {
    ready, error, connecting, account, meta, refresh, relogin: login, label,
    setAccountData: (a: Account) => { setAccount(a); if (saved.current) persist(saved.current.token, a, saved.current.meta, saved.current.metaAt); },
    isStaff: ['ctv', 'admin', 'owner'].includes(role),
    isAdmin: ['admin', 'owner'].includes(role),
  };
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
