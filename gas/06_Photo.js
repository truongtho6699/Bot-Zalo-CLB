/**
 * Ảnh hồ sơ trên Google Drive của CLB.
 *  - Original/<mã hồ sơ>/: ảnh gốc, riêng tư, chỉ trả qua API photo.original.
 *  - Blur/ và BlurLight/: ảnh mờ của ảnh chính, chia sẻ "ai có link đều xem được".
 * App tự tạo bản mờ (mờ 90% và mờ nhẹ 30%) trước khi tải lên, server không xử lý ảnh.
 */

const MAX_B64 = 3 * 1024 * 1024;

function photoRoot_() {
  let id = cfg_('photo_folder_id');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* tạo lại */ } }
  const f = DriveApp.createFolder('CLB_Photos');
  setCfg_('photo_folder_id', f.getId());
  return f;
}
function subFolder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
function saveImage_(folder, name, b64) {
  if (!b64) return '';
  const clean = String(b64).replace(/^data:image\/\w+;base64,/, '');
  if (clean.length > MAX_B64) throw apiError_('VALIDATION', 'Ảnh quá lớn, vui lòng chọn ảnh khác');
  const blob = Utilities.newBlob(Utilities.base64Decode(clean), 'image/jpeg', name + '.jpg');
  return folder.createFile(blob).getId();
}
function makePublic_(fileId) {
  if (!fileId) return;
  DriveApp.getFileById(fileId).setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
}
function trashFile_(id) { if (id) { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { /* đã xóa */ } } }
function publicUrl_(fileId) { return fileId ? 'https://lh3.googleusercontent.com/d/' + fileId + '=w720' : ''; }

function photosOf_(code) {
  return filter_('Photos', r => String(r.member_code) === String(code)).sort((a, b) => a.position - b.position);
}
function photoOut_(r) {
  return { position: Number(r.position), blur_url: publicUrl_(r.blur_file_id), blur_light_url: publicUrl_(r.blur_light_file_id) };
}

function apiPhotoUpload_(ctx, data) {
  const pos = Number(data.position);
  if (!(pos >= 1 && pos <= 5)) throw apiError_('VALIDATION', 'Vị trí ảnh từ 1 đến 5');
  if (!data.original) throw apiError_('VALIDATION', 'Thiếu ảnh');
  if (pos === 1 && (!data.blur || !data.blur_light)) throw apiError_('VALIDATION', 'Ảnh chính cần kèm bản mờ');
  const root = photoRoot_();
  const orig = saveImage_(subFolder_(subFolder_(root, 'Original'), ctx.code), ctx.code + '_' + pos + '_' + Date.now(), data.original);
  let blur = '', light = '';
  if (pos === 1) {
    blur = saveImage_(subFolder_(root, 'Blur'), ctx.code + '_blur_' + Date.now(), data.blur);
    light = saveImage_(subFolder_(root, 'BlurLight'), ctx.code + '_light_' + Date.now(), data.blur_light);
    makePublic_(blur); makePublic_(light);
  }
  const old = find_('Photos', r => String(r.member_code) === ctx.code && Number(r.position) === pos);
  if (old) {
    trashFile_(old.original_file_id); trashFile_(old.blur_file_id); trashFile_(old.blur_light_file_id);
    update_('Photos', old, { original_file_id: orig, blur_file_id: blur, blur_light_file_id: light, created_at: nowIso_() });
  } else {
    insert_('Photos', { photo_id: newId_('P'), member_code: ctx.code, position: pos, original_file_id: orig, blur_file_id: blur, blur_light_file_id: light });
  }
  markProfileForReview_(ctx.code);
  return { photos: photosOf_(ctx.code).map(photoOut_) };
}

function apiPhotoDelete_(ctx, data) {
  const pos = Number(data.position);
  if (pos === 1) throw apiError_('VALIDATION', 'Không xóa được ảnh chính, hãy thay ảnh khác');
  const r = find_('Photos', x => String(x.member_code) === ctx.code && Number(x.position) === pos);
  if (r) {
    trashFile_(r.original_file_id);
    deleteRows_('Photos', x => x.photo_id === r.photo_id);
  }
  return { photos: photosOf_(ctx.code).map(photoOut_) };
}

/** Đổi thứ tự ảnh phụ (2–5). Muốn đổi ảnh chính thì tải ảnh mới vào vị trí 1. */
function apiPhotoReorder_(ctx, data) {
  const order = (data.order || []).map(Number);
  const list = photosOf_(ctx.code).filter(p => Number(p.position) > 1);
  if (order.length !== list.length || order.some(p => p < 2)) throw apiError_('VALIDATION', 'Thứ tự ảnh không hợp lệ');
  const byPos = {}; list.forEach(p => { byPos[p.position] = p; });
  order.forEach((oldPos, i) => { if (byPos[oldPos]) update_('Photos', byPos[oldPos], { position: i + 2 }); });
  return { photos: photosOf_(ctx.code).map(photoOut_) };
}

function markProfileForReview_(code) {
  const p = profileOf_(code);
  if (p && p.review_status === 'approved') update_('Profiles', p, { review_status: 'pending', reject_reason: '' });
}

/** Người xem có được xem ảnh gốc của target không. */
function canSeeOriginal_(ctx, target) {
  if (String(target) === ctx.code) return true;
  if (STAFF_ROLES.indexOf(ctx.role) >= 0) return true;
  if (activeConnection_(ctx.code, target)) return true;
  const p = profileOf_(target);
  return !!(p && p.photo_visibility === 'public' && p.review_status === 'approved' && isActiveMember_(ctx.member) && !isBlocked_(ctx.code, target));
}

/** Trả ảnh gốc dạng base64 (app tự phủ watermark mã người xem). */
function apiPhotoOriginal_(ctx, data) {
  const target = String(data.member_code || ctx.code);
  if (!canSeeOriginal_(ctx, target)) throw apiError_('NOT_CONNECTED', 'Bạn chưa được xem ảnh này');
  const r = find_('Photos', x => String(x.member_code) === target && Number(x.position) === Number(data.position || 1));
  if (!r) throw apiError_('VALIDATION', 'Không có ảnh');
  const blob = DriveApp.getFileById(r.original_file_id).getBlob();
  return { data_url: 'data:image/jpeg;base64,' + Utilities.base64Encode(blob.getBytes()), viewer: ctx.code };
}
