/**
 * Điểm vào Web App. Mini App gửi POST, body text/plain chứa JSON:
 *   {"action":"invite.send","token":"<session_token>","data":{...}}
 * Trả {"ok":true,"data":...} hoặc {"ok":false,"error":{"code","message"}}.
 *
 * auth: none = không cần đăng nhập; login = đã đăng nhập (kể cả khách);
 *       member = có hồ sơ; active = hội viên còn hạn; staff = CTV/admin; admin; owner.
 * write: true → chạy trong LockService để tránh ghi chồng.
 */
const ROUTES = {
  'auth.login': { fn: apiAuthLogin_, auth: 'none' }, // không ghi gì: mã phiên tự ký
  'auth.me': { fn: apiAuthMe_, auth: 'login' },
  'auth.pin': { fn: apiAuthPin_, auth: 'login' },
  'auth.phone': { fn: apiAuthPhone_, auth: 'login', write: true },
  'auth.activate': { fn: apiAuthActivate_, auth: 'login', write: true },
  'auth.activatePhone': { fn: apiAuthActivatePhone_, auth: 'login', write: true },
  'meta.catalogs': { fn: apiMetaCatalogs_, auth: 'none' },
  'meta.wards': { fn: apiMetaWards_, auth: 'none' },
  'lead.create': { fn: apiLeadCreate_, auth: 'login', write: true, queue: true },

  'consent.accept': { fn: apiConsentAccept_, auth: 'member', write: true },
  'profile.me': { fn: apiProfileMe_, auth: 'member' },
  'profile.save': { fn: apiProfileSave_, auth: 'member', write: true, terms: true },
  'photo.upload': { fn: apiPhotoUpload_, auth: 'member', write: true, terms: true },
  'photo.delete': { fn: apiPhotoDelete_, auth: 'member', write: true },
  'photo.reorder': { fn: apiPhotoReorder_, auth: 'member', write: true },
  'photo.original': { fn: apiPhotoOriginal_, auth: 'member' },

  'match.list': { fn: apiMatchList_, auth: 'active', terms: true },
  'invite.send': { fn: apiInviteSend_, auth: 'active', write: true, terms: true },
  'invite.list': { fn: apiInviteList_, auth: 'member' },
  'invite.respond': { fn: apiInviteRespond_, auth: 'active', write: true, terms: true },
  'conn.list': { fn: apiConnList_, auth: 'member' },
  'conn.profile': { fn: apiConnProfile_, auth: 'member' },
  'conn.cancel': { fn: apiConnCancel_, auth: 'member', write: true },
  'block.add': { fn: apiBlockAdd_, auth: 'member', write: true },
  'report.create': { fn: apiReportCreate_, auth: 'member', write: true },
  'account.delete': { fn: apiAccountDelete_, auth: 'member', write: true },

  'notify.linkCode': { fn: apiNotifyLinkCode_, auth: 'member', write: true },
  'notify.status': { fn: apiNotifyStatus_, auth: 'member' },
  'notify.disable': { fn: apiNotifyDisable_, auth: 'member', write: true },

  'event.list': { fn: apiEventList_, auth: 'none' },
  'event.get': { fn: apiEventGet_, auth: 'none' },
  'event.register': { fn: apiEventRegister_, auth: 'active', write: true, queue: true },
  'event.cancel': { fn: apiEventCancel_, auth: 'active', write: true, queue: true },

  'admin.summary': { fn: apiAdminSummary_, auth: 'staff' },
  'admin.review.list': { fn: apiAdminReviewList_, auth: 'staff' },
  'admin.review.decide': { fn: apiAdminReviewDecide_, auth: 'staff', write: true },
  'admin.lead.list': { fn: apiAdminLeadList_, auth: 'staff' },
  'admin.lead.update': { fn: apiAdminLeadUpdate_, auth: 'staff', write: true },
  'admin.member.search': { fn: apiAdminMemberSearch_, auth: 'staff' },
  'admin.member.get': { fn: apiAdminMemberGet_, auth: 'staff' },
  'admin.member.stats': { fn: apiAdminMemberStats_, auth: 'staff' },
  'admin.member.grant': { fn: apiAdminMemberGrant_, auth: 'admin', write: true },
  'admin.member.create': { fn: apiAdminMemberCreate_, auth: 'admin', write: true },
  'admin.member.lock': { fn: apiAdminMemberLock_, auth: 'admin', write: true },
  'admin.member.unlock': { fn: apiAdminMemberUnlock_, auth: 'admin', write: true },
  'admin.member.unlink': { fn: apiAdminMemberUnlink_, auth: 'admin', write: true },
  'admin.member.bonus': { fn: apiAdminMemberBonus_, auth: 'admin', write: true },
  'admin.member.export': { fn: apiAdminMemberExport_, auth: 'admin', write: true },
  'admin.photo.blurQueue': { fn: apiAdminBlurQueue_, auth: 'admin' },
  'admin.photo.setBlur': { fn: apiAdminSetBlur_, auth: 'admin', write: true },
  'admin.report.list': { fn: apiAdminReportList_, auth: 'admin' },
  'admin.report.resolve': { fn: apiAdminReportResolve_, auth: 'admin', write: true },
  'admin.role.set': { fn: apiAdminRoleSet_, auth: 'owner', write: true },
  'admin.event.save': { fn: apiAdminEventSave_, auth: 'admin', write: true },
  'admin.event.cancel': { fn: apiAdminEventCancel_, auth: 'admin', write: true },
  'admin.event.registrations': { fn: apiAdminEventRegistrations_, auth: 'staff' },
  'admin.event.attend': { fn: apiAdminEventAttend_, auth: 'staff', write: true },
};

