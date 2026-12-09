import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../../lib/api';
import { ACCOUNT_STATUS, dayOnly, GENDER_LABEL, money, ROLE_LABEL, STATUS_LABEL } from '../../lib/format';
import { useSession } from '../../lib/session';
import { Btn, ErrorBox, Field, Loading, Screen, SelectBox, TextInput, useAction, useLoad } from '../../components/ui';

export default function AdminMember() {
  const { code = '' } = useParams();
  const { isAdmin, account, meta, label } = useSession();
  const { busy, run } = useAction();
  const { data, loading, error, reload } = useLoad(() => api<any>('admin.member.get', { member_code: code }), [code], 'adm_m:' + code);
  const [pkg, setPkg] = useState('');
  const [amount, setAmount] = useState('');
  const [bonus, setBonus] = useState('1');
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState('');
  const [role, setRole] = useState('');

  const act = async (action: string, extra: any, ok: string) => { const r: any = await run(() => api(action, { member_code: code, ...extra }), ok); if (r) { reload(); if (r.message) setMsg(r.message); } };

  if (loading && !data) return <Screen title={'#' + code}><Loading /></Screen>;
  if (error || !data) return <Screen title={'#' + code}><ErrorBox text={error || 'Không tải được'} onRetry={reload} /></Screen>;
  const m = data.member, s = data.stats, p = data.profile;
  return (
    <Screen title={'#' + code + ' · ' + m.full_name}>
      <div className="card">
        <div className="kv">
          <span>Điện thoại</span><span>{m.phone}</span>
          <span>Giới tính</span><span>{GENDER_LABEL[m.gender] || ''}</span>
          <span>Vai trò</span><span>{ROLE_LABEL[m.role] || m.role}</span>
          <span>Trạng thái</span><span>{ACCOUNT_STATUS[m.status] || m.status}{m.locked_reason ? ' – ' + m.locked_reason : ''}</span>
          <span>Gói</span><span>{(meta?.packages || []).find(x => x.package_code === m.package_code)?.name || m.package_code || '—'} · hạn {dayOnly(m.expires_at) || '—'}</span>
          <span>Zalo</span><span>{data.linked ? 'Đã liên kết' : 'Chưa liên kết'}</span>
          <span>Hồ sơ</span><span>{p ? STATUS_LABEL[p.review_status] : 'Chưa có'}{p ? ' · ' + label('province', p.province_code) : ''}</span>
        </div>
      </div>
      <div className="h2">Hoạt động</div>
      <div className="card">
        <div className="kv">
          <span>Lời mời đã gửi</span><span>{s.invites_sent}</span>
          <span>Bị từ chối</span><span>{s.invites_declined}</span>
          <span>Lời mời nhận</span><span>{s.invites_received}</span>
          <span>Lượt kết nối</span><span>{s.connections} {s.quota_label && <span className="badge warn">{s.quota_label}</span>}</span>
          <span>Cộng thêm</span><span>{m.bonus_connections || 0}</span>
        </div>
      </div>
      {data.subscriptions?.length > 0 && (
        <>
          <div className="h2">Lịch sử gói</div>
          <div className="card">{data.subscriptions.map((x: any) => <div key={x.sub_id} className="small">{dayOnly(x.start_at)} · {x.package_code} · {money(x.amount)} · đến {dayOnly(x.expires_at)}</div>)}</div>
        </>
      )}
      {isAdmin && (
        <>
          <div className="h2">Gia hạn</div>
          <div className="card">
            <Field label="Gói"><SelectBox value={pkg} onChange={setPkg} options={(meta?.packages || []).map(x => ({ code: x.package_code, label: x.name }))} /></Field>
            <Field label="Số tiền thực thu (để ghi sổ, không bắt buộc)"><TextInput type="number" value={amount} onChange={setAmount} /></Field>
            <Btn busy={busy} disabled={!pkg} onClick={() => act('admin.member.grant', { package_code: pkg, amount: amount || undefined }, 'Đã gia hạn')}>Gia hạn</Btn>
          </div>
          <div className="h2">Cộng lượt kết nối</div>
          <div className="card row">
            <TextInput type="number" value={bonus} onChange={setBonus} />
            <Btn small busy={busy} onClick={() => act('admin.member.bonus', { add: Number(bonus) }, 'Đã cộng lượt')}>Cộng</Btn>
          </div>
          <div className="h2">Tài khoản</div>
          <div className="card stack">
            {m.status !== 'locked' ? (
              <>
                <TextInput value={reason} onChange={setReason} placeholder="Lý do khóa" />
                <Btn kind="danger" busy={busy} disabled={!reason} onClick={() => act('admin.member.lock', { reason }, 'Đã khóa')}>Khóa tài khoản</Btn>
              </>
            ) : <Btn kind="secondary" busy={busy} onClick={() => act('admin.member.unlock', {}, 'Đã mở khóa')}>Mở khóa</Btn>}
            <Btn kind="ghost" busy={busy} onClick={() => act('admin.member.unlink', {}, 'Đã gỡ Zalo cũ, gửi mã mới cho hội viên')}>Gỡ liên kết Zalo (đổi tài khoản Zalo)</Btn>
            <Btn kind="ghost" busy={busy} onClick={async () => {
              const r: any = await run(() => api('admin.member.export', { member_code: code }), 'Đã xuất dữ liệu');
              if (r) setMsg('File ' + r.name + ' đã lưu trong thư mục CLB_Exports trên Google Drive của CLB: ' + r.url);
            }}>Xuất toàn bộ dữ liệu của hội viên (khi có yêu cầu)</Btn>
            {msg && <div className="alert info" style={{ userSelect: 'all' }}>{msg}</div>}
          </div>
          {account?.role === 'owner' && (
            <>
              <div className="h2">Vai trò</div>
              <div className="card row">
                <SelectBox value={role} onChange={setRole} options={[{ code: 'member', label: 'Hội viên' }, { code: 'ctv', label: 'Cộng tác viên' }, { code: 'admin', label: 'Quản trị' }]} />
                <Btn small busy={busy} disabled={!role} onClick={() => act('admin.role.set', { role }, 'Đã đổi vai trò')}>Lưu</Btn>
              </div>
            </>
          )}
        </>
      )}
    </Screen>
  );
}
