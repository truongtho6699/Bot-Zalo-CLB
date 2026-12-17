/**
 * CLB Kết nối – cấu hình chung.
 * Tên tab và cột của file CLB_Data. Đổi tên cột ở đây thì phải chạy lại "Cài đặt lần đầu".
 */

const SHEETS = {
  Config: ['key', 'value', 'note'],
  Members: ['member_code', 'zalo_id', 'role', 'status', 'full_name', 'phone', 'gender', 'package_code',
    'expires_at', 'bonus_connections', 'activated_at', 'locked_reason', 'deleted_at', 'created_at', 'updated_at'],
  Profiles: ['member_code', 'display_name', 'gender', 'seeking_genders', 'birth_date', 'province_code', 'ward_code',
    'height_cm', 'marital', 'has_children', 'job_group', 'job_title', 'income_tier', 'education_tier', 'traits',
    'religion', 'smoking', 'drinking', 'relocate', 'want_kids', 'bio', 'photo_visibility', 'zalo_phone', 'review_status', 'reject_reason',
    'reviewed_by', 'reviewed_at', 'updated_at'],
  Criteria: ['member_code', 'criteria_json', 'updated_at'],
  Photos: ['photo_id', 'member_code', 'position', 'original_file_id', 'blur_file_id', 'blur_light_file_id', 'created_at'],
  Leads: ['lead_id', 'zalo_id', 'phone', 'full_name', 'gender', 'province_code', 'need', 'package_interest',
    'photo_file_id', 'status', 'assignee', 'note', 'created_at', 'updated_at'],
  Packages: ['package_code', 'name', 'days', 'active', 'note'], // không lưu giá: CLB tư vấn trực tiếp
  Subscriptions: ['sub_id', 'member_code', 'package_code', 'start_at', 'expires_at', 'granted_by', 'created_at'],
  ActivationCodes: ['code', 'member_code', 'expires_at', 'used_at', 'created_by', 'created_at'],
  Sessions: ['token_hash', 'zalo_id', 'member_code', 'created_at', 'expires_at'],
  Consents: ['member_code', 'doc_type', 'version', 'accepted_at'],
  Invitations: ['inv_id', 'from_code', 'to_code', 'message', 'status', 'created_at', 'responded_at', 'expires_at'],
  Connections: ['conn_id', 'code_a', 'code_b', 'inv_id', 'status', 'created_at', 'cancelled_by', 'cancelled_at'],
  Blocks: ['blocker_code', 'blocked_code', 'created_at'],
  Reports: ['report_id', 'reporter_code', 'target_code', 'reason', 'detail', 'status', 'handled_by', 'handled_at', 'created_at'],
  Suggestions: ['member_code', 'items_json', 'updated_at'],
  Notifications: ['notif_id', 'member_code', 'type', 'payload', 'channel', 'status', 'attempts', 'error', 'created_at', 'sent_at'],
  NotifyChannels: ['member_code', 'zalo_id', 'chat_id', 'link_code', 'code_expires_at', 'status', 'linked_at', 'last_error'],
  Events: ['event_id', 'title', 'description', 'start_at', 'end_at', 'location', 'capacity', 'register_deadline',
    'recap', 'recap_photo_ids', 'status', 'created_by', 'created_at', 'updated_at'],
  EventRegistrations: ['event_id', 'member_code', 'status', 'registered_at', 'updated_at'],
  Catalogs: ['catalog', 'code', 'label', 'parent_code', 'sort'],
  WriteQueue: ['q_id', 'action', 'zalo_id', 'data', 'status', 'error', 'created_at', 'done_at'],
  ProvinceNeighbors: ['province_code', 'neighbor_code'],
  Logs: ['at', 'actor', 'action', 'target', 'detail'],
  Import_Legacy: ['member_code', 'full_name', 'phone', 'gender', 'birth_date', 'province_code', 'ward_code',
    'marital', 'job_title', 'bio', 'package_code', 'expires_at', 'photo_url_1', 'photo_url_2', 'photo_url_3'],
  Import_Messages: ['member_code', 'phone', 'activation_code', 'message', 'sent_status', 'created_at'],
};

