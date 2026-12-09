import React, { useEffect, useState } from 'react';
import { openWebview } from 'zmp-sdk/apis';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { Btn, ErrorBox, Screen, useAction, useLoad } from '../components/ui';

type Status = { status: string; linked_at: string; link_code?: string; bot_chat_url?: string };

/**
 * Bật thông báo qua Zalo Bot. Mã liên kết được cấp sẵn khi kích hoạt hội viên (hoặc ngay khi mở màn này),
 * nên chỉ cần một chạm: chép mã và mở chat với bot. Quay lại app thì tự kiểm tra trạng thái.
 */
export default function Notify() {
  const { refresh, meta, account } = useSession();
  const { busy, run, toast } = useAction();
  const { data, setData, error, reload } = useLoad(() => api<Status>('notify.status'), [], 'notify:' + account?.member_code);
  const [code, setCode] = useState(account?.notify_code || '');
  const active = (data?.status || account?.notify) === 'active';
  const botUrl = data?.bot_chat_url || meta?.bot_chat_url || '';

  // Chưa có mã: xin mã ngay khi mở màn (chạy ngầm), không bắt người dùng bấm "Lấy mã"
  useEffect(() => {
    if (data?.link_code) setCode(data.link_code);
    else if (data && !active && !code) api<{ link_code: string }>('notify.linkCode').then(r => setCode(r.link_code)).catch(() => { /* thử lại khi bấm */ });
  }, [data?.link_code, data?.status]);

  // Quay lại app sau khi gửi mã cho bot: tự kiểm tra trạng thái
  useEffect(() => {
    const onShow = () => { if (document.visibilityState === 'visible' && !active) { reload(); refresh(); } };
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, [active]);

  async function oneTap() {
    let c = code;
    if (!c) { const r: any = await run(() => api('notify.linkCode')); if (!r) return; c = r.link_code; setCode(c); }
    try { await navigator.clipboard.writeText(c); toast('Đã chép mã ' + c + '. Dán vào khung chat với bot rồi gửi.', 'success'); }
    catch (e) { toast('Mã của bạn: ' + c + ' (giữ ngón tay để chép)', 'info'); }
    if (botUrl) openWebview({ url: botUrl }).catch(() => window.open(botUrl));
  }
  async function disable() {
    setData({ ...(data as Status), status: 'disabled' });
    if (await run(() => api('notify.disable'), 'Đã tắt thông báo')) refresh(); else reload();
  }

  return (
    <Screen title="Thông báo qua Zalo">
      {error && !data && <ErrorBox text={error} onRetry={reload} />}
      <div className="card stack">
        <div className="row"><b className="grow">Trạng thái</b><span className={'badge ' + (active ? 'ok' : 'gray')}>{active ? 'Đang bật' : 'Chưa bật'}</span></div>
        <div className="muted">Bot của {meta?.club_name || 'CLB'} nhắn bạn khi có lời mời mới, khi được chấp nhận, hồ sơ được duyệt, gói sắp hết hạn và sự kiện mới. Gửi “TẮT” cho bot để dừng bất kỳ lúc nào.</div>
      </div>
      {!active && (
        <div className="card stack" style={{ marginTop: 14 }}>
          <div className="small">Mã liên kết của bạn</div>
          <div className="center" style={{ fontSize: 24, fontWeight: 700, letterSpacing: 1, userSelect: 'all' }}>{code || '…'}</div>
          <Btn busy={busy} onClick={oneTap}>Chép mã và mở chat với bot</Btn>
          <div className="small">Dán mã vào khung chat với bot và gửi. Quay lại app, trạng thái tự cập nhật.</div>
        </div>
      )}
      {active && <div style={{ marginTop: 14 }}><Btn kind="ghost" busy={busy} onClick={disable}>Tắt thông báo</Btn></div>}
    </Screen>
  );
}
