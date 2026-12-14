import React, { useState } from 'react';
import { useNavigate } from 'zmp-ui';
import { getAccessToken, getPhoneNumber } from 'zmp-sdk/apis';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { Btn, Field, Screen, TextInput, useAction } from '../components/ui';

export default function Activate() {
  const [code, setCode] = useState('');
  const { busy, run, toast } = useAction();
  const { refresh } = useSession();
  const navigate = useNavigate();
  async function done(r: any) { if (r) { await refresh(); navigate('/terms', { replace: true }); } }
  async function submit() {
    done(await run(() => api('auth.activate', { code: code.trim().toUpperCase() }), 'Kích hoạt thành công'));
  }
  /** Zalo xác minh số điện thoại; CLB đã lưu sẵn số này trong hồ sơ hội viên thì kích hoạt ngay, không cần mã. */
  async function byPhone() {
    let token = '';
    try { token = (await getPhoneNumber())?.token || ''; } catch (e) { /* người dùng không cho phép */ }
    if (!token) return toast('Bạn chưa cho phép chia sẻ số điện thoại. Có thể dùng mã kích hoạt.', 'error');
    done(await run(() => getAccessToken().then(at => api('auth.activatePhone', { access_token: at, phone_token: token })), 'Kích hoạt thành công'));
  }
  return (
    <Screen title="Kích hoạt hội viên">
      <div className="muted" style={{ marginBottom: 14 }}>Nếu CLB đã lưu số điện thoại Zalo của bạn, bấm nút dưới để kích hoạt ngay. Zalo sẽ hỏi bạn có đồng ý chia sẻ số điện thoại không.</div>
      <Btn busy={busy} onClick={byPhone}>Kích hoạt bằng số điện thoại Zalo</Btn>
      <div className="muted" style={{ margin: '22px 0 10px' }}>Hoặc nhập mã kích hoạt CLB gửi qua Zalo. Mỗi mã dùng một lần và gắn với tài khoản Zalo bạn đang dùng.</div>
      <Field label="Mã kích hoạt"><TextInput value={code} onChange={v => setCode(v.toUpperCase())} placeholder="6 ký tự, VD 7KQ2M9" maxLength={6} autoCapitalize="characters" /></Field>
      <Btn kind="secondary" busy={busy} disabled={code.trim().length < 4} onClick={submit}>Kích hoạt bằng mã</Btn>
    </Screen>
  );
}
