/** Bộ thành phần giao diện dùng chung. */
import React, { useEffect, useState } from 'react';
import { BottomNavigation, Icon, Modal, Page, Spinner, useNavigate, useSnackbar } from 'zmp-ui';
import { setNavigationBarLeftButton, setNavigationBarTitle } from 'zmp-sdk/apis';
import { useLocation } from 'react-router-dom';
import { api, errorText } from '../lib/api';
import { CatalogItem, useSession } from '../lib/session';

/**
 * Khung một màn hình. Dùng thanh tiêu đề gốc của Zalo (đặt tiêu đề và nút trái qua API),
 * không vẽ thêm thanh tiêu đề thứ hai trong trang.
 */
export function Screen({ title, back = true, nav = false, children }: { title: string; back?: boolean; nav?: boolean; children: React.ReactNode }) {
  useEffect(() => {
    setNavigationBarTitle({ title }).catch(() => { /* ngoài Zalo */ });
    setNavigationBarLeftButton({ type: back ? 'back' : 'none' }).catch(() => { /* ngoài Zalo */ });
  }, [title, back]);
  return (
    <Page className={'page' + (nav ? '' : ' no-nav')}>
      <div className="content">{children}</div>
    </Page>
  );
}

/** Hộp xác nhận dùng chung (thay cho window.confirm, không chạy trong Zalo). */
export function Confirm({ open, title, children, okText, cancelText = 'Để sau', danger, busy, onOk, onClose }: {
  open: boolean; title: string; children: React.ReactNode; okText: string; cancelText?: string; danger?: boolean; busy?: boolean;
  onOk: () => void; onClose: () => void;
}) {
  return (
    <Modal visible={open} title={title} onClose={onClose}>
      <div className="modal-body">{children}</div>
      <div className="btn-row" style={{ marginTop: 16 }}>
        <Btn kind="secondary" onClick={onClose}>{cancelText}</Btn>
        <Btn kind={danger ? 'danger' : 'primary'} busy={busy} onClick={onOk}>{okText}</Btn>
      </div>
    </Modal>
  );
}

export function TabBar() {
  const { account, isStaff } = useSession();
  const navigate = useNavigate();
  const loc = useLocation();
  const isMember = !!account?.member_code;
  const tabs = isMember
    ? [
      { key: '/', label: 'Gợi ý', icon: 'zi-heart' },
      { key: '/invites', label: 'Lời mời', icon: 'zi-inbox' },
      { key: '/connections', label: 'Kết nối', icon: 'zi-chat' },
      { key: '/events', label: 'Sự kiện', icon: 'zi-calendar' },
      { key: '/me', label: 'Tôi', icon: 'zi-user' },
    ]
    : [
      { key: '/', label: 'Trang chủ', icon: 'zi-home' },
      { key: '/events', label: 'Sự kiện', icon: 'zi-calendar' },
      { key: '/me', label: 'Tôi', icon: 'zi-user' },
    ];
  if (isStaff && !isMember) tabs.splice(2, 0, { key: '/admin', label: 'Quản trị', icon: 'zi-admin' });
  const hidden = !tabs.some(t => t.key === loc.pathname);
  if (hidden) return null;
  return (
    <BottomNavigation fixed activeKey={loc.pathname} onChange={k => navigate(k, { animate: false })}>
      {tabs.map(t => <BottomNavigation.Item key={t.key} itemKey={t.key} label={t.label} icon={<Icon icon={t.icon as any} />} />)}
    </BottomNavigation>
  );
}

export function Loading() { return <div className="loading"><Spinner visible /></div>; }

