import React, { useState } from 'react';
import { useNavigate } from 'zmp-ui';
import { api, errorText } from '../lib/api';
import { dateVn, INVITE_STATUS, timeLeft } from '../lib/format';
import { useSession } from '../lib/session';
import { Btn, Confirm, Empty, ErrorBox, Screen, Seg, Skeleton, useAction, useLoad } from '../components/ui';
import { Card } from '../components/ProfileCard';

type Inv = { inv_id: string; status: string; message: string; created_at: string; expires_at: string; card: Card };

export default function Invites() {
  const { account, label, refresh } = useSession();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'received' | 'sent'>('received');
  const [pending, setPending] = useState<Inv | null>(null);
  const { busy, run, toast } = useAction();
  const { data, setData, loading, error, reload } = useLoad(() => account?.member_code ? api<{ received: Inv[]; sent: Inv[]; quota: any }>('invite.list') : Promise.resolve(null), [], 'inv:' + account?.member_code);

  /** Trả lời lời mời: bỏ khỏi danh sách ngay. Đồng ý thì chờ máy chủ mở hồ sơ; từ chối chạy ngầm. */
  async function respond(inv: Inv, accept: boolean) {
    setPending(null);
    if (data) setData({ ...data, received: data.received.filter(x => x.inv_id !== inv.inv_id) });
    if (!accept) {
      toast('Đã từ chối lời mời', 'info');
      api('invite.respond', { inv_id: inv.inv_id, accept }).then(() => refresh()).catch(e => { toast(errorText(e), 'error'); reload(); });
      return;
    }
    const r: any = await run(() => api('invite.respond', { inv_id: inv.inv_id, accept }), 'Đã kết nối! Hồ sơ đầy đủ đã mở.');
    if (r) { refresh(); navigate('/connection/' + inv.card.member_code); } else reload();
  }
  const q = account?.quota;

  if (!account?.member_code) return <Screen title="Lời mời" back={false} nav><Empty text="Chỉ hội viên mới nhận lời mời." /></Screen>;
  const list = data ? data[tab] : [];
  return (
    <Screen title="Lời mời" back={false} nav>
      <Seg value={tab} onChange={setTab} options={[
        { key: 'received', label: `Nhận được${data ? ` (${data.received.filter(i => i.status === 'pending').length})` : ''}` },
        { key: 'sent', label: 'Đã gửi' },
      ]} />
      {loading && !data && <Skeleton />}
      {error && <ErrorBox text={error} onRetry={reload} />}
      {data && !list.length && <Empty text={tab === 'received' ? 'Chưa có lời mời nào. Hoàn thiện hồ sơ và ảnh để được chú ý hơn.' : 'Bạn chưa gửi lời mời nào.'}
        action={tab === 'received' ? 'Sửa hồ sơ' : 'Xem gợi ý'} onAction={() => navigate(tab === 'received' ? '/profile/edit' : '/')} />}
      {list.map(inv => (
        <div className="card" key={inv.inv_id}>
          <div className="row" style={{ alignItems: 'flex-start' }}>
            <div className="avatar" style={{ backgroundImage: inv.card.photo_url ? `url(${inv.card.photo_url})` : undefined }} />
            <div style={{ flex: 1 }}>
              <div className="row"><b>#{inv.card.member_code} · {inv.card.age} tuổi</b><span className="spacer" />
                <span className={'badge ' + (inv.status === 'accepted' ? 'ok' : inv.status === 'pending' ? 'warn' : 'gray')}>{INVITE_STATUS[inv.status] || inv.status}</span></div>
              <div className="small">{inv.card.ward_label || label('province', inv.card.province_code)} · {dateVn(inv.created_at)}</div>
              {inv.message && <div style={{ marginTop: 6, fontSize: 14, whiteSpace: 'pre-wrap' }}>“{inv.message}”</div>}
              {inv.status === 'pending' && <div className="small" style={{ marginTop: 4 }}>Hạn trả lời: {timeLeft(inv.expires_at)}</div>}
            </div>
          </div>
          {tab === 'received' && inv.status === 'pending' && (
            <div className="btn-row" style={{ marginTop: 10 }}>
              <Btn kind="ghost" busy={busy} onClick={() => respond(inv, false)}>Từ chối</Btn>
              <Btn busy={busy} onClick={() => setPending(inv)}>Đồng ý kết nối</Btn>
            </div>
          )}
        </div>
      ))}
      <Confirm open={!!pending} title="Đồng ý kết nối?" okText="Đồng ý, dùng 1 lượt" busy={busy}
        onClose={() => setPending(null)} onOk={() => pending && respond(pending, true)}>
        {q ? <p style={{ margin: 0 }}>Bạn còn <b>{q.connections_left}/{q.connections_max}</b> lượt kết nối của gói. Đồng ý sẽ dùng <b>1 lượt</b>, sau đó còn {Math.max(0, q.connections_left - 1)}.</p> : null}
        <p style={{ margin: '8px 0 0' }}>Hai bạn sẽ thấy hồ sơ đầy đủ, ảnh rõ và số Zalo của nhau. Lượt đã dùng không hoàn lại.</p>
      </Confirm>
    </Screen>
  );
}
