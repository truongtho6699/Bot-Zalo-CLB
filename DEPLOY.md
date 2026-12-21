# Hướng dẫn triển khai CLB Kết nối

Mọi tài khoản dùng để triển khai là **tài khoản của CLB** (Google, Zalo, Cloudflare). Không ghi token, khóa bí mật hay dữ liệu hội viên vào repo.

Tổng thời gian lần đầu: khoảng 60–90 phút, chưa tính thời gian Zalo duyệt Mini App và quyền lấy số điện thoại.

| Phần | Thư mục | Chạy ở đâu |
|---|---|---|
| Máy chủ API, job định kỳ, menu quản trị | `gas/` | Google Apps Script gắn với Google Sheet của CLB |
| Cầu nối webhook Zalo Bot | `worker/` | Cloudflare Workers (gói miễn phí) |
| Ứng dụng hội viên và quản trị | `miniapp/` | Zalo Mini App |
| Kiểm thử | `tests/` | Máy dev: `node tests/gas-smoke.test.js` |

---

## 1. Google Sheet và Apps Script

### 1.1 Tạo file dữ liệu
1. Đăng nhập Google bằng tài khoản CLB, tạo Google Sheet mới tên `CLB_Data`.
2. Mở **Tiện ích mở rộng → Apps Script**. Đặt tên dự án `CLB Ket noi API`.

### 1.2 Đưa code vào (chọn một cách)

**Cách A – dán tay (không cần cài gì):**
1. Trong Apps Script, **Cài đặt dự án → bật "Hiển thị tệp kê khai appsscript.json"**.
2. Mở `appsscript.json`, thay toàn bộ bằng nội dung `gas/appsscript.json`.
3. Với mỗi file `gas/00_Config.js` … `gas/15_Legacy_Stats.js`: bấm **+ → Tập lệnh**, đặt đúng tên (bỏ đuôi `.js`), dán nội dung. Giữ đúng thứ tự số. Xóa file `Mã.gs` mặc định.

**Cách B – clasp (khuyên dùng khi cập nhật thường xuyên):**
```bash
npm i -g @google/clasp
clasp login                       # đăng nhập tài khoản Google của CLB
cp .clasp.json.example .clasp.json
# sửa scriptId trong .clasp.json (Apps Script → Cài đặt dự án → Mã tập lệnh)
clasp push
```

### 1.3 Cài đặt lần đầu
1. Quay lại Google Sheet, tải lại trang. Xuất hiện menu **Góc Kết Nối**.
2. Chọn **1. Cài đặt lần đầu**, cấp quyền khi Google hỏi (Sheets, Drive, gọi mạng ngoài, trình kích hoạt).
   Script tạo đủ các tab, danh mục 34 tỉnh/thành, gói mẫu G3/G6/G12 và thư mục `CLB_Photos` trên Drive.
3. Sửa tab **Packages**: tên gói, số ngày, giá.
4. Sửa tab **Config** (cột `value`):

| key | Nội dung |
|---|---|
| `club_name` | Tên CLB hiển thị |
| `owner_zalo_id` | Zalo ID của chủ CLB (xem mục 4.4) |
| `mini_app_url` | Link Mini App sau khi có App ID, dạng `https://zalo.me/s/<APP_ID>/` |
| `bot_chat_url` | Link mở chat với Zalo Bot |
| `invites_per_day`, `invites_received_per_day` | 4 / 4 |
| `max_connections_lifetime_male` / `_female` | 4 / 10 |
| `invite_ttl_days`, `decline_cooldown_days` | 5 / 30 |
| `match_threshold` | 65 |
| `show_match_score` | FALSE (CLB chốt không hiện % hợp) |
| `banned_words` | Từ cấm trong lời nhắn, cách nhau dấu phẩy |

5. Xã/phường (không bắt buộc): thêm dòng vào tab **Catalogs** với `catalog = ward`, `code` = mã xã, `label` = tên, `parent_code` = mã tỉnh (P01…P34). Tỉnh giáp ranh cho chấm điểm: tab **ProvinceNeighbors**.

### 1.4 Khóa bí mật
Menu **Góc Kết Nối → 3. Đặt khóa bí mật**, nhập:

