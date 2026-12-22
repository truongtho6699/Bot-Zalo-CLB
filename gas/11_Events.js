/**
 * Sự kiện CLB. Chỉ hội viên còn hạn được đăng ký. Khách chỉ xem sự kiện đã diễn ra.
 * status: draft (nháp) | open (mở đăng ký) | closed (đóng đăng ký) | cancelled.
 */

function eventPhase_(ev) { return isPast_(ev.end_at || ev.start_at) ? 'past' : 'upcoming'; }
function regsOf_(eventId) { return filter_('EventRegistrations', r => r.event_id === eventId && r.status !== 'cancelled'); }

function eventOut_(ev, viewerCode, withDetail) {
  const regs = regsOf_(ev.event_id);
  const cap = Number(ev.capacity) || 0;
  const mine = viewerCode ? find_('EventRegistrations', r => r.event_id === ev.event_id && String(r.member_code) === String(viewerCode)) : null;
  const o = {
    event_id: ev.event_id, title: ev.title, start_at: ev.start_at, end_at: ev.end_at, location: ev.location,
    status: ev.status, phase: eventPhase_(ev), register_deadline: ev.register_deadline,
    capacity: cap, registered: regs.length, seats_left: cap ? Math.max(0, cap - regs.length) : null,
    my_status: mine ? mine.status : '',
    recap_photos: parseJson_(ev.recap_photo_ids, []).map(publicUrl_),
  };
  if (withDetail) { o.description = ev.description; o.recap = ev.recap; }
  return o;
}

function apiEventList_(ctx) {
  const member = ctx.member && isActiveMember_(ctx.member);
  const staff = STAFF_ROLES.indexOf(ctx.role) >= 0;
  const sb = sandboxSet_();
  const all = rows_('Events').filter(e => (e.status !== 'draft' || staff) && eventVisibleTo_(e, ctx.code, sb));
  const upcoming = (member || staff) ? all.filter(e => eventPhase_(e) === 'upcoming' && e.status !== 'cancelled')
    .sort((a, b) => String(a.start_at).localeCompare(b.start_at)).map(e => eventOut_(e, ctx.code, false)) : [];
  const past = all.filter(e => eventPhase_(e) === 'past' && e.status !== 'cancelled' && e.status !== 'draft')
    .sort((a, b) => String(b.start_at).localeCompare(a.start_at)).slice(0, 30).map(e => eventOut_(e, ctx.code, false));
  return { upcoming: upcoming, past: past, can_register: !!member };
}

function apiEventGet_(ctx, data) {
  const ev = byKey_('Events', 'event_id', data.event_id);
  if (!ev || ev.status === 'draft' && STAFF_ROLES.indexOf(ctx.role) < 0 || !eventVisibleTo_(ev, ctx.code)) throw apiError_('VALIDATION', 'Không tìm thấy sự kiện');
  const member = ctx.member && isActiveMember_(ctx.member);
  if (eventPhase_(ev) === 'upcoming' && !member && STAFF_ROLES.indexOf(ctx.role) < 0) throw apiError_('FORBIDDEN', 'Sự kiện sắp tới chỉ dành cho hội viên');
  return eventOut_(ev, ctx.code, true);
}

function apiEventRegister_(ctx, data) {
  const ev = byKey_('Events', 'event_id', data.event_id);
  if (!ev || ev.status !== 'open' || !eventVisibleTo_(ev, ctx.code)) throw apiError_('VALIDATION', 'Sự kiện không mở đăng ký');
  if (eventPhase_(ev) === 'past' || (ev.register_deadline && isPast_(ev.register_deadline))) throw apiError_('VALIDATION', 'Đã hết hạn đăng ký');
  const cap = Number(ev.capacity) || 0;
  if (cap && regsOf_(ev.event_id).length >= cap) throw apiError_('VALIDATION', 'Sự kiện đã đủ chỗ');
  const mine = find_('EventRegistrations', r => r.event_id === ev.event_id && String(r.member_code) === ctx.code);
  if (mine && mine.status !== 'cancelled') throw apiError_('VALIDATION', 'Bạn đã đăng ký sự kiện này');
  if (mine) update_('EventRegistrations', mine, { status: 'registered', registered_at: nowIso_() });
  else insert_('EventRegistrations', { event_id: ev.event_id, member_code: ctx.code, status: 'registered', registered_at: nowIso_() });
  return eventOut_(ev, ctx.code, true);
}

