/** Đăng nhập Zalo, phiên làm việc, số điện thoại, mã kích hoạt. */

/** Gọi Graph API của Zalo để lấy Zalo ID từ access token của Mini App. */
function zaloMe_(accessToken) {
  const appSecret = secret_('ZALO_APP_SECRET');
  const withProof = { access_token: accessToken };
  if (appSecret) {
    const sig = Utilities.computeHmacSha256Signature(accessToken, appSecret);
    withProof.appsecret_proof = sig.map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
  }
  // Token lấy không cần người dùng đồng ý chỉ đọc được id; tên/ảnh cần quyền scope.userInfo.
  const tries = [[withProof, 'id,name,picture'], [withProof, 'id']];
  if (appSecret) tries.push([{ access_token: accessToken }, 'id']);
  let last = null;
  for (const t of tries) {
    const res = UrlFetchApp.fetch('https://graph.zalo.me/v2.0/me?fields=' + t[1], { headers: t[0], muteHttpExceptions: true });
    const body = parseJson_(res.getContentText(), {});
    if (res.getResponseCode() === 200 && body.id) {
      return { id: String(body.id), name: body.name || '', avatar: (body.picture && body.picture.data && body.picture.data.url) || '' };
    }
    last = { http: res.getResponseCode(), error: body.error, message: body.message, proof: !!t[0].appsecret_proof, fields: t[1] };
  }
  log_('zalo', 'me_failed', '', JSON.stringify(last).slice(0, 300));
  throw apiError_('UNAUTHORIZED', 'Không xác minh được tài khoản Zalo (mã ' + (last && (last.error || last.http)) + ')');
}

/** Đổi token getPhoneNumber thành số điện thoại. Cần ZALO_APP_SECRET trong Script Properties. */
function zaloPhone_(accessToken, phoneToken) {
  const res = UrlFetchApp.fetch('https://graph.zalo.me/v2.0/me/info', {
    headers: { access_token: accessToken, code: phoneToken, secret_key: secret_('ZALO_APP_SECRET') },
    muteHttpExceptions: true,
  });
  const body = parseJson_(res.getContentText(), {});
  const num = body && body.data && body.data.number;
  if (!num) throw apiError_('VALIDATION', 'Zalo chưa cho lấy số tự động. Vui lòng nhập số điện thoại tay.');
  return normalizePhone_(num);
}

function memberByZalo_(zaloId) { return zaloId ? find_('Members', r => String(r.zalo_id) === String(zaloId) && !r.deleted_at) : null; }
function memberByCode_(code) { return byKey_('Members', 'member_code', code); }

function roleOf_(member, zaloId) {
  if (zaloId && cfg_('owner_zalo_id') && String(zaloId) === cfg_('owner_zalo_id')) return ROLE.OWNER;
  if (!member) return ROLE.GUEST;
  // Tài khoản kiểm duyệt Zalo: hiện như quản trị viên để xem đủ chức năng, nhưng chỉ thao tác trên dữ liệu mẫu (18_Review)
  if ((member.role || ROLE.MEMBER) === ROLE.MEMBER && reviewCodes_()[String(member.member_code)]) return ROLE.ADMIN;
  return member.role || ROLE.MEMBER;
}

function isActiveMember_(member) {
  if (!member || member.status === 'locked' || member.deleted_at) return false;
  if (STAFF_ROLES.indexOf(member.role) >= 0) return true;
  return member.status === 'active' && !!member.expires_at && !isPast_(member.expires_at);
}

/** auth.login: nhận access token Zalo, trả session_token và thông tin tài khoản. */
/**
 * auth.login. Zalo chặn API thông tin người dùng khi gọi từ IP ngoài Việt Nam (lỗi -501),
 * mà máy chủ Google đặt ở nước ngoài, nên app gửi ID người dùng lấy bằng getUserID() trên máy.
 * Bảo vệ: hội viên phải kích hoạt bằng mã một lần; vai trò quản trị phải nhập PIN (auth.pin).
 * Nếu Config zalo_verify = TRUE (khi có máy chủ chuyển tiếp ở Việt Nam) thì xác minh qua Zalo.
 */
