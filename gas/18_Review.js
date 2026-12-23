/**
 * Khu dữ liệu mẫu cho bộ phận kiểm duyệt Zalo.
 *
 * - Tài khoản kiểm duyệt: mã hội viên trong Config auto_approve_members.
 * - Hồ sơ mẫu: hội viên có zalo_id bắt đầu bằng "demo-" (không gắn tài khoản Zalo thật).
 * Hai nhóm này là "khu mẫu": chỉ thấy nhau, hội viên thật không thấy họ và họ không thấy hội viên thật.
 * Hồ sơ mẫu tự đồng ý khi được mời, để người kiểm duyệt thử trọn luồng kết nối.
 * Sự kiện mẫu (created_by = "demo") chỉ hiện trong khu mẫu.
 */
const DEMO_PREFIX = 'demo-';

function reviewCodes_() {
  const o = {};
  String(cfg_('auto_approve_members') || '').split(/[\s,;]+/).filter(Boolean).forEach(c => { o[c] = 1; });
  return o;
}

function isDemoMember_(m) { return !!m && String(m.zalo_id || '').indexOf(DEMO_PREFIX) === 0; }

/** Tập mã thuộc khu mẫu (tài khoản kiểm duyệt + hồ sơ mẫu). */
function sandboxSet_() {
  const s = reviewCodes_();
  rows_('Members').forEach(m => { if (isDemoMember_(m)) s[String(m.member_code)] = 1; });
  return s;
}

function inSandbox_(code, set) { return !!(set || sandboxSet_())[String(code)]; }
function sameSide_(a, b, set) { set = set || sandboxSet_(); return !!set[String(a)] === !!set[String(b)]; }

/** Khu mẫu chỉ thấy sự kiện mẫu; hội viên thật chỉ thấy sự kiện thật. */
function eventVisibleTo_(ev, code, set) {
  return (String(ev.created_by) === 'demo') === inSandbox_(code, set);
}

/** Tài khoản kiểm duyệt (mã trong auto_approve_members) đang đăng nhập. */
function isReviewer_(ctx) { return !!(ctx && ctx.code && reviewCodes_()[String(ctx.code)]); }

/**
 * Chạy một lệnh API. Với tài khoản kiểm duyệt, mọi lệnh admin.* chỉ được thao tác và chỉ thấy dữ liệu khu mẫu.
 */
function runRoute_(action, route, ctx, data, token) {
  if (action.indexOf('admin.') !== 0 || !isReviewer_(ctx)) return route.fn(ctx, data, token);
  const sb = sandboxSet_();
  const deny = () => { throw apiError_('FORBIDDEN', 'Tài khoản kiểm duyệt chỉ thao tác được trên dữ liệu mẫu'); };
  const demoLead = id => { const l = byKey_('Leads', 'lead_id', id); return !!l && String(l.zalo_id).indexOf(DEMO_PREFIX) === 0; };
  const demoEvent = id => { const e = byKey_('Events', 'event_id', id); return !!e && String(e.created_by) === 'demo'; };
  if (action === 'admin.role.set') deny();
  // Không cho khóa, gỡ liên kết chính các tài khoản kiểm duyệt (tránh tự chặn nhau khi đang xét duyệt)
  if (['admin.member.lock', 'admin.member.unlink'].indexOf(action) >= 0 && reviewCodes_()[String(data.member_code)]) deny();
  if (data.member_code !== undefined && data.member_code !== '' && !sb[String(data.member_code)]) deny();
  if (data.lead_id && !demoLead(data.lead_id)) deny();
  if (data.event_id && !demoEvent(data.event_id)) deny();
  if (data.report_id) { const r = byKey_('Reports', 'report_id', data.report_id); if (!r || !sb[String(r.target_code)]) deny(); }
  if (data.photo_id) { const ph = byKey_('Photos', 'photo_id', data.photo_id); if (!ph || !sb[String(ph.member_code)]) deny(); }

  let out = route.fn(ctx, data, token);
  const inSb = x => sb[String(x.member_code)];
  switch (action) {
    case 'admin.review.list': case 'admin.member.search': out = out.filter(inSb); break;
    case 'admin.lead.list': out = out.filter(l => demoLead(l.lead_id)); break;
    case 'admin.report.list': out = out.filter(r => sb[String(r.target_code)] || sb[String(r.reporter_code)]); break;
    case 'admin.photo.blurQueue': { const items = out.items.filter(inSb); out = { total: items.length, items: items }; break; }
    case 'admin.summary':
      out = {
        review: filter_('Profiles', p => p.review_status === 'pending' && sb[String(p.member_code)]).length,
        leads: filter_('Leads', l => l.status === 'new' && String(l.zalo_id).indexOf(DEMO_PREFIX) === 0).length,
        reports: filter_('Reports', r => r.status === 'open' && sb[String(r.target_code)]).length,
        blur: 0, stats_url: '',
      };
      break;
    case 'admin.event.save': {
      const ev = byKey_('Events', 'event_id', out.event_id);
      if (ev && String(ev.created_by) !== 'demo') update_('Events', ev, { created_by: 'demo' });
      break;
    }
    case 'admin.member.create': {
      const m = memberByCode_(out.member_code);
      if (m && !m.zalo_id) update_('Members', m, { zalo_id: DEMO_PREFIX + 'new-' + m.member_code });
      break;
    }
  }
  return out;
}

