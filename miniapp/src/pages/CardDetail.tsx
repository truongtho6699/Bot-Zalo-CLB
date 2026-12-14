import React, { useState } from 'react';
import { useNavigate } from 'zmp-ui';
import { useLocation, useParams } from 'react-router-dom';
import { api, errorText } from '../lib/api';
import { watermark } from '../lib/image';
import { GENDER_LABEL, messageViolation } from '../lib/format';
import { useSession } from '../lib/session';
import { Btn, Field, Screen, TextArea, useAction, writeCache } from '../components/ui';
import { Card } from '../components/ProfileCard';

/** Xem thẻ gợi ý, gửi lời mời kèm lời nhắn, chặn hoặc báo cáo. */
export default function CardDetail() {
  const { code = '' } = useParams();
  const card = (useLocation().state as any)?.card as Card | undefined;
  const { label, account, meta, refresh } = useSession();
  const navigate = useNavigate();
  const { busy, run, toast } = useAction();
  const [msg, setMsg] = useState('');
  const [original, setOriginal] = useState('');
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState('');

  /** Gửi lời mời: kiểm tra trên máy trước, rồi báo "đã gửi" và quay lại ngay; máy chủ xử lý ngầm, lỗi thì báo lại. */
  function send() {
    const q = account?.quota;
    if (q && q.invites_left <= 0) return toast('Bạn đã dùng hết ' + q.invites_per_day + ' lời mời hôm nay', 'error');
    if (q && q.connections_left <= 0) return toast('Bạn đã dùng hết lượt kết nối của gói', 'error');
    const bad = messageViolation(msg);
    if (bad) return toast('Lời nhắn không được chứa ' + bad + '. Vui lòng sửa lại.', 'error');
    // Bỏ thẻ khỏi danh sách gợi ý đã lưu để quay lại không thấy nữa
    ['suggest', 'search'].forEach(m => {
      try {
        const key = 'match:' + m + ':' + account?.member_code;
        const c = JSON.parse(localStorage.getItem('gkn_c_' + key) || 'null');
        if (c && c.items) { c.items = c.items.filter((x: any) => String(x.member_code) !== String(code)); writeCache(key, c); }
      } catch (e) { /* bỏ qua */ }
    });
    toast('Đã gửi lời mời tới #' + code, 'success');
    navigate(-1);
    api('invite.send', { to: code, message: msg })
      .then(() => refresh())
      .catch(e => toast('Chưa gửi được lời mời tới #' + code + ': ' + errorText(e), 'error'));
  }
  async function viewOriginal() {
    const r: any = await run(() => api('photo.original', { member_code: code, position: 1 }));
    if (r?.data_url) setOriginal(await watermark(r.data_url, account?.member_code || '', meta?.club_name));
  }
  async function block() {
    const r = await run(() => api('block.add', { member_code: code }), 'Đã chặn, hai bạn sẽ không thấy nhau nữa');
    if (r) navigate(-1);
  }
  async function report() {
    if (!reason) return toast('Chọn lý do', 'error');
    const r = await run(() => api('report.create', { member_code: code, reason }), 'Đã gửi báo cáo cho CLB');
    if (r) setReporting(false);
  }

  return (
    <Screen title={'Hồ sơ #' + code}>
      {card && (
        <>
          {original
            ? <img className="viewer-img" src={original} onContextMenu={e => e.preventDefault()} />
            : <div className="pcard"><div className="ph" style={{ backgroundImage: card.photo_url ? `url(${card.photo_url})` : undefined }} /></div>}
          {card.photo_mode === 'public' && !original && <div style={{ marginTop: 8 }}><Btn small kind="ghost" onClick={viewOriginal}>Xem ảnh rõ</Btn></div>}
          <div className="card" style={{ marginTop: 12 }}>
            <div className="kv">
              <span>Tuổi</span><span>{card.age} ({card.birth_year})</span>
              <span>Giới tính</span><span>{GENDER_LABEL[card.gender]}</span>
              <span>Nơi sống</span><span>{label('province', card.province_code)} {card.ward_code ? '· ' + (card.ward_label || label('ward', card.ward_code)) : ''}</span>
              {card.job_group && <><span>Nghề nghiệp</span><span>{label('job_group', card.job_group)}</span></>}
            </div>
            {card.bio && <div style={{ marginTop: 10, whiteSpace: 'pre-wrap' }}>{card.bio}</div>}
          </div>
        </>
      )}
      <div className="h2">Gửi lời mời làm quen</div>
      <Field label="Lời nhắn" hint="Không ghi số điện thoại, link, tài khoản mạng xã hội. Tối đa 300 ký tự.">
        <TextArea value={msg} onChange={setMsg} max={300} placeholder="Chào bạn, mình rất muốn làm quen…" />
      </Field>
      <div className="small" style={{ marginBottom: 10 }}>Hôm nay bạn còn {account?.quota?.invites_left ?? '?'} lời mời. Lời mời hết hạn sau 5 ngày nếu chưa trả lời.</div>
      <Btn busy={busy} onClick={send}>Gửi lời mời</Btn>
      <div className="btn-row" style={{ marginTop: 18 }}>
        <Btn kind="ghost" onClick={block}>Chặn</Btn>
        <Btn kind="ghost" onClick={() => setReporting(v => !v)}>Báo cáo</Btn>
      </div>
      {reporting && (
        <div className="card" style={{ marginTop: 10 }}>
          <Field label="Lý do">
            <select className="input" value={reason} onChange={e => setReason(e.target.value)}>
              <option value="">Chọn</option>
              {(meta?.catalogs?.report_reason || []).map(o => <option key={o.code} value={o.code}>{o.label}</option>)}
            </select>
          </Field>
          <Btn kind="danger" busy={busy} onClick={report}>Gửi báo cáo</Btn>
        </div>
      )}
    </Screen>
  );
}