function apiAuthLogin_(ctx, data) {
  let zid = String(data.user_id || '').trim();
  let name = '';
  if (bool_(cfg_('zalo_verify')) && data.access_token) {
    const z = zaloMe_(data.access_token);
    zid = z.id; name = z.name;
  }
  if (!/^[0-9]{6,32}$/.test(zid)) throw apiError_('UNAUTHORIZED', 'Không lấy được ID Zalo. Hãy mở app trong Zalo và thử lại.');
  // Mã phiên tự ký (không ghi Sheet): nhiều người đăng nhập cùng lúc không phải xếp hàng, không mất dòng.
  // Khóa/xóa tài khoản vẫn có hiệu lực ngay vì mỗi lệnh đều tra lại hồ sơ theo Zalo ID.
  const token = signSession_(zid);
  return { session_token: token, account: accountInfo_(zid, name, false) };
}

/** PIN quản trị: lưu băm trong Script Properties theo Zalo ID, đặt từ menu trên Google Sheet. */
function pinKey_(zaloId) { return 'PIN_' + zaloId; }
function hasPin_(zaloId) { return !!PropertiesService.getScriptProperties().getProperty(pinKey_(zaloId)); }

/** auth.pin: nhập PIN để mở quyền quản trị trong 6 giờ. Sai 5 lần khóa 30 phút. */
function apiAuthPin_(ctx, data, token) {
  if (STAFF_ROLES.indexOf(ctx.role) < 0) throw apiError_('FORBIDDEN', 'Tài khoản không có quyền quản trị');
  const stored = PropertiesService.getScriptProperties().getProperty(pinKey_(ctx.zaloId));
  if (!stored) throw apiError_('PIN_NOT_SET', 'Chưa có PIN. Chủ CLB đặt PIN cho bạn trên Google Sheet (menu Góc Kết Nối).');
  const cache = CacheService.getScriptCache();
  const fk = 'pin_fail_' + ctx.zaloId;
  const fails = Number(cache.get(fk) || 0);
  if (fails >= 5) throw apiError_('RATE_LIMITED', 'Nhập sai PIN quá 5 lần. Thử lại sau 30 phút.');
  if (sha256_(ctx.zaloId + ':' + String(data.pin || '')) !== stored) {
    cache.put(fk, String(fails + 1), 1800);
    log_(ctx.zaloId, 'pin_failed', ctx.code, '');
    throw apiError_('INVALID_PIN', 'PIN không đúng');
  }
  cache.remove(fk);
  cache.put('elev_' + sha256_(token), '1', 21600);
  log_(ctx.zaloId, 'pin_ok', ctx.code, '');
  return accountInfo_(ctx.zaloId, '', true);
}

/** Đặt PIN (gọi từ menu Sheet). */
function setStaffPin_(zaloId, pin) {
  if (!/^[0-9]{6,12}$/.test(String(pin))) throw new Error('PIN phải là 6–12 chữ số');
  PropertiesService.getScriptProperties().setProperty(pinKey_(zaloId), sha256_(zaloId + ':' + pin));
}

