/**
 * Bắt lỗi khiến app trắng màn: hiện lý do và nút xóa dữ liệu tạm trên máy để mở lại.
 * Dùng DOM thuần để vẫn hiện được khi React chưa chạy hoặc đã lỗi.
 */
import React from 'react';
import { nativeStorage } from 'zmp-sdk/apis';

export function clearLocalData() {
  try { nativeStorage.removeItem('gkn_session_v1'); } catch (e) { /* bỏ qua */ }
  try { Object.keys(localStorage).filter(k => k.indexOf('gkn_') === 0).forEach(k => localStorage.removeItem(k)); } catch (e) { /* bỏ qua */ }
}

let shown = false;
export function showCrash(err: unknown) {
  if (shown) return;
  shown = true;
  const msg = err instanceof Error ? (err.message + (err.stack ? '\n' + err.stack.split('\n').slice(0, 4).join('\n') : '')) : String(err);
  const root = document.getElementById('app') || document.body;
  root.innerHTML = '';
  const box = document.createElement('div');
  box.setAttribute('style', 'padding:32px 22px;font:15px/1.5 -apple-system,Roboto,sans-serif;color:#3a2a30');
  box.innerHTML = '<div style="font-size:18px;font-weight:600;margin-bottom:8px">App gặp lỗi khi mở</div>'
    + '<div style="margin-bottom:14px">Bấm nút dưới để xóa dữ liệu tạm trên máy và mở lại. Nếu vẫn lỗi, chụp màn hình này gửi CLB.</div>'
    + '<button id="gkn-reset" style="width:100%;padding:13px;border:0;border-radius:12px;background:#B23A5A;color:#fff;font-size:16px;font-weight:600">Xóa dữ liệu tạm và mở lại</button>'
    + '<pre style="white-space:pre-wrap;word-break:break-word;font-size:12px;color:#8a6a74;margin-top:16px"></pre>';
  (box.querySelector('pre') as HTMLElement).textContent = msg;
  root.appendChild(box);
  (box.querySelector('#gkn-reset') as HTMLElement).onclick = () => { clearLocalData(); location.reload(); };
}

export function installCrashHandlers() {
  window.addEventListener('error', e => { if (!document.querySelector('#app > *')) showCrash(e.error || e.message); });
  // Sau 12 giây mà màn hình vẫn trống thì báo lỗi thay vì để trắng
  setTimeout(() => { const a = document.getElementById('app'); if (a && !a.innerText.trim() && !a.querySelector('img')) showCrash('Màn hình trống sau 12 giây. Đường dẫn: ' + location.pathname + ' · APP_ID: ' + String((window as any).APP_ID)); }, 12000);
}

export class CrashBoundary extends React.Component<{ children: React.ReactNode }, { err: unknown }> {
  state = { err: null as unknown };
  static getDerivedStateFromError(err: unknown) { return { err }; }
  componentDidCatch(err: unknown) { setTimeout(() => showCrash(err), 0); }
  render() { return this.state.err ? null : this.props.children; }
}
