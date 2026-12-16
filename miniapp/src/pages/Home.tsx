import React, { useState } from 'react';
import { Icon, Sheet, useNavigate } from 'zmp-ui';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { Btn, CatalogSelect, WardSelect, Empty, ErrorBox, Field, Screen, SelectBox, Skeleton, TextInput, useLoad } from '../components/ui';
import { Card, ProfileCard } from '../components/ProfileCard';
import { daysLeft, eventWhen, STATUS_LABEL } from '../lib/format';
import logo from '../assets/logo.jpg';

export default function Home() {
  const { account } = useSession();
  if (!account?.member_code) return <Welcome />;
  return <MemberHome />;
}

function Welcome() {
  const { account, meta, isStaff } = useSession();
  const navigate = useNavigate();
  const lead = account?.lead_status;
  return (
    <Screen title={meta?.club_name || 'Góc Kết Nối Yêu Thương'} back={false} nav>
      <div className="hero">
        <img className="hero-logo" src={logo} alt="" />
        <div className="h1">Chào mừng đến {meta?.club_name || 'Góc Kết Nối Yêu Thương'}</div>
        <div className="muted" style={{ marginTop: 6 }}>
          Nơi kết nối những người nghiêm túc tìm hiểu để tiến tới hôn nhân. Hồ sơ được CLB xác minh, ảnh được làm mờ để bảo vệ bạn.
        </div>
      </div>
      <div className="stack" style={{ marginTop: 16 }}>
        {lead && lead !== 'none'
          ? <div className="alert info">CLB đã nhận thông tin đăng ký của bạn và sẽ liên hệ qua Zalo sớm. Có thể cập nhật thông tin bên dưới.</div>
          : null}
        <Btn onClick={() => navigate('/register')}>{lead && lead !== 'none' ? 'Cập nhật thông tin đăng ký' : 'Đăng ký tham gia CLB'}</Btn>
        <Btn kind="secondary" onClick={() => navigate('/activate')}>Tôi đã là hội viên CLB – kích hoạt</Btn>
        <Btn kind="ghost" onClick={() => navigate('/events')}>Xem sự kiện CLB đã tổ chức</Btn>
        {isStaff && <Btn kind="ghost" onClick={() => navigate('/admin')}>Vào trang quản trị</Btn>}
      </div>
      <div className="h2">Hoạt động của CLB</div>
      <div className="card stack">
        <div><b>Giao lưu cộng đồng</b><div className="small">Các buổi gặp mặt, dã ngoại, sinh hoạt chung do CLB tổ chức cho hội viên.</div></div>
        <div><b>Giới thiệu người phù hợp</b><div className="small">CLB gợi ý hồ sơ hợp tiêu chí của bạn; hai bên cùng đồng ý mới mở hồ sơ và liên hệ.</div></div>
      </div>
      {(meta?.packages || []).length > 0 && (
        <>
          <div className="h2">Các gói hội viên</div>
          <div className="card stack">
            {(meta?.packages || []).map(p => (
              <div key={p.package_code}><b>{p.name}</b></div>
            ))}
            <div className="small">CLB tư vấn chi tiết khi bạn đăng ký.</div>
          </div>
        </>
      )}
      <div className="h2">Cách CLB hoạt động</div>
      <div className="card stack">
        <div>1. Đăng ký, CLB liên hệ tư vấn và kích hoạt gói hội viên.</div>
        <div>2. Hoàn thiện hồ sơ, CLB duyệt trong 24 giờ.</div>
        <div>3. Xem gợi ý phù hợp, gửi lời mời kèm lời nhắn.</div>
        <div>4. Hai bên đồng ý thì mở hồ sơ đầy đủ và liên hệ Zalo.</div>
      </div>
    </Screen>
  );
}

