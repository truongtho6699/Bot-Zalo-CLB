import React, { useState } from 'react';
import { api } from '../../lib/api';
import { blurFromDataUrl } from '../../lib/image';
import { useSession } from '../../lib/session';
import { Btn, Empty, ErrorBox, Screen, Skeleton, useLoad } from '../../components/ui';

/**
 * Tạo ảnh mờ cho hội viên cũ: ảnh nhập từ dữ liệu CLB chỉ có bản gốc. Màn này tải từng ảnh gốc,
 * tạo bản mờ 90% và mờ nhẹ 30% ngay trên điện thoại rồi gửi lên (Apps Script không tự xử lý ảnh được).
 */
export default function AdminBlur() {
  const { isAdmin } = useSession();
  const { data, loading, error, reload } = useLoad(() => api<{ total: number; items: { photo_id: string; member_code: string }[] }>('admin.photo.blurQueue', { limit: 20 }));
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(0);
  const [fail, setFail] = useState<string[]>([]);
  if (!isAdmin) return <Screen title="Ảnh mờ hội viên cũ"><Empty text="Chỉ admin dùng được chức năng này." /></Screen>;

  const runBatch = async () => {
    if (!data) return;
    setRunning(true); setFail([]);
    for (const it of data.items) {
      try {
        const r = await api<{ data_url: string }>('photo.original', { member_code: it.member_code, position: 1 });
        const b = await blurFromDataUrl(r.data_url);
        await api('admin.photo.setBlur', { photo_id: it.photo_id, blur: b.blur, blur_light: b.blurLight });
        setDone(n => n + 1);
      } catch (e) {
        setFail(f => f.concat('#' + it.member_code));
      }
    }
    setRunning(false);
    reload();
  };

  return (
    <Screen title="Ảnh mờ hội viên cũ">
      <div className="muted" style={{ marginBottom: 12 }}>Ảnh của hội viên nhập từ dữ liệu cũ chưa có bản mờ nên thẻ gợi ý hiện ảnh trống. Bấm nút để app tạo bản mờ, mỗi lượt 20 ảnh. Giữ màn hình mở đến khi xong.</div>
      {loading && !data && <Skeleton kind="list" count={2} />}
      {error && <ErrorBox text={error} onRetry={reload} />}
      {data && (data.total === 0
        ? <Empty text="Tất cả ảnh chính đã có bản mờ." />
        : <div className="card stack">
            <div><b>Còn {data.total} ảnh chưa có bản mờ</b></div>
            {done > 0 && <div className="small">Đã tạo trong phiên này: {done} ảnh</div>}
            {fail.length > 0 && <div className="small" style={{ color: 'var(--danger)' }}>Không tạo được: {fail.join(', ')}. Có thể ảnh gốc lỗi, kiểm tra trên Drive.</div>}
            <Btn busy={running} onClick={runBatch}>{running ? 'Đang tạo…' : 'Tạo bản mờ cho ' + Math.min(20, data.total) + ' ảnh'}</Btn>
          </div>)}
    </Screen>
  );
}
