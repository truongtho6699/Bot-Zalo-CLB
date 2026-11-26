# TIMELINE TRIỂN KHAI – CLB KẾT NỐI

## Kế hoạch tăng tốc 7–14 ngày với AI hỗ trợ

Mục tiêu: trình diễn bản chạy thử nghiệp vụ chính (MVP) sau 7 ngày; hoàn thiện, kiểm thử, thí điểm và bàn giao kỹ thuật dự kiến trong 14 ngày nếu đủ điều kiện. Không đồng nhất bàn giao kỹ thuật với phát hành chính thức trên Zalo.

# 1\. Điều kiện khởi động

Ngày 1 bắt đầu khi hai bên thống nhất phạm vi, người phụ trách, quyền truy cập tài khoản và dữ liệu mẫu hợp lệ. CLB cung cấp logo, gói dịch vụ, quy định lượt kết nối, phân quyền, tài khoản Zalo Mini App, Zalo Bot, điều khoản và mẫu dữ liệu. Giả định người triển khai làm việc tập trung mỗi ngày với AI hỗ trợ, khách hàng phản hồi trong ngày. Chưa ấn định ngày lịch cụ thể.

# 2\. Tiến độ tổng quan

D1–D2: Chốt yêu cầu, thử nghiệm khả thi và nền tảng.

D3–D5: Hồ sơ, gợi ý, lời mời và kết nối.

D6–D7: Quản trị và trình diễn MVP.

D8–D10: Hoàn thiện dữ liệu, thông báo và kiểm thử.

D11–D14: Nghiệm thu thử, sửa lỗi, thí điểm và bàn giao có điều kiện.

# 3\. Kế hoạch từng ngày

## D1 – Chốt nghiệp vụ và kiểm chứng nền tảng

Triển khai: xác nhận phạm vi, gói, quota, phân quyền, tiêu chí; kiểm chứng điều kiện dịch vụ Zalo, đăng nhập, quyền số điện thoại, ảnh và khả năng gửi tin của Zalo Bot; thử phương án lưu trữ. CLB cấp quyền và chốt nghiệp vụ. Đầu ra: checklist, kết quả thử nghiệm khả thi (POC) ban đầu, kiến trúc đề xuất. Dừng và thống nhất phương án thay thế nếu nền tảng không phù hợp.

## D2 – Giao diện và nền tảng kỹ thuật

Thiết kế luồng 16 màn hình, ưu tiên bốn menu chính; khởi tạo mã nguồn, môi trường thử nghiệm, cơ sở dữ liệu, đăng nhập, lead, mã kích hoạt và kiểm tra quyền ở máy chủ. CLB duyệt giao diện mẫu. Đầu ra: demo đăng nhập/kích hoạt và sơ đồ dữ liệu.

## D3 – Hồ sơ và kiểm duyệt

Tạo/sửa hồ sơ, đồng ý điều khoản, kiểm tra tuổi, tiêu chí, tải 1–5 ảnh, ảnh mờ riêng tư, duyệt/từ chối/yêu cầu sửa. Đầu ra: luồng kích hoạt → hồ sơ → duyệt; kiểm tra ảnh gốc không lộ trước kết nối.

## D4 – Gợi ý làm quen

Tính điểm hai chiều theo quy tắc đã chốt, bộ lọc, phân trang, loại hồ sơ hết hạn/chưa duyệt/bị chặn, hiển thị số lượt và thông tin giới hạn. Đầu ra: màn Gợi ý và bộ tình huống đối chiếu điểm.

## D5 – Lời mời và kết nối

Gửi/nhận, đồng ý/từ chối, hết hạn, thời gian chờ, giới hạn ngày/trọn đời, kết nối hai chiều, liên hệ Zalo, hủy/chặn/báo cáo. Kiểm tra ghi đồng thời và chống trùng. Đầu ra: hành trình làm quen hoàn chỉnh trên môi trường thử, chỉ mở dữ liệu đúng quyền.

## D6 – Quản trị CLB

Quản lý lead, phân công CTV, duyệt hồ sơ, kích hoạt, gia hạn, khóa/mở khóa, gói, nhật ký và báo cáo cơ bản. CLB thử thao tác từng vai trò. Đầu ra: màn quản trị trong Mini App.

## D7 – Tích hợp và demo MVP

Tích hợp chức năng, kiểm thử luồng chính, trình diễn dữ liệu giả và ghi nhận phản hồi. Mốc K1: bản chạy thử tài khoản, hồ sơ, gợi ý, lời mời, kết nối và quản trị; liệt kê rõ phần chưa đạt. Chưa nghiệm thu vận hành thật.

## D8 – Dữ liệu cũ và báo cáo

Chuẩn bị mẫu nhập, chống trùng mã, nhập thử, đối chiếu số lượng, báo cáo tổng hợp và thực thu. CLB xác nhận quyền sử dụng dữ liệu và chuẩn hóa danh sách. Đầu ra: biên bản nhập thử, báo cáo, lỗi dữ liệu. Không nhập dữ liệu thật khi chưa được phép.