| Khóa | Lấy ở đâu |
|---|---|
| `ZALO_APP_SECRET` | developers.zalo.me → ứng dụng gắn với Mini App → Thiết lập → Khóa bí mật (dùng để đổi token lấy số điện thoại) |
| `ZALO_BOT_TOKEN` | bot.zaloplatforms.com → bot của CLB → Token |
| `BOT_FORWARD_KEY` | Tự đặt một chuỗi ngẫu nhiên dài (≥ 32 ký tự). Dùng lại ở Worker |
| `BOT_USERNAME` | Tên bot (không bắt buộc) |

Khóa nằm trong **Script Properties**, không nằm trong Sheet. Đổi khóa bất kỳ lúc nào bằng menu này.

### 1.5 Triển khai Web App
1. Apps Script → **Triển khai → Tùy chọn triển khai mới → Ứng dụng web**.
2. *Thực thi dưới dạng*: **Tôi** (tài khoản CLB). *Người có quyền truy cập*: **Bất kỳ ai**.
3. Bấm Triển khai, chép **URL ứng dụng web** (kết thúc bằng `/exec`). Đây là `GAS_URL` / `VITE_API_URL`.
4. Kiểm tra: mở URL trên trình duyệt, thấy `{"ok":true,"data":{"service":"CLB Kết nối API",...}}`.

> Khi sửa code: **Triển khai → Quản lý bản triển khai → Sửa → Phiên bản mới**. Giữ nguyên URL. Muốn quay lại bản cũ thì chọn phiên bản cũ ở đây.

### 1.6 Job định kỳ
Menu **2. Cài job định kỳ** (chạy một lần). Cài 9 job. Tài khoản Gmail thường được tối đa 90 phút chạy job mỗi ngày; với khoảng 2.000 hội viên các job dùng khoảng 20–30 phút.

| Job | Lịch | Việc |
|---|---|---|
| `jobSendNotifications` | 15 phút | Gửi tin Zalo Bot trong hàng đợi (nhắc hạn, sự kiện) và gửi lại tin lỗi. Tin lời mời, kết nối được gửi ngay khi xảy ra |
| `jobRecomputeQueue` | 10 phút | Tính gợi ý cho hồ sơ vừa hoàn thiện/sửa |
| `jobExpireInvitations` | mỗi giờ | Lời mời quá 5 ngày → hết hạn; nhắc lời mời còn 24 giờ |
| `jobMemberships` | 00:30 | Nhắc gia hạn trước 7 và 1 ngày; đóng lời mời của gói hết hạn |
| `jobRecomputeSuggestions` | 01:00 | Tính lại gợi ý cho toàn bộ hội viên; chưa xong thì tự hẹn lượt tiếp sau 1 phút (`jobRecomputeContinue`) |
| `jobCleanup` | 03:00 | Xóa phiên, mã hết hạn, tin cũ |
| `jobBuildStats` | 04:00 | Cập nhật file báo cáo `CLB_Stats` |
| `jobEvents` | 08:00 | Đóng đăng ký sự kiện quá hạn, nhắc trước 1 ngày |
| `jobBackup` | CN 02:00 | Sao file dữ liệu vào `CLB_Backup`, giữ 8 bản |

---

## 2. Zalo Bot và Cloudflare Worker

### 2.1 Tạo bot
1. Vào bot.zaloplatforms.com bằng tài khoản Zalo của CLB, tạo bot, chép **Token** (đã nhập ở 1.4).
2. Chép link mở chat với bot vào `bot_chat_url` (tab Config).

### 2.2 Triển khai Worker
Cách 1 (trên trang Cloudflare): Workers & Pages → Create → Hello World, đặt tên `clb-bot-bridge` → Deploy → Edit code, dán `worker/src/index.js` → Deploy.
Cách 2 (dòng lệnh): `cd worker && npm install && npx wrangler login && npx wrangler deploy`.

Sau đó vào Worker → Settings → Variables and Secrets, thêm:
| Tên | Loại | Giá trị |
|---|---|---|
| `GAS_URL` | Text | URL `/exec` ở bước 1.5 |
| `BOT_FORWARD_KEY` | Secret | Trùng khóa ở bước 1.4 (Apps Script → Cài đặt dự án → Thuộc tính tập lệnh) |

