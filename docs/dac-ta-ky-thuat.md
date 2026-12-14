# Đặc tả kỹ thuật – Zalo Mini App CLB kết nối (v1)

Cập nhật: 05/12/2026 · Bản gốc: [Claude Docs](https://claude.ai/artifact/QUZGAyw9nLB8gd5iu3JBaW)

## Các quyết định đã chốt

Phiên bản 1 dùng Google Sheets + Apps Script + Drive, chạy trên tài khoản của CLB, chạy ổn định đến khoảng 3.000 member (vượt mức này, trên 100 người thao tác cùng lúc, hoặc thao tác phản hồi chậm quá 5 giây thì chuyển dữ liệu sang cơ sở dữ liệu chuyên dụng như Supabase hoặc Cloudflare D1, khoảng 5–25 USD/tháng). Hai người làm quen qua lời mời có ảnh mờ và liên hệ với nhau qua SĐT Zalo. Bảng dưới đây là căn cứ cho mọi phần sau.

| Chủ đề | Quyết định |
| --- | --- |
| Công nghệ | Phương án A: Zalo Mini App + Apps Script + Google Sheets + Google Drive. Không trò chuyện trong app (CLB chốt ngày 05/12/2026: sau khi kết nối, hai bên liên hệ qua link Zalo). Code tách lớp API để sau này có thể chuyển backend |
| Chủ sở hữu | Mọi tài khoản (Google, Mini App, Zalo Bot, Cloudflare, GitHub) đứng tên CLB. Apps Script tạo trong tài khoản Google của CLB, mã nguồn ở kho GitHub của CLB; lập trình viên chỉ có quyền cộng tác và CLB tự cắt được (xem mục Quy trình cắt quyền) |
| Thu phí | Thu bên ngoài app. Admin chọn gói khi kích hoạt, ngày hết hạn tự tính theo gói |
| Vai trò | Khách, Member, CTV, Admin (nhiều admin) |
| Cấp quyền | Admin nâng khách lên member, hoặc tạo sẵn tài khoản kèm mã kích hoạt gửi cho người dùng |
| Member cũ | Nhập hồ sơ member hiện có của CLB vào hệ thống và gửi mã kích hoạt cho từng người (luồng G). Mã hồ sơ cũ được giữ nguyên |
| Hết hạn | Không gửi được lời mời mới, hồ sơ bị ẩn khỏi gợi ý, nhưng **vẫn xem được các kết nối cũ** |
| Mã hồ sơ | Số tự tăng, tiếp nối từ mã lớn nhất trong dữ liệu cũ |
| Giới tính | Chỉ có Nam và Nữ, không có lựa chọn “Khác”. Người dùng chọn giới tính muốn làm quen: khác giới hoặc cùng giới (nam tìm nam, nữ tìm nữ) đều được |
| Tuổi tối thiểu | 18 tuổi, kiểm tra theo ngày sinh khi tạo hồ sơ |
| Địa bàn | Toàn quốc, theo Tỉnh + Xã/phường (đơn vị hành chính mới) |
| Ảnh | 1–5 ảnh. Ảnh chính bắt buộc thấy rõ mặt; admin/CTV từ chối hồ sơ nếu ảnh không đạt. Khi tải ảnh, member chọn chế độ hiển thị: Làm mờ 90% (mặc định), Mờ nhẹ 30% hoặc Công khai |
| Tiêu chí đặc biệt | Người dùng tự chọn từ danh sách tiêu chí tuỳ chọn (cung hoàng đạo, con giáp…) |
| Lời mời | Gửi tối đa 4 lời mời/ngày; nhận tối đa 4 lời mời/ngày. Mỗi member nam tối đa 4 kết nối được chấp thuận trọn đời (member nữ tối đa 10) (gia hạn gói không tính lại, hủy kết nối không trả lượt); đủ lượt thì không được giới thiệu thêm. Hết hạn sau **5 ngày** nếu không được trả lời |
| Lời nhắn kèm lời mời | Có lọc: chặn SĐT, link, tài khoản mạng xã hội và từ ngữ thô tục |
| Trước khi đồng ý | Hai bên như nhau: thấy ảnh theo chế độ người đăng chọn (mặc định mờ 90%), tuổi, địa bàn và đoạn giới thiệu ngắn; không hiện % phù hợp |
| Sau khi đồng ý | Xem toàn bộ hồ sơ; liên hệ qua **SĐT Zalo** mà mỗi người tự điền (app có nút “Nhắn Zalo” mở thẳng cuộc trò chuyện); không trò chuyện trong Mini App |
| Hoạt động của CLB | Hai hoạt động: giao lưu cộng đồng (sự kiện) và giới thiệu người phù hợp; cả hai hiện ở màn Giới thiệu CLB |
| Sự kiện | Admin tạo sự kiện (thời gian, địa điểm, nội dung, số chỗ); chỉ member còn hạn được đăng ký tham dự; khách chỉ xem các sự kiện đã diễn ra (mục Sự kiện CLB) |
| Đăng nhập | Bằng tài khoản Zalo, chỉ trên ứng dụng Zalo điện thoại; mỗi lúc một tài khoản trên một thiết bị theo chính sách Zalo. Dữ liệu nằm trên máy chủ nên đổi máy không mất |
| Thu hồi hồ sơ | Member yêu cầu xóa thì xóa toàn bộ dữ liệu cá nhân trong 20 ngày, hoặc 30 ngày nếu cần bên xử lý dữ liệu, bên thứ ba cùng xóa (Nghị định 356/2025). Hồ sơ hết hạn sau 1 năm xử lý theo quy định CLB |
| Vai trò của admin trong kết nối | Không làm trung gian, không duyệt từng cặp |
| Thông báo | Gửi qua Zalo Bot của CLB. Member bật thông báo một lần trong Mini App; Zalo OA/ZBS chỉ là phương án dự phòng |
| Thống kê | Làm bằng công thức ngay trên Google Sheets, không làm trong app |
| Pháp lý | CLB đã có điều khoản sử dụng và chính sách bảo mật; sẽ bổ sung phần xử lý vi phạm. Người dùng phải bấm chấp thuận điều khoản trước khi điền thông tin |

## Kiến trúc và công nghệ

App chỉ gọi một Web App Apps Script. Apps Script là nơi duy nhất được đọc và ghi Sheets/Drive, và cũng là nơi duy nhất gọi Zalo Graph API và Zalo Bot API. Riêng webhook của bot đi qua một Cloudflare Worker nhỏ để kiểm tra secret rồi chuyển tiếp về Apps Script.

```mermaid
flowchart TB
    subgraph Client["Zalo Mini App"]
        M["Khách, member: hồ sơ, gợi ý,<br/>lời mời, kết nối, bật thông báo"]
        A["Màn quản trị (trong app)<br/>CTV, admin: duyệt hồ sơ, lead,<br/>nâng quyền, mã kích hoạt"]
    end
    API["Apps Script Web App (API + job định kỳ)<br/>Xác minh phiên · kiểm tra vai trò và kết nối · chỉ trả trường được phép xem<br/>Job: hết hạn lời mời và gói, tính gợi ý, gửi tin qua bot, sao lưu"]
    M --> API
    A --> API
    API --> S["Google Sheets<br/>File CLB_Data"]
    API --> D["Google Drive<br/>Blur: công khai · Original: riêng tư"]
    API --> G["Zalo Graph API<br/>Xác minh người dùng · Đổi token ra SĐT"]
    API -->|sendMessage| B["Zalo Bot<br/>Gửi: lời mời, duyệt, gia hạn"]
    B -->|webhook| W["Cloudflare Worker<br/>kiểm tra X-Bot-Api-Secret-Token"]
    W -->|bot.webhook| API
    S -.->|IMPORTRANGE| ST["File CLB_Stats<br/>Thống kê, chỉ admin"]
```

*Kiến trúc v1: mọi dữ liệu đi qua Apps Script, nơi kiểm tra quyền. Sau này có thể dùng Supabase thay Sheets + Drive, giao diện app giữ nguyên.*

| Thành phần | Công nghệ |
| --- | --- |
| Frontend | Zalo Mini App: React + TypeScript, ZaUI (`zmp-ui`), `zmp-sdk`, Vite; quản lý trạng thái bằng Jotai hoặc Zustand |
| Backend | Google Apps Script Web App (chạy dưới tài khoản CLB, cho phép “Anyone” truy cập), quản lý mã nguồn bằng `clasp` + Git |
| Dữ liệu | Google Sheets (`CLB_Data`, `CLB_Stats`), CacheService, PropertiesService, LockService |
| Lưu ảnh | Google Drive của CLB (15GB miễn phí; 5.000 member × 5 ảnh × khoảng 300KB ≈ 7,5GB) |
| Dịch vụ Zalo | Graph API (xác minh người dùng, lấy SĐT), Zalo Bot Platform (gửi thông báo, nhận webhook liên kết) |

Bí mật (secret key của app Zalo, token Zalo Bot, secret webhook) lưu trong Script Properties, không được nằm trong code app hay trong Sheets.

## Vai trò và ma trận quyền

Server kiểm tra quyền ở mỗi lần gọi API, không dựa vào việc app ẩn hay hiện nút. “Member hết hạn” không phải một vai trò riêng, mà là member có `expires_at` đã qua. Quyền của CTV dưới đây là đề xuất, CLB cần xác nhận.

| Chức năng | Khách | Member còn hạn | Member hết hạn | CTV | Admin |
| --- | --- | --- | --- | --- | --- |
| Xem giới thiệu CLB, để lại thông tin đăng ký | Có | — | Có (gia hạn) | — | — |
| Nhập mã kích hoạt | Có | — | Có | — | — |
| Tạo, sửa hồ sơ của mình | Không | Có | Chỉ xem | — | — |
| Xem gợi ý (thẻ mờ) | Không | Có | Không | Không | Không cần |
| Gửi lời mời | Không | Có, 4 lời mời/ngày | Không | Không | Không |
| Trả lời lời mời đã nhận | Không | Có | Không (lời mời đang chờ tự hết hạn) | Không | Không |
| Xem hồ sơ đầy đủ của người đã kết nối | Không | Có | Có | Không | Có |
| Hủy kết nối, chặn, báo cáo | Không | Có | Có | Không | Có |
| Duyệt hoặc từ chối hồ sơ mới và hồ sơ vừa sửa | — | — | — | Có | Có |
| Xem và chăm sóc danh sách đăng ký (lead) | — | — | — | Có | Có |
| Nâng quyền, tạo tài khoản, sinh mã kích hoạt, gia hạn gói | — | — | — | Không | Có |
| Khóa tài khoản, xử lý báo cáo | — | — | — | Không | Có |
| Gỡ liên kết Zalo (khi người dùng đổi Zalo) | — | — | — | Không | Có |
| Phân quyền CTV, admin | — | — | — | Không | Chỉ admin chính (`owner`) |
| Cấu hình gói, ngưỡng, danh mục | — | — | — | Không | Có |

Mỗi thao tác của CTV và admin đều ghi vào tab `Logs`: ai làm, làm gì, lúc nào, trên hồ sơ nào. Admin chính (`owner`) là tài khoản Zalo của người đại diện CLB, khai báo cố định trong `Config`.

## Danh sách màn hình

App có 19 màn hình trong một Mini App duy nhất: 16 màn hình gốc và 3 màn hình Sự kiện (17–19). Nhóm quản trị chỉ hiện với CTV và admin. Thanh điều hướng dưới của member gồm 4 tab: Gợi ý · Lời mời · Kết nối · Tôi.

| # | Màn hình | Vai trò | Nội dung chính |
| --- | --- | --- | --- |
| 1 | Khởi động | Tất cả | Đăng nhập ngầm bằng Zalo, điều hướng theo vai trò và trạng thái hồ sơ |
| 2 | Giới thiệu CLB | Khách | Hai hoạt động của CLB (giao lưu cộng đồng, giới thiệu người phù hợp), các sự kiện đã diễn ra (khách chỉ xem, không đăng ký), các gói và giá (chỉ để xem), nút “Đăng ký tham gia” và “Tôi có mã kích hoạt” |
| 3 | Đăng ký tham gia | Khách | Xin quyền lấy SĐT, họ tên, nhu cầu, gói quan tâm; đánh dấu chấp thuận điều khoản |
| 4 | Nhập mã kích hoạt | Khách | Ô nhập 6 ký tự; sai quá 5 lần thì khóa 15 phút |
| 5 | Chấp thuận điều khoản | Member lần đầu | Điều khoản sử dụng, chính sách bảo mật, đồng ý xử lý dữ liệu nhạy cảm; lưu phiên bản điều khoản và thời điểm |
| 6 | Tạo / sửa hồ sơ | Member | 3 bước: thông tin bản thân → ảnh → 10 tiêu chí mong muốn. Có ô SĐT Zalo để liên hệ; kiểm tra đủ 18 tuổi |
| 7 | Chờ duyệt / bị từ chối | Member | Trạng thái hồ sơ; nếu bị từ chối thì hiện lý do và nút sửa |
| 8 | Gợi ý | Member | Danh sách thẻ: ảnh theo chế độ hiển thị, mã hồ sơ, tuổi, tỉnh, đoạn giới thiệu ngắn (không hiện % phù hợp); lọc theo giới tính, tuổi, tỉnh, xã/phường và thông tin khác; hiện số lời mời còn lại trong ngày và số kết nối còn lại (ví dụ “Còn 3/4 kết nối”) |
| 9 | Gửi lời mời | Member | Thẻ rút gọn của người nhận, ô lời nhắn tối đa 150 ký tự |
| 10 | Lời mời | Member | Hai tab “Đã nhận” và “Đã gửi”, kèm trạng thái và thời gian còn lại; nút Đồng ý / Từ chối |
| 11 | Kết nối | Member (cả khi hết hạn) | Danh sách người đã kết nối |
| 12 | Hồ sơ đầy đủ | Member đã kết nối | Ảnh rõ có chèn mã người xem, toàn bộ thông tin, nút “Nhắn Zalo”; menu Hủy kết nối / Chặn / Báo cáo |
| 13 | Tôi | Member | Hồ sơ của tôi, gói và ngày hết hạn, bật/tắt thông báo Zalo Bot (hiện trạng thái đã liên kết), xem điều khoản, xóa tài khoản |
| 14 | QT – Duyệt hồ sơ | CTV, Admin | Hàng chờ duyệt, xem ảnh gốc và bản mờ, duyệt hoặc từ chối kèm lý do |
| 15 | QT – Thành viên & lead | CTV (lead), Admin | Tìm theo tên, SĐT, mã; nâng quyền, chọn gói, gia hạn, tạo tài khoản và mã kích hoạt, khóa, gỡ liên kết |
| 16 | QT – Báo cáo vi phạm | Admin | Danh sách báo cáo, xem hai hồ sơ liên quan, đánh dấu đã xử lý, khóa tài khoản |
| 17 | Sự kiện | Member | Hai mục: Sắp tới (thời gian, địa điểm, số chỗ còn, chỉ member) và Đã diễn ra (tóm tắt, ảnh); vào từ màn Giới thiệu, màn Tôi và thẻ nhắc trên Gợi ý |
| 18 | Chi tiết sự kiện | Member | Nội dung, thời gian, địa điểm, hạn đăng ký; nút Đăng ký hoặc Hủy đăng ký; trạng thái của mình |
| 19 | Quản lý sự kiện | Admin | Tạo, sửa, hủy sự kiện; danh sách đăng ký, đánh dấu có mặt |

## Luồng nghiệp vụ

Có 7 luồng. Luồng D (lời mời) rẽ nhánh nên có sơ đồ riêng.

**A. Đăng nhập và phiên làm việc**

1. App gọi `getAccessToken()` của zmp-sdk rồi gửi token lên API `auth.login`.
2. Server gọi Zalo Graph API để xác minh và lấy Zalo user ID. Chưa có trong `Members` thì tạo mới với vai trò `guest`.
3. Server sinh `session_token` ngẫu nhiên (32 byte), lưu trong CacheService và tab `Sessions`, hạn 7 ngày. Các lần gọi sau chỉ gửi token này, không gọi lại Zalo.
4. Server trả về vai trò, trạng thái hồ sơ, ngày hết hạn. App dựa vào đó để điều hướng màn hình.

**B. Trở thành member**

- **Cách 1 – Nâng quyền:** khách đăng ký (được ghi vào `Leads`). CTV hoặc admin liên hệ và thu phí bên ngoài. Sau đó admin mở hồ sơ khách, chọn gói; hệ thống đặt `role = member`, `expires_at = hôm nay + số ngày của gói` và ghi một dòng vào `Subscriptions`.
- **Cách 2 – Tạo tài khoản trước:** admin nhập họ tên, SĐT, gói. Hệ thống cấp mã hồ sơ tự tăng và một mã kích hoạt 6 ký tự (bỏ các ký tự dễ nhầm 0/O, 1/I), hạn 7 ngày, dùng một lần. Admin sao chép tin nhắn mẫu (link Mini App + mã) gửi cho người dùng. Người dùng nhập mã, và Zalo ID của họ được gắn vào tài khoản đã tạo.
- **Gia hạn:** admin chọn gói mới. Nếu còn hạn thì cộng nối tiếp vào ngày hết hạn cũ, nếu đã hết hạn thì tính từ hôm nay.

**C. Tạo hồ sơ và duyệt**

1. Member chấp thuận điều khoản (màn 5). Member chưa chấp thuận thì không gọi được API hồ sơ.
2. Member điền hồ sơ và tiêu chí, tải ảnh lên. App tạo bản gốc và bản mờ cho từng ảnh (mục Xử lý ảnh).
3. Member điền **SĐT Zalo để liên hệ** (mặc định lấy SĐT Zalo nếu người dùng cho phép, sửa được), chuẩn hóa về dạng `0xxxxxxxxx`. Khi hiển thị cho người đã kết nối, app hiện số này kèm nút “Nhắn Zalo” (mở `https://zalo.me/<SĐT>`). Form ghi rõ: số này chỉ hiện với người đã đồng ý kết nối.
4. Hồ sơ chuyển sang `pending`. CTV/admin duyệt thì thành `approved`, hệ thống tính gợi ý cho người này ngay. Từ chối thì thành `rejected` kèm lý do.
5. Nếu hồ sơ đã duyệt mà member sửa ảnh, hoặc sửa họ tên / ngày sinh / giới tính, hồ sơ quay lại `pending` (hồ sơ cũ bị ẩn cho đến khi duyệt lại). Sửa các trường khác thì không cần duyệt lại.

**D. Lời mời** (xem sơ đồ)

- Kiểm tra khi gửi: người gửi còn hạn; người gửi chưa gửi đủ 4 lời mời và người nhận chưa nhận đủ 4 lời mời trong ngày (tính theo giờ Việt Nam, tính cả lời mời đã bị từ chối hoặc hết hạn); cả hai bên còn lượt kết nối (dưới mức tối đa theo giới tính, nam 4, nữ 10 kết nối đã chấp thuận, tính trọn đời); hai bên chưa kết nối, không chặn nhau, không có lời mời đang chờ giữa hai người; người nhận không từ chối người gửi trong 30 ngày gần đây.
- Nếu B cũng đang mời A thì không tạo lời mời mới, mà coi như hai bên đồng ý và kết nối luôn.
- Lời mời không được trả lời sau **5 ngày** chuyển sang `expired`. Người gửi được mời lại sau đó.
- Khi đồng ý, hệ thống tạo một dòng trong `Connections` và xếp hàng thông báo Zalo Bot cho người gửi.
- Hủy kết nối: dòng `Connections` chuyển `status = cancelled`, hồ sơ đầy đủ bị khóa với cả hai bên.

```mermaid
flowchart LR
    S["A gửi lời mời<br/>gửi ≤ 4, nhận ≤ 4/ngày"] --> R["B nhận lời mời<br/>ảnh theo chế độ, tuổi, địa bàn"]
    R --> Q{"B trả lời?"}
    Q -->|đồng ý| O["Mở toàn bộ hồ sơ<br/>cả hai chiều, ảnh rõ"]
    Q -->|từ chối / hết hạn| X["Lời mời đóng lại<br/>Từ chối: 30 ngày không mời lại<br/>Im lặng 5 ngày: hết hạn"]
    O --> C["Liên hệ với nhau<br/>Qua SĐT Zalo của mỗi người"]
    C -.->|một bên hủy| H["Hủy kết nối<br/>khóa lại hồ sơ đầy đủ"]
```

Lời mời chỉ kết thúc theo một trong ba cách: đồng ý, từ chối, hoặc hết hạn sau 5 ngày. Chỉ khi đồng ý, hồ sơ đầy đủ và SĐT Zalo mới được mở; khi hủy kết nối, tất cả bị khóa lại.

**Lọc lời nhắn kèm lời mời** (trước khi lưu, trong `invite.send`): chuẩn hóa chuỗi (bỏ dấu, bỏ khoảng trắng và ký tự chèn giữa, đổi chữ số viết bằng chữ như “không chín” thành số), rồi từ chối nếu có một trong các thứ sau: dãy từ 8 chữ số trở lên (SĐT), link hoặc tên miền, `@` tài khoản, từ khóa mạng xã hội (zalo, facebook, fb, tiktok…), hoặc từ trong danh mục `banned_words` của tab `Catalogs` (admin tự bổ sung). Vi phạm thì trả mã lỗi `MESSAGE_REJECTED` kèm lý do, để người dùng sửa lại; không tính vào 5 lời mời trong ngày.

**Giới hạn lượt** (các con số nằm trong `Config`):

| Giới hạn | Mức | Tính thế nào | Khi chạm mức |
| --- | --- | --- | --- |
| Gửi lời mời | 4/ngày | Số lời mời A gửi từ 00:00 giờ Việt Nam | `invite.send` trả `DAILY_LIMIT` |
| Nhận lời mời | 4/ngày | Số lời mời B nhận từ 00:00 | B tạm ẩn khỏi gợi ý đến hết ngày; nếu A vẫn gửi thì trả `RECEIVER_DAILY_LIMIT` (không trừ lượt của A) |
| Kết nối được chấp thuận | Nam: 4, nữ: 10 trọn đời | Số dòng `Connections` của người đó từ trước đến nay (không phụ thuộc gói), so với max\_connections\_lifetime theo giới tính (nam: 4, nữ: 10) + `bonus_connections`. Kết nối đã hủy **vẫn tính** | Không gửi, không nhận, không đồng ý thêm (`CONNECTION_LIMIT`); hồ sơ rời khỏi gợi ý của người khác |

Khi một người đạt số kết nối tối đa (nam: 4, nữ: 10), mọi lời mời đang chờ (đã gửi và đã nhận) của họ chuyển sang `expired`, và bên kia nhận thông báo “hồ sơ không còn nhận kết nối”. Phần kiểm tra này chạy trong cùng một lần khóa (`LockService`) với thao tác đồng ý, để hai người cùng bấm đồng ý một lúc cũng không vượt mức tối đa. Gia hạn gói không làm mới lượt: member đã đủ lượt kết nối vẫn gia hạn được để tiếp tục xem các kết nối cũ, nhưng không được giới thiệu thêm; member cũ nhập từ dữ liệu CLB bắt đầu từ 0. Cách duy nhất để có thêm lượt là admin cộng cho từng người bằng cột `bonus_connections` trong `Members`.

**E. Hết hạn gói**

1. Job chạy hằng ngày nhắc gia hạn qua Zalo Bot trước 7 ngày và trước 1 ngày.
2. Khi hết hạn, hồ sơ không còn xuất hiện trong gợi ý của người khác, và các lời mời đang chờ liên quan đến người này chuyển `expired`.
3. Member hết hạn vẫn vào được tab Kết nối và xem hồ sơ đầy đủ của người đã kết nối.

**F. Xóa tài khoản và khóa**

1. Người dùng tự xóa: ảnh trên Drive bị xóa, hồ sơ và tiêu chí bị xóa; trong `Members` chỉ giữ mã hồ sơ, trạng thái `deleted` và ngày xóa. Các kết nối của người này bị hủy.
2. Admin khóa tài khoản: phiên đăng nhập bị thu hồi, hồ sơ bị ẩn với mọi người, dữ liệu vẫn giữ lại để đối chiếu.

**G. Nhập dữ liệu member cũ**

1. CLB gửi file member hiện có (Sheets/Excel) kèm ảnh. Lập trình viên chuẩn hóa theo mẫu `Import_Template` (mã hồ sơ, họ tên, SĐT, ngày sinh, giới tính, tỉnh/xã, nghề, chiều cao, hôn nhân, tiêu chí, gói, ngày hết hạn, link ảnh). Các địa danh huyện cũ (ví dụ “Nga Sơn”) được đổi sang tỉnh/xã mới; dòng nào không tự đổi được thì đánh dấu để admin chọn tay.
2. Chạy hàm `importLegacy()` trong trình soạn Apps Script: tạo dòng `Members` (giữ nguyên mã hồ sơ cũ, `role = member`, ngày hết hạn theo dữ liệu CLB), `Profiles` ở trạng thái `approved`, `Criteria`, sao ảnh vào Drive và tạo bản mờ bằng một trang web nhỏ chạy trên máy admin (Apps Script không tự xử lý ảnh được). Bộ đếm mã hồ sơ đặt tiếp từ mã lớn nhất + 1. Chạy lại nhiều lần không bị nhân đôi (bỏ qua mã đã có).
3. Hàm sinh mã kích hoạt cho từng member cũ, hạn **30 ngày** thay vì 7 ngày, và xuất ra tab `Import_Messages` (mã hồ sơ, SĐT, nội dung tin nhắn có link Mini App + mã). Member cũ chưa vào Mini App nên bot chưa nhắn được: admin gửi tay, hoặc gửi qua ZBS theo SĐT nếu CLB đăng ký OA; trạng thái gửi ghi lại trong tab này.
4. Member cũ kích hoạt xong vẫn phải chấp thuận điều khoản (màn 5), và được nhắc kiểm tra lại hồ sơ. Hồ sơ của người chưa kích hoạt và chưa đồng ý điều khoản **không** xuất hiện trong gợi ý của người khác.

## Quy tắc hiển thị thông tin

API chỉ trả về những trường người gọi được phép xem, không để app tự ẩn bớt. Viết một hàm `serializeProfile(viewer, target)` dùng chung cho mọi API có trả hồ sơ.

| Trường | Thẻ rút gọn (gợi ý, lời mời) | Đã kết nối | CTV / Admin |
| --- | --- | --- | --- |
| Ảnh chính bản mờ | Có | — | Có |
| Ảnh gốc (1–5 ảnh) | Không | Có, chèn mã người xem | Có |
| Mã hồ sơ, tuổi (tính từ ngày sinh), tỉnh/TP | Có | Có | Có |
| Đoạn giới thiệu ngắn, nhãn “Cùng tỉnh”; không hiện % phù hợp (điểm chỉ dùng để sắp xếp) | Có | Có | — |
| Lời nhắn kèm lời mời | Chỉ người nhận | Có | Khi có báo cáo |
| Xã/phường, nghề, chiều cao, hôn nhân, con cái, học vấn, thu nhập, giới thiệu | Không | Có | Có |
| 10 tiêu chí mong muốn | Không | Có | Có |
| Họ tên, SĐT Zalo (kèm nút “Nhắn Zalo”) | Không | Có | Có |
| Ngày sinh đầy đủ, SĐT đăng ký với CLB, Zalo ID | Không | Không | Chỉ admin |

Trước khi kết nối, người gửi và người nhận thấy nhau giống hệt nhau. CTV không được xem SĐT trong hồ sơ member; chỉ thấy SĐT trong danh sách lead để gọi tư vấn.

## Thuật toán ghép đôi

Điểm của mỗi cặp là trung bình hai chiều: B hợp tiêu chí của A bao nhiêu, và A hợp tiêu chí của B bao nhiêu. Chỉ cặp đạt từ `match_threshold` trở lên mới được gợi ý (mặc định 65).

**Bước 1 – Lọc cứng** (loại ngay nếu vi phạm bất kỳ điều nào)

- Giới tính của B nằm trong `seeking_genders` của A (chỉ xét một chiều từ 14/12/2026: ai quan tâm Nữ thấy mọi hồ sơ Nữ đạt điều kiện, không cần B cũng quan tâm giới tính của A).
- Cả hai đều còn hạn, hồ sơ `approved`, tài khoản không bị khóa hoặc xóa.
- Hai người chưa kết nối, không chặn nhau, không có lời mời đang chờ giữa hai người. B đã đủ lượt kết nối thì bị loại khỏi gợi ý; A đã đủ lượt thì trang Gợi ý hiện thông báo hết lượt thay cho danh sách. B đã nhận đủ 4 lời mời hôm nay thì tạm ẩn khỏi gợi ý đến hết ngày.
- Không trượt tiêu chí nào được đặt mức `required` (đạt một nửa cũng tính là trượt).

**Bước 2 – Chấm điểm một chiều**

Mỗi tiêu chí mà A đã điền có mức quan trọng: `required` (trọng số 3, kèm lọc cứng), `important` (3), `nice` (1). Tiêu chí bỏ trống hoặc “không quan trọng” không tính. Mức đạt của tiêu chí i nằm trong khoảng 0–1 (thường là 1, 0,5 hoặc 0).

```latex
S(A \to B) = \frac{\sum_i w_i \, s_i(B)}{\sum_i w_i}, \qquad \text{Match}(A,B) = 100 \cdot \frac{S(A \to B) + S(B \to A)}{2}
```

Nếu một bên không điền tiêu chí nào, chiều đó được 1 điểm.

| # | Tiêu chí | Dữ liệu của B được so | Đạt (1) | Gần đạt (0,5) |
| --- | --- | --- | --- | --- |
| 1 | Độ tuổi: danh sách năm sinh hoặc khoảng | Năm sinh | Trong danh sách/khoảng | Lệch ≤ 2 năm |
| 2 | Khu vực: danh sách tỉnh, có thể chọn xã/phường | Tỉnh, xã | Trùng tỉnh (nếu A chọn xã thì trùng xã) | Tỉnh giáp ranh (bảng `ProvinceNeighbors`), hoặc cùng tỉnh nhưng khác xã |
| 3 | Chiều cao: khoảng (cm) | Chiều cao | Trong khoảng | Lệch ≤ 3 cm |
| 4 | Tình trạng hôn nhân: chọn nhiều | Tình trạng | Trùng | — |
| 5 | Con cái: không có / có / sao cũng được | Có con hay không | Trùng | — |
| 6 | Nghề nghiệp: chọn nhiều nhóm | Nhóm nghề | Trùng một nhóm | — |
| 7 | Thu nhập: bậc tối thiểu | Bậc thu nhập | Từ bậc đó trở lên | Thấp hơn 1 bậc |
| 8 | Học vấn: bậc tối thiểu | Bậc học vấn | Từ bậc đó trở lên | Thấp hơn 1 bậc |
| 9 | Tính cách: chọn thẻ | Thẻ tính cách B tự chọn | s = tỷ lệ thẻ trùng (0–1), không làm tròn | — |
| 10 | Tiêu chí đặc biệt: người dùng bật từng mục trong danh mục tuỳ chọn | Giá trị tương ứng của B | Trung bình các mục đã bật, mỗi mục 1 hoặc 0 | — |

Cung hoàng đạo và con giáp tính từ ngày sinh, không cho người dùng tự khai. Con giáp phải đổi ngày dương sang âm lịch (người sinh tháng 1–2 dương lịch có thể thuộc năm âm trước), nên cần một bảng ngày Tết theo từng năm. Ghi chú tự do không chấm điểm.

**Lưu tiêu chí dạng JSON** trong cột `criteria_json`, ví dụ:

```json
{"age":{"years":[1996,1999,2000],"level":"important"},"area":{"provinces":["THA"],"level":"required"},"height":{"min":172,"max":180,"level":"nice"},"marital":{"values":["single"],"level":"required"},"children":{"value":"none","level":"important"},"jobs":{"values":["business","education"],"level":"nice"},"income":{"min_tier":4,"level":"nice"},"education":{"min_tier":4,"level":"important"},"traits":{"values":["understanding","loyal","problem_solver","good_looking"],"level":"important"},"special":{"zodiac":["leo","capricorn","taurus"],"level":"nice"}}
```

**Tính trước, không tính khi mở app**

- Khi một hồ sơ được duyệt hoặc sửa tiêu chí: tính người đó với tất cả người còn lại (khoảng 5.000 cặp, dưới 10 giây). Cập nhật gợi ý của cả hai phía.
- Hằng đêm: tính lại toàn bộ theo từng đợt 300 member. Trigger tự hẹn chạy tiếp để không vượt giới hạn 6 phút mỗi lần chạy.
- Lưu tối đa 100 gợi ý cho mỗi người trong `Suggestions`, sắp theo điểm giảm dần. Điểm bằng nhau thì ưu tiên người hoạt động gần đây hơn.
- Khi trả gợi ý, lọc lại nhanh (loại người vừa hết hạn, vừa chặn, vừa mời), vì dữ liệu tính sẵn có thể đã cũ vài giờ.

## Xử lý và bảo vệ ảnh

Mỗi ảnh lưu thành hai file. Bản mờ để công khai qua link. Bản gốc để riêng tư và chỉ đi qua API có kiểm tra kết nối. Người chưa kết nối không bao giờ nhận được mã file của bản gốc.

**Trên điện thoại (lúc tải lên)**

1. Chọn ảnh bằng `chooseImage({ count: 5, sourceType: ['album','camera'] })`, rồi đọc file thành blob. Cần thử trên máy thật cả iOS và Android, vì tài liệu Zalo không nói rõ cách đọc đường dẫn trả về.
2. **Bản gốc:** vẽ lên canvas, cạnh dài tối đa 1280px, xuất JPEG chất lượng 0,8 (khoảng 200–350KB).
3. **Bản mờ** (chỉ ảnh chính): thu nhỏ còn cạnh dài 24px, làm mờ thêm bằng box blur viết bằng JS, phóng lên 360px và xuất JPEG 0,7. Không dùng `ctx.filter`, vì một số WebView iOS không hỗ trợ. Ảnh 24px đã mất chi tiết nên không thể khôi phục lại ảnh rõ.

   **Chế độ hiển thị ảnh.** Khi tải ảnh, member chọn một trong ba chế độ và sửa được ở màn Tôi; lưu ở cột `photo_visibility` của `Profiles`.

   | Chế độ | Người chưa kết nối thấy | Cách tạo |
   | --- | --- | --- |
   | Làm mờ 90% (mặc định) | Bản mờ trên nền tối, không nhận ra người | Như bản mờ ở trên |
   | Mờ nhẹ 30% | Thấy dáng và màu sắc, khó nhận rõ mặt | Thu nhỏ cạnh dài còn khoảng 96px, box blur nhẹ, phóng lên 360px, lưu `blur_light_file_id` |
   | Công khai | Ảnh gốc, có watermark mã người xem | Trả qua `photo.original` cho người có hồ sơ trong danh sách gợi ý |

   Cả ba chế độ áp dụng cho mọi member, nam và nữ (CLB chốt ngày 05/12/2026). Mức mờ 30% cần cho CLB xem mẫu thật trước khi chốt. Ảnh khách gửi khi đăng ký (`Leads.photo_file_id`) chỉ CTV và admin xem.
4. Gửi lên từng ảnh một, dạng base64, qua API `photo.upload`, để mỗi request nhỏ và có thể thử lại riêng từng ảnh.

**Trên server (Drive của CLB)**

|  | Bản mờ | Bản gốc |
| --- | --- | --- |
| Thư mục | `CLB_Photos/Blur/` | `CLB_Photos/Original/<mã hồ sơ>/` |
| Chia sẻ | `ANYONE_WITH_LINK`, chỉ xem | Riêng tư, chỉ tài khoản chạy script |
| App hiển thị bằng | URL `https://lh3.googleusercontent.com/d/<fileId>=w360` | API `photo.original` trả base64 sau khi kiểm tra kết nối |
| Cache | Trình duyệt tự cache | Chỉ trong bộ nhớ của app, mất khi đóng app (CacheService giới hạn 100KB mỗi khóa nên không cache ở server) |

URL dạng `lh3.googleusercontent.com/d/<id>` là cách làm phổ biến nhưng Google không công bố chính thức, nên có thể bị đổi. Hãy đặt cách tạo URL trong một hàm riêng. Nếu URL hỏng, chuyển sang trả base64 bản mờ qua API (bản mờ chỉ khoảng 15KB nên vẫn cache được).

**Hiển thị bản gốc:** phủ một lớp chữ chéo, mờ 15%, ghi mã hồ sơ của người đang xem; chặn bấm giữ để lưu ảnh. Đây chỉ là biện pháp răn đe, vì vẫn không chặn được chụp màn hình.

**Cấu hình Mini App:** khai báo các domain `script.google.com`, `script.googleusercontent.com`, `lh3.googleusercontent.com` vào danh sách domain được phép gọi.

## Cấu trúc Google Sheets

Dữ liệu nằm trong một file `CLB_Data`, khóa chính là `member_code` (số tự tăng). Riêng tab thống kê nằm ở file `CLB_Stats` và đọc dữ liệu qua `IMPORTRANGE`. Dòng 1 là tên cột. Code đọc theo tên cột, không theo vị trí, để admin có chèn thêm cột cũng không làm hỏng code. Thời gian lưu dạng ISO, múi giờ `Asia/Ho_Chi_Minh`.

| Tab | Cột | Ghi chú |
| --- | --- | --- |
| `Members` | member\_code, zalo\_id, phone, full\_name, role (guest/member/ctv/admin/owner), status (active/locked/deleted), expires\_at, package\_id, consent\_version, bonus\_connections, created\_at, last\_active\_at, admin\_note | \~5.000 dòng. `zalo_id` trống với tài khoản admin tạo sẵn mà người dùng chưa kích hoạt |
| `Sessions` | token\_hash, member\_code, created\_at, expires\_at | Chỉ lưu mã băm của token. Job hằng ngày dọn dòng hết hạn |
| `ActivationCodes` | code, member\_code, expires\_at, used\_at, created\_by | Mã 6 ký tự, dùng một lần |
| `Leads` | lead\_id, zalo\_id, phone, full\_name, need, package\_interest, photo\_file\_id (ảnh khách gửi khi đăng ký, chỉ CTV/admin xem), status (new/contacted/won/lost), assignee, note, created\_at | CTV cập nhật trạng thái |
| `Packages` | package\_code, name, days, active, note | Chỉ tên và thời hạn gói; app không hiển thị hay lưu giá (CLB tư vấn trực tiếp) |
| `Subscriptions` | sub\_id, member\_code, package\_code, start\_at, expires\_at, granted\_by, created\_at | Lịch sử kích hoạt và gia hạn (không ghi số tiền) |
| `Profiles` | member\_code, gender, seeking\_genders, birth\_date, province\_code, ward\_code, height\_cm, marital, has\_children, job\_group, job\_title, income\_tier, education\_tier, traits, bio (đoạn giới thiệu hiện trên thẻ gợi ý, tối đa 200 ký tự), photo\_visibility (blur/light/public), zalo\_phone, review\_status (draft/pending/approved/rejected), reject\_reason, reviewed\_by, reviewed\_at, updated\_at | Các cột nhiều giá trị lưu dạng JSON |
| `Criteria` | member\_code, criteria\_json, free\_note, updated\_at | Xem ví dụ ở mục Thuật toán ghép đôi |
| `Photos` | photo\_id, member\_code, position (1–5), original\_file\_id, blur\_file\_id, blur\_light\_file\_id, created\_at | `blur_file_id` và blur\_light\_file\_id chỉ có ở ảnh vị trí 1 |
| `Invitations` | inv\_id, from\_code, to\_code, message, status (pending/accepted/declined/expired/cancelled), created\_at, responded\_at, expires\_at | \~100.000 dòng/năm; mỗi năm lưu trữ sang file khác |
| `Connections` | conn\_id, code\_a, code\_b, inv\_id, status (active/cancelled), created\_at, cancelled\_by, cancelled\_at | `code_a < code_b` để không bị trùng cặp |
| `Blocks` | blocker\_code, blocked\_code, created\_at |  |
| `Reports` | report\_id, reporter\_code, target\_code, reason, detail, status (open/resolved), handled\_by, handled\_at, action |  |
| `Suggestions` | member\_code, items\_json, computed\_at | `items_json`: mảng tối đa 100 phần tử `[code, score]`, khoảng 1,5KB mỗi dòng |
| `Consents` | member\_code, doc\_type (terms/privacy/sensitive\_data), version, accepted\_at | Lưu vĩnh viễn, dùng làm bằng chứng đã đồng ý |
| `Notifications` | notif\_id, member\_code, type, payload, channel (bot), status (queued/sent/failed/skipped), attempts, error, created\_at, sent\_at | Hàng đợi gửi tin qua Zalo Bot |
| Events | event\_id, title, description, start\_at, end\_at, location, capacity, register\_deadline, recap (tóm tắt và ảnh sau sự kiện), status (draft/open/closed/cancelled), created\_by, created\_at | Admin tạo trong app |
| EventRegistrations | event\_id, member\_code, status (registered/cancelled/attended), registered\_at, updated\_at | Mỗi member một dòng cho mỗi sự kiện |
| NotifyChannels | member\_code, zalo\_id, chat\_id, link\_code, code\_expires\_at, status (pending/active/disabled), linked\_at, last\_error | Liên kết mã hồ sơ với chat của Zalo Bot; một dòng mỗi member |
| `Catalogs` | catalog, code, label, parent\_code, sort | Tỉnh, xã/phường, nghề, bậc thu nhập, bậc học vấn, thẻ tính cách, tiêu chí đặc biệt |
| `ProvinceNeighbors` | province\_code, neighbor\_code | Dùng để chấm “gần đạt” cho khu vực |
| `Config` | key, value | owner\_zalo\_id, match\_threshold=65, invites\_per\_day=4, invites\_received\_per\_day=4, max\_connections\_lifetime\_male=4, max\_connections\_lifetime\_female=10, near\_quota\_warning=3, show\_match\_score=false, invite\_ttl\_days=5, decline\_cooldown\_days=30, terms\_version, oa\_\* |
| `Logs` | ts, actor\_code, action, target\_code, detail | Mọi thao tác của CTV/admin và các lỗi |

**Khóa và cache:** mọi thao tác ghi đều nằm trong `LockService.getScriptLock()`. Hai tab `Profiles` và `Photos` được đọc một lần rồi cache dạng JSON, chia thành nhiều khóa nhỏ dưới 100KB, giữ 10 phút. Khi có thay đổi thì xóa cache.

## Danh sách API (Apps Script)

Toàn bộ API dùng chung một endpoint `doPost`, nhận body dạng `Content-Type: text/plain` chứa JSON, để tránh lỗi CORS. App gọi qua một module `api.ts` duy nhất; sau này đổi backend chỉ cần sửa module này.

```json
// Request
{"action":"invite.send","token":"<session_token>","data":{"to":712,"message":"Chào bạn"}}
// Response
{"ok":true,"data":{"inv_id":"I-20261125-0042","remaining_today":3}}
{"ok":false,"error":{"code":"DAILY_LIMIT","message":"Bạn đã dùng hết 4 lời mời hôm nay"}}
```

| Action | Vai trò | Mô tả |
| --- | --- | --- |
| `auth.login` | Tất cả | Nhận Zalo access token, trả session\_token + thông tin tài khoản |
| `auth.phone` | Tất cả | Nhận token của `getPhoneNumber`, đổi ra SĐT và lưu lại |
| `auth.activate` | Khách | Nhập mã kích hoạt; giới hạn 5 lần sai trong 15 phút |
| `lead.create` | Khách | Gửi đăng ký tham gia |
| `meta.catalogs` | Tất cả | Danh mục, gói, phiên bản điều khoản (cache 1 giờ) |
| `consent.accept` | Member | Lưu chấp thuận điều khoản theo phiên bản |
| `profile.me` / `profile.save` | Member | Đọc / lưu hồ sơ và tiêu chí của mình |
| `photo.upload` / `photo.delete` / `photo.reorder` | Member | Quản lý ảnh của mình |
| `match.list` | Member còn hạn | Danh sách thẻ gợi ý, có phân trang 20 thẻ/lần và lọc theo giới tính, tuổi, tỉnh, xã/phường và thông tin khác (nghề, học vấn, tình trạng hôn nhân) |
| `invite.send` | Member còn hạn | Gửi lời mời, kiểm tra đủ các điều kiện ở luồng D |
| `invite.list` | Member | Lời mời đã nhận và đã gửi |
| `invite.respond` | Member còn hạn | Đồng ý hoặc từ chối |
| `conn.list` / `conn.profile` | Member (cả khi hết hạn) | Danh sách kết nối / hồ sơ đầy đủ của một người đã kết nối |
| `photo.original` | Member đã kết nối, CTV, Admin | Trả base64 của một ảnh gốc |
| `conn.cancel` / `block.add` / `report.create` | Member | Hủy kết nối, chặn, báo cáo |
| `account.delete` | Member | Tự xóa tài khoản (bắt xác nhận hai bước trong app) |
| event.list / event.get | Tất cả | Sự kiện sắp tới và đã diễn ra, chi tiết, trạng thái đăng ký của mình; khách chỉ nhận sự kiện đã diễn ra |
| event.register / event.cancel | Member còn hạn | Đăng ký hoặc hủy; kiểm tra hạn đăng ký và số chỗ trong LockService |
| admin.event.save / admin.event.cancel | Admin | Tạo, sửa, hủy sự kiện; hủy thì báo cho người đã đăng ký qua Zalo Bot |
| admin.event.registrations | Admin, CTV | Danh sách đăng ký, đánh dấu có mặt |
| admin.member.stats | Admin, CTV | Số lời mời đã gửi, số lần bị từ chối, lượt kết nối đã dùng và còn lại của một member |
| notify.linkCode | Member | Sinh mã liên kết bot, hạn 15 phút |
| notify.status / notify.disable | Member | Xem trạng thái liên kết, tắt thông báo |
| bot.webhook | Worker (khóa nội bộ) | Nhận tin bot qua Cloudflare Worker; xử lý mã liên kết và lệnh BẬT/TẮT |
| `admin.review.list` / `admin.review.decide` | CTV, Admin | Hàng chờ duyệt, duyệt/từ chối |
| `admin.lead.list` / `admin.lead.update` | CTV, Admin | Danh sách lead và cập nhật trạng thái |
| `admin.member.search` / `admin.member.get` | Admin | Tìm và xem thành viên |
| `admin.member.grant` | Admin | Nâng lên member hoặc gia hạn theo gói |
| `admin.member.create` | Admin | Tạo tài khoản trước + sinh mã kích hoạt + tin nhắn mẫu |
| `admin.member.lock` / `unlock` / `unlink` | Admin | Khóa, mở khóa, gỡ liên kết Zalo |
| `admin.report.list` / `admin.report.resolve` | Admin | Xử lý báo cáo |
| `admin.role.set` | Owner | Gán vai trò CTV hoặc admin |

**Mã lỗi chuẩn:** `UNAUTHORIZED`, `FORBIDDEN`, `EXPIRED_MEMBERSHIP`, `CONSENT_REQUIRED`, `PROFILE_NOT_APPROVED`, `DAILY_LIMIT`, `RECEIVER_DAILY_LIMIT`, `CONNECTION_LIMIT`, `ALREADY_INVITED`, `BLOCKED`, `COOLDOWN`, `NOT_CONNECTED`, `INVALID_CODE`, `MESSAGE_REJECTED`, `RATE_LIMITED`, `VALIDATION`, `SERVER_BUSY`. Gặp `SERVER_BUSY` (Apps Script bị giới hạn) thì app tự thử lại tối đa 2 lần, cách nhau 1 rồi 3 giây.

## Job định kỳ, thông báo Zalo Bot và thống kê

**Job định kỳ (time-driven trigger của Apps Script)**

| Job | Tần suất | Việc làm |
| --- | --- | --- |
| `jobExpireInvitations` | 1 giờ | Chuyển lời mời quá 5 ngày sang `expired`; xếp hàng tin nhắc cho lời mời còn 24 giờ |
| `jobMemberships` | 00:30 hằng ngày | Quét ngày hết hạn; xếp hàng tin nhắc trước 7 ngày và trước 1 ngày; xử lý member vừa hết hạn |
| `jobRecomputeSuggestions` | 01:00 hằng ngày, tự hẹn chạy tiếp | Tính lại gợi ý theo từng đợt 300 member; lưu vị trí đang tính dở trong `PropertiesService` |
| `jobSendNotifications` | 5 phút | Gửi tin `queued` trong `Notifications` qua Zalo Bot (`sendMessage`) tới `chat_id` trong `NotifyChannels`, tối đa 100 tin mỗi lần chạy; lỗi thì thử lại tối đa 3 lần |
| `jobCleanup` | 03:00 hằng ngày | Xóa phiên hết hạn, mã kích hoạt và mã liên kết bot hết hạn, ảnh mồ côi trên Drive |
| `jobBackup` | Chủ nhật 02:00 | Sao file `CLB_Data` vào thư mục `Backup/`, giữ 8 bản gần nhất |
| jobEvents | 08:00 hằng ngày | Đóng đăng ký khi quá hạn hoặc hết chỗ; xếp hàng tin nhắc trước 1 ngày cho người đã đăng ký |

**Thông báo qua Zalo Bot**

Thông báo gửi qua Zalo Bot của CLB ([tài liệu Zalo Bot Platform](https://bot.zaloplatforms.com/docs)). Bot chỉ nhắn được người đã nhắn cho bot, vì `chat_id` chỉ có trong dữ liệu webhook khi người dùng gửi tin; Zalo ID lấy từ Mini App không dùng thay được. Vì vậy mỗi member liên kết bot một lần:

1. Ở màn Tôi, và ngay sau khi hồ sơ được duyệt, member bấm “Bật thông báo”. App gọi `notify.linkCode`; server sinh mã dạng `KN-658-X7Q2`, hạn 15 phút, ghi vào `NotifyChannels` trạng thái `pending`.
2. App mở chat với bot và hiện mã kèm nút sao chép để member gửi. Cách mở chat bot từ Mini App kiểm tra ở M1.
3. Zalo gọi webhook khi bot nhận tin. Cloudflare Worker kiểm tra header `X-Bot-Api-Secret-Token`, rồi chuyển JSON về `doPost` với `action: bot.webhook` và khóa nội bộ.
4. Mã đúng và còn hạn → server ghi `chat_id`, `linked_at`, trạng thái `active`, bot trả lời xác nhận. Mã sai hoặc hết hạn → bot hướng dẫn lấy mã mới. Tin “TẮT” → `disabled`; “BẬT” → `active` lại.
5. App gọi `notify.status` để hiện “Đã bật thông báo”.

Mỗi member chỉ có một `chat_id` active; liên kết mới thay liên kết cũ. Admin gỡ liên kết Zalo thì xóa luôn `chat_id`. Tài liệu bot chưa nêu giới hạn tần suất, phí, và việc bot có được nhắn sau thời gian dài không tương tác. M1 phải chạy thử: bot nhắn 3 tài khoản sau 1, 3 và 7 ngày im lặng. Nếu bị chặn, chuyển `notify.gs` sang Zalo OA/ZBS Template Message; nghiệp vụ không đổi.

| Sự kiện | Gửi cho | Nội dung tin bot gửi |
| --- | --- | --- |
| Có lời mời mới | Người nhận | “Bạn có 1 lời mời làm quen mới từ hồ sơ {code}. Lời mời hết hạn sau 5 ngày.” |
| Lời mời được đồng ý | Người gửi | “Hồ sơ {code} đã đồng ý kết nối. Mở app để xem hồ sơ.” |
| Lời mời sắp hết hạn | Người nhận | “Lời mời từ hồ sơ {code} sẽ hết hạn sau 24 giờ. Mở app để trả lời.” |
| Hồ sơ được duyệt / bị từ chối | Member | Kèm lý do nếu từ chối |
| Gói sắp hết hạn | Member | Trước 7 ngày và trước 1 ngày |
| Sự kiện mới, nhắc trước 1 ngày, sự kiện bị hủy | Member đã bật thông báo; tin nhắc và tin hủy chỉ gửi người đã đăng ký | “Sự kiện {tên} lúc {giờ} ngày {ngày} tại {địa điểm}. Mở app để xem chi tiết.” |
| Liên kết bot thành công | Member | “Đã bật thông báo cho hồ sơ {code}. Nhắn TẮT để dừng.” |

Nội dung tin không chứa tên, ảnh hay SĐT, chỉ mã hồ sơ và link mở Mini App, tối đa 2.000 ký tự. Member tắt thông báo ở màn Tôi hoặc nhắn “TẮT” cho bot. Code gửi tin tách riêng trong `notify.gs` (hàm `sendViaBot`), để đổi kênh sau này không phải sửa nghiệp vụ. Member chưa liên kết bot thì job đánh dấu tin là `skipped`; thông báo vẫn hiện trong app (chấm đỏ ở tab Lời mời).

**Thống kê trên Google Sheets**

File `CLB_Stats` đọc dữ liệu từ `CLB_Data` bằng `IMPORTRANGE` và dùng `QUERY`/pivot, không cần code. Các bảng cần có:

- Member mới và gia hạn theo tháng (từ `Subscriptions`); không có báo cáo tiền.
- Member đang còn hạn; danh sách sắp hết hạn trong 30 ngày.
- Lời mời theo tháng và tỷ lệ đồng ý; số kết nối mới.
- Lead theo trạng thái và theo CTV phụ trách; tỷ lệ chuyển thành member.
- Phân bố member theo tỉnh, giới tính, độ tuổi.

**Báo cáo bổ sung theo yêu cầu CLB (05/12/2026):**

- Các cặp đang kết nối, hiện mã hồ sơ hai bên (từ `Connections` có `status = active`).
- Mỗi member: số lời mời đã gửi và số lần bị từ chối (từ `Invitations`); xem trong `CLB_Stats` và màn chi tiết member của admin (`admin.member.stats`).
- Lượt kết nối đã dùng trên tổng, ví dụ 3/4.
- Member mới trong tháng, tách nam và nữ.
- Danh sách mã hồ sơ nam theo lượt: dùng 3/4 ghi “sắp hết lượt”, dùng 4/4 ghi “đã hết lượt”. Member nữ áp dụng tương tự với mức 10 (từ 9/10 là sắp hết lượt).
- Sự kiện: số đăng ký và số người có mặt theo từng sự kiện.

Chỉ admin được chia sẻ file `CLB_Stats`. CTV không được mở file Sheets nào, chỉ làm việc qua app.

## Sự kiện CLB

CLB có hai hoạt động: giao lưu cộng đồng và giới thiệu người phù hợp. Sự kiện phục vụ hoạt động thứ nhất: admin tạo sự kiện, member đăng ký tham dự ngay trong Mini App.

1. Admin mở màn 19, nhập tên, nội dung, thời gian bắt đầu và kết thúc, địa điểm, số chỗ (bỏ trống là không giới hạn), hạn đăng ký. Chỉ member còn hạn được đăng ký; khách không tham gia. Lưu nháp hoặc mở đăng ký.
2. Khi mở đăng ký, `Notifications` xếp tin “Sự kiện mới” cho member đã bật thông báo Zalo Bot.
3. Member xem ở màn 17–18, bấm Đăng ký. `event.register` kiểm tra trong `LockService`: sự kiện đang mở, chưa quá hạn, còn chỗ, member chưa đăng ký.
4. Member hủy được trước hạn đăng ký; chỗ trống trả lại cho người khác.
5. `jobEvents` đóng đăng ký khi quá hạn hoặc hết chỗ, và gửi tin nhắc trước 1 ngày.
6. Tại sự kiện, admin hoặc CTV đánh dấu có mặt trong danh sách đăng ký. Sau sự kiện, admin thêm tóm tắt và ảnh (cột recap); sự kiện chuyển sang mục “Đã diễn ra”, hiện cho cả khách và member để giới thiệu hoạt động của CLB.

Sự kiện không tốn lượt lời mời hay lượt kết nối. Danh sách người đăng ký chỉ admin và CTV xem; member không thấy ai khác đăng ký, để giữ riêng tư như phần ghép đôi. Thu phí sự kiện (nếu có) làm ngoài app như phí hội viên.

## Pháp lý và điều khoản

App phải tuân theo Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, hiệu lực từ 01/01/2026 ([NHNN](https://sbv.gov.vn/en/w/tri%E1%BB%83n-khai-thi-h%C3%A0nh-lu%E1%BA%ADt-b%E1%BA%A3o-v%E1%BB%87-d%E1%BB%AF-li%E1%BB%87u-c%C3%A1-nh%C3%A2n-1)), và Nghị định 356/2025/NĐ-CP. Nghị định 356 đã **thay thế Nghị định 13** từ cùng ngày ([EY](https://www.ey.com/vi_vn/technical/tax/tax-and-law-updates/nghi-dinh-so-356-2025-nd-cp-quy-dinh-chi-tiet-mot-so-dieu-va-bien-phap-thi-hanh-luat-bao-ve-du-lieu-ca-nhan)). Người dùng có quyền được biết, đồng ý, truy cập, sửa, xóa dữ liệu và rút lại sự đồng ý. Mục này chỉ là yêu cầu kỹ thuật, không phải tư vấn pháp lý. CLB nên nhờ luật sư rà lại điều khoản.

**App phải có**

| Yêu cầu | Cách làm trong app |
| --- | --- |
| Đồng ý rõ ràng trước khi thu thập dữ liệu | Màn 5 có 3 ô riêng, **không tích sẵn**: điều khoản sử dụng, chính sách bảo mật, đồng ý xử lý dữ liệu nhạy cảm. Chưa tích đủ thì không đi tiếp được |
| Chứng minh được người dùng đã đồng ý | Ghi tab `Consents`: loại, phiên bản, thời điểm. Khi điều khoản đổi phiên bản, hỏi đồng ý lại ở lần mở app kế tiếp |
| Dữ liệu có thể thuộc nhóm nhạy cảm | Giới tính muốn làm quen (liên quan đến xu hướng tính dục), ảnh, tình trạng hôn nhân, thu nhập. Cần đối chiếu danh mục dữ liệu nhạy cảm trong Nghị định 356 |
| Quyền truy cập và sửa | Member xem và sửa hồ sơ của mình trong app. Khi có yêu cầu, admin xuất file dữ liệu của người đó (`admin.member.export`) |
| Quyền xóa và rút lại đồng ý | Nút “Xóa tài khoản” ở màn Tôi, xử lý theo luồng F. Xóa xong thì ghi log |
| Chỉ thu thập đúng mục đích | Không thu CCCD, địa chỉ nhà, nơi làm việc cụ thể |
| Kiểm soát người được xem dữ liệu | Chỉ owner và admin được chia sẻ file Sheets/Drive; CTV làm qua app; mọi thao tác quản trị ghi `Logs` |

**Nội dung CLB cần bổ sung vào điều khoản** (CLB chưa có phần xử lý vi phạm)

- Các hành vi bị cấm: phát tán ảnh hoặc thông tin của người khác ra ngoài app; quấy rối, xúc phạm; khai sai thông tin, dùng ảnh người khác; dùng app để quảng cáo, bán hàng, lừa đảo; chia sẻ tài khoản.
- Các mức xử lý: nhắc nhở, khóa tạm thời, khóa vĩnh viễn; có hoàn phí hay không; quyền của CLB chuyển vụ việc cho cơ quan chức năng.
- Cách khiếu nại khi bị khóa, và thời hạn CLB phản hồi.
- Thời gian lưu dữ liệu sau khi hết hạn gói hoặc sau khi xóa tài khoản.
- Lưu ý rằng thông tin đã lộ cho người đã kết nối (ảnh, link Zalo) thì CLB không thu hồi được.

## Danh mục đề xuất

CLB chưa có danh mục nào. Dưới đây là bản đề xuất để CLB duyệt. Tất cả nằm trong tab `Catalogs`, admin sửa được mà không cần sửa code.

**Địa bàn: dùng đơn vị hành chính mới, bỏ cấp huyện.** Cấp huyện đã chấm dứt hoạt động từ 01/7/2025. Theo Quyết định 19/2025/QĐ-TTg, cả nước có 34 tỉnh/thành và 3.321 xã/phường, xã có mã 5 chữ số ([Thị trường Tài chính Tiền tệ](https://thitruongtaichinhtiente.vn/print/68708.html)). Vì vậy mục “Nơi sinh sống (Huyện/TP)” trong mẫu cũ của CLB (ví dụ “Nga Sơn”) đổi thành **Tỉnh + Xã/phường**, lấy mã theo quyết định này. Để người dùng quen với tên huyện cũ vẫn tìm được, ô tìm xã nên cho gõ cả tên huyện cũ (cột `old_district` trong danh mục xã). Bảng `ProvinceNeighbors` cần nhập tay cho 34 tỉnh.

| Danh mục | Các giá trị đề xuất |
| --- | --- |
| Giới tính | Nam · Nữ (giới tính muốn làm quen: chọn một hoặc cả hai) |
| Tình trạng hôn nhân | Độc thân · Đã ly hôn · Góa · Ly thân |
| Con cái | Chưa có con · Có con, sống cùng · Có con, không sống cùng |
| Nhóm nghề | Giáo dục · Y tế · Kinh doanh / buôn bán · Văn phòng / hành chính · Công chức, viên chức · Lực lượng vũ trang · Kỹ thuật / kỹ sư · Công nghệ thông tin · Tài chính / ngân hàng · Công nhân / sản xuất · Nông nghiệp · Tự do / freelancer · Sinh viên · Khác |
| Thu nhập (triệu đồng/tháng) | Bậc 1: dưới 5 · Bậc 2: 5–10 · Bậc 3: 10–15 · Bậc 4: 15–20 · Bậc 5: 20–30 · Bậc 6: 30–50 · Bậc 7: trên 50 · Không muốn tiết lộ |
| Học vấn | Bậc 1: THCS · Bậc 2: THPT · Bậc 3: Trung cấp / Cao đẳng · Bậc 4: Đại học · Bậc 5: Thạc sĩ trở lên |
| Thẻ tính cách, điểm coi trọng | Thấu hiểu · Chung thủy · Biết giải quyết vấn đề · Chân thành · Trách nhiệm · Hiền lành · Vui vẻ, hài hước · Chăm chỉ · Tham vọng, cầu tiến · Yêu gia đình · Tiết kiệm · Chăm sóc ngoại hình / ưa nhìn · Thích thể thao · Thích du lịch · Hướng nội · Hướng ngoại |
| Tiêu chí đặc biệt (người dùng tự bật từng mục) | Cung hoàng đạo (tính từ ngày sinh) · Con giáp (tính theo âm lịch) · Tôn giáo · Hút thuốc · Uống rượu bia · Sẵn sàng chuyển nơi ở · Mong muốn có con |

Các tiêu chí đặc biệt như tôn giáo, hút thuốc… chỉ chấm được khi người kia cũng khai mục đó trong hồ sơ. Vì vậy form hồ sơ cần có sẵn các trường tương ứng (không bắt buộc). Người không khai mục nào thì mục đó tính đạt 0,5 thay vì 0. Tôn giáo có thể thuộc dữ liệu nhạy cảm, nên cần đối chiếu pháp lý trước khi đưa vào.

## Kế hoạch triển khai

Ước tính khoảng 9 tuần cho một lập trình viên, tính từ khi CLB giao đủ tài khoản đến khi chạy thử với member thật. Thời gian Zalo duyệt Mini App không tính vào đây. Các con số là ước lượng ban đầu, sẽ cập nhật khi chốt danh mục.

1. **M0 – Chuẩn bị (CLB làm)**: tài khoản Google của CLB, tạo Zalo Bot bằng tài khoản Zalo của CLB, đăng ký Mini App, cấp quyền developer cho lập trình viên; chốt danh mục và các gói. *Điều kiện để bắt đầu M1.*
2. **M1 – Nền tảng (1 tuần)**: tạo các file Sheets bằng script `setup()`; khung `doPost` và bộ phân quyền; `auth.login`, `auth.phone`, phiên làm việc; khung app ZaUI và module `api.ts`.
3. **M2 – Hồ sơ (1,5 tuần)**: màn điều khoản, form 3 bước, xử lý và tải ảnh, hàng chờ duyệt cho CTV/admin.
4. **M3 – Kết nối (1,5 tuần)**: thuật toán ghép đôi + job tính trước; Gợi ý, Lời mời, Kết nối, Hồ sơ đầy đủ; chặn, báo cáo, hủy kết nối.
5. **M4 – Quản trị (1 tuần)**: lead, nâng quyền theo gói, gia hạn, tạo tài khoản + mã kích hoạt, khóa, gỡ liên kết, phân vai trò; file `CLB_Stats`; nhập dữ liệu member cũ và gửi mã kích hoạt (luồng G). Thêm khoảng 0,5 tuần, tùy độ sạch của dữ liệu cũ.
6. **M5 – Thông báo và vận hành (1 tuần)**: tích hợp Zalo Bot (liên kết, webhook, gửi tin); các job hết hạn, dọn dẹp, sao lưu; xóa tài khoản; xuất dữ liệu.
7. **M6 – Kiểm thử và chạy thử (2 tuần)**: tạo 5.000 hồ sơ giả để đo tốc độ; thử trên máy thật iOS và Android; chạy thử với khoảng 200 member. *Điều kiện để mở cho toàn CLB: mỗi API trả về dưới 3 giây ở 95% số lần gọi, không còn lỗi nghiêm trọng.*
8. **M7 – Gửi Zalo duyệt và ra mắt**: nộp Mini App kèm mô tả “app nội bộ hội viên CLB, có duyệt hồ sơ”.

**Khi nào cần chuyển sang Supabase:** khi app chậm hơn ngưỡng trên một cách thường xuyên, khi gặp lỗi `SERVER_BUSY` nhiều, hoặc khi CLB muốn có chat trong app. Do app chỉ gọi backend qua `api.ts`, lúc chuyển chỉ cần viết lại phần backend.

## Quy trình CLB tự cắt quyền lập trình viên

Chủ tài khoản CLB làm theo thứ tự dưới đây, mất khoảng 1 giờ; ứng dụng không gián đoạn vì mọi thứ đều chạy trên tài khoản CLB. Tên menu cụ thể kiểm tra lại và chụp màn hình khi bàn giao.

1. **Google:** bỏ quyền chia sẻ của lập trình viên trên file `CLB_Data`, `CLB_Stats`, thư mục ảnh, thư mục `Backup/` và dự án Apps Script.
2. **Apps Script:** vào Deploy → Manage deployments, kiểm tra bản đang chạy là bản mong muốn và chạy dưới tài khoản CLB. Nếu nghi ngờ bản mới nhất, chọn lại phiên bản trước.
3. **Zalo Mini App:** gỡ lập trình viên khỏi danh sách thành viên của ứng dụng; nếu cần, chọn lại phiên bản đã duyệt trước đó.
4. **Khóa ứng dụng Zalo:** tạo lại secret key trên trang quản lý ứng dụng Zalo, dán vào Script Properties.
5. **Zalo Bot:** đặt lại token bot, dán token mới vào Script Properties và biến môi trường của Cloudflare Worker, đổi `secret_token` của webhook, rồi gọi lại `setWebhook`.
6. **Cloudflare và GitHub:** gỡ lập trình viên khỏi tài khoản Cloudflare và kho mã nguồn.
7. **Kiểm tra:** đăng nhập Mini App, gửi thử một lời mời giữa hai tài khoản thử, kiểm tra bot nhận được thông báo.

Lập trình viên không được viết mã kiểm tra bản quyền, hẹn giờ tắt hay gọi ra máy chủ riêng của mình; mọi URL bên ngoài mà ứng dụng gọi chỉ gồm Zalo, Google và Worker của CLB.

## Việc còn mở cần CLB cung cấp

Các câu hỏi thiết kế đã được CLB trả lời (ngày 25/11/2026) và đã đưa vào các mục trên. Còn lại là tài liệu CLB cần gửi; hai mục đầu chặn việc bắt đầu M1 và M4.

**Đã chốt**

- [x] Giới tính: chỉ Nam / Nữ, bỏ “Khác”; cho phép tìm cùng giới.
- [x] Liên hệ sau khi kết nối: chỉ cần SĐT Zalo, không cần link riêng.
- [x] Tuổi tối thiểu 18.
- [x] Lọc lời nhắn kèm lời mời: có.
- [x] Member cũ: nhập vào hệ thống và gửi mã kích hoạt (luồng G).

**CLB cần gửi**

- [ ] Tài khoản Google của CLB, Zalo của người làm owner, quyền developer trên Mini App. *(chặn M1)*
- [ ] File member cũ kèm ảnh. *(chặn M4)*
- [ ] Bảng gói: tên, số tháng, giá.
- [ ] Zalo Bot đã tạo trên bot.zaloplatforms.com bằng tài khoản Zalo của CLB, có tên và ảnh đại diện; token bot giao cho lập trình viên qua kênh an toàn.
- [ ] Điều khoản sử dụng và chính sách bảo mật hiện có, kèm phần xử lý vi phạm bổ sung.
- [ ] Nội dung và hình ảnh màn giới thiệu CLB, logo, màu thương hiệu.

**Chốt thêm ngày 25/11**

- [x] Quyền CTV: duyệt hồ sơ + chăm sóc lead; không nâng quyền, không khóa tài khoản.
- [x] Thông số: 30 ngày không được mời lại sau khi bị từ chối; ngưỡng gợi ý 65%.
- [x] Danh mục nhóm nghề, bậc thu nhập, học vấn, thẻ tính cách, tiêu chí đặc biệt: dùng bản đề xuất ở mục Danh mục đề xuất.
- [x] Giới hạn: gửi 4 và nhận 4 lời mời mỗi ngày; member nam tối đa 4, member nữ tối đa 10 kết nối được chấp thuận trọn đời, hủy không trả lượt, gia hạn không tính lại.

**Câu hỏi mới phát sinh**

- [ ] Có nên báo rõ cho member đã đủ lượt kết nối trước khi họ gia hạn không? Đề xuất: màn Tôi và tin nhắc gia hạn ghi “Bạn đã dùng hết 4/4 lượt kết nối” (member nữ: 10/10), để tránh người dùng trả tiền gia hạn mà tưởng sẽ có thêm lượt.

**CLB đã chốt (05/12/2026):**

- Member nữ tối đa 10 kết nối được chấp thuận trọn đời; member nam tối đa 4.
- Ba chế độ hiển thị ảnh (Làm mờ 90%, Mờ nhẹ 30%, Công khai) áp dụng cho mọi member.
- Sự kiện: khách không được đăng ký, chỉ xem các sự kiện đã diễn ra; số chỗ do admin nhập cho từng sự kiện.