function doGet() {
  return jsonOut_({ ok: true, data: { service: 'CLB Kết nối API', time: nowIso_() } });
}

function doPost(e) {
  let req = {};
  try {
    req = parseJson_(e && e.postData && e.postData.contents, {});
    if (req.action === 'bot.webhook') return jsonOut_(handleBotWebhook_(req));
    if (req.action === 'miniapp.webhook') return jsonOut_(handleMiniappWebhook_(req));
    const route = ROUTES[req.action];
    if (!route) throw apiError_('VALIDATION', 'Không có action ' + req.action);
    _sharedRead = true; // cả lệnh ghi cũng đọc bộ đệm; tab vừa ghi trong 90 giây luôn đọc thẳng Sheet (xem 01_Db)
    const ctx = authorize_(route, req.token);
    const data = req.data || {};
    let result;
    if (route.write && route.nolock) {
      result = runRoute_(req.action, route, ctx, data, req.token);
      SpreadsheetApp.flush(); sharedTouchAll_();
    } else if (route.write) {
      const lock = LockService.getScriptLock();
      // Lệnh xếp hàng được (đăng ký sự kiện, đăng ký khách): chờ khóa ngắn, đông thì ghi vào hàng chờ, job xử lý sau ~30 giây
      const canQueue = route.queue && JSON.stringify(data).length < QUEUE_MAX_DATA;
      if (!lock.tryLock(canQueue ? 6000 : 25000)) {
        if (canQueue) return jsonOut_({ ok: true, data: enqueueWrite_(req.action, ctx, data) });
        throw apiError_('SERVER_BUSY', 'Hệ thống đang bận, vui lòng thử lại');
      }
      try { result = runRoute_(req.action, route, ctx, data, req.token); } finally { SpreadsheetApp.flush(); sharedTouchAll_(); lock.releaseLock(); }
    } else {
      result = runRoute_(req.action, route, ctx, data, req.token);
    }
    return jsonOut_({ ok: true, data: result === undefined ? null : result });
  } catch (err) {
    if (!err.apiCode) console.error(req.action, err && err.stack);
    return jsonOut_({ ok: false, error: { code: err.apiCode || 'SERVER_BUSY', message: err.apiCode ? err.message : 'Có lỗi xảy ra, vui lòng thử lại', extra: err.extra || undefined } });
  }
}

