/**
 * Ghép đôi hai chiều. Điểm mỗi chiều = tổng(trọng số × mức đạt) / tổng trọng số × 100.
 * Điểm cặp = trung bình hai chiều (A→B + B→A) / 2 theo đặc tả. Chỉ gợi ý khi điểm cặp ≥ match_threshold.
 * required: trọng số 3 và là điều kiện bắt buộc; important: 3; nice: 1.
 * Không hiển thị điểm cho hội viên (show_match_score=false); điểm chỉ dùng để sắp xếp.
 */

const LEVEL_WEIGHT = { required: 3, important: 3, nice: 1 };
const ZODIAC = [[1, 20, 'capricorn'], [2, 19, 'aquarius'], [3, 20, 'pisces'], [4, 20, 'aries'], [5, 21, 'taurus'], [6, 21, 'gemini'],
  [7, 22, 'cancer'], [8, 23, 'leo'], [9, 23, 'virgo'], [10, 23, 'libra'], [11, 22, 'scorpio'], [12, 22, 'sagittarius'], [12, 31, 'capricorn']];
const CHI = ['ty', 'suu', 'dan', 'mao', 'thin', 'ti', 'ngo', 'mui', 'than', 'dau', 'tuat', 'hoi'];

function zodiacOf_(birth) {
  const m = String(birth || '').match(/^\d{4}-(\d{2})-(\d{2})/);
  if (!m) return '';
  const mo = +m[1], d = +m[2];
  for (let i = 0; i < ZODIAC.length; i++) if (mo < ZODIAC[i][0] || (mo === ZODIAC[i][0] && d <= ZODIAC[i][1])) return ZODIAC[i][2];
  return 'capricorn';
}
/**
 * Âm lịch Việt Nam (múi giờ +7) theo thuật toán của Hồ Ngọc Đức: tìm năm âm lịch của một ngày dương lịch
 * để tính con giáp đúng với người sinh tháng 1–2 (trước Tết thuộc năm âm trước).
 */