/** Thông tin tài khoản trả về cho app: vai trò, hạn, trạng thái hồ sơ, điều khoản. */
function accountInfo_(zaloId, zaloName, elevated) {
  const m = memberByZalo_(zaloId);
  const role = roleOf_(m, zaloId);
  const info = { zalo_id: zaloId, name: zaloName || (m && m.full_name) || '', role: role, member_code: m ? String(m.member_code) : '' };
  if (STAFF_ROLES.indexOf(role) >= 0) { info.elevated = !pinRequired_() || !!elevated || !!(m && reviewCodes_()[String(m.member_code)]); info.pin_set = hasPin_(zaloId); }
  if (m) {
    const p = byKey_('Profiles', 'member_code', m.member_code);
    const termsOk = !!find_('Consents', r => String(r.member_code) === String(m.member_code) && r.doc_type === 'terms' && String(r.version) === cfg_('terms_version'));
    info.status = m.status;
    info.expires_at = m.expires_at;
    info.package_code = m.package_code || "";
    info.active = isActiveMember_(m);
    info.gender = m.gender || (p && p.gender) || '';
    info.profile_status = p ? p.review_status : 'none';
    info.terms_ok = termsOk;
    info.quota = quotaOf_(m);
    const ch = byKey_('NotifyChannels', 'member_code', m.member_code);
    info.notify = ch ? ch.status : 'none';
    info.notify_code = pendingLinkCode_(ch);
  } else {
    const lead = find_('Leads', r => String(r.zalo_id) === String(zaloId));
    info.lead_status = lead ? lead.status : 'none';
  }
  return info;
}

/** Từ session token → ctx {zaloId, member, role, code}. */
/** Khóa ký phiên: tạo một lần, lưu trong Script Properties. */
function sessionSecret_() {
  const props = PropertiesService.getScriptProperties();
  let k = props.getProperty('SESSION_SECRET');
  if (k) return k;
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);
  try {
    k = props.getProperty('SESSION_SECRET');
    if (!k) { k = randomToken_() + randomToken_(); props.setProperty('SESSION_SECRET', k); }
  } finally { try { lock.releaseLock(); } catch (e) { /* chưa giữ khóa */ } }
  return k;
}
function hmacHex_(s) {
  return Utilities.computeHmacSha256Signature(s, sessionSecret_()).map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
}
/** s2.<zalo_id>.<hết hạn ms>.<chữ ký> */
function signSession_(zid) {
  const payload = zid + '.' + (Date.now() + SESSION_HOURS * 3600000);
  return 's2.' + payload + '.' + hmacHex_(payload);
}
function verifySession_(token) {
  const p = String(token).split('.');
  if (p.length !== 4 || !/^[0-9]{6,32}$/.test(p[1]) || !(Number(p[2]) > Date.now())) return null;
  return hmacHex_(p[1] + '.' + p[2]) === p[3] ? p[1] : null;
}

function resolveSession_(token) {
  if (!token) return null;
  const hash = sha256_(token);
  const cache = CacheService.getScriptCache();
  let zaloId = null;
  if (String(token).indexOf('s2.') === 0) {
    zaloId = verifySession_(token);
    if (!zaloId) return null;
    const member = memberByZalo_(zaloId);
    return { zaloId: zaloId, member: member, role: roleOf_(member, zaloId), code: member ? String(member.member_code) : '',
      elevated: !pinRequired_() || !!cache.get('elev_' + hash) };
  }
  // Phiên kiểu cũ (mã ngẫu nhiên lưu ở tab Sessions) vẫn dùng được tới khi hết hạn
  const c = cache.get('s_' + hash);
  if (c) zaloId = parseJson_(c, {}).zalo_id;
  if (!zaloId) {
    const s = byKey_('Sessions', 'token_hash', hash);
    if (!s || isPast_(s.expires_at)) return null;
    zaloId = String(s.zalo_id);
    cache.put('s_' + hash, JSON.stringify({ zalo_id: zaloId }), 3600);
  }
  const member = memberByZalo_(zaloId);
  return { zaloId: zaloId, member: member, role: roleOf_(member, zaloId), code: member ? String(member.member_code) : '',
    elevated: !pinRequired_() || !!cache.get('elev_' + hash) };
}

/** Config admin_pin = TRUE thì nhân sự phải nhập PIN mới vào được Quản trị CLB. */
function pinRequired_() { return bool_(cfg_('admin_pin')); }

function apiAuthMe_(ctx) { return accountInfo_(ctx.zaloId, '', ctx.elevated); }

