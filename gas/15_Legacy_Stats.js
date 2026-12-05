/** Nhập hội viên cũ và báo cáo thống kê. */

/**
 * Nhập từ tab Import_Legacy (mỗi dòng một hội viên, giữ nguyên mã hồ sơ cũ).
 * Tạo Members (active, hạn theo dữ liệu CLB), Profiles đã duyệt, sao ảnh từ link (nếu có),
 * mã kích hoạt 30 ngày và tin nhắn vào tab Import_Messages để admin gửi.
 * Bản mờ của ảnh cũ: hội viên được yêu cầu tải lại ảnh chính khi kích hoạt (app tự tạo bản mờ).
 */
function menuImportLegacy() {
  const rows = rows_('Import_Legacy').filter(r => r.member_code && !byKey_('Members', 'member_code', r.member_code));
  let n = 0;
  const started = Date.now();
  rows.forEach(r => {
    if (Date.now() - started > 5 * 60 * 1000) return;
    const code = String(r.member_code).trim();
    const gender = /^n(u|ữ)/i.test(String(r.gender)) || r.gender === 'female' ? 'female' : 'male';
    insert_('Members', { member_code: code, role: ROLE.MEMBER, status: 'active', full_name: r.full_name, phone: normalizePhone_(r.phone),
      gender: gender, package_code: r.package_code || '', expires_at: r.expires_at ? String(r.expires_at).slice(0, 10) + 'T23:59:59' : '', bonus_connections: 0 });
    insert_('Profiles', { member_code: code, display_name: r.full_name, gender: gender, seeking_genders: JSON.stringify([gender === 'male' ? 'female' : 'male']),
      birth_date: String(r.birth_date || '').slice(0, 10), province_code: r.province_code || '', ward_code: r.ward_code || '', marital: r.marital || '',
      job_title: r.job_title || '', bio: String(r.bio || '').slice(0, 200), photo_visibility: 'blur', zalo_phone: normalizePhone_(r.phone),
      review_status: 'draft' });
    const folder = subFolder_(subFolder_(photoRoot_(), 'Original'), code);
    ['photo_url_1', 'photo_url_2', 'photo_url_3'].forEach((k, i) => {
      if (!r[k]) return;
      try {
        const blob = UrlFetchApp.fetch(r[k]).getBlob().setName(code + '_' + (i + 1) + '.jpg');
        const id = folder.createFile(blob).getId();
        insert_('Photos', { photo_id: newId_('P'), member_code: code, position: i + 1, original_file_id: id, blur_file_id: '', blur_light_file_id: '' });
      } catch (e) { log_('import', 'photo_fail', code, String(e.message)); }
    });
    const act = createActivationCode_(code, cfgNum_('legacy_code_days'), 'import');
    insert_('Import_Messages', { member_code: code, phone: normalizePhone_(r.phone), activation_code: act, message: activationMessage_(r.full_name, code, act), sent_status: 'chưa gửi' });
    n++;
  });
  toast_('Đã nhập ' + n + ' hội viên. ' + (rows.length > n ? 'Còn ' + (rows.length - n) + ' dòng, bấm lại để nhập tiếp.' : ''));
}

