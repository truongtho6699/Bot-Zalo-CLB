import { openWebview } from 'zmp-sdk/apis';
import React, { useState } from 'react';
import { Icon, useNavigate } from 'zmp-ui';
import { api } from '../../lib/api';
import { Account, useSession } from '../../lib/session';
import { Btn, Empty, Field, Screen, TextInput, useAction, useLoad } from '../../components/ui';

export default function AdminHome() {
  const { isStaff, isAdmin, account, setAccountData } = useSession();
  const navigate = useNavigate();
  const { busy, run } = useAction();
  const [pin, setPin] = useState('');
  const { data: sum } = useLoad(() => account?.elevated ? api<Record<string, any>>('admin.summary') : Promise.resolve(null as any), [account?.elevated], 'adm_sum');
  if (!isStaff) return <Screen title="Quản trị"><Empty text="Bạn không có quyền vào trang này." /></Screen>;
  if (!account?.elevated) {
    return (
      <Screen title="Quản trị CLB" back={!!account?.member_code} nav={!account?.member_code}>
        {account?.pin_set === false
          ? <div className="alert">Tài khoản chưa có PIN quản trị. Chủ CLB mở Google Sheet → menu Góc Kết Nối → Đặt PIN quản trị.</div>
          : <div className="muted" style={{ marginBottom: 12 }}>Nhập PIN quản trị để mở các chức năng quản lý (hiệu lực 6 giờ).</div>}
        <Field label="PIN"><TextInput type="password" inputMode="numeric" value={pin} onChange={v => setPin(v.replace(/\D/g, ''))} maxLength={12} /></Field>
        <Btn busy={busy} disabled={pin.length < 6} onClick={async () => {
          const r = await run(() => api<Account>('auth.pin', { pin }));
          if (r) { setAccountData(r); setPin(''); }
        }}>Mở khóa</Btn>
      </Screen>
    );
  }
  const items = [
    { to: '/admin/review', icon: 'zi-user-check', t: 'Duyệt hồ sơ', d: 'Hồ sơ mới hoặc vừa sửa', n: sum?.review },
    { to: '/admin/leads', icon: 'zi-add-user', t: 'Khách đăng ký', d: 'Liên hệ, tư vấn, kích hoạt hội viên', n: sum?.leads },
    { to: '/admin/members', icon: 'zi-members', t: 'Hội viên', d: 'Tra cứu, gia hạn, cộng lượt, khóa' },
    { to: '/admin/events', icon: 'zi-calendar', t: 'Sự kiện', d: 'Tạo, mở đăng ký, điểm danh, ảnh' },
    ...(isAdmin ? [{ to: '/admin/reports', icon: 'zi-warning', t: 'Báo cáo vi phạm', d: 'Xử lý báo cáo từ hội viên', n: sum?.reports },
      { to: '/admin/blur', icon: 'zi-photo', t: 'Ảnh mờ hội viên cũ', d: 'Tạo bản mờ cho ảnh nhập từ dữ liệu cũ', n: sum?.blur }] : []),
  ];
  return (
    <Screen title="Quản trị CLB" back={!!account?.member_code} nav={!account?.member_code}>
      <div className="card">
        {items.map(i => (
          <div key={i.to} className="menu-item" onClick={() => navigate(i.to)}>
            <Icon icon={i.icon as any} />
            <div style={{ flex: 1 }}><div>{i.t}</div><div className="small">{i.d}</div></div>
            {(i as any).n > 0 && <span className="badge warn">{(i as any).n}</span>}
            <Icon icon="zi-chevron-right" />
          </div>
        ))}
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        <div className="row"><b style={{ flex: 1 }}>Báo cáo tổng hợp</b></div>
        <div className="small" style={{ margin: '4px 0 10px' }}>Cặp kết nối, lời mời theo hội viên, hội viên mới theo tháng, sự kiện. File Google Sheet “CLB_Stats”, cập nhật 04:00 hằng ngày.</div>
        {sum?.stats_url
          ? <Btn small kind="secondary" onClick={() => openWebview({ url: sum.stats_url }).catch(() => window.open(sum.stats_url))}>Mở báo cáo CLB_Stats</Btn>
          : <div className="small">File sẽ có sau lần chạy báo cáo đầu tiên (chỉ chủ CLB và quản trị viên mở được).</div>}
      </div>
    </Screen>
  );
}
