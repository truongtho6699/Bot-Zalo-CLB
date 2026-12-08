import React, { useEffect, useState } from 'react';
import { useNavigate } from 'zmp-ui';
import { getAccessToken, getPhoneNumber } from 'zmp-sdk/apis';
import { api } from '../lib/api';
import { pickPhoto } from '../lib/image';
import { STATUS_LABEL } from '../lib/format';
import { useSession } from '../lib/session';
import { Btn, CatalogSelect, WardSelect, Chips, ErrorBox, Field, Loading, Screen, Seg, SelectBox, TextArea, TextInput, useAction, useLoad } from '../components/ui';

type Crit = { level: string; min?: number; max?: number; values?: string[] };
const LEVELS = [
  { code: 'none', label: 'Không quan tâm' }, { code: 'nice', label: 'Có thì tốt' },
  { code: 'important', label: 'Quan trọng' }, { code: 'required', label: 'Bắt buộc' },
];
const RANGE_CRIT = [
  { key: 'age', label: 'Tuổi', unit: 'tuổi' },
  { key: 'height', label: 'Chiều cao', unit: 'cm' },
];
const LIST_CRIT = [
  { key: 'province', label: 'Nơi sống', catalog: 'province' },
  { key: 'marital', label: 'Hôn nhân', catalog: 'marital' },
  { key: 'has_children', label: 'Con cái', catalog: 'has_children' },
  { key: 'job_group', label: 'Nghề nghiệp', catalog: 'job_group' },
  { key: 'religion', label: 'Tôn giáo', catalog: 'religion' },
  { key: 'smoking', label: 'Hút thuốc', catalog: 'smoking' },
  { key: 'drinking', label: 'Rượu bia', catalog: 'drinking' },
  { key: 'relocate', label: 'Sẵn sàng chuyển nơi ở', catalog: 'relocate' },
  { key: 'want_kids', label: 'Mong muốn có con', catalog: 'want_kids' },
  { key: 'traits', label: 'Tính cách', catalog: 'traits' },
  { key: 'zodiac', label: 'Cung hoàng đạo', catalog: 'zodiac' },
  { key: 'chi', label: 'Con giáp', catalog: 'chi' },
];
const MIN_CRIT = [
  { key: 'education', label: 'Học vấn tối thiểu', catalog: 'education_tier' },
  { key: 'income', label: 'Thu nhập tối thiểu', catalog: 'income_tier' },
];

