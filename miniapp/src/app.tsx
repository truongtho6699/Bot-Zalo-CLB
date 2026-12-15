import React, { useEffect, useState } from 'react';
import { App, SnackbarProvider, ZMPRouter } from 'zmp-ui';
import { Route, Routes } from 'react-router-dom';
import { api, onBusyChange } from './lib/api';
import { SessionProvider, useSession } from './lib/session';
import { Btn, TabBar, writeCache } from './components/ui';
import logo from './assets/logo.jpg';
import Home from './pages/Home';
import Register from './pages/Register';
import Activate from './pages/Activate';
import Terms from './pages/Terms';
import ProfileEdit from './pages/ProfileEdit';
import CardDetail from './pages/CardDetail';
import Invites from './pages/Invites';
import Connections from './pages/Connections';
import ConnectionProfile from './pages/ConnectionProfile';
import Events from './pages/Events';
import EventDetail from './pages/EventDetail';
import Me from './pages/Me';
import Account from './pages/Account';
import Notify from './pages/Notify';
import AdminHome from './pages/admin/AdminHome';
import AdminReview from './pages/admin/AdminReview';
import AdminLeads from './pages/admin/AdminLeads';
import AdminMembers from './pages/admin/AdminMembers';
import AdminMember from './pages/admin/AdminMember';
import AdminEvents from './pages/admin/AdminEvents';
import AdminEventEdit from './pages/admin/AdminEventEdit';
import AdminReports from './pages/admin/AdminReports';
import AdminBlur from './pages/admin/AdminBlur';

/** Tải trước dữ liệu các tab để bấm sang tab nào cũng hiện ngay (lưu vào bộ nhớ tạm của từng màn). */
function usePrefetch() {
  const { account } = useSession();
  const code = account?.member_code;
  const active = !!account?.active;
  useEffect(() => {
    if (!code) return;
    const t = setTimeout(() => {
      const put = (key: string, p: Promise<any>) => p.then(d => { if (d) writeCache(key, d); }).catch(() => { /* bỏ qua */ });
      if (active) put('match:suggest:' + code, api('match.list', { filters: {}, page: 1, mode: 'suggest' }));
      put('inv:' + code, api('invite.list'));
      put('conn:' + code, api('conn.list'));
      put('events:' + code, api('event.list'));
      put('notify:' + code, api('notify.status'));
    }, 300);
    return () => clearTimeout(t);
  }, [code, active]);
}

function Gate() {
  const { ready, error, relogin, connecting } = useSession();
  const [busy, setBusyN] = useState(0);
  useEffect(() => onBusyChange(setBusyN), []);
  usePrefetch();
  if (!ready) {
    return (
      <div className="splash" role="status" aria-live="polite">
        <img src={logo} alt="Góc Kết Nối Yêu Thương" />
        <div>Đang mở Góc Kết Nối Yêu Thương…</div>
        <div className="dots"><i /><i /><i /></div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="splash">
        <img src={logo} alt="Góc Kết Nối Yêu Thương" style={{ width: 120, height: 120 }} />
        <div className="alert danger" style={{ margin: '0 24px' }}>{error}</div>
        <div style={{ width: 'calc(100% - 48px)' }}><Btn onClick={relogin}>Thử lại</Btn></div>
        <div className="small" style={{ padding: '0 24px', textAlign: 'center' }}>Vẫn không vào được? Nhắn CLB qua Zalo để được hỗ trợ.</div>
      </div>
    );
  }
  return (
    <>
      {connecting && <div className="connecting" role="status">Đang kết nối với CLB…</div>}
      {!connecting && busy > 0 && <div className="connecting" role="status">CLB đang đông người dùng, đang xếp hàng… vui lòng đợi</div>}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/activate" element={<Activate />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/profile/edit" element={<ProfileEdit />} />
        <Route path="/card/:code" element={<CardDetail />} />
        <Route path="/invites" element={<Invites />} />
        <Route path="/connections" element={<Connections />} />
        <Route path="/connection/:code" element={<ConnectionProfile />} />
        <Route path="/events" element={<Events />} />
        <Route path="/event/:id" element={<EventDetail />} />
        <Route path="/me" element={<Me />} />
        <Route path="/account" element={<Account />} />
        <Route path="/notify" element={<Notify />} />
        <Route path="/admin" element={<AdminHome />} />
        <Route path="/admin/review" element={<AdminReview />} />
        <Route path="/admin/leads" element={<AdminLeads />} />
        <Route path="/admin/members" element={<AdminMembers />} />
        <Route path="/admin/member/:code" element={<AdminMember />} />
        <Route path="/admin/events" element={<AdminEvents />} />
        <Route path="/admin/event/:id" element={<AdminEventEdit />} />
        <Route path="/admin/reports" element={<AdminReports />} />
        <Route path="/admin/blur" element={<AdminBlur />} />
      </Routes>
      <TabBar />
    </>
  );
}

export default function AppRoot() {
  return (
    <App>
      <SnackbarProvider>
        <ZMPRouter>
          <SessionProvider>
            <Gate />
          </SessionProvider>
        </ZMPRouter>
      </SnackbarProvider>
    </App>
  );
}