function jdFromDate_(dd, mm, yy) {
  const a = Math.floor((14 - mm) / 12), y = yy + 4800 - a, m = mm + 12 * a - 3;
  let jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
  if (jd < 2299161) jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083;
  return jd;
}
function newMoonDay_(k, tz) {
  const T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = Math.PI / 180;
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr) - 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr)) - 0.0074 * Math.sin(dr * (M - Mpr));
  C1 = C1 + 0.0004 * Math.sin(dr * (2 * F + M)) - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  const deltat = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
    : -0.000278 + 0.000265 * T + 0.000262 * T2;
  return Math.floor(Jd1 + C1 - deltat + 0.5 + tz / 24);
}
function sunLongitude_(jdn, tz) {
  const T = (jdn - 2451545.5 - tz / 24) / 36525, T2 = T * T, dr = Math.PI / 180;
  const M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
  let L = (L0 + DL) * dr;
  L = L - Math.PI * 2 * Math.floor(L / (Math.PI * 2));
  return Math.floor(L / Math.PI * 6);
}
function lunarMonth11_(yy, tz) {
  const off = jdFromDate_(31, 12, yy) - 2415021;
  const k = Math.floor(off / 29.530588853);
  let nm = newMoonDay_(k, tz);
  if (sunLongitude_(nm, tz) >= 9) nm = newMoonDay_(k - 1, tz);
  return nm;
}
/** Năm âm lịch của ngày dương lịch (yyyy-mm-dd). */
function lunarYear_(dd, mm, yy) {
  const tz = 7;
  const dayNumber = jdFromDate_(dd, mm, yy);
  const k = Math.floor((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = newMoonDay_(k + 1, tz);
  if (monthStart > dayNumber) monthStart = newMoonDay_(k, tz);
  let a11 = lunarMonth11_(yy, tz), b11 = a11, lunarYear;
  if (a11 >= monthStart) { lunarYear = yy; a11 = lunarMonth11_(yy - 1, tz); }
  else { lunarYear = yy + 1; b11 = lunarMonth11_(yy + 1, tz); }
  const diff = Math.floor((monthStart - a11) / 29);
  let lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    const leapOff = leapMonthOffset_(a11, tz);
    if (diff >= leapOff) lunarMonth = diff + 10;
  }
  if (lunarMonth > 12) lunarMonth -= 12;
  if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
  return lunarYear;
}
function leapMonthOffset_(a11, tz) {
  const k = Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last, i = 1, arc = sunLongitude_(newMoonDay_(k + i, tz), tz);
  do { last = arc; i++; arc = sunLongitude_(newMoonDay_(k + i, tz), tz); } while (arc !== last && i < 14);
  return i - 1;
}
/** Con giáp theo năm âm lịch Việt Nam. */
function chiOf_(birth) {
  const m = String(birth || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return '';
  const y = lunarYear_(+m[3], +m[2], +m[1]);
  return CHI[((y - 4) % 12 + 12) % 12];
}

/** Mức đạt (0, 0.5, 1) của một tiêu chí với hồ sơ đích. */
function criterionMatch_(key, c, t, neighbors) {
  const vals = (c.values || []).map(String);
  const inVals = v => vals.indexOf(String(v)) >= 0;
  const range = (x, near) => {
    if (x === null || x === '' || x === undefined || isNaN(Number(x))) return 0;
    x = Number(x);
    const lo = c.min !== undefined ? c.min : -Infinity, hi = c.max !== undefined ? c.max : Infinity;
    if (x >= lo && x <= hi) return 1;
    if (x >= lo - near && x <= hi + near) return 0.5;
    return 0;
  };
  switch (key) {
    case 'age': return range(t.age, 2);
    case 'height': return range(t.height_cm, 3);
    case 'province':
      if (!vals.length) return 1;
      if (inVals(t.province_code)) return 1;
      return vals.some(v => (neighbors[v] || []).indexOf(String(t.province_code)) >= 0) ? 0.5 : 0;
    case 'ward': return !vals.length || inVals(t.ward_code) ? 1 : 0;
    case 'education': case 'income': {
      const raw = key === 'education' ? t.education_tier : t.income_tier;
      if (key === 'income' && String(raw) === 'na') return 0.5; // không muốn tiết lộ
      const v = Number(raw) || 0, mn = c.min || 0;
      return v >= mn ? 1 : (v === mn - 1 ? 0.5 : 0);
    }
    case 'traits': {
      const tt = parseJson_(t.traits, []).map(String);
      if (!vals.length) return 1;
      return vals.filter(v => tt.indexOf(v) >= 0).length / vals.length; // tỷ lệ thẻ trùng, không làm tròn
    }
    case 'zodiac': return !vals.length || inVals(zodiacOf_(t.birth_date)) ? 1 : 0;
    case 'chi': return !vals.length || inVals(chiOf_(t.birth_date)) ? 1 : 0;
    case 'marital': case 'has_children': case 'job_group':
      if (!vals.length) return 1;
      if (t[key] === '' || t[key] === undefined) return 0;
      return inVals(t[key]) ? 1 : 0;
    case 'religion': case 'smoking': case 'drinking': case 'relocate': case 'want_kids':
      // Tiêu chí đặc biệt: người kia không khai mục này thì tính 0,5
      if (!vals.length) return 1;
      if (t[key] === '' || t[key] === undefined) return 0.5;
      return inVals(t[key]) ? 1 : 0;
    default: return 1;
  }
}

/** Điểm một chiều. Trả null nếu trượt tiêu chí bắt buộc. */
function scoreOneWay_(criteria, target, neighbors) {
  let wsum = 0, got = 0;
  const keys = Object.keys(criteria || {});
  for (let i = 0; i < keys.length; i++) {
    const c = criteria[keys[i]];
    const w = LEVEL_WEIGHT[c.level];
    if (!w) continue;
    const m = criterionMatch_(keys[i], c, target, neighbors);
    if (c.level === 'required' && m === 0) return null;
    wsum += w; got += w * m;
  }
  return wsum ? (got / wsum) * 100 : 100;
}

/** Chỉ xét một chiều: a (người xem) quan tâm giới tính của b. Không đòi b cũng quan tâm giới tính của a,
 *  để ai quan tâm Nữ thấy toàn bộ hội viên Nữ (và ngược lại), kể cả khi người kia đặt quan tâm khác. */
function seekingOk_(a, b) {
  const sa = parseJson_(a.seeking_genders, []);
  return sa.indexOf(b.gender) >= 0;
}

/** Điểm cặp, null nếu không hợp. a,b là hồ sơ đã kèm .age và .criteria */
function pairScore_(a, b, neighbors) {
  if (!seekingOk_(a, b)) return null;
  const ab = scoreOneWay_(a.criteria, b, neighbors);
  if (ab === null) return null;
  const ba = scoreOneWay_(b.criteria, a, neighbors);
  if (ba === null) return null;
  return Math.round((ab + ba) / 2);
}

function neighborsMap_() {
  const map = {};
  rows_('ProvinceNeighbors').forEach(r => { (map[String(r.province_code)] = map[String(r.province_code)] || []).push(String(r.neighbor_code)); });
  return map;
}

/** Danh sách hồ sơ đủ điều kiện xuất hiện trong gợi ý (hoàn thiện, còn hạn, chưa khóa). */
function eligibleProfiles_() {
  const members = {};
  rows_('Members').forEach(m => { members[String(m.member_code)] = m; });
  const crit = {};
  rows_('Criteria').forEach(r => { crit[String(r.member_code)] = parseJson_(r.criteria_json, {}); });
  const termsVer = String(cfg_('terms_version')), agreed = {};
  rows_('Consents').forEach(r => { if (r.doc_type === 'terms' && String(r.version) === termsVer) agreed[String(r.member_code)] = 1; });
  return rows_('Profiles').filter(p => {
    const m = members[String(p.member_code)];
    return p.review_status === 'approved' && m && isActiveMember_(m) && m.role === ROLE.MEMBER && agreed[String(p.member_code)];
  }).map(p => Object.assign({}, p, { member_code: String(p.member_code), age: ageFrom_(p.birth_date), criteria: crit[String(p.member_code)] || {} }));
}

/** Tính gợi ý cho một người (tối đa 100 người, điểm giảm dần). Không ghi Sheet. */
function computeSuggestions_(code, pool, neighbors) {
  const me = pool.find(p => p.member_code === String(code));
  const threshold = cfgNum_('match_threshold');
  let items = [];
  if (me) {
    const sb = sandboxSet_();
    pool.forEach(o => {
      if (o.member_code === me.member_code || !sameSide_(me.member_code, o.member_code, sb)) return;
      const s = pairScore_(me, o, neighbors);
      if (s !== null && s >= threshold) items.push([o.member_code, s]);
    });
    items.sort((x, y) => y[1] - x[1]);
    items = items.slice(0, 100);
  }
  return items;
}

/** Ghi nhiều kết quả một lần: cột items_json/updated_at ghi cả cột, người mới nối thêm một khối. */
function saveSuggestions_(results) {
  const codes = Object.keys(results);
  if (!codes.length) return;
  invalidate_('Suggestions');
  const t = table_('Suggestions');
  const sh = sheet_('Suggestions');
  const now = nowIso_();
  const colItems = t.headers.indexOf('items_json'), colUpd = t.headers.indexOf('updated_at');
  const byCode = {};
  t.rows.forEach(r => { byCode[String(r.member_code)] = r; });
  const fresh = [];
  codes.forEach(c => {
    const json = JSON.stringify(results[c]);
    if (byCode[c]) { byCode[c].items_json = json; byCode[c].updated_at = now; }
    else fresh.push(c);
  });
  if (t.rows.length) {
    const lo = Math.min.apply(null, t.rows.map(r => r._row)), hi = Math.max.apply(null, t.rows.map(r => r._row));
    const sorted = {}; t.rows.forEach(r => { sorted[r._row] = r; });
    const block = [];
    for (let row = lo; row <= hi; row++) {
      const r = sorted[row];
      block.push(r ? [r.items_json, r.updated_at] : ['', '']);
    }
    if (colUpd === colItems + 1) sh.getRange(lo, colItems + 1, block.length, 2).setValues(block);
    else {
      sh.getRange(lo, colItems + 1, block.length, 1).setValues(block.map(x => [x[0]]));
      sh.getRange(lo, colUpd + 1, block.length, 1).setValues(block.map(x => [x[1]]));
    }
  }
  if (fresh.length) {
    const data = fresh.map(c => t.headers.map(h => h === 'member_code' ? c : h === 'items_json' ? JSON.stringify(results[c]) : h === 'updated_at' ? now : ''));
    sh.getRange(sh.getLastRow() + 1, 1, data.length, t.headers.length).setValues(data);
  }
  invalidate_('Suggestions');
}

/** Tính và ghi gợi ý cho một người (hồ sơ vừa hoàn thiện, vừa sửa tiêu chí). */
function recomputeFor_(code, pool, neighbors) {
  pool = pool || eligibleProfiles_();
  neighbors = neighbors || neighborsMap_();
  const items = computeSuggestions_(code, pool, neighbors);
  const res = {}; res[String(code)] = items;
  saveSuggestions_(res);
  return items;
}

/** Thẻ hồ sơ hiển thị khi CHƯA kết nối. Không có tên, SĐT, ảnh gốc. */
function cardOf_(p, score, viewerProfile) {
  const photo = find_('Photos', x => String(x.member_code) === String(p.member_code) && Number(x.position) === 1);
  const mode = p.photo_visibility || 'blur';
  const card = {
    member_code: String(p.member_code),
    age: ageFrom_(p.birth_date),
    birth_year: birthYear_(p.birth_date),
    gender: p.gender,
    province_code: String(p.province_code || ''),
    ward_code: String(p.ward_code || ''),
    ward_label: wardLabel_(p.ward_code),
    job_group: p.job_group || '',
    bio: p.bio || '',
    photo_mode: mode,
    photo_url: photo ? publicUrl_(mode === 'light' ? photo.blur_light_file_id : photo.blur_file_id) : '',
    same_province: !!(viewerProfile && String(viewerProfile.province_code) === String(p.province_code)),
  };
  if (bool_(cfg_('show_match_score')) && score !== undefined) card.score = score;
  return card;
}

/** match.list: thẻ gợi ý, 20 thẻ/trang, lọc theo giới tính, tuổi, tỉnh, xã, thông tin khác. */
function apiMatchList_(ctx, data) {
  const me = profileOf_(ctx.code);
  if (!me || me.review_status !== 'approved') throw apiError_('PROFILE_NOT_APPROVED', 'Hồ sơ của bạn chưa hoàn thiện');
  const quota = quotaOf_(ctx.member);
  if (quota.connections_left <= 0) return { items: [], total: 0, quota: quota, limit_reached: true };

  const f = data.filters || {};
  let items;
  if (data.mode === 'search') {
    // Tìm kiếm tự do: mọi hồ sơ hoàn thiện, không cần đạt ngưỡng điểm gợi ý; người hợp tiêu chí hơn đứng trước
    items = searchPool_(ctx.code, f);
  } else {
    const row = byKey_('Suggestions', 'member_code', ctx.code);
    items = row ? parseJson_(row.items_json, []) : recomputeFor_(ctx.code);
  }
  const exclude = excludedFor_(ctx.code);
  const profiles = {};
  rows_('Profiles').forEach(p => { profiles[String(p.member_code)] = p; });
  const members = {};
  rows_('Members').forEach(m => { members[String(m.member_code)] = m; });

  const sb = sandboxSet_();
  items = items.filter(([code]) => {
    const p = profiles[code], m = members[code];
    if (!sameSide_(ctx.code, code, sb)) return false;
    if (!p || !m || p.review_status !== 'approved' || !isActiveMember_(m) || exclude[code]) return false;
    const q = quotaOf_(m);
    if (q.connections_left <= 0 || q.received_today >= cfgNum_('invites_received_per_day')) return false;
    const age = ageFrom_(p.birth_date);
    if (f.gender && p.gender !== f.gender) return false;
    if (f.age_min && age < Number(f.age_min)) return false;
    if (f.age_max && age > Number(f.age_max)) return false;
    if (f.birth_year && birthYear_(p.birth_date) !== Number(f.birth_year)) return false;
    if (f.province_code && String(p.province_code) !== String(f.province_code)) return false;
    if (f.ward_code && String(p.ward_code) !== String(f.ward_code)) return false;
    if (f.job_group && p.job_group !== f.job_group) return false;
    if (f.marital && p.marital !== f.marital) return false;
    if (f.education_min && Number(p.education_tier) < Number(f.education_min)) return false;
    if (f.keyword) {
      const kw = stripVn_(f.keyword);
      if (stripVn_([p.bio, p.job_title].join(' ')).indexOf(kw) < 0) return false;
    }
    return true;
  });
  const page = Math.max(1, Number(data.page) || 1);
  const slice = items.slice((page - 1) * 20, page * 20);
  return { items: slice.map(([code, score]) => cardOf_(profiles[code], score, me)), total: items.length, page: page, quota: quota, mode: data.mode === 'search' ? 'search' : 'suggest' };
}

/** Danh sách cho tìm kiếm tự do: [code, điểm] của mọi hồ sơ đủ điều kiện, đúng giới tính cần tìm (bộ lọc hoặc theo hồ sơ của mình). */
function searchPool_(code, f) {
  const pool = eligibleProfiles_();
  const neighbors = neighborsMap_();
  const me = pool.find(p => p.member_code === String(code));
  const mine = profileOf_(code) || {};
  const seeking = f.gender ? [f.gender] : parseJson_(mine.seeking_genders, []);
  const out = [];
  const sb = sandboxSet_();
  pool.forEach(o => {
    if (o.member_code === String(code) || !sameSide_(code, o.member_code, sb)) return;
    if (seeking.length && seeking.indexOf(o.gender) < 0) return;
    const s = me ? pairScore_(me, o, neighbors) : null;
    out.push([o.member_code, s === null ? 0 : s, String(o.updated_at || '')]);
  });
  out.sort((x, y) => (y[1] - x[1]) || y[2].localeCompare(x[2]));
  return out.map(x => [x[0], x[1]]);
}

/** Những người không được hiện với viewer: đã chặn, đã kết nối, đang có lời mời chờ, vừa bị từ chối. */
function excludedFor_(code) {
  const ex = {};
  rows_('Blocks').forEach(b => {
    if (String(b.blocker_code) === code) ex[String(b.blocked_code)] = 1;
    if (String(b.blocked_code) === code) ex[String(b.blocker_code)] = 1;
  });
  rows_('Connections').forEach(c => {
    if (String(c.code_a) === code) ex[String(c.code_b)] = 1;
    if (String(c.code_b) === code) ex[String(c.code_a)] = 1;
  });
  const cooldown = cfgNum_('decline_cooldown_days') * 864e5;
  rows_('Invitations').forEach(i => {
    const mine = String(i.from_code) === code, theirs = String(i.to_code) === code;
    if (!mine && !theirs) return;
    const other = mine ? String(i.to_code) : String(i.from_code);
    if (i.status === 'pending') ex[other] = 1;
    if (i.status === 'declined' && mine && Date.now() - parseIso_(i.responded_at).getTime() < cooldown) ex[other] = 1;
  });
  return ex;
}
