import React, { useState } from 'react';
import { useNavigate } from 'zmp-ui';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { Btn, Screen, useAction } from '../components/ui';

/** Điều khoản, chính sách dữ liệu, đồng ý xử lý dữ liệu nhạy cảm (NĐ 356/2025). Nội dung đầy đủ do CLB cung cấp. */
export default function Terms() {
  const { meta, refresh, account } = useSession();
  // Ai cũng đọc được (khách, hội viên); chỉ hội viên chưa đồng ý mới thấy phần xác nhận
  const needAccept = !!account?.member_code && !account?.terms_ok;
  const navigate = useNavigate();
  const { busy, run } = useAction();
  const [c1, setC1] = useState(false);
  const [c2, setC2] = useState(false);
  const [c3, setC3] = useState(false);
  const club = 'CLB ' + (meta?.club_name || 'Góc Kết Nối Yêu Thương');
  async function accept() {
    const r = await run(() => api('consent.accept', { docs: ['terms', 'privacy', 'sensitive_data'] }));
    if (r) { await refresh(); navigate('/profile/edit', { replace: true }); }
  }
  return (
    <Screen title="Điều khoản và chính sách">
      <div className="card stack" style={{ fontSize: 14, lineHeight: 1.5 }}>
        <b style={{ fontSize: 15 }}>Điều khoản sử dụng và Chính sách quyền riêng tư của Mini App Góc Kết Nối Yêu Thương</b>
        <div className="small">Đơn vị vận hành: Hộ kinh doanh Kết Nối Yêu Thương ({club}, Zalo OA “Góc Kết Nối Yêu Thương”). Phiên bản {meta?.terms_version}. Liên hệ: mục Tôi › Liên hệ CLB qua Zalo.</div>
        <b style={{ marginTop: 8 }}>Điều khoản sử dụng</b>
        <div>• Bạn tự đăng thông tin và ảnh, tự chịu trách nhiệm về tính đúng sự thật; CLB có quyền ẩn hoặc khóa hồ sơ sai lệch, vi phạm.</div>
        <div>• Không chia sẻ số điện thoại, đường link hoặc tài khoản mạng xã hội trong lời nhắn trước khi kết nối.</div>
        <div>• Không chụp, lưu hay phát tán ảnh và thông tin của hội viên khác. Ảnh gốc có dấu mã người xem.</div>
        <div>• Không đòi hỏi tiền, quà hoặc lợi ích từ hội viên khác. Báo ngay cho CLB nếu gặp trường hợp này.</div>
        <b style={{ marginTop: 8 }}>Chính sách dữ liệu cá nhân</b>
        <div>• {club} thu thập hồ sơ, ảnh, số điện thoại Zalo để giới thiệu kết nối. Dữ liệu lưu trên tài khoản Google của CLB.</div>
        <div>• Hội viên khác chỉ thấy ảnh đã làm mờ theo chế độ bạn chọn; hồ sơ đầy đủ và Zalo chỉ mở khi hai bên đồng ý kết nối.</div>
        <div>• Bạn có thể xem, sửa, tải lại hoặc xóa dữ liệu bất cứ lúc nào trong mục Tôi. Yêu cầu xóa được thực hiện trong 20 ngày.</div>
        <b style={{ marginTop: 8 }}>Dữ liệu nhạy cảm</b>
        <div>• Tình trạng hôn nhân, tôn giáo (nếu bạn khai) là dữ liệu nhạy cảm, chỉ dùng để tính mức phù hợp.</div>
        <b style={{ marginTop: 8 }}>Quyền truy cập trên Zalo</b>
        <div>• Mini App không xin quyền nào khi bạn vừa mở. Số điện thoại Zalo chỉ được lấy khi bạn bấm chia sẻ (lúc đăng ký hoặc kích hoạt hội viên) và đồng ý trên Zalo; bạn cũng có thể tự nhập. Camera hoặc thư viện ảnh chỉ mở khi bạn bấm chọn ảnh.</div>
        <div>• CLB không bán hay chia sẻ dữ liệu của bạn cho bên thứ ba. Thông báo được gửi qua Zalo Bot của CLB chỉ khi bạn tự bật.</div>
      </div>
      {needAccept && <>
      <div className="stack" style={{ margin: '14px 0', fontSize: 14 }}>
        <label className="check-row"><input type="checkbox" checked={c1} onChange={e => setC1(e.target.checked)} /> Tôi đồng ý điều khoản sử dụng</label>
        <label className="check-row"><input type="checkbox" checked={c2} onChange={e => setC2(e.target.checked)} /> Tôi đồng ý chính sách dữ liệu cá nhân</label>
        <label className="check-row"><input type="checkbox" checked={c3} onChange={e => setC3(e.target.checked)} /> Tôi đồng ý xử lý dữ liệu nhạy cảm nêu trên</label>
      </div>
      <Btn busy={busy} disabled={!c1 || !c2 || !c3} onClick={accept}>Đồng ý và tiếp tục</Btn>
      </>}
    </Screen>
  );
}
