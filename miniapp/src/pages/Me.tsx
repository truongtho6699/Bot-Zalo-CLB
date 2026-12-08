import React, { useState } from 'react';
import { Icon, useNavigate } from 'zmp-ui';
import { api } from '../lib/api';
import { dayOnly, daysLeft, STATUS_LABEL } from '../lib/format';
import { useSession } from '../lib/session';
import { Btn, Field, QuotaBar, Screen, TextInput, useAction } from '../components/ui';

const ROLE_LABEL: Record<string, string> = { guest: 'Khách', member: 'Hội viên', ctv: 'Cộng tác viên', admin: 'Quản trị', owner: 'Chủ CLB' };

export default function Me() {
  const { account, isStaff, relogin } = useSession();
  const navigate = useNavigate();
  const { busy, run } = useAction();
  const [del, setDel] = useState(false);
  const [confirm, setConfirm] = useState('');
  if (!account) return null;
  const isMember = !!account.member_code;
  const left = daysLeft(account.expires_at);
  const q = account.quota;

  async function deleteAccount() {
    const r = await run(() => api('account.delete', { confirm }), 'Đã xóa tài khoản và dữ liệu hồ sơ');
    if (r) relogin();
  }

  const Item = ({ icon, text, to, onClick }: { icon: string; text: string; to?: string; onClick?: () => void }) => (
    <div className="menu-item" onClick={onClick || (() => to && navigate(to))}>
      <Icon icon={icon as any} /><span style={{ flex: 1 }}>{text}</span><Icon icon="zi-chevron-right" />
    </div>
  );

  return (
    <Screen title="Tôi" back={false} nav>
      <div className="card">
        <div className="row"><b style={{ fontSize: 17 }}>{account.name || 'Bạn'}</b><span className="spacer" /><span className="badge">{ROLE_LABEL[account.role]}</span></div>
        {isMember && (
          <>
            <div className="small" style={{ marginTop: 4 }}>Mã hồ sơ #{account.member_code} · Hồ sơ: {STATUS_LABEL[account.profile_status || 'none']}</div>
            {account.expires_at && <div className="small">Gói đến {dayOnly(account.expires_at)}{left !== null ? (left >= 0 ? ` (còn ${left} ngày)` : ' (đã hết hạn)') : ''}</div>}
            {q && <div style={{ marginTop: 10 }}><div className="small">Lượt kết nối {q.connections_used}/{q.connections_max}</div><QuotaBar used={q.connections_used} max={q.connections_max} /></div>}
          </>
        )}
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        {isMember && <Item icon="zi-edit" text="Sửa hồ sơ, ảnh, tiêu chí" to="/profile/edit" />}
        {isMember && <Item icon="zi-notif" text={'Thông báo qua Zalo' + (account.notify === 'active' ? ' (đang bật)' : ' (chưa bật)')} to="/notify" />}
        {!isMember && <Item icon="zi-add-user" text="Đăng ký tham gia CLB" to="/register" />}
        {!isMember && <Item icon="zi-key-solid" text="Nhập mã kích hoạt" to="/activate" />}
        {isStaff && <Item icon="zi-admin" text="Quản trị CLB" to="/admin" />}
        {isMember && <Item icon="zi-note" text="Điều khoản và chính sách dữ liệu" to="/terms" />}
      </div>
      {isMember && (
        <div className="danger-zone">
          {!del
            ? <button className="btn link" onClick={() => setDel(true)}>Xóa tài khoản và dữ liệu</button>
            : (
              <div className="card">
                <div className="alert danger">Hồ sơ, ảnh, tiêu chí, lời mời và kết nối sẽ bị xóa. Gói hội viên còn lại không được hoàn tiền. Không thể khôi phục.</div>
                <Field label="Nhập XOA để xác nhận"><TextInput value={confirm} onChange={v => setConfirm(v.toUpperCase())} /></Field>
                <div className="btn-row">
                  <Btn kind="secondary" onClick={() => { setDel(false); setConfirm(''); }}>Thôi</Btn>
                  <Btn kind="danger" busy={busy} disabled={confirm !== 'XOA'} onClick={deleteAccount}>Xóa vĩnh viễn</Btn>
                </div>
              </div>
            )}
        </div>
      )}
    </Screen>
  );
}
