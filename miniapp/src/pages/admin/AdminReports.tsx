import React, { useState } from 'react';
import { useNavigate } from 'zmp-ui';
import { api } from '../../lib/api';
import { dateVn } from '../../lib/format';
import { useSession } from '../../lib/session';
import { Btn, Empty, ErrorBox, Loading, Screen, TextInput, useAction, useLoad } from '../../components/ui';

export default function AdminReports() {
  const { label } = useSession();
  const navigate = useNavigate();
  const { busy, run } = useAction();
  const { data, loading, error, reload } = useLoad(() => api<any[]>('admin.report.list'), [], 'adm_reports');
  const [note, setNote] = useState<Record<string, string>>({});
  async function resolve(id: string, action: 'lock' | 'dismiss') {
    if (await run(() => api('admin.report.resolve', { report_id: id, action, note: note[id] }), action === 'lock' ? 'Đã khóa tài khoản bị báo cáo' : 'Đã bỏ qua')) reload();
  }
  return (
    <Screen title="Báo cáo vi phạm">
      {loading && <Loading />}
      {error && <ErrorBox text={error} onRetry={reload} />}
      {data && !data.length && <Empty text="Không có báo cáo cần xử lý." />}
      {data?.map(r => (
        <div className="card" key={r.report_id}>
          <div className="row"><b>#{r.reporter_code} báo cáo #{r.target_code}</b><span className="spacer" /><span className="small">{dateVn(r.created_at)}</span></div>
          <div className="small">Lý do: {label('report_reason', r.reason) || r.reason}</div>
          {r.detail && <div style={{ fontSize: 14, margin: '6px 0' }}>{r.detail}</div>}
          <TextInput value={note[r.report_id]} onChange={v => setNote(n => ({ ...n, [r.report_id]: v }))} placeholder="Ghi chú xử lý" />
          <div className="btn-row" style={{ marginTop: 8 }}>
            <Btn small kind="ghost" onClick={() => navigate('/admin/member/' + r.target_code)}>Xem hồ sơ</Btn>
            <Btn small kind="secondary" busy={busy} onClick={() => resolve(r.report_id, 'dismiss')}>Bỏ qua</Btn>
            <Btn small kind="danger" busy={busy} onClick={() => resolve(r.report_id, 'lock')}>Khóa</Btn>
          </div>
        </div>
      ))}
    </Screen>
  );
}