function apiEventCancel_(ctx, data) {
  const ev = byKey_('Events', 'event_id', data.event_id);
  const mine = ev && find_('EventRegistrations', r => r.event_id === ev.event_id && String(r.member_code) === ctx.code && r.status === 'registered');
  if (!mine) throw apiError_('VALIDATION', 'Bạn chưa đăng ký sự kiện này');
  if (ev.register_deadline && isPast_(ev.register_deadline)) throw apiError_('VALIDATION', 'Đã quá hạn hủy đăng ký');
  update_('EventRegistrations', mine, { status: 'cancelled' });
  return eventOut_(ev, ctx.code, true);
}

function whenText_(ev) {
  const s = String(ev.start_at);
  return s.slice(11, 16) + ' ngày ' + s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4);
}

function apiAdminEventSave_(ctx, data) {
  if (!data.title || !data.start_at || !data.location) throw apiError_('VALIDATION', 'Cần tên, thời gian bắt đầu và địa điểm');
  const fields = pick_(data, ['title', 'description', 'start_at', 'end_at', 'location', 'capacity', 'register_deadline', 'recap', 'status']);
  if (fields.status && ['draft', 'open', 'closed', 'cancelled'].indexOf(fields.status) < 0) throw apiError_('VALIDATION', 'Trạng thái không hợp lệ');
  let ev = data.event_id ? byKey_('Events', 'event_id', data.event_id) : null;
  const wasOpen = ev && ev.status === 'open';
  if (Array.isArray(data.recap_photos) && data.recap_photos.length) {
    const folder = subFolder_(photoRoot_(), 'Events');
    const ids = parseJson_(ev && ev.recap_photo_ids, []);
    data.recap_photos.slice(0, 10).forEach((b64, i) => { const id = saveImage_(folder, 'event_' + Date.now() + '_' + i, b64); makePublic_(id); ids.push(id); });
    fields.recap_photo_ids = JSON.stringify(ids.slice(-10));
  }
  if (ev) update_('Events', ev, fields);
  else ev = insert_('Events', Object.assign({ event_id: newId_('E'), status: 'draft', created_by: isReviewer_(ctx) ? 'demo' : (ctx.code || ctx.zaloId) }, fields));
  // Sự kiện do tài khoản kiểm duyệt tạo là sự kiện mẫu: không báo cho hội viên thật
  if (ev.status === 'open' && !wasOpen && !isReviewer_(ctx)) {
    const payload = { title: ev.title, when: whenText_(ev), location: ev.location };
    rows_('NotifyChannels').filter(c => c.status === 'active').forEach(c => {
      const m = memberByCode_(c.member_code);
      if (m && isActiveMember_(m)) queueNotify_(c.member_code, 'event_new', payload);
    });
  }
  log_(ctx.code || ctx.zaloId, 'event.save', ev.event_id, ev.status);
  return eventOut_(ev, ctx.code, true);
}

function apiAdminEventCancel_(ctx, data) {
  const ev = byKey_('Events', 'event_id', data.event_id);
  if (!ev) throw apiError_('VALIDATION', 'Không tìm thấy sự kiện');
  update_('Events', ev, { status: 'cancelled' });
  regsOf_(ev.event_id).forEach(r => queueNotify_(r.member_code, 'event_cancelled', { title: ev.title }));
  log_(ctx.code || ctx.zaloId, 'event.cancel', ev.event_id, '');
  return { ok: true };
}

function apiAdminEventRegistrations_(ctx, data) {
  const ev = byKey_('Events', 'event_id', data.event_id);
  if (!ev) throw apiError_('VALIDATION', 'Không tìm thấy sự kiện');
  return {
    event: eventOut_(ev, '', true),
    items: filter_('EventRegistrations', r => r.event_id === ev.event_id).map(r => {
      const m = memberByCode_(r.member_code) || {};
      return { member_code: String(r.member_code), full_name: m.full_name || '', phone: m.phone || '', status: r.status, registered_at: r.registered_at };
    }),
  };
}

function apiAdminEventAttend_(ctx, data) {
  const r = find_('EventRegistrations', x => x.event_id === data.event_id && String(x.member_code) === String(data.member_code));
  if (!r) throw apiError_('VALIDATION', 'Không có đăng ký');
  update_('EventRegistrations', r, { status: data.attended ? 'attended' : 'registered' });
  return { ok: true };
}