function authorize_(route, token) {
  return checkAuth_(route, resolveSession_(token));
}

/** Kiểm tra quyền theo route với ctx đã có (dùng cả khi job xử lý hàng chờ). */
function checkAuth_(route, ctx) {
  if (route.auth === 'none') return ctx || { zaloId: '', member: null, role: ROLE.GUEST, code: '' };
  if (!ctx) throw apiError_('UNAUTHORIZED', 'Phiên đăng nhập đã hết, vui lòng mở lại ứng dụng');
  const m = ctx.member;
  if (m && (m.status === 'locked')) throw apiError_('FORBIDDEN', 'Tài khoản đang bị khóa. Liên hệ CLB.');
  switch (route.auth) {
    case 'login': break;
    case 'member': if (!m) throw apiError_('FORBIDDEN', 'Bạn chưa là hội viên'); break;
    case 'active':
      if (!m) throw apiError_('FORBIDDEN', 'Bạn chưa là hội viên');
      if (!isActiveMember_(m)) throw apiError_('EXPIRED_MEMBERSHIP', 'Gói hội viên đã hết hạn. Liên hệ CLB để gia hạn.');
      break;
    case 'staff': if (STAFF_ROLES.indexOf(ctx.role) < 0) throw apiError_('FORBIDDEN', 'Chỉ CTV hoặc admin'); break;
    case 'admin': if (ADMIN_ROLES.indexOf(ctx.role) < 0) throw apiError_('FORBIDDEN', 'Chỉ admin'); break;
    case 'owner': if (ctx.role !== ROLE.OWNER) throw apiError_('FORBIDDEN', 'Chỉ admin chính'); break;
  }
  if (['staff', 'admin', 'owner'].indexOf(route.auth) >= 0 && !ctx.elevated && !isReviewer_(ctx)) throw apiError_('PIN_REQUIRED', 'Nhập PIN quản trị để tiếp tục');
  if (route.terms && m && !hasCurrentTerms_(m.member_code)) throw apiError_('CONSENT_REQUIRED', 'Vui lòng đồng ý điều khoản trước');
  return ctx;
}

function hasCurrentTerms_(code) {
  return !!find_('Consents', r => String(r.member_code) === String(code) && r.doc_type === 'terms' && String(r.version) === cfg_('terms_version'));
}

/** Danh mục, gói, phiên bản điều khoản – cache 1 giờ. */
function apiMetaCatalogs_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('meta_catalogs');
  if (hit) return parseJson_(hit, {});
  const cats = {};
  rows_('Catalogs').forEach(r => {
    if (r.catalog === 'ward') return; // xã/phường tải riêng qua meta.wards
    (cats[r.catalog] = cats[r.catalog] || []).push({ code: String(r.code), label: r.label, parent: String(r.parent_code || '') });
  });
  // Danh mục xã/phường có thể rất lớn – app tải riêng theo tỉnh nếu cần
  const out = {
    catalogs: cats,
    packages: rows_('Packages').filter(p => bool_(p.active)).map(p => pick_(p, ['package_code', 'name', 'days'])),
    terms_version: cfg_('terms_version'),
    club_name: cfg_('club_name'),
    oa_id: cfg_('oa_id'),
    limits: {
      invites_per_day: cfgNum_('invites_per_day'),
      max_male: cfgNum_('max_connections_lifetime_male'),
      max_female: cfgNum_('max_connections_lifetime_female'),
    },
    bot_username: secret_('BOT_USERNAME'),
  };
  const s = JSON.stringify(out);
  if (s.length < 90000) cache.put('meta_catalogs', s, 3600);
  return out;
}
