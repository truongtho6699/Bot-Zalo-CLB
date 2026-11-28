# LỊCH SỬ PHIÊN BẢN – CLB KẾT NỐI

## Nhật ký hình thành, thay đổi yêu cầu và quản lý tài liệu nghiệp vụ

Cập nhật: 26/11/2026 \| Trạng thái dự án: hoàn thiện tài liệu, chuẩn bị thống nhất phạm vi và báo giá; chưa xác nhận triển khai sản phẩm.

# 1\. Nhật ký hình thành tài liệu

## 25/11/2026 – V1 \| Tạo mới tài liệu nghiệp vụ CLB Kết nối V1

Người phụ trách tạo tài liệu nghiệp vụ riêng dành cho CLB; Thẻ 1 chứa bản giới thiệu đã biên tập, gồm 12 nhóm nội dung. Khởi tạo thẻ Lịch sử phiên bản để quản lý các mốc thay đổi và làm căn cứ đối chiếu sau này. Trạng thái: đã xác nhận nội dung Thẻ 1 và lập nhật ký này.

## 25/11/2026 – V2 \| Tạo mới tài liệu nghiệp vụ CLB Kết nối V2

Cập nhật thay đổi theo cmt từ Duong Thùy

## 26/11/2026 – V2.1 \| Thông báo hội viên qua Zalo Bot

Thay kênh thông báo Zalo OA bằng Zalo Bot của CLB. Hội viên bấm “Bật thông báo” trong Mini App, gửi mã liên kết dùng một lần cho bot; hệ thống lưu mã hồ sơ, Zalo ID và chat\_id của bot vào sheet NotifyChannels. Bot gửi kết quả duyệt, lời mời mới, kết nối thành công, lời mời sắp hết hạn và nhắc gia hạn. Đã cập nhật thẻ Tài liệu, Timeline, Đề xuất mới và đặc tả kỹ thuật. Trạng thái: Đề xuất, chờ CLB xác nhận và chạy thử bot.

## 27/11/2026 – V2.2 \| Phí hỗ trợ 11 tháng và bàn giao mã nguồn

Phương án 2: phí hỗ trợ 1.000.000 đồng/tháng tính trong 11 tháng, từ tháng thứ 2 đến hết tháng thứ 12 (tổng 11.000.000 đồng). Hết 11 tháng, nếu CLB không triển khai thêm, đơn vị triển khai vẫn bàn giao đầy đủ mã nguồn và tài liệu; CLB tự chọn ký tiếp hỗ trợ hoặc không. Cập nhật thẻ Đề xuất mới. Trạng thái: Đề xuất, chờ CLB xác nhận.

## 28/11/2026 – V2.3 \| Mã nguồn trong kho của CLB, cam kết an toàn vận hành

Phương án 2 chuyển sang mô hình CLB sở hữu kho mã nguồn ngay từ đầu; đơn vị triển khai giữ quyền tác giả cho đến khi hết 11 tháng hỗ trợ hoặc CLB trả phí mua lại. Thêm cam kết an toàn vận hành (ứng dụng chạy trên tài khoản CLB, quay về phiên bản trước, sao lưu, đổi khóa, không cài mã ẩn), rút thời hạn bàn giao khi đơn vị triển khai không xử lý lỗi nghiêm trọng từ 30 ngày xuống 7 ngày, phí hỗ trợ trả đầu mỗi tháng. Trạng thái: Đề xuất, chờ CLB xác nhận.

# 2\. Quyết định cần theo dõi

QĐ01 – Phạm vi cơ sở: Zalo Mini App, quản lý hội viên, hồ sơ, lời mời, kết nối, quản trị và báo cáo; chat/web/Telegram là phần mở rộng.

QĐ02 – Quy tắc V1: 18 tuổi trở lên; gửi/nhận tối đa 5 lời mời/ngày; hết hạn lời mời 5 ngày; chờ 30 ngày sau từ chối; tối đa 5 kết nối chấp thuận trọn đời, trừ lượt bổ sung do Admin cấp. Gia hạn không tự tăng lượt.

QĐ03 – Kiến trúc: GAS/Sheets là phương án V1; Workers/D1 là đề xuất cần POC và phê duyệt, chưa chốt thay thế.

QĐ04 – Chi phí: cần thống nhất báo giá, phạm vi bảo hành, bảo trì, phí nền tảng và trách nhiệm hai bên trước khi ký.

QĐ05 – Điều kiện triển khai: xác minh chính sách Zalo, quyền sử dụng dữ liệu cũ, điều khoản, bảo mật và tiêu chí nghiệm thu trước vận hành thật.

QĐ06 – Thông báo hội viên: dùng Zalo Bot của CLB; hội viên chủ động bật thông báo một lần trong Mini App. Zalo OA hoặc ZBS Template Message là phương án dự phòng nếu bot bị giới hạn hoặc thu phí.

