import React, { useState } from 'react';
import { useNavigate } from 'zmp-ui';
import { api } from '../lib/api';
import { dayOnly, ROLE_LABEL, STATUS_LABEL } from '../lib/format';
import { useSession } from '../lib/session';
import { Btn, clearCache, Field, Screen, TextInput, useAction } from '../components/ui';

/** Tài khoản và hồ sơ: thông tin của tôi, sửa hồ sơ, và (ở cuối, tách riêng) xóa tài khoản. */
export default function Account() {
  const { account, meta, relogin } = useSession();
  const navigate = useNavigate();
  const { busy, run } = useAction();
  const [del, setDel] = useState(false);
  const [confirm, setConfirm] = useState('');
  if (!account) return null;
  const pkg = (meta?.packages || []).find(p => p.package_code === (account as any).package_code)?.name;

  async function deleteAccount() {
    const r = await run(() => api('account.delete', { confirm }), 'Đã xóa tài khoản và dữ liệu hồ sơ');
    if (r) { clearCache(); relogin(); navigate('/', { replace: true }); }
  }

  return (
    <Screen title="Tài khoản và hồ sơ">
      <div className="card">
        <div className="kv">
          <span>Tên</span><span>{account.name || '—'}</span>
          <span>Mã hồ sơ</span><span>#{account.member_code}</span>
          <span>Vai trò</span><span>{ROLE_LABEL[account.role]}</span>
          <span>Hồ sơ</span><span>{STATUS_LABEL[account.profile_status || 'none']}</span>
          {pkg && <><span>Gói</span><span>{pkg}</span></>}
          <span>Hạn hội viên</span><span>{dayOnly(account.expires_at) || '—'}</span>
        </div>
        <div className="btn-row" style={{ marginTop: 14 }}>
          <Btn onClick={() => navigate('/profile/edit')}>Sửa hồ sơ, ảnh, tiêu chí</Btn>
        </div>
      </div>

      <div className="h2">Dữ liệu của bạn</div>
      <div className="card stack">
        <div className="small">CLB lưu hồ sơ, ảnh và lịch sử kết nối để giới thiệu người phù hợp. Muốn nhận bản sao dữ liệu, bạn nhắn CLB qua Zalo OA (mục Tôi → Liên hệ CLB).</div>
        {!del ? (
          <Btn kind="ghost" onClick={() => setDel(true)}>Xóa tài khoản…</Btn>
        ) : (
          <>
            <div className="alert danger">Hồ sơ, ảnh, tiêu chí, lời mời và kết nối sẽ bị xóa vĩnh viễn. Gói hội viên còn lại không được hoàn tiền. Người đã kết nối vẫn có thể giữ những gì đã xem trước đó.</div>
            <Field label="Nhập XOA để xác nhận"><TextInput value={confirm} onChange={v => setConfirm(v.toUpperCase())} /></Field>
            <div className="btn-row">
              <Btn kind="secondary" onClick={() => { setDel(false); setConfirm(''); }}>Giữ tài khoản</Btn>
              <Btn kind="danger" busy={busy} disabled={confirm !== 'XOA'} onClick={deleteAccount}>Xóa vĩnh viễn</Btn>
            </div>
          </>
        )}
      </div>
    </Screen>
  );
}