/**
 * Tạo dữ liệu mẫu cho tài khoản kiểm duyệt (chạy từ trình soạn thảo Apps Script). Chạy lại không tạo trùng.
 * reviewers: { male: '5', female: '6' } là mã hội viên kiểm duyệt cần có lời mời, kết nối sẵn.
 */
function seedReviewData(reviewers) {
  reviewers = reviewers || { male: '5', female: '6' };
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Đang bận, thử lại');
  try {
    if (find_('Members', m => isDemoMember_(m))) return 'Đã có dữ liệu mẫu';
    const now = nowIso_(), exp = addDaysIso_(365), termsVer = String(cfg_('terms_version'));
    const F = [
      ['Lan', '1994-03-12', 'P08', '15853', 'teacher', 'Giáo viên mầm non, thích nấu ăn và trồng rau. Mong gặp người hiền lành, yêu gia đình.', ['family', 'gentle', 'sincere']],
      ['Hương', '1991-07-25', 'P08', '14797', 'office', 'Nhân viên kế toán, sống giản dị, cuối tuần hay về quê thăm bố mẹ.', ['responsible', 'thrifty', 'family']],
      ['Mai', '1996-11-02', 'P09', '', 'health', 'Điều dưỡng, vui vẻ, thích đi bộ buổi sáng và nuôi mèo.', ['humor', 'understanding', 'sporty']],
      ['Thảo', '1989-01-18', 'P01', '', 'business', 'Kinh doanh nhỏ, tự lập. Muốn tìm người trưởng thành, biết chia sẻ.', ['hardworking', 'ambitious', 'loyal']],
      ['Ngọc', '1993-05-30', 'P08', '', 'finance', 'Làm ngân hàng, thích du lịch và đọc sách.', ['travel', 'sincere', 'problem_solver']],
      ['Hà', '1990-09-09', 'P19', '', 'worker', 'Công nhân may, chăm chỉ, đã có một bé gái, mong người thương cả hai mẹ con.', ['hardworking', 'family', 'loyal']],
    ];
    const M = [
      ['Minh', '1988-04-04', 'P08', '15853', 'engineer', 'Kỹ sư điện, thích chạy bộ và sửa đồ trong nhà. Mong xây dựng gia đình nhỏ.', ['responsible', 'problem_solver', 'family']],
      ['Tuấn', '1990-12-20', 'P08', '', 'business', 'Mở xưởng gỗ nhỏ, thật thà, ít nói nhưng chu đáo.', ['sincere', 'hardworking', 'loyal']],
      ['Hùng', '1986-06-15', 'P09', '', 'public', 'Viên chức, thích câu cá và nấu ăn cuối tuần.', ['gentle', 'understanding', 'family']],
      ['Nam', '1992-02-28', 'P01', '', 'tech', 'Lập trình viên, thích đá bóng, du lịch phượt.', ['sporty', 'travel', 'humor']],
      ['Đức', '1985-10-10', 'P19', '', 'agri', 'Làm trang trại, sống ở quê, mong tìm người hiền lành, chịu khó.', ['hardworking', 'thrifty', 'sincere']],
      ['Long', '1991-08-08', 'P08', '14797', 'health', 'Bác sĩ đa khoa, bận nhưng biết dành thời gian cho gia đình.', ['responsible', 'understanding', 'loyal']],
    ];
    const codes = { female: [], male: [] };
    let next = 901;
    [['female', F, '["male"]'], ['male', M, '["female"]']].forEach(([g, list, seek]) => {
      list.forEach((x, i) => {
        const code = String(next++);
        codes[g].push(code);
        insert_('Members', { member_code: code, zalo_id: DEMO_PREFIX + code, role: ROLE.MEMBER, status: 'active',
          full_name: 'Hồ sơ mẫu kiểm duyệt ' + code, phone: '', gender: g, package_code: 'G12', expires_at: exp,
          bonus_connections: 0, activated_at: now, created_at: now, updated_at: now });
        insert_('Profiles', { member_code: code, display_name: x[0] + ' (hồ sơ mẫu)', gender: g, seeking_genders: seek,
          birth_date: x[1], province_code: x[2], ward_code: x[3], height_cm: g === 'female' ? 155 + i * 2 : 166 + i * 2,
          marital: i === 5 ? 'divorced' : 'single', has_children: i === 5 ? 'yes_live' : 'no', job_group: x[4], job_title: '',
          income_tier: String(2 + (i % 4)), education_tier: String(2 + (i % 3)), traits: JSON.stringify(x[6]), religion: 'none',
          smoking: 'no', drinking: 'sometimes', relocate: 'maybe', want_kids: 'yes', bio: x[5], photo_visibility: 'blur',
          zalo_phone: '', review_status: 'approved', reject_reason: '', reviewed_by: 'demo', reviewed_at: now, updated_at: now });
        insert_('Criteria', { member_code: code, criteria_json: JSON.stringify({ age: { level: 'nice', min: 25, max: 45 } }), updated_at: now });
        insert_('Consents', { member_code: code, doc_type: 'terms', version: termsVer, accepted_at: now });
      });
    });

    // Hồ sơ cho tài khoản kiểm duyệt nữ (nếu chưa có): đã duyệt sẵn, người kiểm duyệt chỉ cần đồng ý điều khoản
    if (reviewers.female && !profileOf_(reviewers.female)) {
      insert_('Profiles', { member_code: reviewers.female, display_name: 'Kiểm duyệt', gender: 'female', seeking_genders: '["male"]',
        birth_date: '1995-05-05', province_code: 'P08', ward_code: '', height_cm: 160, marital: 'single', has_children: 'no',
        job_group: 'office', job_title: '', income_tier: '3', education_tier: '4', traits: '["sincere","family"]', religion: 'none',
        smoking: 'no', drinking: 'no', relocate: 'maybe', want_kids: 'yes', bio: 'Tài khoản kiểm duyệt của Zalo.', photo_visibility: 'blur',
        zalo_phone: '', review_status: 'approved', reject_reason: '', reviewed_by: 'demo', reviewed_at: now, updated_at: now });
      insert_('Criteria', { member_code: reviewers.female, criteria_json: JSON.stringify({ age: { level: 'nice', min: 25, max: 45 } }), updated_at: now });
    }

    // Lời mời và kết nối mẫu
    const ttl = addDaysIso_(cfgNum_('invite_ttl_days'));
    const invite = (from, to, msg, status) => insert_('Invitations', { inv_id: newId_('I'), from_code: from, to_code: to, message: msg,
      status: status, created_at: now, responded_at: status === 'pending' ? '' : now, expires_at: ttl });
    const connect = (a, b, msg) => {
      const inv = invite(a, b, msg, 'accepted');
      insert_('Connections', { conn_id: newId_('C'), code_a: a, code_b: b, inv_id: inv.inv_id, status: 'active', created_at: now });
    };
    if (reviewers.male) {
      const r = String(reviewers.male);
      invite(codes.female[1], r, 'Chào anh, em thấy mình cùng quê Thanh Hóa, muốn làm quen ạ.', 'pending');
      invite(codes.female[2], r, 'Chào anh, em cũng thích đi bộ buổi sáng.', 'pending');
      connect(codes.female[0], r, 'Chào anh, rất vui được làm quen.');
    }
    if (reviewers.female) {
      const r = String(reviewers.female);
      invite(codes.male[1], r, 'Chào em, anh ở Thanh Hóa, muốn làm quen với em.', 'pending');
      invite(codes.male[2], r, 'Chào em, mình cùng thích nấu ăn.', 'pending');
      connect(codes.male[0], r, 'Chào em, rất vui được làm quen.');
    }

    // Khách đăng ký mẫu cho trang Quản trị
    [['Phạm Thu Trang', 'female', 'P08', 'Muốn tìm người chín chắn, cùng quê Thanh Hóa.'],
     ['Nguyễn Văn Hải', 'male', 'P09', 'Đi làm xa, muốn CLB giới thiệu người hiền lành.'],
     ['Lê Thị Hoa', 'female', 'P19', 'Đã ly hôn, có một bé, mong gặp người thật lòng.']].forEach((x, i) =>
      insert_('Leads', { lead_id: newId_('L'), zalo_id: DEMO_PREFIX + 'lead-' + (i + 1), phone: '', full_name: x[0] + ' (khách mẫu)', gender: x[1],
        province_code: x[2], need: x[3], package_interest: 'G6', photo_file_id: '', status: 'new', assignee: '', note: '', created_at: now, updated_at: now }));

    // Sự kiện mẫu: một sắp tới (mở đăng ký), một đã diễn ra
    const day = n => { const d = new Date(Date.now() + n * 864e5); d.setHours(9, 0, 0, 0); return Utilities.formatDate(d, 'Asia/Ho_Chi_Minh', "yyyy-MM-dd'T'HH:mm:ss"); };
    const evUp = insert_('Events', { event_id: newId_('E'), title: 'Cà phê làm quen cuối tuần (sự kiện mẫu)',
      description: 'Buổi gặp mặt nhỏ 20 người tại quán cà phê, có người dẫn dắt làm quen. Đây là sự kiện mẫu dành cho bộ phận kiểm duyệt.',
      start_at: day(10), end_at: day(10).replace('09:00', '11:30'), location: 'Thành phố Thanh Hóa', capacity: 20,
      register_deadline: day(8), recap: '', recap_photo_ids: '[]', status: 'open', created_by: 'demo', created_at: now, updated_at: now });
    insert_('Events', { event_id: newId_('E'), title: 'Dã ngoại làm quen (sự kiện mẫu)',
      description: 'Buổi dã ngoại cho hội viên, có trò chơi nhóm và ăn trưa chung.', start_at: day(-20), end_at: day(-20).replace('09:00', '16:00'),
      location: 'Sầm Sơn, Thanh Hóa', capacity: 30, register_deadline: day(-22), recap: 'Buổi dã ngoại có 24 hội viên tham gia, 5 cặp đã kết nối sau sự kiện.',
      recap_photo_ids: '[]', status: 'closed', created_by: 'demo', created_at: now, updated_at: now });
    codes.female.slice(0, 3).concat(codes.male.slice(0, 3)).forEach(c =>
      insert_('EventRegistrations', { event_id: evUp.event_id, member_code: c, status: 'registered', registered_at: now, updated_at: now }));

    SpreadsheetApp.flush();
    ['Members', 'Profiles', 'Criteria', 'Consents', 'Invitations', 'Connections', 'Events', 'EventRegistrations', 'Leads'].forEach(t => sharedTouch_(t));
    jobRecomputeSuggestions();
    log_('setup', 'seed_review', '', JSON.stringify(codes));
    return 'Đã tạo ' + (codes.female.length + codes.male.length) + ' hồ sơ mẫu';
  } finally { lock.releaseLock(); }
}

