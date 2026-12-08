import React, { useState } from 'react';
import { useNavigate } from 'zmp-ui';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { Btn, Field, Screen, TextInput, useAction } from '../components/ui';

export default function Activate() {
  const [code, setCode] = useState('');
  const { busy, run } = useAction();
  const { refresh } = useSession();
  const navigate = useNavigate();
  async function submit() {
    const r = await run(() => api('auth.activate', { code: code.trim().toUpperCase() }), 'Kích hoạt thành công');
    if (r) { await refresh(); navigate('/terms', { replace: true }); }
  }
  return (
    <Screen title="Kích hoạt hội viên">
      <div className="muted" style={{ marginBottom: 14 }}>Nhập mã kích hoạt CLB gửi qua Zalo. Mỗi mã dùng một lần và gắn với tài khoản Zalo bạn đang dùng.</div>
      <Field label="Mã kích hoạt"><TextInput value={code} onChange={v => setCode(v.toUpperCase())} placeholder="6 ký tự, VD 7KQ2M9" maxLength={6} autoCapitalize="characters" /></Field>
      <Btn busy={busy} disabled={code.trim().length < 4} onClick={submit}>Kích hoạt</Btn>
    </Screen>
  );
}
