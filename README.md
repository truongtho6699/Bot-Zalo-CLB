# Bot Zalo CLB Kết nối

Zalo Mini App cho CLB Kết nối, một câu lạc bộ giới thiệu làm quen hiện có khoảng 2.000 hội viên, hướng tới 5.000. Hội viên tạo hồ sơ, xem gợi ý theo tiêu chí hai chiều, gửi lời mời có ảnh mờ và mở hồ sơ đầy đủ khi hai bên đồng ý. Hội viên tự cập nhật hồ sơ; đủ thông tin và ảnh chính thì hoàn thiện ngay. Ban quản trị quản lý gói và xử lý vi phạm. Thông báo gửi cho hội viên qua Zalo Bot của CLB.

> Trạng thái: đã có mã nguồn V1 đầy đủ (Apps Script, Worker, Mini App). Chờ App ID Mini App để đẩy lên Zalo. Xem [DEPLOY.md](DEPLOY.md).

## Mã nguồn

| Thư mục | Nội dung |
| --- | --- |
| [`gas/`](gas/) | Google Apps Script gắn với Sheet `CLB_Data`: API cho Mini App, ghép đôi, lời mời, kết nối, ảnh, sự kiện, Zalo Bot, quản trị, 9 job định kỳ, menu quản trị trên Sheet, nhập hội viên cũ, báo cáo `CLB_Stats` |
| [`worker/`](worker/) | Cloudflare Worker nhận webhook Zalo Bot, kiểm tra secret, chuyển tiếp sang Apps Script |
| [`miniapp/`](miniapp/) | Zalo Mini App (React 18, TypeScript, zmp-ui, zmp-sdk, Vite): 21 màn hình cho khách, hội viên và quản trị; ảnh mờ tạo trên máy, ảnh gốc có watermark mã người xem |
| [`tests/`](tests/) | `node tests/gas-smoke.test.js`: chạy toàn bộ Apps Script trên Node với Sheet/Drive giả lập (14 kịch bản) |
| [`DEPLOY.md`](DEPLOY.md) | Hướng dẫn triển khai từng bước trên tài khoản của CLB |

## Tài liệu

| Tài liệu | Nội dung |
| --- | --- |
| [Đặc tả kỹ thuật](docs/dac-ta-ky-thuat.md) | Quyết định đã chốt, kiến trúc, ma trận quyền, 16 màn hình, luồng nghiệp vụ, thuật toán ghép đôi, xử lý ảnh, cấu trúc Google Sheets, API, job định kỳ, thông báo Zalo Bot, kế hoạch triển khai |
| [Tài liệu nghiệp vụ](docs/nghiep-vu/01-tai-lieu-nghiep-vu.md) | Bản giới thiệu cho Ban quản trị CLB: giá trị, luồng vận hành, giao diện, quy định hội viên, bảo mật, chi phí vận hành, phương án mở rộng |
| [Timeline](docs/nghiep-vu/02-timeline.md) | Kế hoạch 7–14 ngày theo từng ngày, tiêu chí chất lượng, phân công |
| [Lịch sử phiên bản](docs/nghiep-vu/03-lich-su-phien-ban.md) | Nhật ký thay đổi, quyết định QĐ01–QĐ06, chi tiết đề xuất CR-001 đến CR-005 |
| [Đề xuất phương án 15 triệu](docs/nghiep-vu/04-de-xuat-phuong-an-15-trieu.md) | Phương án 1 (gói cơ bản) và Phương án 2 (đủ V1, hỗ trợ 1 triệu/tháng trong 11 tháng rồi bàn giao mã nguồn), so sánh, báo giá phần mở rộng, chi tiết CR |
| [Script Figma](design/figma-scripter/) | Script chạy bằng plugin Scripter để hoàn thiện Design System trong Figma |

Bản gốc đang được chỉnh sửa ở [Claude Docs (đặc tả)](https://claude.ai/artifact/QUZGAyw9nLB8gd5iu3JBaW) và Google Docs "Tài liệu nghiệp vụ CLB Kết nối V1". Các file trong `docs/` là bản xuất ngày 05/12/2026; khi bản gốc thay đổi cần xuất lại.

## Kiến trúc V1

```mermaid
flowchart LR
    APP["Zalo Mini App<br/>React + zmp-ui + zmp-sdk"] --> GAS["Google Apps Script<br/>API + job định kỳ"]
    GAS --> SHEETS["Google Sheets<br/>CLB_Data"]
    GAS --> DRIVE["Google Drive<br/>ảnh gốc + ảnh mờ"]
    GAS --> GRAPH["Zalo Graph API"]
    GAS -->|sendMessage| BOT["Zalo Bot"]
    BOT -->|webhook| CF["Cloudflare Worker"] --> GAS
```

- **Frontend:** Zalo Mini App (React, TypeScript, ZaUI `zmp-ui`, `zmp-sdk`, Vite).
- **Backend:** Google Apps Script Web App chạy dưới tài khoản Google của CLB, quản lý mã bằng `clasp` + Git.
- **Dữ liệu:** Google Sheets (`CLB_Data`, `CLB_Stats`); ảnh trên Google Drive của CLB.
- **Thông báo:** Zalo Bot Platform. Hội viên bật thông báo một lần trong Mini App bằng mã liên kết; webhook của bot đi qua Cloudflare Worker để kiểm tra secret.

## Quy tắc chính

- Gửi tối đa 4 và nhận tối đa 4 lời mời mỗi ngày; lời mời hết hạn sau 5 ngày; bị từ chối thì chờ 30 ngày mới mời lại cùng người.
- Tối đa kết nối được chấp thuận trọn đời: hội viên nam 4, hội viên nữ 10; Admin cấp lượt bổ sung.
- Trước khi đồng ý chỉ thấy ảnh theo chế độ người đăng chọn (mờ 90%, mờ nhẹ 30% hoặc công khai, áp dụng cho mọi hội viên), tuổi, địa bàn, đoạn giới thiệu; không hiện % phù hợp. Sau khi đồng ý mở hồ sơ đầy đủ và link Zalo; không trò chuyện trong app.
- Sự kiện: admin tạo sự kiện, chỉ hội viên còn hạn được đăng ký; khách chỉ xem các sự kiện đã diễn ra.
- Quy mô: Apps Script + Google Sheet + Drive ổn định đến khoảng 3.000 hội viên (hiện khoảng 2.000); vượt mức, hoặc thao tác thường chậm trên 3 giây, thì chuyển backend sang Cloudflare Workers + D1. Mini App và Worker bot giữ nguyên.
- Hội viên từ 18 tuổi, đồng ý điều khoản theo Luật Bảo vệ dữ liệu cá nhân 91/2025 và Nghị định 356/2025.

## Quyền sở hữu

Tài khoản Zalo (Mini App, Bot), Google Sheet dữ liệu và kho ảnh thuộc CLB. Kho mã nguồn đứng tên CLB; quyền tác giả và điều kiện chuyển quyền theo [đề xuất](docs/nghiep-vu/04-de-xuat-phuong-an-15-trieu.md).

Không đưa token, secret hay dữ liệu hội viên thật vào repo này. Secret lưu trong Script Properties của Apps Script và biến môi trường của Worker.
