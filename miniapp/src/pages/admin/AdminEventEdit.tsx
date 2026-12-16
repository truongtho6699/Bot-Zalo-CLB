import React, { useEffect, useState } from 'react';
import { useNavigate } from 'zmp-ui';
import { useParams } from 'react-router-dom';
import { api } from '../../lib/api';
import { pickCompressed } from '../../lib/image';
import { useSession } from '../../lib/session';
import { Btn, Confirm, Field, Loading, Screen, SelectBox, TextArea, TextInput, useAction, useLoad } from '../../components/ui';

const STATUS = [{ code: 'draft', label: 'Nháp (chỉ quản trị thấy)' }, { code: 'open', label: 'Mở đăng ký (báo hội viên)' }, { code: 'closed', label: 'Đóng đăng ký' }];

export default function AdminEventEdit() {
  const { id = 'new' } = useParams();
  const isNew = id === 'new';
  const { isAdmin } = useSession();
  const navigate = useNavigate();
  const { busy, run } = useAction();
  const { data, loading, reload } = useLoad(() => isNew ? Promise.resolve(null) : api<any>('admin.event.registrations', { event_id: id }), [id]);
  const [f, setF] = useState<Record<string, any>>({ status: 'draft' });
  const [photos, setPhotos] = useState<string[]>([]);
  const [ask, setAsk] = useState(false);
  useEffect(() => { if (data?.event) setF({ ...data.event, start_at: String(data.event.start_at || '').slice(0, 16), end_at: String(data.event.end_at || '').slice(0, 16), register_deadline: String(data.event.register_deadline || '').slice(0, 16) }); }, [data]);
  const set = (k: string) => (v: any) => setF(x => ({ ...x, [k]: v }));
  const iso = (v: string) => v ? (v.length === 16 ? v + ':00' : v) : '';

  async function save() {
    const payload = { ...f, event_id: isNew ? undefined : id, start_at: iso(f.start_at), end_at: iso(f.end_at), register_deadline: iso(f.register_deadline), recap_photos: photos };
    const r: any = await run(() => api('admin.event.save', payload), 'Đã lưu sự kiện');
    if (r) { setPhotos([]); if (isNew && r.event_id) navigate('/admin/event/' + r.event_id, { replace: true }); else reload(); }
  }
  async function cancelEvent() {
    setAsk(false);
    if (await run(() => api('admin.event.cancel', { event_id: id }), 'Đã hủy sự kiện')) reload();
  }
  async function attend(code: string, attended: boolean) { if (await run(() => api('admin.event.attend', { event_id: id, member_code: code, attended }))) reload(); }

  if (loading) return <Screen title="Sự kiện"><Loading /></Screen>;
  return (
    <Screen title={isNew ? 'Tạo sự kiện' : 'Sửa sự kiện'}>
      {isAdmin && (
        <div>
          <Field label="Tên sự kiện *"><TextInput value={f.title} onChange={set('title')} /></Field>
          <Field label="Bắt đầu *"><TextInput type="datetime-local" value={f.start_at} onChange={set('start_at')} /></Field>
          <Field label="Kết thúc"><TextInput type="datetime-local" value={f.end_at} onChange={set('end_at')} /></Field>
          <Field label="Địa điểm *"><TextInput value={f.location} onChange={set('location')} /></Field>
          <div className="grid2">
            <Field label="Số chỗ (0 = không giới hạn)"><TextInput type="number" value={f.capacity} onChange={set('capacity')} /></Field>
            <Field label="Hạn đăng ký"><TextInput type="datetime-local" value={f.register_deadline} onChange={set('register_deadline')} /></Field>
          </div>
          <Field label="Mô tả"><TextArea value={f.description} onChange={set('description')} max={2000} /></Field>
          <Field label="Trạng thái"><SelectBox value={f.status} onChange={set('status')} options={STATUS} /></Field>
          <Field label="Nhìn lại sau sự kiện (hiện cho cả khách)"><TextArea value={f.recap} onChange={set('recap')} max={2000} /></Field>
          <Field label="Ảnh sự kiện" hint="Ảnh công khai, chỉ chọn ảnh mọi người đồng ý đăng">
            <div className="row wrap">
              {(f.recap_photos || []).map((u: string) => <img key={u} src={u} style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 8 }} />)}
              {photos.map((u, i) => <img key={i} src={u} style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 8, outline: '2px solid var(--brand-300)' }} />)}
              <Btn small kind="secondary" onClick={async () => { const p = await pickCompressed(1280).catch(() => null); if (p) setPhotos(x => [...x, p]); }}>+ Ảnh</Btn>
            </div>
          </Field>
          <Btn busy={busy} onClick={save}>Lưu</Btn>
          {!isNew && f.status !== 'cancelled' && <div style={{ marginTop: 8 }}><Btn kind="danger" busy={busy} onClick={() => setAsk(true)}>Hủy sự kiện</Btn></div>}
        </div>
      )}
      {!isNew && data && (
        <>
          <div className="h2">Người đăng ký ({(data.items || []).filter((r: any) => r.status !== 'cancelled').length})</div>
          <div className="card">
            {(data.items || []).map((r: any) => (
              <div key={r.member_code} className="list-item">
                <div style={{ flex: 1 }}><b>#{r.member_code} · {r.full_name}</b><div className="small">{r.phone} · {r.status}</div></div>
                {r.status !== 'cancelled' && (
                  <label className="row small"><input type="checkbox" checked={r.status === 'attended'} onChange={e => attend(r.member_code, e.target.checked)} /> Có mặt</label>
                )}
              </div>
            ))}
            {!(data.items || []).length && <div className="muted">Chưa có ai đăng ký.</div>}
          </div>
        </>
      )}
      <Confirm open={ask} title="Hủy sự kiện?" okText="Hủy sự kiện" cancelText="Giữ lại" danger busy={busy} onClose={() => setAsk(false)} onOk={cancelEvent}>
        Người đã đăng ký sẽ nhận thông báo hủy qua Zalo. Không hoàn tác được.
      </Confirm>
    </Screen>
  );
}