/** Bổ sung khách đăng ký mẫu khi dữ liệu mẫu đã được tạo trước đó (chạy từ trình soạn thảo). */
function seedReviewLeads() {
  if (find_('Leads', l => String(l.zalo_id).indexOf(DEMO_PREFIX) === 0)) return 'Đã có khách mẫu';
  const now = nowIso_();
  [['Phạm Thu Trang', 'female', 'P08', 'Muốn tìm người chín chắn, cùng quê Thanh Hóa.'],
   ['Nguyễn Văn Hải', 'male', 'P09', 'Đi làm xa, muốn CLB giới thiệu người hiền lành.'],
   ['Lê Thị Hoa', 'female', 'P19', 'Đã ly hôn, có một bé, mong gặp người thật lòng.']].forEach((x, i) =>
    insert_('Leads', { lead_id: newId_('L'), zalo_id: DEMO_PREFIX + 'lead-' + (i + 1), phone: '', full_name: x[0] + ' (khách mẫu)', gender: x[1],
      province_code: x[2], need: x[3], package_interest: 'G6', photo_file_id: '', status: 'new', assignee: '', note: '', created_at: now, updated_at: now }));
  SpreadsheetApp.flush(); sharedTouch_('Leads');
  return 'Đã tạo 3 khách mẫu';
}

