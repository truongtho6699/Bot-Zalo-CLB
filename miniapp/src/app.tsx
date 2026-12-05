import React from 'react';
import { App, AnimationRoutes, SnackbarProvider, ZMPRouter } from 'zmp-ui';
import { Route } from 'react-router-dom';
import { SessionProvider, useSession } from './lib/session';
import { Btn, Loading, TabBar } from './components/ui';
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
import Notify from './pages/Notify';
import AdminHome from './pages/admin/AdminHome';
import AdminReview from './pages/admin/AdminReview';
import AdminLeads from './pages/admin/AdminLeads';
import AdminMembers from './pages/admin/AdminMembers';
import AdminMember from './pages/admin/AdminMember';
import AdminEvents from './pages/admin/AdminEvents';
import AdminEventEdit from './pages/admin/AdminEventEdit';
import AdminReports from './pages/admin/AdminReports';

function Gate() {
  const { ready, error, relogin } = useSession();
  if (!ready) return <div className="page"><Loading /></div>;
  if (error) {
    return (
      <div className="page" style={{ paddingTop: 80 }}>
        <div className="alert danger">{error}</div>
        <Btn onClick={relogin}>Thử lại</Btn>
      </div>
    );
  }
  return (
    <>
      <AnimationRoutes>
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
        <Route path="/notify" element={<Notify />} />
        <Route path="/admin" element={<AdminHome />} />
        <Route path="/admin/review" element={<AdminReview />} />
        <Route path="/admin/leads" element={<AdminLeads />} />
        <Route path="/admin/members" element={<AdminMembers />} />
        <Route path="/admin/member/:code" element={<AdminMember />} />
        <Route path="/admin/events" element={<AdminEvents />} />
        <Route path="/admin/event/:id" element={<AdminEventEdit />} />
        <Route path="/admin/reports" element={<AdminReports />} />
      </AnimationRoutes>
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