export default function ProfileEdit() {
  const { meta, refresh } = useSession();
  const navigate = useNavigate();
  const { busy, run, toast } = useAction();
  const { data, loading, error, reload } = useLoad(() => api('profile.me'));
  const [tab, setTab] = useState<'info' | 'photos' | 'criteria'>('info');
  const [p, setP] = useState<Record<string, any>>({});
  const [crit, setCrit] = useState<Record<string, Crit>>({});
  const [photos, setPhotos] = useState<any[]>([]);
  const [uploading, setUploading] = useState(0);
  const [moreCrit, setMoreCrit] = useState(false);
  const COMMON = ['age', 'province', 'marital', 'has_children'];
  const showCrit = (k: string) => COMMON.includes(k) || moreCrit;

  useEffect(() => {
    if (!data) return;
    setP(data.profile || { seeking_genders: [], traits: [], photo_visibility: 'blur' });
    setCrit(data.criteria || {});
    setPhotos(data.photos || []);
    const c = data.criteria || {};
    if (Object.keys(c).some(k => !COMMON.includes(k) && c[k] && c[k].level && c[k].level !== 'none')) setMoreCrit(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const set = (k: string) => (v: any) => setP(x => ({ ...x, [k]: v }));
  const cat = (c: string) => meta?.catalogs?.[c] || [];
  const setC = (k: string, patch: Partial<Crit>) => setCrit(c => ({ ...c, [k]: Object.assign({ level: 'nice' }, c[k] || {}, patch) as Crit }));

  async function uploadAt(position: number) {
    const img = await pickPhoto().catch(() => null);
    if (!img) return;
    setUploading(position);
    const r = await run(() => api('photo.upload', { position, original: img.original, blur: img.blur, blur_light: img.blurLight }), 'Đã tải ảnh');
    setUploading(0);
    if (r) setPhotos((r as any).photos);
  }
  async function removeAt(position: number) {
    const r = await run(() => api('photo.delete', { position }));
    if (r) setPhotos((r as any).photos);
  }
  async function fillPhone() {
    try {
      const t = await getPhoneNumber();
      const r: any = await run(() => getAccessToken().then(at => api('auth.phone', { access_token: at, phone_token: t.token })));
      if (r?.phone) set('zalo_phone')(r.phone);
    } catch (e) { toast('Chưa cho phép chia sẻ số điện thoại', 'error'); }
  }
  async function save(submit: boolean) {
    const r = await run(() => api('profile.save', { profile: p, criteria: crit, submit }), submit ? 'Đã gửi hồ sơ cho CLB duyệt' : 'Đã lưu');
    if (r) { await refresh(); if (submit) navigate('/', { replace: true }); else reload(); }
  }

  if (loading) return <Screen title="Hồ sơ của tôi"><Loading /></Screen>;
  if (error) return <Screen title="Hồ sơ của tôi"><ErrorBox text={error} onRetry={reload} /></Screen>;
  const status = data?.profile?.review_status || 'draft';
  const photoAt = (pos: number) => photos.find(x => x.position === pos);

  return (
    <Screen title="Hồ sơ của tôi">
      <div className="row" style={{ marginBottom: 10 }}>
        <span className="muted">Trạng thái</span><span className="spacer" />
        <span className={'badge ' + (status === 'approved' ? 'ok' : status === 'pending' ? 'warn' : status === 'rejected' ? 'danger' : 'gray')}>{STATUS_LABEL[status]}</span>
      </div>
      {status === 'rejected' && data?.profile?.reject_reason && <div className="alert danger">CLB đề nghị sửa: {data.profile.reject_reason}</div>}
      {status === 'approved' && <div className="alert info">Đổi tên hiển thị, ngày sinh, giới tính hoặc ảnh sẽ cần CLB duyệt lại.</div>}
      {(() => {
        const checks: [string, boolean][] = [
          ['Tên hiển thị', !!p.display_name], ['Giới tính', !!p.gender], ['Ngày sinh', !!p.birth_date],
          ['Muốn làm quen', (p.seeking_genders || []).length > 0], ['Tỉnh/thành', !!p.province_code],
          ['Số Zalo', !!p.zalo_phone], ['Ảnh chính', !!photoAt(1)],
        ];
        const done = checks.filter(c => c[1]).length;
        const missing = checks.filter(c => !c[1]).map(c => c[0]);
        if (!missing.length) return null;
        return (
          <div className="card progress-card" style={{ marginBottom: 12 }}>
            <div className="row"><b>Hồ sơ hoàn thiện {Math.round(done / checks.length * 100)}%</b></div>
            <div className="bar"><i style={{ width: (done / checks.length * 100) + '%' }} /></div>
            <div className="small">Còn thiếu: {missing.join(', ')}. Đủ các mục này mới gửi duyệt được.</div>
          </div>
        );
      })()}
      <Seg value={tab} onChange={setTab} options={[{ key: 'info', label: 'Thông tin' }, { key: 'photos', label: 'Ảnh' }, { key: 'criteria', label: 'Tiêu chí' }]} />

      {tab === 'info' && (
        <div>
          <Field label="Tên hiển thị *" hint="Chỉ người đã kết nối mới thấy"><TextInput value={p.display_name} onChange={set('display_name')} /></Field>
          <div className="grid2">
            <Field label="Giới tính *"><SelectBox value={p.gender} onChange={set('gender')} options={[{ code: 'male', label: 'Nam' }, { code: 'female', label: 'Nữ' }]} /></Field>
            <Field label="Ngày sinh *"><TextInput type="date" value={String(p.birth_date || '').slice(0, 10)} onChange={set('birth_date')} /></Field>
          </div>
          <Field label="Muốn làm quen *"><Chips options={[{ code: 'male', label: 'Nam' }, { code: 'female', label: 'Nữ' }]} value={p.seeking_genders || []} onChange={set('seeking_genders')} /></Field>
          <Field label="Tỉnh/thành *"><CatalogSelect catalog="province" value={p.province_code} onChange={v => setP(x => ({ ...x, province_code: v, ward_code: '' }))} /></Field>
          {p.province_code && (
            <Field label="Xã/phường"><WardSelect province={p.province_code} value={p.ward_code} onChange={set('ward_code')} /></Field>
          )}
          <Field label="Số Zalo *" hint="Mở cho người đã kết nối để nhắn tin">
            <TextInput type="tel" inputMode="tel" value={p.zalo_phone} onChange={set('zalo_phone')} placeholder="09xxxxxxxx" />
          </Field>
          <div className="grid2">
            <Field label="Chiều cao (cm)"><TextInput type="number" value={p.height_cm} onChange={set('height_cm')} /></Field>
            <Field label="Hôn nhân"><CatalogSelect catalog="marital" value={p.marital} onChange={set('marital')} /></Field>
          </div>
          <Field label="Con cái"><CatalogSelect catalog="has_children" value={p.has_children} onChange={set('has_children')} /></Field>
          <div className="grid2">
            <Field label="Nhóm nghề"><CatalogSelect catalog="job_group" value={p.job_group} onChange={set('job_group')} /></Field>
            <Field label="Công việc"><TextInput value={p.job_title} onChange={set('job_title')} /></Field>
          </div>
          <div className="grid2">
            <Field label="Học vấn"><CatalogSelect catalog="education_tier" value={String(p.education_tier || '')} onChange={set('education_tier')} /></Field>
            <Field label="Thu nhập/tháng"><CatalogSelect catalog="income_tier" value={String(p.income_tier || '')} onChange={set('income_tier')} /></Field>
          </div>
          <div className="grid2">
            <Field label="Tôn giáo"><CatalogSelect catalog="religion" value={p.religion} onChange={set('religion')} /></Field>
            <Field label="Hút thuốc"><CatalogSelect catalog="smoking" value={p.smoking} onChange={set('smoking')} /></Field>
          </div>
          <div className="grid2">
            <Field label="Rượu bia"><CatalogSelect catalog="drinking" value={p.drinking} onChange={set('drinking')} /></Field>
            <Field label="Chuyển nơi ở"><CatalogSelect catalog="relocate" value={p.relocate} onChange={set('relocate')} /></Field>
          </div>
          <Field label="Mong muốn có con"><CatalogSelect catalog="want_kids" value={p.want_kids} onChange={set('want_kids')} /></Field>
          <Field label="Tính cách (tối đa 5)"><Chips options={cat('traits')} value={p.traits || []} onChange={set('traits')} max={5} /></Field>
          <Field label="Giới thiệu ngắn" hint="Không ghi số điện thoại, link hay tài khoản mạng xã hội"><TextArea value={p.bio} onChange={set('bio')} max={200} /></Field>
        </div>
      )}

      {tab === 'photos' && (
        <div>
          <div className="muted" style={{ marginBottom: 10 }}>Ảnh chính phải thấy rõ mặt. Ảnh gốc chỉ mở cho người đã kết nối, có dấu mã người xem.</div>
          <div className="photo-slots">
            {[1, 2, 3, 4, 5].map(pos => {
              const ph = photoAt(pos);
              const url = ph?.blur_light_url || ph?.blur_url;
              return (
                <div key={pos} className={'slot' + (pos === 1 ? ' main' : '')} style={{ backgroundImage: url ? `url(${url})` : undefined }}
                  onClick={() => uploading ? null : uploadAt(pos)}>
                  {uploading === pos ? 'Đang tải…' : ph ? (pos > 1 ? '' : '') : '+ Thêm ảnh'}
                  {ph && pos > 1 && <button className="btn sm danger" style={{ position: 'absolute', top: 4, right: 4, padding: '2px 8px' }}
                    onClick={e => { e.stopPropagation(); removeAt(pos); }}>Xóa</button>}
                  {ph && pos > 1 && !url && <span className="small">Đã có ảnh</span>}
                </div>
              );
            })}
          </div>
          <div className="h2">Ai được xem ảnh của tôi</div>
          <div className="stack">
            {[
              { k: 'blur', t: 'Mờ 90%', d: 'Người chưa kết nối chỉ thấy dáng ảnh. Khuyên dùng.' },
              { k: 'light', t: 'Mờ nhẹ 30%', d: 'Người chưa kết nối thấy được nét chung.' },
              { k: 'public', t: 'Công khai với hội viên', d: 'Hội viên còn hạn được bấm xem ảnh gốc (có dấu mã người xem).' },
            ].map(o => (
              <label key={o.k} className="card row" style={{ alignItems: 'flex-start' }}>
                <input type="radio" name="pv" checked={(p.photo_visibility || 'blur') === o.k} onChange={() => set('photo_visibility')(o.k)} style={{ marginTop: 3 }} />
                <div><b>{o.t}</b><div className="small">{o.d}</div></div>
              </label>
            ))}
          </div>
        </div>
      )}

      {tab === 'criteria' && (
        <div>
          <div className="muted" style={{ marginBottom: 10 }}>Chọn mức độ quan trọng. “Bắt buộc” sẽ loại hẳn người không đạt, nên dùng ít.</div>
          {RANGE_CRIT.filter(c => showCrit(c.key)).map(c => (
            <div className="card" key={c.key}>
              <div className="row"><b>{c.label}</b><span className="spacer" />
                <select className="input" style={{ width: 172, fontSize: 15 }} value={crit[c.key]?.level || 'none'} onChange={e => setC(c.key, { level: e.target.value })}>
                  {LEVELS.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}</select></div>
              {crit[c.key] && crit[c.key].level !== 'none' && (
                <div className="grid2" style={{ marginTop: 8 }}>
                  <TextInput type="number" placeholder={'Từ (' + c.unit + ')'} value={crit[c.key].min as any} onChange={v => setC(c.key, { min: v === '' ? undefined : Number(v) })} />
                  <TextInput type="number" placeholder={'Đến (' + c.unit + ')'} value={crit[c.key].max as any} onChange={v => setC(c.key, { max: v === '' ? undefined : Number(v) })} />
                </div>
              )}
            </div>
          ))}
          {MIN_CRIT.filter(c => showCrit(c.key)).map(c => (
            <div className="card" key={c.key}>
              <div className="row"><b>{c.label}</b><span className="spacer" />
                <select className="input" style={{ width: 172, fontSize: 15 }} value={crit[c.key]?.level || 'none'} onChange={e => setC(c.key, { level: e.target.value })}>
                  {LEVELS.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}</select></div>
              {crit[c.key] && crit[c.key].level !== 'none' && (
                <div style={{ marginTop: 8 }}><SelectBox options={cat(c.catalog).filter(x => x.code !== 'na')} value={String(crit[c.key].min ?? '')} onChange={v => setC(c.key, { min: v ? Number(v) : undefined })} placeholder="Từ mức" /></div>
              )}
            </div>
          ))}
          {LIST_CRIT.filter(c => showCrit(c.key)).map(c => (
            <div className="card" key={c.key}>
              <div className="row"><b>{c.label}</b><span className="spacer" />
                <select className="input" style={{ width: 172, fontSize: 15 }} value={crit[c.key]?.level || 'none'} onChange={e => setC(c.key, { level: e.target.value })}>
                  {LEVELS.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}</select></div>
              {crit[c.key] && crit[c.key].level !== 'none' && (
                <div style={{ marginTop: 8 }}><Chips options={cat(c.catalog)} value={crit[c.key].values || []} onChange={v => setC(c.key, { values: v })} /></div>
              )}
            </div>
          ))}
          <div style={{ marginTop: 10 }}>
            <Btn small kind="secondary" onClick={() => setMoreCrit(v => !v)}>{moreCrit ? 'Ẩn bớt tiêu chí' : 'Thêm tiêu chí (chiều cao, học vấn, nghề, tính cách…)'}</Btn>
          </div>
        </div>
      )}

      <div className="btn-row sticky-actions">
        <Btn kind="secondary" busy={busy} onClick={() => save(false)}>Lưu</Btn>
        {status !== 'approved' && status !== 'pending' && <Btn busy={busy} onClick={() => save(true)}>Gửi duyệt</Btn>}
      </div>
    </Screen>
  );
}
