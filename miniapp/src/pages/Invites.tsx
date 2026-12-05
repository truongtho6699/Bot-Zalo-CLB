import React, { useState } from 'react';
import { useNavigate } from 'zmp-ui';
import { api } from '../lib/api';
import { dateVn, INVITE_STATUS } from '../lib/format';
import { useSession } from '../lib/session';
import { Btn, Empty, ErrorBox, Loading, Screen, Seg, useAction, useLoad } from '../components/ui';
import { Card } from '../components/ProfileCard';

type Inv = { inv_id: string; status: string; message: string; created_at: string; expires_at: string; card: Card };

export default function Invites() {
  const { account, label, refresh } = useSession();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'received' | 'sent'>('received');
  const { busy, run } = useAction();
  const { data, loading, error, reload } = useLoad(() => account?.member_code ? api<{ received: Inv[]; sent: Inv[]; quota: any }>('invite.list') : Promise.resolve(null));

  async function respond(inv: Inv, accept: boolean) {
    const r: any = await run(() => api('invite.respond', { inv_id: inv.inv_id, accept }), accept ? 'Đã kết nối! Hồ sơ đầy đủ đã mở.' : 'Đã từ chối lời mời');
    if (r) { reload(); refresh(); if (accept) navigate('/connection/' + inv.card.member_code); }
  }

  if (!account?.member_code) return <Screen title="Lời mời" back={false} nav><Empty text="Chỉ hội viên mới nhận lời mời." /></Screen>;
  const list = data ? data[tab] : [];
  return (
    <Screen title="Lời mời" back={false} nav>
      <Seg value={tab} onChange={setTab} options={[
        { key: 'received', label: `Nhận được${data ? ` (${data.received.filter(i => i.status === 'pending').length})` : ''}` },
        { key: 'sent', label: 'Đã gửi' },
      ]} />
      {loading && <Loading />}
      {error && <ErrorBox text={error} onRetry={reload} />}
      {data && !list.length && <Empty text={tab === 'received' ? 'Chưa có lời mời nào.' : 'Bạn chưa gửi lời mời nào.'} />}
      {list.map(inv => (
        <div className="card" key={inv.inv_id}>
          <div className="row" style={{ alignItems: 'flex-start' }}>
            <div className="avatar" style={{ backgroundImage: inv.card.photo_url ? `url(${inv.card.photo_url})` : undefined }} />
            <div style={{ flex: 1 }}>
              <div className="row"><b>#{inv.card.member_code} · {inv.card.age} tuổi</b><span className="spacer" />
                <span className={'badge ' + (inv.status === 'accepted' ? 'ok' : inv.status === 'pending' ? 'warn' : 'gray')}>{INVITE_STATUS[inv.status] || inv.status}</span></div>
              <div className="small">{label('province', inv.card.province_code)} · {dateVn(inv.created_at)}</div>
              {inv.message && <div style={{ marginTop: 6, fontSize: 14, whiteSpace: 'pre-wrap' }}>“{inv.message}”</div>}
              {inv.status === 'pending' && <div className="small" style={{ marginTop: 4 }}>Hết hạn {dateVn(inv.expires_at)}</div>}
            </div>
          </div>
          {tab === 'received' && inv.status === 'pending' && (
            <div className="btn-row" style={{ marginTop: 10 }}>
              <Btn kind="secondary" busy={busy} onClick={() => respond(inv, false)}>Từ chối</Btn>
              <Btn busy={busy} onClick={() => respond(inv, true)}>Đồng ý kết nối</Btn>
            </div>
          )}
        </div>
      ))}
    </Screen>
  );
}