# 3\. Quy tắc cập nhật lịch sử từ phiên bản tiếp theo

Mỗi lần thay đổi ghi: ngày cập nhật; mã thay đổi; phiên bản tài liệu; nội dung trước/sau; lý do; ảnh hưởng phạm vi, chi phí, tiến độ; người đề xuất; người phê duyệt; trạng thái; liên kết bằng chứng. Không ghi đè lịch sử đã chốt. Trạng thái thống nhất: Đề xuất / Chờ duyệt / Đã duyệt / Đã triển khai / Đã nghiệm thu / Hủy.

Quy ước phiên bản đề xuất: V1.0 là tài liệu nghiệp vụ hiện tại; V1.1, V1.2 là cập nhật nhỏ sau khi thống nhất; V2.0 là thay đổi phạm vi lớn. Mã M01–M07 là mốc lịch sử, không phải phiên bản phát hành phần mềm.

# 4\. Nguồn đối chiếu

Tài liệu nguồn: [Đặc tả kỹ thuật – Zalo Mini App CLB kết nối (V1, V1.1 và tài liệu giới thiệu).](https://docs.google.com/document/d/1xoxyj_Rl-gwxTfv0JUupl_Hf2USRMlfkD8Mnzj3Pkbk/edit)

Các mốc trên được tổng hợp theo thứ tự trao đổi hiện có trong ngày 25/11/2026, không suy diễn giờ thực hiện hoặc xác nhận phê duyệt của khách hàng. Nhật ký này không xác nhận phần mềm đã xây dựng, kiểm thử, nghiệm thu hoặc phát hành.

# 5\. Chi tiết thay đổi V2 – Ý kiến Dương Thùy (26/11/2026)

Nguồn: 5 ảnh chụp đề xuất chỉnh sửa Google Docs do người phụ trách cung cấp. Giờ ghi nhận theo ảnh: 11:19, 11:22, 11:26, 11:28, 11:29. Mục V2 phía trên đã được tạo trước đó; ngày 26/11 là ngày của các ý kiến trên ảnh. Trạng thái chung: đã ghi nhận yêu cầu, chờ xác nhận phạm vi và quy tắc cuối cùng; chưa xác nhận phát triển hoặc nghiệm thu.

## CR-001 \| 11:19 – Trò chuyện trực tiếp trong Mini App

Trước (V1, mục 2 bước 4): khi đồng ý kết nối, mở thông tin được phép chia sẻ và nút liên hệ Zalo; chat nội bộ thuộc phương án mở rộng.

Ý kiến Dương Thùy: “ở mục này, hội viên có thể nói chuyện trực tiếp trên mini app không? nếu nói chuyện phù hợp thì sẽ tự share zalo?”

Phương án điều chỉnh V2: sau khi hai bên đồng ý, cho phép trò chuyện trực tiếp trong Mini App; không tự động tiết lộ thông tin liên hệ Zalo, để hội viên chủ động chia sẻ nếu phù hợp. Cần xác nhận phạm vi thông tin khác được mở sau kết nối, tính năng chat văn bản, lịch sử, thông báo, chặn/báo cáo và chính sách lưu/xóa tin. Ảnh hưởng: bổ sung chức năng trước đây ngoài phạm vi cơ sở; cần đánh giá chi phí, tiến độ 7–14 ngày, bảo mật và thiết kế. Trạng thái: chờ chốt.

Xử lý trong đề xuất 15 triệu (26/11/2026): chưa có trong cả hai phương án; báo giá riêng 10–14 triệu đồng vì cần cơ sở dữ liệu chuyên dụng cho tin nhắn. V1 vẫn liên hệ qua số Zalo sau khi kết nối.

## CR-002 \| 11:22 – Tìm kiếm hội viên chủ động

Trước (V1, mục 4): Gợi ý hồ sơ theo thuật toán hai chiều, có bộ lọc tuổi và khu vực.

Ý kiến Dương Thùy: “có thể thêm 1 tap để user tự lọc theo khu vực và năm sinh được không”. Văn bản trong ảnh cũng ghi bổ sung tìm kiếm theo năm sinh, khu vực, nội dung search (hiển thị giới hạn).

Phương án V2: bổ sung tab hoặc màn tìm kiếm chủ động theo năm sinh, khu vực và nội dung tìm kiếm được phép. Kết quả chỉ hiện thông tin giới hạn như ảnh mờ, mã hồ sơ, tuổi/năm sinh và khu vực theo phạm vi đã chốt; áp dụng kiểm soát hồ sơ đủ điều kiện và quyền riêng tư. Cần xác nhận tìm kiếm là tab riêng hay chức năng trong Gợi ý, trường từ khóa, giới hạn kết quả và việc có áp dụng ngưỡng ghép đôi hay không. Ảnh hưởng: UI/UX, API tìm kiếm, dữ liệu và kiểm thử. Trạng thái: chờ chốt.

Xử lý trong đề xuất 15 triệu (26/11/2026): Phương án 1 chỉ có bộ lọc năm sinh và tỉnh/thành trong Gợi ý; Phương án 2 có đủ tab Tìm kiếm. CLB chốt tab riêng hay nằm trong Gợi ý và các trường tìm theo từ khóa.

## CR-003 \| 11:26 – Trạng thái sau khi từ chối

Trước (V1, mục 7): lời mời hết hạn sau 5 ngày; sau từ chối, chờ 30 ngày mới mời lại nếu đủ điều kiện.

Ý kiến Dương Thùy: “sau khi bị từ chối, cả 2 user thay đổi trạng thái và có thể quan tâm hồ sơ khác nếu đủ điều kiện”.

Phương án V2: khi từ chối, cập nhật lời mời ở cả bên gửi và nhận sang trạng thái từ chối; cả hai được tiếp tục quan tâm hồ sơ khác nếu đáp ứng điều kiện và quota. Không mặc nhiên hoàn lượt đã gửi hoặc thay đổi thời gian chờ 30 ngày của cùng cặp. Cần chốt ý nghĩa trạng thái hội viên và cách tính lượt. Ảnh hưởng: luồng trạng thái, quota, UI và kiểm thử. Trạng thái: chờ chốt.

Xử lý trong đề xuất 15 triệu (26/11/2026): có trong cả hai phương án; không hoàn lượt gửi trong ngày, giữ thời gian chờ 30 ngày cho cùng cặp nếu CLB không đổi.

## CR-004 \| 11:28 – Thông báo khi hết lượt kết nối

Trước (V1, mục 7): tối đa 5 kết nối được chấp thuận trọn đời, trừ lượt Admin cấp; hủy không hoàn lượt, gia hạn không tự tăng lượt.

Ý kiến Dương Thùy: khi hết 5 lượt, user bấm quan tâm, hệ thống trả về “Bạn đã hết lượt kết nối, vui lòng liên hệ Admin để được hỗ trợ”.

Phương án V2: khi người dùng thuộc diện giới hạn đã hết lượt và bấm Quan tâm, kiểm tra ở máy chủ, không tạo lời mời mới; hiển thị nguyên văn thông báo trên. Admin có thể hỗ trợ theo quyền cấp lượt bổ sung đã thống nhất. Cần đồng bộ với CR-005 và xác định Quan tâm có phải tên mới của Gửi lời mời hay hành động riêng. Ảnh hưởng: UI, API, quota và kiểm thử. Trạng thái: chờ chốt.

Xử lý trong đề xuất 15 triệu (26/11/2026): có trong cả hai phương án, hiển thị đúng câu chữ trên. Phương án 1 cấp lượt bổ sung trên Google Sheet, Phương án 2 trong màn quản trị. CLB chốt “Quan tâm” có phải tên mới của nút “Gửi lời mời” không.

## CR-005 \| 11:29 – Giới hạn 5 kết nối trọn đời cho hội viên nam

Trước (V1, mục 7): giới hạn 5 kết nối trọn đời áp dụng chung cho hội viên.

Ý kiến Dương Thùy: thêm “(cho user nam)” vào quy định tối đa 5 kết nối được chấp thuận trọn đời.

Phương án V2: áp dụng giới hạn 5 kết nối trọn đời cho hội viên nam, trừ lượt bổ sung do Admin cấp; giữ quy tắc hủy không hoàn lượt và gia hạn không tự tăng lượt nếu chưa có thay đổi khác. Chưa kết luận hội viên nữ không giới hạn; cần CLB xác nhận quota nữ, giới hạn gửi/nhận hằng ngày, trường hợp kết nối cùng giới, dữ liệu cũ và cấp lượt bổ sung. Ảnh hưởng: cấu hình quota, thuật toán, giao dịch đồng thời, UI/UX, báo cáo và kiểm thử. Trạng thái: chờ chốt.

Xử lý trong đề xuất 15 triệu (26/11/2026): có trong cả hai phương án. Giới hạn đặt trong cấu hình theo giới tính; CLB còn phải chốt số lượt cho hội viên nữ, giới hạn lời mời/ngày, cách tính với kết nối cùng giới và kết nối cũ.

## Tổng hợp ảnh hưởng và bước xác nhận

Ưu tiên chốt CR-001 và CR-005 vì thay đổi phạm vi chat và chính sách giới hạn theo giới tính. CR-002 bổ sung tìm kiếm; CR-003 làm rõ trạng thái; CR-004 bổ sung thông báo hết lượt. Sau khi CLB xác nhận, cập nhật tài liệu nghiệp vụ V2, đặc tả kỹ thuật, Figma, bộ test, báo giá và timeline. Chưa tự động thay đổi mức giá hoặc thời hạn. Không chấp nhận, từ chối hoặc đóng các đề xuất chỉnh sửa trong tài liệu nguồn ở lần cập nhật này.
