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
  if (!num) throw apiError_('VALIDATION', 'Không lấy được số điện thoại từ Zalo');
  return normalizePhone_(num);
}

function memberByZalo_(zaloId) { return zaloId ? find_('Members', r => String(r.zalo_id) === String(zaloId) && !r.deleted_at) : null; }
function memberByCode_(code) { return byKey_('Members', 'member_code', code); }

function roleOf_(member, zaloId) {
  if (zaloId && cfg_('owner_zalo_id') && String(zaloId) === cfg_('owner_zalo_id')) return ROLE.OWNER;
  if (!member) return ROLE.GUEST;
  return member.role || ROLE.MEMBER;
}

function isActiveMember_(member) {
  if (!member || member.status === 'locked' || member.deleted_at) return false;
  if (STAFF_ROLES.indexOf(member.role) >= 0) return true;
  return member.status === 'active' && !!member.expires_at && !isPast_(member.expires_at);
}

/** auth.login: nhận access token Zalo, trả session_token và thông tin tài khoản. */
function apiAuthLogin_(ctx, data) {
  if (!data.access_token) throw apiError_('VALIDATION', 'Thiếu access_token');
  const z = zaloMe_(data.access_token);
  const member = memberByZalo_(z.id);
  const token = randomToken_();
  const hash = sha256_(token);
  insert_('Sessions', { token_hash: hash, zalo_id: z.id, member_code: member ? member.member_code : '', expires_at: addDaysIso_(SESSION_HOURS / 24) });
  CacheService.getScriptCache().put('s_' + hash, JSON.stringify({ zalo_id: z.id }), 21600);
  return { session_token: token, account: accountInfo_(z.id, z.name) };
}

/** Thông tin tài khoản trả về cho app: vai trò, hạn, trạng thái hồ sơ, điều khoản. */
function accountInfo_(zaloId, zaloName) {
  const m = memberByZalo_(zaloId);
  const role = roleOf_(m, zaloId);
  const info = { zalo_id: zaloId, name: zaloName || (m && m.full_name) || '', role: role, member_code: m ? String(m.member_code) : '' };
  if (m) {
    const p = byKey_('Profiles', 'member_code', m.member_code);
    const termsOk = !!find_('Consents', r => String(r.member_code) === String(m.member_code) && r.doc_type === 'terms' && String(r.version) === cfg_('terms_version'));
    info.status = m.status;
    info.expires_at = m.expires_at;
    info.active = isActiveMember_(m);
    info.gender = m.gender || (p && p.gender) || '';
    info.profile_status = p ? p.review_status : 'none';
    info.terms_ok = termsOk;
    info.quota = quotaOf_(m);
    const ch = byKey_('NotifyChannels', 'member_code', m.member_code);
    info.notify = ch ? ch.status : 'none';
  } else {
    const lead = find_('Leads', r => String(r.zalo_id) === String(zaloId));
    info.lead_status = lead ? lead.status : 'none';
  }
  return info;
}

/** Từ session token → ctx {zaloId, member, role, code}. */
function resolveSession_(token) {
  if (!token) return null;
  const hash = sha256_(token);
  const cache = CacheService.getScriptCache();
  let zaloId = null;
  const c = cache.get('s_' + hash);
  if (c) zaloId = parseJson_(c, {}).zalo_id;
  if (!zaloId) {
    const s = byKey_('Sessions', 'token_hash', hash);
    if (!s || isPast_(s.expires_at)) return null;
    zaloId = String(s.zalo_id);
    cache.put('s_' + hash, JSON.stringify({ zalo_id: zaloId }), 3600);
  }
  const member = memberByZalo_(zaloId);
  return { zaloId: zaloId, member: member, role: roleOf_(member, zaloId), code: member ? String(member.member_code) : '' };
}

function apiAuthMe_(ctx) { return accountInfo_(ctx.zaloId); }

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
  // gắn lại phiên hiện tại
  filter_('Sessions', s => String(s.zalo_id) === String(ctx.zaloId)).forEach(s => update_('Sessions', s, { member_code: m.member_code }));
  log_(ctx.zaloId, 'activate', m.member_code, code);
  return accountInfo_(ctx.zaloId);
}

/** Tạo mã kích hoạt cho một hồ sơ (dùng trong admin và menu Sheet). */
function createActivationCode_(memberCode, days, createdBy) {
  let code;
  do { code = randomCode_(6); } while (byKey_('ActivationCodes', 'code', code));
  insert_('ActivationCodes', { code: code, member_code: memberCode, expires_at: addDaysIso_(days || cfgNum_('activation_code_days')), created_by: createdBy || '' });
  return code;
}
