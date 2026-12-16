import React from 'react';
import { useNavigate } from 'zmp-ui';
import { api } from '../lib/api';
import { dayOnly } from '../lib/format';
import { useSession } from '../lib/session';
import { Empty, ErrorBox, QuotaBar, Screen, Skeleton, useLoad } from '../components/ui';
import { Card } from '../components/ProfileCard';

type Conn = { conn_id: string; status: string; created_at: string; member_code: string; display_name: string; card: Card | null };

export default function Connections() {
  const { account, label } = useSession();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useLoad(() => account?.member_code ? api<{ items: Conn[]; quota: any }>('conn.list') : Promise.resolve(null), [], 'conn:' + account?.member_code);
  if (!account?.member_code) return <Screen title="Kết nối" back={false} nav><Empty text="Chỉ hội viên mới có kết nối." /></Screen>;
  const items: Conn[] = Array.isArray(data?.items) ? data!.items : [];
  const q = data?.quota;
  return (
    <Screen title="Kết nối của tôi" back={false} nav>
      {q && (
        <div className="card" style={{ marginBottom: 12 }}>
          <div className="row"><b>Còn {q.connections_left} lượt kết nối</b><span className="spacer" /><span className="small">đã dùng {q.connections_used}/{q.connections_max}</span></div>
          <div style={{ marginTop: 8 }}><QuotaBar used={q.connections_used} max={q.connections_max} /></div>
        </div>
      )}
      {loading && !data && <Skeleton />}
      {error && <ErrorBox text={error} onRetry={reload} />}
      {data && !items.length && <Empty text="Chưa có kết nối. Gửi lời mời từ trang Gợi ý nhé." action="Xem gợi ý" onAction={() => navigate('/')} />}
      {items.length > 0 && <div className="card">
        {items.map(c => (
          <div key={c.conn_id} className="list-item" onClick={() => c.status === 'active' && navigate('/connection/' + c.member_code)}>
            <div className="avatar" style={{ backgroundImage: c.card?.photo_url ? `url(${c.card.photo_url})` : undefined }} />
            <div style={{ flex: 1 }}>
              <b>{c.display_name || '#' + c.member_code}</b>
              <div className="small">#{c.member_code} · {c.card?.age} tuổi · {c.card?.ward_label || label('province', c.card?.province_code || '')}</div>
              <div className="small">Kết nối {dayOnly(c.created_at)}</div>
            </div>
            <span className={'badge ' + (c.status === 'active' ? 'ok' : 'gray')}>{c.status === 'active' ? 'Đang kết nối' : 'Đã kết thúc'}</span>
          </div>
        ))}
      </div>}
    </Screen>
  );
}