/**
 * Bổ sung lời mời, kết nối mẫu và lượt kết nối cho tài khoản kiểm duyệt (chạy từ trình soạn thảo).
 * codes: mã hội viên kiểm duyệt, VD ['4', '5']. Mỗi tài khoản có ít nhất 2 lời mời đang chờ, 1 kết nối, 10 lượt kết nối cộng thêm.
 */
function seedReviewerSocial(codes) {
  codes = (codes || Object.keys(reviewCodes_())).map(String);
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Đang bận, thử lại');
  const done = [];
  try {
    const now = nowIso_(), ttl = addDaysIso_(cfgNum_('invite_ttl_days'));
    const demos = rows_('Members').filter(isDemoMember_).filter(m => profileOf_(m.member_code));
    codes.forEach(code => {
      const m = memberByCode_(code);
      if (!m) return;
      const p = profileOf_(code);
      const seek = parseJson_(p && p.seeking_genders, [m.gender === 'male' ? 'female' : 'male']);
      const linked = c => !!find_('Invitations', i => (String(i.from_code) === code && String(i.to_code) === c) || (String(i.to_code) === code && String(i.from_code) === c));
      const pool = demos.filter(d => seek.indexOf(profileOf_(d.member_code).gender) >= 0 && !linked(String(d.member_code)));
      const pending = filter_('Invitations', i => String(i.to_code) === code && i.status === 'pending').length;
      const conns = filter_('Connections', c => c.status === 'active' && (String(c.code_a) === code || String(c.code_b) === code)).length;
      const msgs = ['Chào bạn, mình thấy hồ sơ hợp ý, muốn làm quen ạ.', 'Chào bạn, mình cùng ở Thanh Hóa, kết bạn nhé.', 'Rất vui được làm quen với bạn.'];
      let k = 0;
      for (let n = pending; n < 2 && k < pool.length; n++, k++)
        insert_('Invitations', { inv_id: newId_('I'), from_code: String(pool[k].member_code), to_code: code, message: msgs[n % 3], status: 'pending',
          created_at: now, responded_at: '', expires_at: ttl });
      if (!conns && k < pool.length) {
        const from = String(pool[k++].member_code);
        const inv = insert_('Invitations', { inv_id: newId_('I'), from_code: from, to_code: code, message: msgs[2], status: 'accepted',
          created_at: now, responded_at: now, expires_at: ttl });
        insert_('Connections', { conn_id: newId_('C'), code_a: from, code_b: code, inv_id: inv.inv_id, status: 'active', created_at: now });
      }
      if ((Number(m.bonus_connections) || 0) < 10) update_('Members', m, { bonus_connections: 10 });
      done.push(code);
    });
    SpreadsheetApp.flush();
    ['Members', 'Invitations', 'Connections'].forEach(t => sharedTouch_(t));
    codes.forEach(c => queueRecompute_(c));
    jobRecomputeQueue();
    return 'Đã bổ sung cho ' + done.join(', ');
  } finally { lock.releaseLock(); }
}
