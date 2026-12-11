import React, { useState } from 'react';
import { Icon, useNavigate } from 'zmp-ui';
import { openWebview } from 'zmp-sdk/apis';
import { useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { watermark } from '../lib/image';
import { GENDER_LABEL } from '../lib/format';
import { useSession } from '../lib/session';
import { Btn, Confirm, ErrorBox, Loading, Screen, useAction, useLoad } from '../components/ui';

/** Hồ sơ đầy đủ của người đã kết nối: ảnh gốc có watermark, link Zalo. */
export default function ConnectionProfile() {
  const { code = '' } = useParams();
  const { label, account, meta } = useSession();
  const navigate = useNavigate();
  const { busy, run } = useAction();
  const { data, loading, error, reload } = useLoad(() => api<any>('conn.profile', { member_code: code }), [code], 'connp:' + code);
  const [imgs, setImgs] = useState<Record<number, string>>({});
  const [ask, setAsk] = useState(false);

  async function showPhoto(position: number) {
    const r: any = await run(() => api('photo.original', { member_code: code, position }));
    if (r?.data_url) {
      const wm = await watermark(r.data_url, account?.member_code || r.viewer || '', meta?.club_name);
      setImgs(x => ({ ...x, [position]: wm }));
    }
  }
  async function cancel() {
    setAsk(false);
    const r = await run(() => api('conn.cancel', { member_code: code }), 'Đã kết thúc kết nối');
    if (r) navigate(-1);
  }

  if (loading && !data) return <Screen title={'#' + code}><Loading /></Screen>;
  if (error || !data) return <Screen title={'#' + code}><ErrorBox text={error || 'Không tải được'} onRetry={reload} /></Screen>;
  const p = data;
  return (
    <Screen title={p.display_name || '#' + code}>
      {Object.keys(imgs).length > 0 && <div className="stack" style={{ marginBottom: 10 }}>
        {Object.entries(imgs).map(([pos, src]) => <img key={pos} className="viewer-img" src={src} onContextMenu={e => e.preventDefault()} />)}
      </div>}
      <div className="thumbs">
        {(p.photos || []).filter((ph: any) => !imgs[ph.position]).map((ph: any) => (
          <button key={ph.position} className={'thumb' + (ph.blur_url ? '' : ' empty')} style={{ border: 0, backgroundImage: ph.blur_url ? `url(${ph.blur_url})` : undefined }} onClick={() => showPhoto(ph.position)}>
            {!ph.blur_url && <Icon icon="zi-photo" />}
            <span>Chạm để xem ảnh {ph.position}</span>
          </button>
        ))}
      </div>
      <div className="small" style={{ margin: '6px 0 12px' }}>Ảnh có dấu mã của bạn. Vui lòng không chụp màn hình hay chia sẻ.</div>
      <div className="card">
        <div className="kv">
          <span>Tên</span><span>{p.display_name}</span>
          <span>Tuổi</span><span>{p.age} · {GENDER_LABEL[p.gender]}</span>
          <span>Nơi sống</span><span>{label('province', p.province_code)} {p.ward_label ? '· ' + p.ward_label : ''}</span>
          {p.height_cm && <><span>Chiều cao</span><span>{p.height_cm} cm</span></>}
          {p.marital && <><span>Hôn nhân</span><span>{label('marital', p.marital)}</span></>}
          {p.has_children && <><span>Con cái</span><span>{label('has_children', p.has_children)}</span></>}
          {(p.job_group || p.job_title) && <><span>Công việc</span><span>{[label('job_group', p.job_group), p.job_title].filter(Boolean).join(' · ')}</span></>}
          {p.education_tier && <><span>Học vấn</span><span>{label('education_tier', String(p.education_tier))}</span></>}
          {p.income_tier && <><span>Thu nhập</span><span>{label('income_tier', String(p.income_tier))}</span></>}
          {p.religion && <><span>Tôn giáo</span><span>{label('religion', p.religion)}</span></>}
          {p.smoking && <><span>Hút thuốc</span><span>{label('smoking', p.smoking)}</span></>}
          {p.drinking && <><span>Rượu bia</span><span>{label('drinking', p.drinking)}</span></>}
          {p.relocate && <><span>Chuyển nơi ở</span><span>{label('relocate', p.relocate)}</span></>}
          {p.want_kids && <><span>Con cái sau này</span><span>{label('want_kids', p.want_kids)}</span></>}
          {(p.zodiac || p.chi) && <><span>Cung · tuổi</span><span>{[label('zodiac', p.zodiac), label('chi', p.chi)].filter(Boolean).join(' · ')}</span></>}
        </div>
        {(p.traits || []).length > 0 && <div className="chips" style={{ marginTop: 10 }}>{p.traits.map((t: string) => <span key={t} className="chip">{label('traits', t)}</span>)}</div>}
        {p.bio && <div style={{ marginTop: 10, whiteSpace: 'pre-wrap' }}>{p.bio}</div>}
      </div>
      <div className="stack" style={{ marginTop: 14 }}>
        {p.zalo_link && <Btn onClick={() => openWebview({ url: p.zalo_link }).catch(() => window.open(p.zalo_link))}>Nhắn tin qua Zalo</Btn>}
        <Btn kind="ghost" busy={busy} onClick={() => setAsk(true)}>Kết thúc kết nối</Btn>
      </div>
      <Confirm open={ask} title="Kết thúc kết nối?" okText="Kết thúc" danger busy={busy} onClose={() => setAsk(false)} onOk={cancel}>
        Hai bạn sẽ không còn xem được hồ sơ đầy đủ của nhau. Lượt kết nối đã dùng không được hoàn lại.
      </Confirm>
    </Screen>
  );
}
