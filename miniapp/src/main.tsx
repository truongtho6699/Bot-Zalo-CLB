import React from 'react';
import { createRoot } from 'react-dom/client';
import 'zmp-ui/zaui.css';
import './styles.css';
import { CrashBoundary, installCrashHandlers, showCrash } from './lib/crash';
import AppRoot from './app';

installCrashHandlers();

/**
 * ZMPRouter luôn lấy gốc đường dẫn là /zapps/<APP_ID>. Nếu Zalo mở app bằng đường dẫn khác
 * (hoặc APP_ID chưa có), không màn nào khớp và app trắng xóa. Sửa trước khi render.
 */
(function fixBasePath() {
  const w = window as any;
  const m = location.pathname.match(/^\/zapps\/([^/]+)/);
  if (m && w.APP_ID !== m[1]) w.APP_ID = m[1];
  if (!w.APP_ID) w.APP_ID = '1416976365098802130';
  const base = '/zapps/' + w.APP_ID;
  if (location.pathname.indexOf(base) !== 0) {
    try { history.replaceState(history.state, '', base + '/' + location.search + location.hash); } catch (e) { /* bỏ qua */ }
  }
})();
try {
  createRoot(document.getElementById('app')!).render(<CrashBoundary><AppRoot /></CrashBoundary>);
} catch (e) { showCrash(e); }
