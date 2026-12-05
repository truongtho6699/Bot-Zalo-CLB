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
