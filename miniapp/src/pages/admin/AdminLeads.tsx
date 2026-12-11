import React, { useState } from 'react';
import { useNavigate } from 'zmp-ui';
import { openWebview } from 'zmp-sdk/apis';
import { api } from '../../lib/api';
import { dateVn, GENDER_LABEL } from '../../lib/format';
import { useSession } from '../../lib/session';
import { Btn, Empty, ErrorBox, Loading, Screen, Seg, SelectBox, TextInput, useAction, useLoad } from '../../components/ui';

const ST = [{ key: 'new', label: 'Mới' }, { key: 'contacted', label: 'Đã liên hệ' }, { key: 'won', label: 'Đã nâng' }, { key: 'lost', label: 'Ngừng' }] as const;

export default function AdminLeads() {
  const { label, meta, isAdmin } = useSession();
  const navigate = useNavigate();
  const { busy, run } = useAction();
  const [status, setStatus] = useState<string>('new');
  const { data, loading, error, reload } = useLoad(() => api<any[]>('admin.lead.list', { status }), [status], 'adm_leads:' + status);
  const [note, setNote] = useState<Record<string, string>>({});
  const [pkg, setPkg] = useState<Record<string, string>>({});

  async function update(id: string, patch: any) { if (await run(() => api('admin.lead.update', { lead_id: id, ...patch }), 'Đã cập nhật')) reload(); }
  async function grant(id: string) {
    const r: any = await run(() => api('admin.member.grant', { lead_id: id, package_code: pkg[id] }), 'Đã tạo hội viên');
    if (r) navigate('/admin/member/' + r.member_code);
  }

  return (
    <Screen title="Khách đăng ký">
      <Seg value={status as any} onChange={setStatus as any} options={ST as any} />
      {loading && <Loading />}
      {error && <ErrorBox text={error} onRetry={reload} />}
      {data && !data.length && <Empty text="Không có khách ở mục này." />}
      {data?.map(l => (
        <div className="card" key={l.lead_id}>
          <div className="row"><b>{l.full_name}</b><span className="spacer" /><span className="small">{l.phone}</span></div>
          <div className="small">{GENDER_LABEL[l.gender] || ''} · {label('province', l.province_code)} · {dateVn(l.created_at)} {l.has_photo ? '· có ảnh' : ''}</div>
          {l.package_interest && <div className="small">Quan tâm gói {l.package_interest}</div>}
          {l.need && <div style={{ fontSize: 14, margin: '6px 0' }}>{l.need}</div>}
          {l.note && <div className="small">Ghi chú: {l.note}</div>}
          {l.phone && <div className="contact-row">
            <a className="btn sm secondary" href={'tel:' + l.phone}>Gọi</a>
            <Btn small kind="secondary" onClick={() => { const u = 'https://zalo.me/' + String(l.phone).replace(/\D/g, ''); openWebview({ url: u }).catch(() => window.open(u)); }}>Nhắn Zalo</Btn>
          </div>}
          <div className="row" style={{ marginTop: 8 }}>
            <TextInput value={note[l.lead_id]} onChange={v => setNote(n => ({ ...n, [l.lead_id]: v }))} placeholder="Ghi chú" />
            <Btn small kind="secondary" disabled={!note[l.lead_id]} onClick={() => update(l.lead_id, { note: note[l.lead_id], status: l.status === 'new' ? 'contacted' : l.status })}>Lưu ghi chú</Btn>
          </div>
          {status !== 'won' && (
            <div className="stack" style={{ marginTop: 8, gap: 8 }}>
              {isAdmin && <SelectBox value={pkg[l.lead_id]} onChange={v => setPkg(p => ({ ...p, [l.lead_id]: v }))}
                options={(meta?.packages || []).map(p => ({ code: p.package_code, label: p.name }))} placeholder="Chọn gói hội viên" />}
              <div className="btn-row">
                {isAdmin && <Btn small busy={busy} disabled={!pkg[l.lead_id]} onClick={() => grant(l.lead_id)}>Kích hoạt hội viên</Btn>}
                {status !== 'lost' && <Btn small kind="ghost" onClick={() => update(l.lead_id, { status: 'lost' })}>Ngừng</Btn>}
              </div>
            </div>
          )}
        </div>
      ))}
    </Screen>
  );
}