/** Báo cáo: ghi vào file CLB_Stats (tự tạo lần đầu). Chạy 04:00 hằng ngày hoặc từ menu. */
function jobBuildStats() {
  let statsId = cfg_('stats_spreadsheet_id');
  let st;
  try { st = SpreadsheetApp.openById(statsId); } catch (e) {
    st = SpreadsheetApp.create('CLB_Stats');
    setCfg_('stats_spreadsheet_id', st.getId());
  }
  const members = rows_('Members').filter(m => !m.deleted_at && m.role === ROLE.MEMBER);
  const byCode = {}; members.forEach(m => { byCode[String(m.member_code)] = m; });
  const write = (name, header, data) => {
    let sh = st.getSheetByName(name) || st.insertSheet(name);
    sh.clearContents();
    sh.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold');
    if (data.length) sh.getRange(2, 1, data.length, header.length).setValues(data);
    sh.setFrozenRows(1);
  };

  // 1. Tổng quan
  const active = members.filter(isActiveMember_);
  const soon = active.filter(m => parseIso_(m.expires_at).getTime() - Date.now() < 30 * 864e5);
  write('Tổng quan', ['Chỉ số', 'Giá trị'], [
    ['Cập nhật', nowIso_()], ['Hội viên còn hạn', active.length], ['Sắp hết hạn trong 30 ngày', soon.length],
    ['Khách đăng ký mới (chưa xử lý)', filter_('Leads', l => l.status === 'new').length],
    ['Hồ sơ chờ duyệt', filter_('Profiles', p => p.review_status === 'pending').length],
    ['Cặp đang kết nối', filter_('Connections', c => c.status === 'active').length],
    ['Lời mời đang chờ', filter_('Invitations', i => i.status === 'pending').length],
    ['Báo cáo vi phạm chưa xử lý', filter_('Reports', r => r.status === 'open').length],
  ]);

  // 2. Các cặp đang kết nối (mã hai bên)
  write('Cặp đang kết nối', ['Mã A', 'Mã B', 'Ngày kết nối'],
    filter_('Connections', c => c.status === 'active').map(c => [String(c.code_a), String(c.code_b), String(c.created_at).slice(0, 10)]));

  // 3. Từng hội viên: lời mời đã gửi, bị từ chối, lượt kết nối
  const sent = {}, declined = {}, received = {};
  rows_('Invitations').forEach(i => {
    const f = String(i.from_code), t = String(i.to_code);
    sent[f] = (sent[f] || 0) + 1; received[t] = (received[t] || 0) + 1;
    if (i.status === 'declined') declined[f] = (declined[f] || 0) + 1;
  });
  const perMember = members.map(m => {
    const q = quotaOf_(m);
    const label = q.connections_left <= 0 ? 'đã hết lượt' : (q.near_limit ? 'sắp hết lượt' : '');
    return [String(m.member_code), m.gender === 'female' ? 'Nữ' : 'Nam', sent[m.member_code] || 0, declined[m.member_code] || 0,
      received[m.member_code] || 0, q.connections_used + '/' + q.connections_max, label, String(m.expires_at).slice(0, 10)];
  });
  write('Theo hội viên', ['Mã', 'Giới tính', 'Lời mời đã gửi', 'Bị từ chối', 'Lời mời đã nhận', 'Lượt kết nối', 'Trạng thái lượt', 'Hết hạn'], perMember);

  // 4. Hết lượt / sắp hết lượt (nam và nữ)
  write('Sắp hết, đã hết lượt', ['Mã', 'Giới tính', 'Lượt kết nối', 'Trạng thái'],
    perMember.filter(r => r[6]).map(r => [r[0], r[1], r[5], r[6]]));

  // 5. Hội viên mới theo tháng, nam/nữ
  const months = {};
  members.forEach(m => {
    const k = String(m.activated_at || m.created_at).slice(0, 7);
    if (!k) return;
    months[k] = months[k] || { male: 0, female: 0 };
    months[k][m.gender === 'female' ? 'female' : 'male']++;
  });
  write('Hội viên mới theo tháng', ['Tháng', 'Nam', 'Nữ', 'Tổng'],
    Object.keys(months).sort().reverse().map(k => [k, months[k].male, months[k].female, months[k].male + months[k].female]));

  // 6. Doanh thu theo tháng (từ Subscriptions do admin ghi)
  const rev = {};
  rows_('Subscriptions').forEach(s => { const k = String(s.created_at).slice(0, 7); rev[k] = (rev[k] || 0) + (Number(s.amount) || 0); });
  write('Thực thu theo tháng', ['Tháng', 'Số tiền'], Object.keys(rev).sort().reverse().map(k => [k, rev[k]]));

  // 7. Sự kiện
  write('Sự kiện', ['Mã', 'Tên', 'Ngày', 'Trạng thái', 'Đăng ký', 'Có mặt'], rows_('Events').map(ev => {
    const regs = filter_('EventRegistrations', r => r.event_id === ev.event_id);
    return [ev.event_id, ev.title, String(ev.start_at).slice(0, 10), ev.status,
      regs.filter(r => r.status !== 'cancelled').length, regs.filter(r => r.status === 'attended').length];
  }));
  if (st.getSheetByName('Sheet1') && st.getSheets().length > 1) st.deleteSheet(st.getSheetByName('Sheet1'));
}