`BOT_SECRET_TOKEN` không bắt buộc: bỏ trống thì Worker tự sinh từ `BOT_FORWARD_KEY`. Kiểm tra `https://clb-bot-bridge.<ten>.workers.dev/health` trả `"configured":true`.

### 2.3 Đặt webhook cho bot
Mở `https://clb-bot-bridge.<ten>.workers.dev/setup`, dán Token bot, bấm **Nối webhook**. Worker gọi `getMe`, `setWebhook` (kèm secret) và `getWebhookInfo` rồi báo kết quả; Token không được lưu. Thử: nhắn bot một tin bất kỳ, bot trả lời hướng dẫn bật thông báo.

---

## 3. Zalo Mini App

### 3.1 Tạo Mini App và lấy App ID
1. Vào mini.zalo.me bằng tài khoản Zalo của CLB (hoặc tài khoản OA của CLB), **Tạo Mini App**, chép **App ID**.
2. **Cài đặt → Tên miền được phép gọi** (whitelist): thêm
   - `script.google.com`
   - `script.googleusercontent.com`
   - `lh3.googleusercontent.com` (ảnh mờ, ảnh sự kiện)
3. **Quyền**: xin quyền **Số điện thoại** (getPhoneNumber) và **Thông tin người dùng**. Zalo duyệt quyền số điện thoại riêng; trong lúc chờ, hội viên vẫn nhập số tay được.
4. Ghi `https://zalo.me/s/<APP_ID>/` vào `mini_app_url` (tab Config).

### 3.2 Build và đẩy lên Zalo
```bash
cd miniapp
npm install
cp .env.example .env          # sửa VITE_API_URL = URL /exec ở bước 1.5
npx zmp login                 # quét QR bằng Zalo của tài khoản quản lý Mini App
npx zmp deploy                # nhập App ID khi được hỏi, chọn bản Development/Testing
```
Sau khi deploy, mở Mini App bằng link thử nghiệm trên điện thoại. Khi ổn, vào mini.zalo.me chọn phiên bản → **Gửi duyệt** → **Phát hành**.

Chạy thử trên máy: `npm run dev` (ngoài Zalo sẽ không có access token, nên chỉ xem được giao diện lỗi đăng nhập), hoặc `npx zmp start` để xem trong Zalo Mini App Studio.

---

## 4. Kiểm tra trước khi phát hành

1. **Kiểm thử tự động** (máy dev): `node tests/gas-smoke.test.js` → 16 bước đạt.
2. **Chủ CLB**: mở Mini App một lần. Trong tab `Sessions` của Sheet, lấy `zalo_id` mới nhất của bạn, dán vào `owner_zalo_id` (tab Config). Trên Sheet chọn menu **Góc Kết Nối → Đặt PIN quản trị cho chủ CLB** (6–12 chữ số). Mở lại app → mục Tôi → **Quản trị CLB** → nhập PIN.
   CTV/admin: đặt cột `role` trong tab Members, rồi chọn dòng đó và dùng menu **Đặt PIN quản trị cho CTV/admin đang chọn**.

