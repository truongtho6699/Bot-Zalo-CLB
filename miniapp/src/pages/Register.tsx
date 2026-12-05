import React, { useState } from 'react';
import { useNavigate } from 'zmp-ui';
import { getAccessToken, getPhoneNumber } from 'zmp-sdk/apis';
import { api } from '../lib/api';
import { pickCompressed } from '../lib/image';
import { money } from '../lib/format';
import { useSession } from '../lib/session';
import { Btn, CatalogSelect, Field, Screen, SelectBox, TextArea, TextInput, useAction } from '../components/ui';

/** Khách đăng ký tham gia: CLB nhận thông tin và liên hệ tư vấn. */
export default function Register() {
  const { meta, account, refresh } = useSession();
  const navigate = useNavigate();
  const { busy, run, toast } = useAction();
  const [f, setF] = useState<Record<string, any>>({ full_name: account?.name || '' });
  const [photo, setPhoto] = useState('');
  const [phoneToken, setPhoneToken] = useState('');
  const [consent, setConsent] = useState(false);
  const set = (k: string) => (v: any) => setF(x => ({ ...x, [k]: v }));

  async function sharePhone() {
    try {
      const r = await getPhoneNumber();
      if (r?.token) { setPhoneToken(r.token); toast('Đã nhận số điện thoại Zalo', 'success'); }
    } catch (e) { toast('Bạn chưa cho phép chia sẻ số điện thoại. Có thể nhập tay.', 'error'); }
  }

  async function submit() {
    if (!f.full_name) return toast('Nhập họ tên', 'error');
    if (!f.phone && !phoneToken) return toast('Cần số điện thoại để CLB liên hệ', 'error');
    if (!consent) return toast('Vui lòng đồng ý để CLB xử lý thông tin đăng ký', 'error');
    const data: any = { ...f, consent: true, photo };
    if (phoneToken) { data.phone_token = phoneToken; data.access_token = await getAccessToken(); }
    const ok = await run(() => api('lead.create', data), 'Đã gửi đăng ký. CLB sẽ liên hệ bạn qua Zalo.');
    if (ok) { await refresh(); navigate('/', { replace: true }); }
  }

  return (
    <Screen title="Đăng ký tham gia">
      <div className="muted" style={{ marginBottom: 12 }}>Để lại thông tin, CLB sẽ liên hệ tư vấn gói hội viên phù hợp.</div>
      <Field label="Họ tên *"><TextInput value={f.full_name} onChange={set('full_name')} /></Field>
      <Field label="Số điện thoại *" hint={phoneToken ? 'Đã nhận số từ Zalo' : 'Bấm “Lấy từ Zalo” hoặc nhập tay'}>
        <div className="row">
          <TextInput type="tel" value={f.phone} onChange={set('phone')} placeholder="09xxxxxxxx" />
          <Btn small kind="secondary" onClick={sharePhone}>Lấy từ Zalo</Btn>
        </div>
      </Field>
      <Field label="Giới tính"><SelectBox value={f.gender} onChange={set('gender')} options={[{ code: 'male', label: 'Nam' }, { code: 'female', label: 'Nữ' }]} /></Field>
      <Field label="Nơi sống"><CatalogSelect catalog="province" value={f.province_code} onChange={set('province_code')} /></Field>
      <Field label="Gói quan tâm">
        <SelectBox value={f.package_interest} onChange={set('package_interest')}
          options={(meta?.packages || []).map(p => ({ code: p.package_code, label: `${p.name} – ${money(p.price)}` }))} placeholder="Chưa chọn" />
      </Field>
      <Field label="Bạn mong muốn tìm người như thế nào?"><TextArea value={f.need} onChange={set('need')} max={500} /></Field>
      <Field label="Ảnh chân dung (không bắt buộc)" hint="Chỉ CLB xem để tư vấn, không hiển thị cho hội viên khác">
        {photo
          ? <div className="row"><img src={photo} style={{ width: 80, borderRadius: 10 }} /><Btn small kind="ghost" onClick={() => setPhoto('')}>Bỏ ảnh</Btn></div>
          : <Btn small kind="secondary" onClick={async () => { const p = await pickCompressed(800).catch(() => null); if (p) setPhoto(p); }}>Chọn ảnh</Btn>}
      </Field>
      <label className="row" style={{ alignItems: 'flex-start', margin: '6px 0 16px', fontSize: 13 }}>
        <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} style={{ marginTop: 3 }} />
        <span>Tôi đồng ý để {meta?.club_name || 'CLB'} lưu và dùng thông tin trên để liên hệ tư vấn. Tôi có thể yêu cầu xóa bất kỳ lúc nào.</span>
      </label>
      <Btn busy={busy} onClick={submit}>Gửi đăng ký</Btn>
    </Screen>
  );
}
