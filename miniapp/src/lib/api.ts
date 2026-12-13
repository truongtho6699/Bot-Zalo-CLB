/** Gọi Web App Apps Script. Body text/plain để không phát sinh preflight CORS. */

const API_URL = import.meta.env.VITE_API_URL as string;

export class ApiError extends Error {
  code: string;
  extra: any;
  constructor(code: string, message: string, extra?: any) {
    super(message);
    this.code = code;
    this.extra = extra;
  }
}

let sessionToken = '';
let onUnauthorized: (() => void) | null = null;

let resolveToken: () => void = () => {};
let tokenPromise = new Promise<void>(r => { resolveToken = r; });
/** Chờ có phiên đăng nhập (app mở ngay khi chưa có phiên; lệnh cần phiên sẽ đợi đăng nhập xong). */
export function tokenReady() { return sessionToken ? Promise.resolve() : tokenPromise; }
export function setSessionToken(t: string) {
  sessionToken = t;
  if (t) resolveToken(); else tokenPromise = new Promise<void>(r => { resolveToken = r; });
}
const PUBLIC_ACTIONS = ['auth.login', 'meta.catalogs', 'meta.wards'];
export function getSessionToken() { return sessionToken; }
export function setUnauthorizedHandler(fn: () => void) { onUnauthorized = fn; }

const RETRY_DELAYS = [1000, 3000, 8000];
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/** Số lệnh đang chờ vì máy chủ đông: app hiện dải "Đang xếp hàng…" khi > 0. */
let busyCount = 0;
const busyListeners = new Set<(n: number) => void>();
function setBusy(d: number) { busyCount = Math.max(0, busyCount + d); busyListeners.forEach(f => f(busyCount)); }
export function onBusyChange(f: (n: number) => void) { busyListeners.add(f); return () => { busyListeners.delete(f); }; }

/** Gọi API; máy chủ báo bận (SERVER_BUSY) thì tự thử lại tối đa 3 lần, cách 1, 3 rồi 8 giây, trong lúc đó hiện "Đang xếp hàng…". */
export async function api<T = any>(action: string, data: Record<string, any> = {}): Promise<T> {
  let waiting = false;
  try {
    for (let attempt = 0; ; attempt++) {
      try {
        return await callOnce<T>(action, data);
      } catch (e) {
        if (!(e instanceof ApiError) || e.code !== 'SERVER_BUSY' || attempt >= RETRY_DELAYS.length) throw e;
        if (!waiting) { waiting = true; setBusy(1); }
        await sleep(RETRY_DELAYS[attempt]);
      }
    }
  } finally { if (waiting) setBusy(-1); }
}

async function callOnce<T>(action: string, data: Record<string, any>): Promise<T> {
  if (!API_URL) throw new ApiError('CONFIG', 'Chưa cấu hình VITE_API_URL');
  if (!sessionToken && PUBLIC_ACTIONS.indexOf(action) < 0) {
    await Promise.race([tokenPromise, sleep(20000)]);
  }
  let res: Response;
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, token: sessionToken, data }),
      redirect: 'follow',
    });
  } catch (e) {
    throw new ApiError('NETWORK', 'Không kết nối được máy chủ, kiểm tra mạng và thử lại');
  }
  let body: any;
  try { body = await res.json(); } catch (e) { throw new ApiError('SERVER_BUSY', 'Máy chủ phản hồi không hợp lệ'); }
  if (!body.ok) {
    const err = new ApiError(body.error?.code || 'SERVER_BUSY', body.error?.message || 'Có lỗi xảy ra', body.error?.extra);
    if (err.code === 'UNAUTHORIZED' && action !== 'auth.login' && onUnauthorized) onUnauthorized();
    throw err;
  }
  return body.data as T;
}

/** Thông điệp thân thiện cho người dùng. */
export function errorText(e: any): string {
  if (e instanceof ApiError) return e.message;
  return (e && e.message) || 'Có lỗi xảy ra, vui lòng thử lại';
}
