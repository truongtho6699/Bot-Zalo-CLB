import React from 'react';
import { Icon, useNavigate } from 'zmp-ui';
import { useSession } from '../../lib/session';
import { Empty, Screen } from '../../components/ui';

export default function AdminHome() {
  const { isStaff, isAdmin, account } = useSession();
  const navigate = useNavigate();
  if (!isStaff) return <Screen title="Quản trị"><Empty text="Bạn không có quyền vào trang này." /></Screen>;
  const items = [
    { to: '/admin/review', icon: 'zi-user-check', t: 'Duyệt hồ sơ', d: 'Hồ sơ mới hoặc vừa sửa' },
    { to: '/admin/leads', icon: 'zi-add-user', t: 'Khách đăng ký', d: 'Liên hệ, tư vấn, nâng hội viên' },
    { to: '/admin/members', icon: 'zi-members', t: 'Hội viên', d: 'Tra cứu, gia hạn, cộng lượt, khóa' },
    { to: '/admin/events', icon: 'zi-calendar', t: 'Sự kiện', d: 'Tạo, mở đăng ký, điểm danh, ảnh' },
    ...(isAdmin ? [{ to: '/admin/reports', icon: 'zi-warning', t: 'Báo cáo vi phạm', d: 'Xử lý báo cáo từ hội viên' }] : []),
  ];
  return (
    <Screen title="Quản trị CLB" back={!!account?.member_code} nav={!account?.member_code}>
      <div className="card">
        {items.map(i => (
          <div key={i.to} className="menu-item" onClick={() => navigate(i.to)}>
            <Icon icon={i.icon as any} />
            <div style={{ flex: 1 }}><div>{i.t}</div><div className="small">{i.d}</div></div>
            <Icon icon="zi-chevron-right" />
          </div>
        ))}
      </div>
      <div className="small" style={{ marginTop: 12 }}>Báo cáo tổng hợp (cặp kết nối, lời mời theo hội viên, hội viên mới theo tháng, sự kiện) nằm trong file Google Sheet “CLB_Stats”, cập nhật 04:00 hằng ngày.</div>
    </Screen>
  );
}