> **Vì sao cần PIN:** Zalo chặn API xác minh người dùng khi gọi từ IP ngoài Việt Nam (lỗi -501), mà máy chủ Google Apps Script đặt ở nước ngoài. App vì vậy gửi ID Zalo lấy trên máy (`getUserID`). Hội viên vẫn phải kích hoạt bằng mã một lần; vai trò quản trị phải thêm PIN. Khi có máy chủ chuyển tiếp ở Việt Nam, đặt `zalo_verify = TRUE` trong Config để xác minh qua Zalo. Nút "Lấy số từ Zalo" cũng bị chặn vì lý do này, nên người dùng nhập số tay.
3. **Hội viên thử**: Quản trị → Hội viên → *Tạo hội viên và mã kích hoạt* → dùng Zalo khác nhập mã → đồng ý điều khoản → hoàn thiện hồ sơ, tải ảnh chính → Lưu hồ sơ.
4. **Hồ sơ tự hoàn thiện**: sau khi lưu đủ trường bắt buộc và ảnh chính, hội viên không cần chờ Admin. Sau tối đa 10 phút job tính gợi ý cập nhật dữ liệu.
5. **Lời mời**: gửi lời mời kèm lời nhắn có số điện thoại → phải bị chặn. Gửi lời nhắn bình thường → bên kia đồng ý → mở hồ sơ đầy đủ, ảnh gốc có watermark mã người xem, nút Nhắn Zalo.
6. **Thông báo**: Tôi → Thông báo qua Zalo → lấy mã → gửi mã cho bot → bot xác nhận.
7. **Sự kiện**: tạo sự kiện mở đăng ký → hội viên còn hạn đăng ký được; Zalo chưa là hội viên chỉ thấy mục *Đã diễn ra*.
8. **Báo cáo**: menu *Cập nhật báo cáo ngay* → mở file `CLB_Stats`.

## 5. Nhập hội viên cũ
1. Dán dữ liệu vào tab **Import_Legacy** (giữ nguyên mã hồ sơ cũ, cột theo tiêu đề có sẵn; `photo_url_1..3` là link ảnh tải được).
2. Menu **Nhập dữ liệu hội viên cũ**. Mỗi lượt chạy tối đa ~5 phút; còn dòng thì bấm lại.
3. Tab **Import_Messages** có sẵn tin nhắn kèm mã kích hoạt (hạn 30 ngày) để gửi từng hội viên. Hội viên cũ cần tải lại ảnh chính trong app để tạo bản mờ.

### 5.1 Ảnh mờ cho hội viên cũ
Ảnh nhập từ dữ liệu cũ chỉ có bản gốc. Admin mở Mini App → Quản trị → **Ảnh mờ hội viên cũ**, bấm tạo (20 ảnh mỗi lượt, giữ màn hình mở). App tải ảnh gốc, tạo bản mờ 90% và 30% trên điện thoại rồi gửi lên.

### 5.2 Cập nhật danh mục (bản 08/12/2026)
Sau khi dán code mới vào Apps Script, chạy menu **Góc Kết Nối → Cập nhật danh mục theo bản CLB chốt** một lần: thay danh mục nghề (14), tính cách (16), hôn nhân, thu nhập, tiêu chí đặc biệt; đổi mã tính cách cũ trong hồ sơ; ghi bảng tỉnh giáp ranh. 3.321 xã/phường nằm sẵn trong code (`16_Data_Wards`), app tải theo từng tỉnh và tìm được theo tên huyện cũ. Cột hồ sơ mới (`drinking`, `relocate`, `want_kids`) tự thêm vào tab Profiles.

## 6. Vận hành và an toàn
- **Quyền của CLB**: Sheet, Apps Script, Drive ảnh, Worker, Bot, Mini App đều nằm trên tài khoản CLB. Người phát triển chỉ được thêm làm cộng tác viên và CLB có thể gỡ bất kỳ lúc nào.
- **Đổi khóa**: Zalo App Secret và Bot Token đổi trên trang Zalo rồi nhập lại bằng menu 3; `BOT_FORWARD_KEY` đổi đồng thời ở menu 3 và `wrangler secret put`.
- **Quay lại bản cũ**: Apps Script (Quản lý bản triển khai), Mini App (chọn phiên bản cũ trên mini.zalo.me), Worker (`npx wrangler rollback`).
- **Sao lưu**: thư mục `CLB_Backup` giữ 8 bản tuần gần nhất. Có thể tải về hoặc sao sang Drive khác.
- **Xóa dữ liệu**: hội viên tự xóa trong app (Tôi → Xóa tài khoản). Yêu cầu qua CLB: Quản trị xử lý trong 20 ngày (30 ngày nếu cần bên thứ ba cùng xóa).
- **Giới hạn**: Apps Script + Sheets phù hợp đến khoảng 3.000 hội viên hoạt động. Vượt mức này nên chuyển dữ liệu sang cơ sở dữ liệu (Supabase hoặc Cloudflare D1); API giữ nguyên nên Mini App không phải viết lại.