/** Khung xương khi đang tải: 'cards' cho lưới hồ sơ, 'list' cho danh sách. */
export function Skeleton({ kind = 'list', count = 3 }: { kind?: 'cards' | 'list'; count?: number }) {
  if (kind === 'cards') {
    return <div className="grid2" aria-busy="true">{Array.from({ length: count }).map((_, i) => (
      <div key={i} className="pcard"><div className="ph sk" /><div className="bd"><div className="sk-line w60" /><div className="sk-line w80" /><div className="sk-line w40" /></div></div>
    ))}</div>;
  }
  return <div aria-busy="true">{Array.from({ length: count }).map((_, i) => (
    <div key={i} className="card"><div className="row"><div className="avatar sk" /><div style={{ flex: 1 }}><div className="sk-line w60" /><div className="sk-line w80" /></div></div></div>
  ))}</div>;
}
export function Empty({ text, action, onAction, children }: { text: string; action?: string; onAction?: () => void; children?: React.ReactNode }) {
  return (
    <div className="empty">
      <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="27" fill="var(--brand-50)" /><path d="M28 39s-10-6.2-10-13a5.6 5.6 0 0 1 10-3.4A5.6 5.6 0 0 1 38 26c0 6.8-10 13-10 13z" fill="var(--brand-300)" /></svg>
      <div style={{ marginTop: 10 }}>{text}</div>
      {action && onAction && <div style={{ marginTop: 14 }}><Btn small kind="secondary" onClick={onAction}>{action}</Btn></div>}
      {children}
    </div>
  );
}

export function Btn(props: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary' | 'secondary' | 'ghost' | 'danger'; small?: boolean; busy?: boolean }) {
  const { kind = 'primary', small, busy, className, children, disabled, ...rest } = props;
  return (
    <button className={['btn', kind !== 'primary' ? kind : '', small ? 'sm' : '', className || ''].join(' ')} disabled={disabled || busy} {...rest}>
      {busy ? 'Đang xử lý…' : children}
    </button>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <div className="field"><label>{label}</label>{children}{hint && <div className="hint">{hint}</div>}</div>;
}

export function TextInput({ value, onChange, ...rest }: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> & { onChange: (v: string) => void }) {
  return <input className="input" value={value ?? ''} onChange={e => onChange(e.target.value)} {...rest} />;
}
export function TextArea({ value, onChange, max, ...rest }: Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> & { onChange: (v: string) => void; max?: number }) {
  return (
    <>
      <textarea className="input" value={value ?? ''} maxLength={max} onChange={e => onChange(e.target.value)} {...rest} />
      {max && <div className="small" style={{ textAlign: 'right' }}>{String(value || '').length}/{max}</div>}
    </>
  );
}

export function SelectBox({ value, onChange, options, placeholder = 'Chọn' }: { value: string; onChange: (v: string) => void; options: { code: string; label: string }[]; placeholder?: string }) {
  return (
    <select className="input" value={value ?? ''} onChange={e => onChange(e.target.value)}>
      <option value="">{placeholder}</option>
      {options.map(o => <option key={o.code} value={o.code}>{o.label}</option>)}
    </select>
  );
}

export function CatalogSelect({ catalog, value, onChange, parent, placeholder }: { catalog: string; value: string; onChange: (v: string) => void; parent?: string; placeholder?: string }) {
  const { meta } = useSession();
  let list: CatalogItem[] = meta?.catalogs?.[catalog] || [];
  if (parent !== undefined) list = list.filter(x => x.parent === parent);
  return <SelectBox value={value} onChange={onChange} options={list} placeholder={placeholder || (catalog === 'province' ? 'Chọn tỉnh/thành' : undefined)} />;
}

type Ward = { code: string; label: string; old: string };
const wardCache: Record<string, Promise<Ward[]>> = {};
export function loadWards(province: string): Promise<Ward[]> {
  if (!wardCache[province]) {
    wardCache[province] = api<{ items: Ward[] }>('meta.wards', { province_code: province }).then(r => r.items)
      .catch(e => { delete wardCache[province]; throw e; });
  }
  return wardCache[province];
}
const fold = (s: string) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase();

/** Chọn xã/phường của một tỉnh, có ô tìm theo tên xã mới hoặc tên huyện cũ (ví dụ "Nga Sơn"). */
export function WardSelect({ province, value, onChange, placeholder = 'Chọn xã/phường' }: { province: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [list, setList] = useState<Ward[] | null>(null);
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => {
    let alive = true;
    setList(null); setErr('');
    if (province) loadWards(province).then(l => { if (alive) setList(l); }).catch(() => { if (alive) setErr('Không tải được danh sách xã/phường'); });
    return () => { alive = false; };
  }, [province]);
  if (!province) return null;
  if (err) return <div className="small">{err}</div>;
  if (!list) return <div className="small">Đang tải danh sách xã/phường…</div>;
  const k = fold(q.trim());
  const shown = k ? list.filter(w => fold(w.label).includes(k) || fold(w.old).includes(k) || w.code === value) : list;
  return (
    <div className="stack" style={{ gap: 6 }}>
      {list.length > 15 && <TextInput value={q} onChange={setQ} placeholder="Gõ tên xã/phường hoặc huyện cũ" />}
      <SelectBox value={value} onChange={onChange} placeholder={k && !shown.length ? 'Không tìm thấy' : placeholder}
        options={shown.map(w => ({ code: w.code, label: w.label + (k && w.old && !fold(w.label).includes(k) ? ' (' + w.old + ' cũ)' : '') }))} />
    </div>
  );
}

export function Chips({ options, value, onChange, max }: { options: { code: string; label: string }[]; value: string[]; onChange: (v: string[]) => void; max?: number }) {
  const set = new Set(value || []);
  return (
    <div className="chips">
      {options.map(o => (
        <button type="button" key={o.code} className={'chip' + (set.has(o.code) ? ' on' : '')}
          onClick={() => {
            const next = new Set(set);
            if (next.has(o.code)) next.delete(o.code);
            else { if (max && next.size >= max) return; next.add(o.code); }
            onChange(Array.from(next));
          }}>{o.label}</button>
      ))}
    </div>
  );
}

export function Seg<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { key: T; label: string }[] }) {
  return <div className="seg">{options.map(o => <button key={o.key} className={value === o.key ? 'on' : ''} onClick={() => onChange(o.key)}>{o.label}</button>)}</div>;
}

