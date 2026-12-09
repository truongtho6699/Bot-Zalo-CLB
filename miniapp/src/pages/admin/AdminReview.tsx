import React, { useState } from 'react';
import { api } from '../../lib/api';
import { watermark } from '../../lib/image';
import { dayOnly, GENDER_LABEL, PHOTO_MODE } from '../../lib/format';
import { useSession } from '../../lib/session';
import { Btn, Empty, ErrorBox, Field, Loading, Screen, TextArea, useAction, useLoad } from '../../components/ui';

export default function AdminReview() {
  const { label, account, meta } = useSession();
  const { busy, run } = useAction();
  const { data, loading, error, reload } = useLoad(() => api<any[]>('admin.review.list'), [], 'adm_review');
  const [reason, setReason] = useState<Record<string, string>>({});
  const [orig, setOrig] = useState<Record<string, string>>({});

  async function decide(code: string, approve: boolean) {
    if (await run(() => api('admin.review.decide', { member_code: code, approve, reason: reason[code] }), approve ? 'Đã duyệt' : 'Đã gửi yêu cầu sửa')) reload();
  }
  async function showOriginal(code: string) {
    const r: any = await run(() => api('photo.original', { member_code: code, position: 1 }));
    if (r?.data_url) { const wm = await watermark(r.data_url, account?.member_code || 'admin', meta?.club_name); setOrig(o => ({ ...o, [code]: wm })); }
  }

  return (
    <Screen title="Duyệt hồ sơ">
      {loading && !data && <Loading />}
      {error && <ErrorBox text={error} onRetry={reload} />}
      {data && !data.length && <Empty text="Không có hồ sơ chờ duyệt." />}
      {data?.map(p => (
        <div className="card" key={p.member_code}>
          <div className="row"><b>#{p.member_code} · {p.full_name}</b><span className="spacer" /><span className="small">{p.phone}</span></div>
          <div className="small">{p.display_name} · {GENDER_LABEL[p.gender]} · {p.age} tuổi ({dayOnly(p.birth_date)}) · {label('province', p.province_code)}</div>
          <div className="small">{(p.photos || []).length} ảnh, {PHOTO_MODE[p.photo_visibility] || p.photo_visibility} · Zalo: {p.zalo_phone}</div>
          {p.bio && <div style={{ margin: '6px 0', fontSize: 14 }}>{p.bio}</div>}
          {orig[p.member_code]
            ? <img className="viewer-img" src={orig[p.member_code]} />
            : <Btn small kind="ghost" onClick={() => showOriginal(p.member_code)}>Xem ảnh chính</Btn>}
          <Field label="Lý do nếu cần sửa"><TextArea value={reason[p.member_code]} onChange={v => setReason(r => ({ ...r, [p.member_code]: v }))} max={300} /></Field>
          <div className="btn-row">
            <Btn kind="secondary" busy={busy} disabled={!reason[p.member_code]} onClick={() => decide(p.member_code, false)}>Yêu cầu sửa</Btn>
            <Btn busy={busy} onClick={() => decide(p.member_code, true)}>Duyệt</Btn>
          </div>
        </div>
      ))}
    </Screen>
  );
}
