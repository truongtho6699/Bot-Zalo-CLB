import React from 'react';
import { openWebview } from 'zmp-sdk/apis';
import { useParams } from 'react-router-dom';
import { api, errorText } from '../lib/api';
import { useSession } from '../lib/session';
import { dateVn, eventWhen, mapsUrl, seatsText } from '../lib/format';
import { Btn, ErrorBox, Loading, Screen, useAction, useLoad } from '../components/ui';
import { Ev } from './Events';

export default function EventDetail() {
  const { id = '' } = useParams();
  const { busy, toast } = useAction();
  const { account } = useSession();
  // Hiện ngay từ danh sách sự kiện đã lưu, cập nhật chi tiết sau
  const seed = (() => { try { const c = JSON.parse(localStorage.getItem('gkn_c_events:' + (account?.member_code || 'guest')) || 'null'); return c ? [...(c.upcoming || []), ...(c.past || [])].find((e: any) => e.event_id === id) : null; } catch (e) { return null; } })();
  const { data: ev0, setData, loading, error, reload } = useLoad(() => api<Ev>('event.get', { event_id: id }), [id], 'event:' + id);
  const ev = ev0 || seed;
  /** Đăng ký/hủy: đổi trạng thái trên màn ngay, máy chủ xử lý ngầm; lỗi thì trả lại như cũ. */
  function toggle(action: 'event.register' | 'event.cancel') {
    if (!ev) return;
    const before = ev;
    const reg = action === 'event.register';
    setData({ ...ev, my_status: reg ? 'registered' : 'cancelled', seats_left: ev.seats_left == null ? ev.seats_left : Math.max(0, ev.seats_left + (reg ? -1 : 1)) } as any);
    toast(reg ? 'Đã đăng ký. CLB sẽ nhắc bạn trước 1 ngày.' : 'Đã hủy đăng ký', 'success');
    api<any>(action, { event_id: id }).then(r => {
      // Máy chủ đông: lệnh vào hàng chờ, giữ trạng thái trên màn, tải lại sau khi job xử lý (1–3 phút)
      if (r && r.queued) { toast(r.message || 'Đã ghi nhận, CLB đang xử lý.', 'success'); setTimeout(reload, 180000); }
      else reload();
    }).catch(e => { setData(before); toast(errorText(e), 'error'); });
  }
  const register = () => toggle('event.register');
  const cancel = () => toggle('event.cancel');

  if (loading && !ev) return <Screen title="Sự kiện"><Loading /></Screen>;
  if (!ev) return <Screen title="Sự kiện"><ErrorBox text={error || 'Không tìm thấy'} onRetry={reload} /></Screen>;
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