function MemberHome() {
  const { account } = useSession();
  const navigate = useNavigate();
  if (!account) return null;
  if (!account.terms_ok) {
    return (
      <Screen title="Gợi ý" back={false} nav>
        <div className="alert info">Vui lòng đọc và đồng ý điều khoản, chính sách bảo vệ dữ liệu trước khi dùng CLB.</div>
        <Btn onClick={() => navigate('/terms')}>Đọc và đồng ý</Btn>
      </Screen>
    );
  }
  const ps = account.profile_status || 'none';
  if (ps !== 'approved') {
    return (
      <Screen title="Gợi ý" back={false} nav>
        <div className="card stack">
          <div className="row"><b>Hồ sơ của bạn</b><span className="spacer" /><span className={'badge ' + (ps === 'pending' ? 'warn' : ps === 'rejected' ? 'danger' : 'gray')}>{STATUS_LABEL[ps]}</span></div>
          {ps === 'pending' && <div className="muted">CLB đang duyệt hồ sơ, thường trong 24 giờ. Bạn sẽ nhận thông báo khi xong.</div>}
          {ps !== 'pending' && <div className="muted">Hoàn thiện hồ sơ và ảnh chính để CLB duyệt, sau đó bạn sẽ thấy gợi ý phù hợp.</div>}
          <Btn onClick={() => navigate('/profile/edit')}>{ps === 'pending' ? 'Xem lại hồ sơ' : 'Hoàn thiện hồ sơ'}</Btn>
        </div>
      </Screen>
    );
  }
  if (!account.active) {
    return (
      <Screen title="Gợi ý" back={false} nav>
        <div className="alert">Gói hội viên đã hết hạn. Liên hệ CLB để gia hạn; hồ sơ và kết nối của bạn vẫn được giữ.</div>
      </Screen>
    );
  }
  return <Discover />;
}

type Filters = Record<string, string>;

