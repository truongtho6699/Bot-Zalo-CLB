import React from 'react';
import { useNavigate } from 'zmp-ui';
import { api } from '../lib/api';
import { eventWhen, seatsText } from '../lib/format';
import { useSession } from '../lib/session';
import { Empty, ErrorBox, Screen, Skeleton, useLoad } from '../components/ui';

export type Ev = {
  event_id: string; title: string; start_at: string; end_at: string; location: string; status: string; phase: 'upcoming' | 'past';
  register_deadline: string; capacity: number; registered: number; seats_left: number | null; my_status: string; recap_photos: string[];
  description?: string; recap?: string;
};

export function EventRow({ ev, onClick }: { ev: Ev; onClick: () => void }) {
  return (
    <div className="card" onClick={onClick}>
      {ev.recap_photos?.[0] && <div className="pcard" style={{ marginBottom: 8 }}><div className="ph" style={{ aspectRatio: '16 / 9', backgroundImage: `url(${ev.recap_photos[0]})` }}>{ev.recap_photos.length > 1 && <span className="badge-photos">Xem {ev.recap_photos.length} ảnh</span>}</div></div>}
      <div className="row"><b style={{ flex: 1 }}>{ev.title}</b>
        {ev.my_status === 'registered' && <span className="badge ok">Đã đăng ký</span>}
        {ev.status === 'closed' && ev.phase === 'upcoming' && <span className="badge gray">Đóng đăng ký</span>}
      </div>
      <div className="small">{eventWhen(ev.start_at, ev.end_at)}</div>
      <div className="small">{ev.location}</div>
      {ev.phase === 'upcoming' && <div className="small" style={{ color: ev.seats_left === 0 ? 'var(--danger)' : 'var(--ok)', fontWeight: 600 }}>{seatsText(ev.capacity, ev.seats_left)}</div>}
    </div>
  );
}

export default function Events() {
  const { account } = useSession();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useLoad(() => api<{ upcoming: Ev[]; past: Ev[]; can_register: boolean }>('event.list'), [], 'events:' + (account?.member_code || 'guest'));
  return (
    <Screen title="Sự kiện CLB" back={false} nav>
      {loading && !data && <Skeleton count={2} />}
      {error && <ErrorBox text={error} onRetry={reload} />}
      {data && (
        <>
          {data.can_register || data.upcoming.length ? (
            <>
              <div className="h2" style={{ marginTop: 0 }}>Sắp diễn ra</div>
              {!data.upcoming.length && <div className="muted">Chưa có sự kiện mới. CLB sẽ báo khi mở đăng ký.</div>}
              {data.upcoming.map(ev => <EventRow key={ev.event_id} ev={ev} onClick={() => navigate('/event/' + ev.event_id)} />)}
            </>
          ) : (
            <div className="alert info">Sự kiện sắp tới chỉ dành cho hội viên. {account?.member_code ? 'Gia hạn gói để tham gia.' : 'Đăng ký tham gia CLB để được mời.'}</div>
          )}
          <div className="h2">Đã diễn ra</div>
          {!data.past.length && <Empty text="Chưa có sự kiện nào." />}
          {data.past.map(ev => <EventRow key={ev.event_id} ev={ev} onClick={() => navigate('/event/' + ev.event_id)} />)}
        </>
      )}
    </Screen>
  );
}