/** auth.phone: lưu số điện thoại Zalo (cho khách đăng ký hoặc hội viên). */
function apiAuthPhone_(ctx, data) {
  const phone = zaloPhone_(data.access_token, data.phone_token);
  if (ctx.member) update_('Members', ctx.member, { phone: phone });
  return { phone: phone };
}

/** auth.activate: nhập mã kích hoạt. Sai 5 lần trong 15 phút thì khóa tạm. */
function apiAuthActivate_(ctx, data) {
  const cache = CacheService.getScriptCache();
  const key = 'act_fail_' + ctx.zaloId;
  const fails = Number(cache.get(key) || 0);
  if (fails >= 5) throw apiError_('RATE_LIMITED', 'Bạn nhập sai quá 5 lần. Thử lại sau 15 phút.');
  const code = String(data.code || '').trim().toUpperCase();
  const row = byKey_('ActivationCodes', 'code', code);
  if (!row || row.used_at || isPast_(row.expires_at)) {
    cache.put(key, String(fails + 1), 900);
    throw apiError_('INVALID_CODE', 'Mã kích hoạt không đúng hoặc đã hết hạn');
  }
  if (memberByZalo_(ctx.zaloId)) throw apiError_('VALIDATION', 'Tài khoản Zalo này đã gắn với một hồ sơ');
  const m = memberByCode_(row.member_code);
  if (!m) throw apiError_('INVALID_CODE', 'Không tìm thấy hồ sơ của mã này');
  if (m.zalo_id) throw apiError_('VALIDATION', 'Hồ sơ đã được kích hoạt bằng tài khoản Zalo khác. Liên hệ CLB.');
  update_('Members', m, { zalo_id: ctx.zaloId, activated_at: nowIso_(), status: m.status || 'active' });
  update_('ActivationCodes', row, { used_at: nowIso_() });
  // Phiên hiện tại tự nhận hồ sơ (phiên tra hồ sơ theo Zalo ID), không cần quét tab Sessions
  log_(ctx.zaloId, 'activate', m.member_code, code);
  issueLinkCode_(m.member_code, ctx.zaloId); // cấp sẵn mã bật thông báo bot để app hiện ngay
  return accountInfo_(ctx.zaloId, '', ctx.elevated);
}

/** auth.activatePhone: kích hoạt bằng số điện thoại Zalo (Zalo xác minh số), khớp với hồ sơ CLB đã tạo sẵn số đó
 *  mà chưa gắn tài khoản Zalo nào. Dùng cho hội viên cũ và tài khoản kiểm duyệt của Zalo. */
function apiAuthActivatePhone_(ctx, data) {
  if (memberByZalo_(ctx.zaloId)) throw apiError_('VALIDATION', 'Tài khoản Zalo này đã gắn với một hồ sơ');
  const phone = zaloPhone_(data.access_token, data.phone_token);
  const same = r => normalizePhone_(String(r.phone || '').length === 9 ? '0' + r.phone : r.phone) === phone;
  const m = find_('Members', r => same(r) && !r.zalo_id && !r.deleted_at);
  if (!m) throw apiError_('NOT_FOUND', 'Số ' + phone + ' chưa có hồ sơ hội viên chờ kích hoạt. Vui lòng liên hệ CLB hoặc dùng mã kích hoạt.');
  update_('Members', m, { zalo_id: ctx.zaloId, activated_at: nowIso_(), status: m.status || 'active' });
  log_(ctx.zaloId, 'activate_phone', m.member_code, phone);
  issueLinkCode_(m.member_code, ctx.zaloId);
  return accountInfo_(ctx.zaloId, '', ctx.elevated);
}

/** Tạo mã kích hoạt cho một hồ sơ (dùng trong admin và menu Sheet). */
function createActivationCode_(memberCode, days, createdBy) {
  let code;
  do { code = randomCode_(6); } while (byKey_('ActivationCodes', 'code', code));
  insert_('ActivationCodes', { code: code, member_code: memberCode, expires_at: addDaysIso_(days || cfgNum_('activation_code_days')), created_by: createdBy || '' });
  return code;
}
