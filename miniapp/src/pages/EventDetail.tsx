import React from 'react';
import { openWebview } from 'zmp-sdk/apis';
import { useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { dateVn, eventWhen, mapsUrl, seatsText } from '../lib/format';
import { Btn, ErrorBox, Loading, Screen, useAction, useLoad } from '../components/ui';
import { Ev } from './Events';

export default function EventDetail() {
  const { id = '' } = useParams();
  const { busy, run } = useAction();
  const { data: ev, loading, error, reload } = useLoad(() => api<Ev>('event.get', { event_id: id }), [id]);
  async function register() { if (await run(() => api('event.register', { event_id: id }), 'Đã đăng ký. CLB sẽ nhắc bạn trước 1 ngày.')) reload(); }
  async function cancel() { if (await run(() => api('event.cancel', { event_id: id }), 'Đã hủy đăng ký')) reload(); }

  if (loading) return <Screen title="Sự kiện"><Loading /></Screen>;
  if (error || !ev) return <Screen title="Sự kiện"><ErrorBox text={error || 'Không tìm thấy'} onRetry={reload} /></Screen>;
  const registered = ev.my_status === 'registered' || ev.my_status === 'attended';
  return (
    <Screen title="Sự kiện">
      <div className="h1">{ev.title}</div>
      <div className="card" style={{ marginTop: 12 }}>
        <div className="kv">
          <span>Thời gian</span><span>{eventWhen(ev.start_at, ev.end_at)}</span>
          <span>Địa điểm</span><span>{ev.location}</span>
          {ev.phase === 'upcoming' && <><span>Số chỗ</span><span>{seatsText(ev.capacity, ev.seats_left)}</span></>}
          {ev.register_deadline && ev.phase === 'upcoming' && <><span>Hạn đăng ký</span><span>{dateVn(ev.register_deadline)}</span></>}
        </div>
      </div>
      {ev.location && <div style={{ marginTop: 10 }}><Btn small kind="secondary" onClick={() => openWebview({ url: mapsUrl(ev.location) }).catch(() => window.open(mapsUrl(ev.location)))}>Chỉ đường</Btn></div>}
      {ev.description && <div className="card" style={{ whiteSpace: 'pre-wrap', marginTop: 10 }}>{ev.description}</div>}
      {ev.phase === 'upcoming' && (
        <div style={{ marginTop: 14 }}>
          {registered
            ? <Btn kind="secondary" busy={busy} onClick={cancel}>Hủy đăng ký</Btn>
            : <Btn busy={busy} disabled={ev.status !== 'open' || ev.seats_left === 0} onClick={register}>
                {ev.status !== 'open' ? 'Đã đóng đăng ký' : ev.seats_left === 0 ? 'Đã đủ chỗ' : 'Đăng ký tham gia'}</Btn>}
        </div>
      )}
      {ev.phase === 'past' && (
        <>
          {ev.recap && <><div className="h2">Nhìn lại</div><div className="card" style={{ whiteSpace: 'pre-wrap' }}>{ev.recap}</div></>}
          {ev.recap_photos.length > 0 && <div className="stack" style={{ marginTop: 10 }}>{ev.recap_photos.map(u => <img key={u} className="viewer-img" src={u} />)}</div>}
        </>
      )}
    </Screen>
  );
}
