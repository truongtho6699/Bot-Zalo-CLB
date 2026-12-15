/**
 * Xử lý ảnh trên máy người dùng: nén, tạo bản mờ, phủ watermark.
 * Làm mờ bằng thu nhỏ rồi phóng to (chạy được trên mọi WebView, không cần ctx.filter).
 */
import { chooseImage } from 'zmp-sdk/apis';

export type PickedImage = { original: string; blur: string; blurLight: string; preview: string };

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không đọc được ảnh'));
    img.src = src;
  });
}

function canvasOf(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/** Thu về cạnh dài tối đa maxSide, JPEG chất lượng q. Trả dataURL. */
export function compress(img: HTMLImageElement, maxSide = 1080, q = 0.82): string {
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const c = canvasOf(img.naturalWidth * scale, img.naturalHeight * scale);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', q);
}

/**
 * Bản mờ: strength 0.9 (mờ 90%) hoặc 0.3 (mờ nhẹ 30%).
 * Thu nhỏ còn ~ (1 - strength) độ phân giải tương đối rồi phóng lại, lặp 2 lần cho mịn.
 */
export function blurred(img: HTMLImageElement, strength: number, outSide = 480): string {
  const ratio = img.naturalWidth / img.naturalHeight;
  const outW = ratio >= 1 ? outSide : outSide * ratio;
  const outH = ratio >= 1 ? outSide / ratio : outSide;
  const smallSide = strength >= 0.8 ? 10 : 48; // 90% → còn ~10px, 30% → ~48px
  const sw = ratio >= 1 ? smallSide : smallSide * ratio;
  const sh = ratio >= 1 ? smallSide / ratio : smallSide;
  const small = canvasOf(sw, sh);
  const sctx = small.getContext('2d')!;
  sctx.imageSmoothingEnabled = true;
  sctx.drawImage(img, 0, 0, small.width, small.height);
  const mid = canvasOf(sw * 4, sh * 4);
  const mctx = mid.getContext('2d')!;
  mctx.imageSmoothingEnabled = true;
  mctx.imageSmoothingQuality = 'high';
  mctx.drawImage(small, 0, 0, mid.width, mid.height);
  const out = canvasOf(outW, outH);
  const octx = out.getContext('2d')!;
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(mid, 0, 0, out.width, out.height);
  return out.toDataURL('image/jpeg', 0.7);
}

/** Mở album/camera Zalo, trả ảnh gốc đã nén và 2 bản mờ. */
export async function pickPhoto(): Promise<PickedImage | null> {
  const res = await chooseImage({ count: 1, sourceType: ['album', 'camera'], cameraType: 'front' });
  const path = res?.filePaths?.[0] || (res as any)?.tempFiles?.[0]?.path;
  if (!path) return null;
  const img = await loadImage(path);
  return { original: compress(img), blur: blurred(img, 0.9), blurLight: blurred(img, 0.3), preview: path };
}

/** Tạo 2 bản mờ từ ảnh gốc dạng dataURL (ảnh hội viên cũ đã có trên Drive). */
export async function blurFromDataUrl(dataUrl: string): Promise<{ blur: string; blurLight: string }> {
  const img = await loadImage(dataUrl);
  return { blur: blurred(img, 0.9), blurLight: blurred(img, 0.3) };
}

/** Chỉ nén (ảnh sự kiện, ảnh khách đăng ký). */
export async function pickCompressed(maxSide = 1080): Promise<string | null> {
  const res = await chooseImage({ count: 1, sourceType: ['album', 'camera'] });
  const path = res?.filePaths?.[0];
  if (!path) return null;
  return compress(await loadImage(path), maxSide);
}

/** Phủ watermark lặp chéo lên ảnh gốc: tên CLB, mã người xem, ngày giờ. */
export async function watermark(dataUrl: string, viewerCode: string, clubName = 'Góc Kết Nối Yêu Thương'): Promise<string> {
  const img = await loadImage(dataUrl);
  const c = canvasOf(img.naturalWidth, img.naturalHeight);
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  const now = new Date();
  const stamp = `${clubName} • #${viewerCode} • ${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;
  const size = Math.max(14, Math.round(c.width / 28));
  ctx.font = `600 ${size}px sans-serif`;
  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1;
  ctx.save();
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate(-Math.PI / 6);
  const step = size * 5;
  const span = Math.hypot(c.width, c.height);
  for (let y = -span; y < span; y += step) {
    for (let x = -span; x < span; x += ctx.measureText(stamp).width + size * 3) {
      ctx.fillText(stamp, x, y);
      ctx.strokeText(stamp, x, y);
    }
  }
  ctx.restore();
  return c.toDataURL('image/jpeg', 0.85);
}
