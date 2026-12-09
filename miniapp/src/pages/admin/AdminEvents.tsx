import React from 'react';
import { useNavigate } from 'zmp-ui';
import { api } from '../../lib/api';
import { useSession } from '../../lib/session';
import { Btn, ErrorBox, Loading, Screen, useLoad } from '../../components/ui';
import { EventRow, Ev } from '../Events';

export default function AdminEvents() {
  const { isAdmin } = useSession();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useLoad(() => api<{ upcoming: Ev[]; past: Ev[] }>('event.list'), [], 'adm_events');
  return (
    <Screen title="Quản lý sự kiện">
      {isAdmin && <Btn onClick={() => navigate('/admin/event/new')}>Tạo sự kiện</Btn>}
      {loading && <Loading />}
      {error && <ErrorBox text={error} onRetry={reload} />}
      {data && (
        <>
          <div className="h2">Sắp diễn ra (kể cả bản nháp)</div>
          {data.upcoming.map(ev => <EventRow key={ev.event_id} ev={ev} onClick={() => navigate('/admin/event/' + ev.event_id)} />)}
          <div className="h2">Đã diễn ra</div>
          {data.past.map(ev => <EventRow key={ev.event_id} ev={ev} onClick={() => navigate('/admin/event/' + ev.event_id)} />)}
        </>
      )}
    </Screen>
  );
}
