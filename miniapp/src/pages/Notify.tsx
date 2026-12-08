import React, { useState } from 'react';
import { openWebview } from 'zmp-sdk/apis';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { Btn, ErrorBox, Loading, Screen, useAction, useLoad } from '../components/ui';

/** Bật thông báo qua Zalo Bot: lấy mã, gửi mã vào khung chat bot. */
export default function Notify() {
  const { refresh, meta, account } = useSession();
  const { busy, run, toast } = useAction();
  const { data, loading, error, reload } = useLoad(() => api<{ status: string; linked_at: string }>('notify.status'), [], 'notify:' + account?.member_code);
  const [link, setLink] = useState<{ link_code: string; bot_chat_url: string; expires_in_minutes: number } | null>(null);

  async function getCode() { const r: any = await run(() => api('notify.linkCode')); if (r) setLink(r); }
  async function disable() { if (await run(() => api('notify.disable'), 'Đã tắt thông báo')) { reload(); refresh(); } }
  async function copy() {
    try { await navigator.clipboard.writeText(link!.link_code); toast('Đã chép mã', 'success'); } catch (e) { toast('Hãy giữ ngón tay để chép mã', 'info'); }
  }

  if (loading) return <Screen title="Thông báo"><Loading /></Screen>;
  if (error) return <Screen title="Thông báo"><ErrorBox text={error} onRetry={reload} /></Screen>;
  const active = data?.status === 'active';
  return (
    <Screen title="Thông báo qua Zalo">
      <div className="card stack">
        <div className="row"><b>Trạng thái</b><span className="spacer" /><span className={'badge ' + (active ? 'ok' : 'gray')}>{active ? 'Đang bật' : 'Chưa bật'}</span></div>
        <div className="muted">Bot của {meta?.club_name || 'CLB'} nhắn bạn khi có lời mời mới, khi được chấp nhận, hồ sơ được duyệt, gói sắp hết hạn và sự kiện mới. Gửi “TẮT” cho bot để dừng bất kỳ lúc nào.</div>
      </div>
      {!active && !link && <div style={{ marginTop: 14 }}><Btn busy={busy} onClick={getCode}>Lấy mã liên kết</Btn></div>}
      {link && (
        <div className="card stack" style={{ marginTop: 14 }}>
          <div>1. Chép mã sau (hiệu lực {link.expires_in_minutes} phút):</div>
          <div className="center" style={{ fontSize: 24, fontWeight: 700, letterSpacing: 1, userSelect: 'all' }}>{link.link_code}</div>
          <Btn small kind="secondary" onClick={copy}>Chép mã</Btn>
          <div>2. Mở khung chat với bot và gửi mã này.</div>
          {link.bot_chat_url && <Btn onClick={() => openWebview({ url: link.bot_chat_url }).catch(() => window.open(link.bot_chat_url))}>Mở chat với bot</Btn>}
          <div>3. Quay lại đây và bấm kiểm tra.</div>
          <Btn kind="ghost" onClick={async () => { reload(); await refresh(); setLink(null); }}>Kiểm tra trạng thái</Btn>
        </div>
      )}
      {active && <div style={{ marginTop: 14 }}><Btn kind="ghost" busy={busy} onClick={disable}>Tắt thông báo</Btn></div>}
    </Screen>
  );
}
