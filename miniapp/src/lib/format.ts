export function dateVn(iso?: string) {
  if (!iso) return '';
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
  if (!m) return String(iso);
  return (m[4] ? `${m[4]}:${m[5]} ` : '') + `${m[3]}/${m[2]}/${m[1]}`;
}
export function dayOnly(iso?: string) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}
export function daysLeft(iso?: string) {
  if (!iso) return null;
  const t = new Date(String(iso).slice(0, 10) + 'T23:59:59+07:00').getTime();
  return Math.ceil((t - Date.now()) / 864e5);
}
export const ROLE_LABEL: Record<string, string> = { guest: 'Khách', member: 'Hội viên', ctv: 'Cộng tác viên', admin: 'Quản trị', owner: 'Chủ CLB' };
export const ACCOUNT_STATUS: Record<string, string> = { active: 'Đang hoạt động', locked: 'Đã khóa', deleted: 'Đã xóa' };
export const PHOTO_MODE: Record<string, string> = { blur: 'Làm mờ 90%', light: 'Mờ nhẹ 30%', public: 'Công khai' };
/** "còn 3 ngày", "còn 5 giờ", "sắp hết hạn" */
export function timeLeft(iso?: string) {
  if (!iso) return '';
  const ms = new Date(iso.length <= 19 ? iso + '+07:00' : iso).getTime() - Date.now();
  if (isNaN(ms)) return '';
  if (ms <= 0) return 'đã hết hạn';
  const h = Math.floor(ms / 36e5);
  if (h >= 24) return 'còn ' + Math.floor(h / 24) + ' ngày';
  return h >= 1 ? 'còn ' + h + ' giờ' : 'sắp hết hạn';
}
export const GENDER_LABEL: Record<string, string> = { male: 'Nam', female: 'Nữ' };
export const STATUS_LABEL: Record<string, string> = {
  draft: 'Bản nháp', pending: 'Chờ duyệt', approved: 'Đã duyệt', rejected: 'Cần sửa', none: 'Chưa có hồ sơ',
};
export const INVITE_STATUS: Record<string, string> = {
  pending: 'Đang chờ', accepted: 'Đã kết nối', declined: 'Đã từ chối', expired: 'Hết hạn', cancelled: 'Đã hủy',
};
export function money(n: number | string) {
  const v = Number(n) || 0;
  return v ? v.toLocaleString('vi-VN') + 'đ' : 'Liên hệ';
}

const WEEKDAY = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
function parts(iso?: string) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return { y: m[1], mo: m[2], d: m[3], hm: m[4] ? `${m[4]}:${m[5]}` : '', wd: WEEKDAY[d.getDay()] };
}
/** "Thứ Bảy 20/12 · 19:00–21:30"; thêm năm nếu khác năm nay; khác ngày thì ghi đủ hai đầu. */
export function eventWhen(start?: string, end?: string) {
  const a = parts(start); if (!a) return '';
  const b = parts(end);
  const year = a.y !== String(new Date().getFullYear()) ? '/' + a.y : '';
  const day = `${a.wd} ${a.d}/${a.mo}${year}`;
  if (b && b.y === a.y && b.mo === a.mo && b.d === a.d) return `${day} · ${a.hm}–${b.hm}`;
  if (b) return `${day} ${a.hm} → ${b.wd} ${b.d}/${b.mo} ${b.hm}`;
  return a.hm ? `${day} · ${a.hm}` : day;
}
export function seatsText(capacity: number, seatsLeft: number | null) {
  if (!capacity) return 'Không giới hạn chỗ';
  if (!seatsLeft) return 'Đã đủ chỗ';
  return `Còn ${seatsLeft} chỗ (tối đa ${capacity})`;
}
export function mapsUrl(place: string) {
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(place);
}

const stripVn = (s: string) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase();
/** Kiểm tra lời nhắn trên máy (giống máy chủ) để báo lỗi ngay, không phải chờ gửi. Trả về '' nếu hợp lệ. */
export function messageViolation(text: string): string {
  if (!text) return '';
  const numWords: Record<string, number> = { khong: 0, mot: 1, hai: 2, ba: 3, bon: 4, tu: 4, nam: 5, lam: 5, sau: 6, bay: 7, tam: 8, chin: 9 };
  const s = stripVn(text);
  const asDigits = s.replace(/[a-z]+/g, w => (numWords[w] !== undefined ? String(numWords[w]) : ' ' + w + ' ')).replace(/[^0-9a-z@.]/g, '');
  if (/\d{8,}/.test(asDigits) || /\d{8,}/.test(s.replace(/\D/g, ''))) return 'số điện thoại';
  if (/(https?:|www\.|\.com|\.vn|\.net|\.me\b|bit\.ly|t\.me)/.test(s.replace(/\s/g, ''))) return 'đường link';
  if (/@\w{3,}/.test(s)) return 'tài khoản mạng xã hội';
  if (/(zalo|facebook|\bfb\b|tiktok|instagram|\binsta\b|telegram|messenger|viber)/.test(s)) return 'tên mạng xã hội';
  return '';
}