function Discover() {
  const { account } = useSession();
  const navigate = useNavigate();
  const [filters, setFilters] = useState<Filters>({});
  const [draft, setDraft] = useState<Filters>({});
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  // Gợi ý: người hợp tiêu chí, CLB tính mỗi đêm. Tìm kiếm: mọi hồ sơ đã duyệt, lọc tự do.
  const [mode, setMode] = useState<'suggest' | 'search'>('suggest');
  const [kw, setKw] = useState('');
  const { data, loading, error, reload } = useLoad(() => api<{ items: Card[]; total: number; page: number; quota: any; limit_reached?: boolean }>('match.list', { filters, page, mode }), [filters, page, mode],
    page === 1 && !Object.values(filters).some(Boolean) ? 'match:' + mode + ':' + account?.member_code : undefined);
  const items: Card[] = Array.isArray(data?.items) ? data!.items : [];
  const switchMode = (m: 'suggest' | 'search') => { setMode(m); setPage(1); };
  const left = daysLeft(account?.expires_at);
  const nActive = Object.values(filters).filter(Boolean).length;
  const set = (k: string) => (v: string) => setDraft(d => ({ ...d, [k]: v }));

  return (
    <Screen title={mode === 'search' ? 'Tìm kiếm hội viên' : 'Gợi ý cho bạn'} back={false} nav>
      {left !== null && left >= 0 && left <= 7 && <div className="alert" style={{ marginBottom: 12 }}>Gói hội viên còn {left} ngày. Liên hệ CLB để gia hạn.</div>}
      <NextEventCard />
      <div className="seg" role="tablist" style={{ marginBottom: 12 }}>
        <button role="tab" aria-selected={mode === 'suggest'} className={mode === 'suggest' ? 'on' : ''} onClick={() => switchMode('suggest')}>Gợi ý cho bạn</button>
        <button role="tab" aria-selected={mode === 'search'} className={mode === 'search' ? 'on' : ''} onClick={() => switchMode('search')}>Tìm kiếm</button>
      </div>
      {mode === 'search' && (
        <form className="row" style={{ marginBottom: 10, gap: 8 }} onSubmit={e => { e.preventDefault(); setFilters(f => ({ ...f, keyword: kw.trim() })); setPage(1); }}>
          <div style={{ flex: 1, minWidth: 0 }}><TextInput value={kw} onChange={setKw} placeholder="Từ khóa: nghề, sở thích…" /></div>
          <Btn small>Tìm</Btn>
        </form>
      )}
      <div className="row" style={{ marginBottom: 12 }}>
        <Btn small kind="secondary" onClick={() => { setDraft(filters); setOpen(true); }}><Icon icon="zi-filter" size={18} /> Bộ lọc{nActive ? ` (${nActive})` : ''}</Btn>
        <span className="spacer" />
        {data && <span className="small">{Number(data.total) || 0} hồ sơ</span>}
      </div>
      {loading && !data && <Skeleton kind="cards" count={4} />}
      {error && <ErrorBox text={error} onRetry={reload} />}
      {data?.limit_reached && <div className="alert">Bạn đã dùng hết lượt kết nối của gói. Liên hệ CLB nếu muốn thêm lượt.</div>}
      {data && !items.length && !data.limit_reached && (nActive
        ? <Empty text={mode === 'suggest' ? 'Không có gợi ý khớp bộ lọc. Thử tìm trong toàn bộ hội viên.' : 'Không có hồ sơ khớp bộ lọc.'}
            action={mode === 'suggest' ? 'Tìm với bộ lọc này' : 'Xóa bộ lọc'} onAction={() => { if (mode === 'suggest') switchMode('search'); else { setFilters({}); setDraft({}); setKw(''); setPage(1); } }} />
        : mode === 'suggest'
          ? <Empty text="Chưa có gợi ý đủ hợp tiêu chí của bạn. CLB cập nhật gợi ý mỗi đêm; trong lúc chờ, bạn có thể tự tìm trong toàn bộ hội viên." action="Tìm kiếm tự do" onAction={() => switchMode('search')} />
          : <Empty text="Chưa có hội viên nào đã duyệt hồ sơ. Bạn quay lại sau nhé." />)}
      <div className="grid2">
        {items.map(c => <ProfileCard key={c.member_code} card={c} onClick={() => navigate('/card/' + c.member_code, { state: { card: c } })} />)}
      </div>
      {data && data.total > 20 && (
        <div className="btn-row" style={{ marginTop: 14 }}>
          <Btn kind="ghost" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Trang trước</Btn>
          <Btn kind="ghost" disabled={page * 20 >= data.total} onClick={() => setPage(p => p + 1)}>Trang sau</Btn>
        </div>
      )}

      <Sheet visible={open} onClose={() => setOpen(false)} autoHeight title="Bộ lọc">
        <div className="sheet-body">
          <Field label="Giới tính"><SelectBox value={draft.gender} onChange={set('gender')} options={[{ code: 'male', label: 'Nam' }, { code: 'female', label: 'Nữ' }]} placeholder="Tất cả" /></Field>
          <div className="grid2">
            <Field label="Tuổi từ"><TextInput type="number" value={draft.age_min} onChange={set('age_min')} /></Field>
            <Field label="Đến"><TextInput type="number" value={draft.age_max} onChange={set('age_max')} /></Field>
          </div>
          <Field label="Năm sinh"><TextInput type="number" value={draft.birth_year} onChange={set('birth_year')} placeholder="VD 1992" /></Field>
          <Field label="Tỉnh/thành"><CatalogSelect catalog="province" value={draft.province_code} onChange={v => setDraft(d => ({ ...d, province_code: v, ward_code: '' }))} placeholder="Tất cả" /></Field>
          {draft.province_code && <Field label="Xã/phường"><WardSelect province={draft.province_code} value={draft.ward_code} onChange={set('ward_code')} placeholder="Tất cả" /></Field>}
          <Field label="Nghề nghiệp"><CatalogSelect catalog="job_group" value={draft.job_group} onChange={set('job_group')} placeholder="Tất cả" /></Field>
          <Field label="Tình trạng hôn nhân"><CatalogSelect catalog="marital" value={draft.marital} onChange={set('marital')} placeholder="Tất cả" /></Field>
          <Field label="Học vấn tối thiểu"><CatalogSelect catalog="education_tier" value={draft.education_min} onChange={set('education_min')} placeholder="Không yêu cầu" /></Field>
          <Field label="Từ khóa trong giới thiệu"><TextInput value={draft.keyword} onChange={set('keyword')} placeholder="VD đọc sách" /></Field>
          <div className="btn-row">
            <Btn kind="secondary" onClick={() => { setDraft({}); setFilters({}); setKw(''); setPage(1); setOpen(false); }}>Xóa lọc</Btn>
            <Btn onClick={() => { setFilters(draft); setKw(draft.keyword || ''); setPage(1); setOpen(false); }}>Áp dụng</Btn>
          </div>
        </div>
      </Sheet>
    </Screen>
  );
}

/** Thẻ nhắc sự kiện sắp tới trên màn Gợi ý (sự kiện gần nhất còn mở đăng ký hoặc mình đã đăng ký). */
function NextEventCard() {
  const navigate = useNavigate();
  const { account } = useSession();
  const { data } = useLoad(() => api<{ upcoming: any[] }>('event.list').catch(() => ({ upcoming: [] })), [], 'events:' + account?.member_code);
  const ev = (data?.upcoming || [])[0];
  if (!ev) return null;
  const mine = ev.my_status === 'registered';
  return (
    <div className="card event-hint" style={{ marginBottom: 12, cursor: 'pointer' }} onClick={() => navigate('/event/' + ev.event_id)}>
      <div className="row"><Icon icon="zi-calendar" /><b style={{ marginLeft: 8 }}>{mine ? 'Bạn đã đăng ký sự kiện' : 'Sự kiện sắp tới của CLB'}</b><span className="spacer" /><Icon icon="zi-chevron-right" /></div>
      <div style={{ marginTop: 6 }}>{ev.title}</div>
      <div className="small">{eventWhen(ev.start_at, ev.end_at)}{ev.location ? ' · ' + ev.location : ''}</div>
    </div>
  );
}