/** Giá trị mặc định của tab Config. Admin sửa trực tiếp trong Sheet. */
const DEFAULT_CONFIG = {
  owner_zalo_id: ['', 'Zalo ID của admin chính (owner)'],
  terms_version: ['1', 'Tăng số này khi đổi điều khoản; member phải đồng ý lại'],
  match_threshold: ['65', 'Điểm gợi ý tối thiểu (0–100)'],
  invites_per_day: ['4', 'Số lời mời được gửi mỗi ngày'],
  auto_approve_members: ['', 'Mã hội viên được duyệt hồ sơ tự động, cách nhau dấu phẩy (VD tài khoản kiểm duyệt Zalo)'],
  invites_received_per_day: ['4', 'Số lời mời được nhận mỗi ngày'],
  max_connections_lifetime_male: ['4', 'Kết nối được chấp thuận trọn đời – nam'],
  max_connections_lifetime_female: ['10', 'Kết nối được chấp thuận trọn đời – nữ'],
  near_quota_warning_male: ['3', 'Báo "sắp hết lượt" từ mức này – nam'],
  near_quota_warning_female: ['9', 'Báo "sắp hết lượt" từ mức này – nữ'],
  invite_ttl_days: ['5', 'Lời mời tự hết hạn sau số ngày'],
  decline_cooldown_days: ['30', 'Số ngày không được mời lại sau khi bị từ chối'],
  activation_code_days: ['7', 'Hạn mã kích hoạt mới'],
  legacy_code_days: ['30', 'Hạn mã kích hoạt cho hội viên cũ'],
  show_match_score: ['false', 'Không hiện % phù hợp cho hội viên'],
  mini_app_url: ['', 'Link Mini App, ví dụ https://zalo.me/s/<id>/'],
  oa_id: ['4384776961143378304', 'ID Zalo OA của CLB (nút Liên hệ CLB trong app)'],
  bot_chat_url: ['', 'Link mở chat với Zalo Bot của CLB (lấy trên trang quản lý bot)'],
  club_name: ['Góc Kết Nối Yêu Thương', 'Tên hiển thị'],
  admin_pin: ['FALSE', 'TRUE: bắt nhập PIN khi vào Quản trị CLB (an toàn hơn). FALSE: vào thẳng'],
  zalo_verify: ['FALSE', 'TRUE khi có máy chủ chuyển tiếp ở Việt Nam để xác minh token Zalo (Zalo chặn IP nước ngoài)'],
  photo_folder_id: ['', 'Thư mục gốc ảnh trên Drive (tự tạo khi cài đặt)'],
  backup_folder_id: ['', 'Thư mục sao lưu (tự tạo khi cài đặt)'],
  stats_spreadsheet_id: ['', 'File CLB_Stats (tự tạo khi chạy báo cáo lần đầu)'],
  banned_words: ['', 'Từ cấm trong lời nhắn, cách nhau dấu phẩy'],
};

/** Khóa bí mật – lưu trong Script Properties, KHÔNG để trong Sheet. */
const SECRET_KEYS = ['ZALO_APP_SECRET', 'ZALO_BOT_TOKEN', 'BOT_FORWARD_KEY', 'BOT_USERNAME'];

const ROLE = { GUEST: 'guest', MEMBER: 'member', CTV: 'ctv', ADMIN: 'admin', OWNER: 'owner' };
const STAFF_ROLES = [ROLE.CTV, ROLE.ADMIN, ROLE.OWNER];
const ADMIN_ROLES = [ROLE.ADMIN, ROLE.OWNER];

const SESSION_HOURS = 168; // 7 ngày; app lưu phiên trên máy để mở lại không phải đăng nhập
const TZ = 'Asia/Ho_Chi_Minh';
