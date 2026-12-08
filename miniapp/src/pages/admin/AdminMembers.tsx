import React, { useEffect, useState } from 'react';
import { useNavigate } from 'zmp-ui';
import { api } from '../../lib/api';
import { dayOnly, STATUS_LABEL } from '../../lib/format';
import { useSession } from '../../lib/session';
import { Btn, Empty, Field, Screen, SelectBox, TextInput, useAction } from '../../components/ui';

export default function AdminMembers() {
  const { isAdmin, meta } = useSession();
  const navigate = useNavigate();
  const { busy, run } = useAction();
  const [q, setQ] = useState('');
  const [list, setList] = useState<any[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [f, setF] = useState<Record<string, string>>({});
  const [created, setCreated] = useState<any>(null);

  useEffect(() => { api<any[]>('admin.member.search', { q: '' }).then(setList).catch(() => setList([])); }, []);
  async function search() { const r = await run(() => api<any[]>('admin.member.search', { q })); if (r) setList(r); }
  async function create() { const r = await run(() => api('admin.member.create', f), 'Đã tạo hội viên'); if (r) { setCreated(r); setF({}); } }

  return (
    <Screen title="Hội viên">
      <div className="row">
        <TextInput value={q} onChange={setQ} placeholder="Mã hồ sơ, tên hoặc số điện thoại" onKeyDown={e => e.key === 'Enter' && search()} />
        <Btn small busy={busy} onClick={search}>Tìm</Btn>
      </div>
      {list && !list.length && <Empty text="Không tìm thấy." />}
      {list && list.length > 0 && (
        <div className="card" style={{ marginTop: 12 }}>
          {list.map(m => (
            <div key={m.member_code} className="list-item" onClick={() => navigate('/admin/member/' + m.member_code)}>
              <div style={{ flex: 1 }}>
                <b>#{m.member_code} · {m.full_name}</b>
                <div className="small">{m.phone} · hồ sơ {STATUS_LABEL[m.profile_status] || m.profile_status} · hạn {dayOnly(m.expires_at) || '—'}</div>
              </div>
              <span className={'badge ' + (m.status === 'locked' ? 'danger' : m.active ? 'ok' : 'gray')}>{m.status === 'locked' ? 'Khóa' : m.active ? 'Còn hạn' : 'Hết hạn'}</span>
            </div>
          ))}
        </div>
      )}
      {isAdmin && (
        <div style={{ marginTop: 18 }}>
          {!creating ? <Btn kind="secondary" onClick={() => setCreating(true)}>Tạo hội viên và mã kích hoạt</Btn> : (
            <div className="card">
              <Field label="Họ tên"><TextInput value={f.full_name} onChange={v => setF(x => ({ ...x, full_name: v }))} /></Field>
              <Field label="Số điện thoại"><TextInput type="tel" value={f.phone} onChange={v => setF(x => ({ ...x, phone: v }))} /></Field>
              <Field label="Giới tính"><SelectBox value={f.gender} onChange={v => setF(x => ({ ...x, gender: v }))} options={[{ code: 'male', label: 'Nam' }, { code: 'female', label: 'Nữ' }]} /></Field>
              <Field label="Gói"><SelectBox value={f.package_code} onChange={v => setF(x => ({ ...x, package_code: v }))} options={(meta?.packages || []).map(p => ({ code: p.package_code, label: p.name }))} /></Field>
              <Btn busy={busy} disabled={!f.full_name || !f.package_code} onClick={create}>Tạo</Btn>
            </div>
          )}
          {created && (
            <div className="card" style={{ marginTop: 10 }}>
              <b>Mã kích hoạt: {created.activation_code}</b>
              <div className="small" style={{ margin: '6px 0' }}>Gửi tin sau cho hội viên qua Zalo:</div>
              <div style={{ fontSize: 14, userSelect: 'all' }}>{created.message}</div>
              <Btn small kind="ghost" onClick={() => navigator.clipboard?.writeText(created.message)}>Chép tin nhắn</Btn>
            </div>
          )}
        </div>
      )}
    </Screen>
  );
}