## D9 – Thông báo và tự động hóa

Xử lý hết hạn lời mời/gói, nhắc gia hạn, thông báo trong ứng dụng, liên kết và gửi tin qua Zalo Bot, hàng chờ gửi lại khi lỗi, sao lưu và cảnh báo. Đầu ra: kết quả chạy thử và số tin dự kiến; ghi rõ giới hạn gửi của Zalo Bot nếu có.

## D10 – Kiểm thử bảo mật và hiệu năng

Kiểm tra quyền, ảnh, phiên, mã kích hoạt, quota đồng thời, chặn/xóa, lỗi mạng và phục hồi sao lưu; thử 5.000 hồ sơ giả với 30/50/100/200 người đồng thời theo điều kiện thống nhất. Mốc K2: báo cáo kiểm thử và khắc phục lỗi nghiêm trọng trước khi cho người dùng thật tham gia.

## D11 – Nghiệm thu thử với CLB (UAT)

CLB thử nghiệp vụ theo vai trò; đơn vị triển khai hỗ trợ, ghi lỗi, bằng chứng và yêu cầu còn mở. Đầu ra: biên bản UAT và danh sách sửa lỗi.

## D12 – Sửa lỗi và chuẩn bị thí điểm

Sửa lỗi UAT, kiểm thử hồi quy, hoàn thiện điều khoản, cấu hình môi trường thật, hướng dẫn và phương án phục hồi. Đầu ra: bản ứng viên bàn giao và checklist phát hành.

## D13 – Thí điểm có điều kiện

Nếu đủ điều kiện nền tảng, pháp lý, quyền dữ liệu và an toàn, bắt đầu nhóm nhỏ và tăng dần tới khoảng 200 hội viên tùy kết quả. Theo dõi lỗi, phản ánh và chi phí. Nếu chưa đủ điều kiện, tiếp tục thử bằng dữ liệu giả. Thí điểm có thể cần kéo dài để đủ bằng chứng.

## D14 – Đào tạo và bàn giao kỹ thuật

Rà soát lỗi, đào tạo Admin/CTV, bàn giao mã nguồn, tài liệu, quyền quản lý theo hợp đồng, hướng dẫn sao lưu/hỗ trợ. Mốc K3: nghiệm thu khi đạt tiêu chí, đủ bằng chứng thí điểm và được Zalo chấp thuận nếu bắt buộc. Nếu chưa đạt, bàn giao bản thử và thống nhất lịch hoàn tất; không tự động phát hành ngày 14\.

# 4\. Tiêu chí chất lượng

D7: demo nghiệp vụ chính bằng dữ liệu giả. D10: không truy cập trái quyền, vượt quota, tạo kết nối trùng hoặc lỗi bảo mật nghiêm trọng; kiểm tra phục hồi. Mục tiêu tham khảo p95 API thường ≤1,5 giây, ảnh ≤3 giây, lỗi ngoài dự kiến dưới 0,5%, cần thống nhất điều kiện đo. D14: UAT, đào tạo, bàn giao và nghiệm thu có điều kiện. Không bỏ kiểm thử để chạy theo tiến độ.

# 5\. Phân công và báo cáo hằng ngày

Bên triển khai thực hiện thiết kế, lập trình, viết test và tài liệu, tự kiểm tra đầu ra. CLB quyết định nghiệp vụ, cấp quyền, phản hồi, kiểm thử và phê duyệt. Không đưa dữ liệu cá nhân thật vào AI khi chưa có căn cứ và biện pháp bảo vệ phù hợp.

Mẫu báo cáo: Ngày D… \| Kế hoạch \| Đã làm \| Link demo/bằng chứng \| Vướng mắc \| CLB cần xác nhận \| Kế hoạch ngày sau. Trạng thái: Chưa bắt đầu / Đang thực hiện / Chờ CLB / Chờ nền tảng / Đạt / Cần sửa / Đã nghiệm thu.

# 6\. Phạm vi mở rộng

Website, chat nội bộ và Telegram Mini App không nằm trong 14 ngày cơ sở. Thiết kế dùng chung dữ liệu ngay từ đầu. Ước lượng sơ bộ sau khi nền tảng ổn định: web quản trị 1–2 tuần, web giới thiệu/hội viên thêm 2–3 tuần, chat văn bản 2–4 tuần, Telegram 2–3 tuần; đánh giá lại khi có mã nguồn thực tế và chốt riêng từng hạng mục.

# 7\. Điều kiện áp dụng kế hoạch

Mốc 7–14 ngày là mục tiêu tăng tốc chưa được kiểm chứng qua POC, không bao gồm chờ Zalo/OA xét duyệt, phản hồi chậm, dữ liệu lỗi, thay đổi phạm vi hoặc thí điểm kéo dài. Thẻ Tài liệu nghiệp vụ còn mốc cũ để đối chiếu đến khi CLB thống nhất. Báo giá và điều khoản hợp đồng không tự thay đổi.