export function QuotaBar({ used, max }: { used: number; max: number }) {
  const pct = max ? Math.min(100, Math.round(used / max * 100)) : 0;
  return <div className="quota"><i style={{ width: pct + '%' }} /></div>;
}

/** Gọi API, hiện thông báo lỗi bằng snackbar. */
export function useAction() {
  const { openSnackbar } = useSnackbar();
  const [busy, setBusy] = useState(false);
  async function run<T>(fn: () => Promise<T>, okText?: string): Promise<T | undefined> {
    setBusy(true);
    try {
      const r = await fn();
      if (okText) openSnackbar({ text: okText, type: 'success', duration: 2500 });
      return r;
    } catch (e) {
      openSnackbar({ text: errorText(e), type: 'error', duration: 4000 });
      return undefined;
    } finally { setBusy(false); }
  }
  const toast = (text: string, type: 'success' | 'error' | 'info' = 'info') => openSnackbar({ text, type, duration: 3000 });
  return { busy, run, toast };
}

/** Bản lưu tạm có số phiên bản: dữ liệu của bản app cũ hoặc bị hỏng thì bỏ qua. */
const CACHE_V = 2;
export const readCache = (k: string) => { try { const r = localStorage.getItem('gkn_c_' + k); const v = r ? JSON.parse(r) : null; return v && v.v === CACHE_V && v.d && typeof v.d === 'object' ? v.d : null; } catch (e) { return null; } };
export const writeCache = (k: string, v: any) => { try { localStorage.setItem('gkn_c_' + k, JSON.stringify({ v: CACHE_V, d: v })); } catch (e) { /* bộ nhớ đầy: bỏ qua */ } };
/** Xóa dữ liệu đã lưu tạm trên máy (khi đổi tài khoản, xóa tài khoản). */
export function clearCache() {
  try { const ks: string[] = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf('gkn_c_') === 0) ks.push(k); } ks.forEach(k => localStorage.removeItem(k)); } catch (e) { /* bỏ qua */ }
}

/**
 * Tải dữ liệu khi mở trang; reload() để tải lại.
 * cacheKey: hiện ngay dữ liệu lần trước (lưu trên máy) trong lúc chờ máy chủ, rồi thay bằng dữ liệu mới.
 */
export function useLoad<T>(fn: () => Promise<T>, deps: any[] = [], cacheKey?: string) {
  const [data, setData] = useState<T | null>(() => (cacheKey ? readCache(cacheKey) : null));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    if (cacheKey) { const c = readCache(cacheKey); if (c) setData(c); }
    fn().then(d => { if (alive) { setData(d); if (cacheKey && d) writeCache(cacheKey, d); } })
      .catch(e => { if (alive) setError(errorText(e)); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { data, setData, error, loading, reload: () => setTick(t => t + 1) };
}

export function ErrorBox({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return <div className="alert danger">{text}{onRetry && <div style={{ marginTop: 8 }}><Btn small kind="ghost" onClick={onRetry}>Thử lại</Btn></div>}</div>;
}
