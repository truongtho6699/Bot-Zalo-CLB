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

export function setSessionToken(t: string) { sessionToken = t; }
export function getSessionToken() { return sessionToken; }
export function setUnauthorizedHandler(fn: () => void) { onUnauthorized = fn; }

export async function api<T = any>(action: string, data: Record<string, any> = {}): Promise<T> {
  if (!API_URL) throw new ApiError('CONFIG', 'Chưa cấu hình VITE_API_URL');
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
