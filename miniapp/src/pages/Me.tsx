import React, { useState } from 'react';
import { Icon, Sheet, useNavigate } from 'zmp-ui';
import { createShortcut, openChat, openWebview } from 'zmp-sdk/apis';
import { dayOnly, daysLeft, ROLE_LABEL, STATUS_LABEL } from '../lib/format';
import { useSession } from '../lib/session';
import { Btn, QuotaBar, Screen, useAction } from '../components/ui';

export default function Me() {
  const { account, isStaff, meta } = useSession();
  const navigate = useNavigate();
  const { toast } = useAction();
  const [guide, setGuide] = useState(false);
  if (!account) return null;
  const isMember = !!account.member_code;
  const left = daysLeft(account.expires_at);
  const q = account.quota;
  const oaId = meta?.oa_id || '';

  const Item = ({ icon, text, sub, to, onClick }: { icon: string; text: string; sub?: string; to?: string; onClick?: () => void }) => (
    <div className="menu-item" onClick={onClick || (() => to && navigate(to))}>
      <Icon icon={icon as any} />
      <div className="grow"><div>{text}</div>{sub && <div className="small">{sub}</div>}</div>
      <Icon icon="zi-chevron-right" />
    </div>
  );

  async function contactOA() {
    if (!oaId) { toast('CLB chưa cấu hình Zalo OA', 'error'); return; }
    try { await openChat({ type: 'oa', id: oaId, message: isMember ? `Chào CLB, tôi là hội viên #${account!.member_code}. ` : 'Chào CLB, tôi muốn tìm hiểu về Góc Kết Nối.' }); }
    catch (e) { openWebview({ url: 'https://zalo.me/' + oaId }).catch(() => window.open('https://zalo.me/' + oaId)); }
  }
  async function addShortcut() {
    try { await createShortcut({ params: { utm_source: 'shortcut' } }); setGuide(false); }
    catch (e) { toast('Máy chưa hỗ trợ tạo lối tắt tự động. Làm theo hướng dẫn bên dưới.', 'info'); }
  }

  return (
    <Screen title="Tôi" back={false} nav>
      <div className="card">
        <div className="row"><b className="grow" style={{ fontSize: 17 }}>{account.name || 'Bạn'}</b><span className="badge">{ROLE_LABEL[account.role]}</span></div>
        {isMember && (
          <>
            <div className="small" style={{ marginTop: 4 }}>Mã hồ sơ #{account.member_code} · Hồ sơ: {STATUS_LABEL[account.profile_status || 'none']}</div>
            {account.expires_at && <div className="small">Gói đến {dayOnly(account.expires_at)}{left !== null ? (left >= 0 ? ` (còn ${left} ngày)` : ' (đã hết hạn)') : ''}</div>}
            {q && <div style={{ marginTop: 10 }}><div className="small">Lượt kết nối đã dùng {q.connections_used}/{q.connections_max}</div><QuotaBar used={q.connections_used} max={q.connections_max} /></div>}
          </>
        )}
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        {isMember && <Item icon="zi-user-circle" text="Tài khoản và hồ sơ" sub="Xem, sửa thông tin; quản lý dữ liệu" to="/account" />}
        {isMember && <Item icon="zi-notif" text="Thông báo qua Zalo" sub={account.notify === 'active' ? 'Đang bật' : 'Chưa bật'} to="/notify" />}
        {!isMember && <Item icon="zi-add-user" text="Đăng ký tham gia CLB" to="/register" />}
        {!isMember && <Item icon="zi-key-solid" text="Kích hoạt hội viên" to="/activate" />}
        {isStaff && <Item icon="zi-admin" text="Quản trị CLB" to="/admin" />}
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <Item icon="zi-chat" text="Liên hệ CLB qua Zalo" sub="Nhắn tin với Zalo OA của CLB" onClick={contactOA} />
        <Item icon="zi-home" text="Thêm Góc Kết Nối Yêu Thương ra màn hình chính" sub="Mở app nhanh, không cần tìm trong Zalo" onClick={() => setGuide(true)} />
        <Item icon="zi-note" text="Điều khoản và chính sách dữ liệu" to="/terms" />
      </div>

      <Sheet visible={guide} onClose={() => setGuide(false)} autoHeight title="Thêm ra màn hình chính">
        <div className="sheet-body stack">
          <Btn onClick={addShortcut}>Tạo lối tắt ngay</Btn>
          <div className="small">Zalo sẽ hiện hướng dẫn xác nhận. Nếu nút không hoạt động:</div>
          <div className="card stack">
            <div><b>Android</b><div className="small">Mở Góc Kết Nối Yêu Thương → bấm dấu ··· ở góc trên phải → chọn <b>Thêm vào màn hình chính</b> → <b>Thêm</b>.</div></div>
            <div><b>iPhone</b><div className="small">Mở Góc Kết Nối Yêu Thương → bấm dấu ··· ở góc trên phải → chọn <b>Thêm vào màn hình chính</b>, làm theo hướng dẫn Zalo hiện ra. Cần Zalo bản mới.</div></div>
          </div>
        </div>
      </Sheet>
    </Screen>
  );
}
