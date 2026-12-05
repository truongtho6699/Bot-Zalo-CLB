# CLB KẾT NỐI

## Đề xuất ứng dụng quản lý hội viên và giới thiệu làm quen trên Zalo
Tài liệu trao đổi với Ban quản trị CLB \| Phương án triển khai và mở rộng

# 1\. Chương trình mang lại giá trị gì?
CLB có ứng dụng riêng ngay trong Zalo. Hội viên chủ động cập nhật hồ sơ, tìm người phù hợp và gửi lời mời làm quen. Ban quản trị tập trung kiểm duyệt, chăm sóc khách hàng, quản lý gói và xử lý vi phạm.

* Giảm công việc nhập liệu, tìm hồ sơ và giới thiệu từng cặp thủ công.  
* Quản lý tập trung hồ sơ, hình ảnh, gói hội viên và lịch sử kết nối.  
* Chỉ chia sẻ thông tin cá nhân khi đủ điều kiện và hai bên đồng ý.  
* Theo dõi hiệu quả hoạt động, hướng tới quy mô 5.000 hội viên sau kiểm thử.

# 2\. Luồng vận hành từ đăng ký đến kết nối
HỘI VIÊN → Đăng ký → Kích hoạt → Tạo hồ sơ → Chờ duyệt → Xem gợi ý → Gửi lời mời → Hai bên đồng ý → Liên hệ qua Zalo.

## Bước 1\. Tiếp nhận khách đăng ký
* Khách: mở Mini App bằng đường dẫn hoặc mã QR; xem giới thiệu, giá gói và gửi thông tin đăng ký, ảnh.  
  * *Bổ sung thêm nút khi tải ảnh lên cho phép member lựa chọn Công khai ảnh/Làm mờ Ảnh*  
    *\- làm mờ (mờ ít 30%)/hoặc show toàn bộ ảnh cho người dùng (đối tượng nữ).*  
* CTV: tiếp nhận danh sách, liên hệ tư vấn và cập nhật tình trạng chăm sóc.  
* Admin: xác nhận phí thu ngoài ứng dụng, chọn gói và kích hoạt hoặc cấp mã kích hoạt.  
* Hệ thống: tính thời hạn gói, lưu lịch sử và chuyển khách thành hội viên.

## Bước 2\. Tạo và duyệt hồ sơ
* Hội viên từ đủ 18 tuổi đọc và đồng ý điều khoản, khai thông tin bản thân, tải 1–5 ảnh, chọn tiêu chí làm quen.  
* CTV hoặc Admin kiểm tra hồ sơ và ảnh trong phạm vi được cấp quyền; duyệt hoặc yêu cầu sửa kèm lý do.  
* Hệ thống chỉ đưa hồ sơ đủ điều kiện vào danh sách gợi ý. Thay đổi ảnh hoặc thông tin quan trọng phải được duyệt lại.

## Bước 3\. Gợi ý người phù hợp
* Hội viên chọn độ tuổi, khu vực, nghề nghiệp, tính cách và những tiêu chí quan tâm; có thể đặt tiêu chí bắt buộc.  
* Hệ thống so sánh mong muốn từ cả hai phía, gợi ý các hồ sơ phù hợp và cho phép lọc theo giới tính, tuổi, xã,tỉnh/thành khu vực, thông tin khác.  
* Trước khi kết nối, chỉ hiển thị mã hồ sơ, ảnh mờ, tuổi, tỉnh/thành và điểm phù hợp. Điểm này không phải xác suất thành công của mối quan hệ.

## Bước 4\. Gửi lời mời và làm quen
* Hội viên A gửi lời mời kèm lời nhắn ngắn; hội viên B nhận và chọn đồng ý hoặc từ chối.  
* Nếu đồng ý: hệ thống tạo kết nối, mở thông tin đã được phép chia sẻ và nút liên hệ qua Zalo. (ở mục này, hội viên có thể nói chuyện trực tiếp trên mini app không? nếu nói chuyện phù hợp thì sẽ tự share zalo?) Không nói chuyện trên mini app, chia sẻ link id zalo để liên hệ.  
* Nếu từ chối hoặc hết hạn: không mở thông tin riêng. CLB không cần đứng giữa giới thiệu từng cặp.

## Bước 5\. Duy trì, gia hạn và xử lý phản ánh
* Hệ thống theo dõi hạn gói, số lượt còn lại và nhắc gia hạn qua Zalo Bot cho hội viên đã bật thông báo.  
* Admin xác nhận gia hạn hoặc xử lý khóa tài khoản; hội viên có thể chặn, hủy kết nối, báo cáo và yêu cầu xóa dữ liệu.

# 3\. Minh họa tình huống làm quen
Ví dụ giả lập: Hội viên A (mã 1028, 32 tuổi, Ninh Bình) tìm người 27–34 tuổi ở khu vực lân cận, coi trọng trách nhiệm gia đình. Hệ thống gợi ý B (mã 2045, 29 tuổi) với điểm minh họa 86% (không hiển thị điểm minh họa, hiển thị thông tin giới thiệu.

A gửi lời mời → B xem hồ sơ giới hạn của A → B đồng ý → Hai bên xem ảnh rõ và thông tin được chia sẻ → Chủ động liên hệ qua Zalo.

Nếu B từ chối, A không được xem thông tin riêng. Nếu một bên hủy kết nối hoặc chặn sau khi đồng ý, hệ thống thu hồi quyền xem; thông tin đã được lưu bên ngoài không thể thu hồi tuyệt đối.

# 4\. Giao diện hội viên – bốn chức năng chính
* Gợi ý: xem hồ sơ phù hợp, lọc, gửi lời mời và kiểm tra số lượt còn lại.  
  (- có thể thêm 1 tap để user tự lọc theo khu vực và năm sinh được không ) được bổ sung tìm kiếm theo các điều kiện: năm sinh, khu vực, nôi dung search (hiển thị giới hạn).  
* Lời mời: xem đã gửi/đã nhận, đồng ý, từ chối và theo dõi thời hạn.  
* Kết nối: xem người đã đồng ý, liên hệ Zalo, hủy, chặn hoặc báo cáo.  
* Tôi: chỉnh sửa hồ sơ, tiêu chí, xem gói/hạn sử dụng, số lượt, điều khoản và quyền riêng tư.

## Phác thảo 1 – Màn hình Gợi ý
┌─────────────────────────────┐

│ CLB KẾT NỐI          Thông báo │

│ Lời mời còn: 3/5  \|  Kết nối: 4/5 │

│ Gợi ý dành cho bạn       Bộ lọc │

│ \[Ảnh mờ\]  \#2045     Phù hợp 86% │

│             29 tuổi – Ninh Bình │

│             \[ Gửi lời mời \]     │

│ \[Ảnh mờ\]  \#3072     Phù hợp 78% │

│             31 tuổi – Hà Nội    │

│             \[ Gửi lời mời \]     │

│ Gợi ý \| Lời mời \| Kết nối \| Tôi │

└─────────────────────────────┘

## Phác thảo 2 – Lời mời và kết nối
┌─────────────────────────────┐

│ LỜI MỜI     Đã nhận \| Đã gửi   │

│ \[Ảnh mờ\]  \#1028 – 32 tuổi     │

│ Ninh Bình \| Còn 4 ngày        │

│ “Chào bạn, rất vui làm quen.”  │

│ \[ Đồng ý \]       \[ Từ chối \]  │

├─────────────────────────────┤

│ KẾT NỐI THÀNH CÔNG            │

│ \[Ảnh rõ\]  Hồ sơ \#1028          │

│ Thông tin được phép chia sẻ    │

│ \[ Liên hệ qua Zalo \]          │

│ Hủy kết nối \| Chặn \| Báo cáo   │

└─────────────────────────────┘

Các khung trên là phác thảo bằng chữ, dữ liệu giả lập, chưa phải thiết kế đồ họa chính thức.

# 5\. Ban quản trị CLB làm việc như thế nào?
* CTV: chăm sóc khách đăng ký, cập nhật trạng thái, duyệt hồ sơ được phân công; không tự nâng quyền hoặc khóa tài khoản.  
* Admin: quản lý hội viên, gói, mã kích hoạt, gia hạn, kiểm duyệt và xử lý vi phạm.  
* Owner: quản lý quyền Admin/CTV, cấu hình và tài khoản thuộc CLB.  
* Báo cáo: hội viên mới/còn hạn/sắp hết hạn, khách đăng ký, tỷ lệ chuyển đổi, lời mời, kết nối và doanh thu thực thu theo xác nhận của CLB  
* Tạosự kiện thời gian,địađiểm … chi memberđăngký thamdự..

## Phác thảo 3 – Màn hình quản trị
┌───────────────────────────────────┐

│ QUẢN TRỊ CLB      \[Tìm hội viên\]   │

│ Hội viên: 200 \| Chờ duyệt: 12      │

│ Sắp hết hạn: 8 \| Phản ánh: 2       │

│ Hồ sơ chờ duyệt                   │

│ \#2045 \| Ảnh \| \[Duyệt\] \[Yêu cầu sửa\] │

│ \#3072 \| Ảnh \| \[Duyệt\] \[Yêu cầu sửa\] │

│ Khách đăng ký \| Hội viên \| Báo cáo  │

└───────────────────────────────────┘

BỔ SUNG : Báo cáo :

\-         Có bao nhiêu cặp đang kết nối ( hiển thị mã )  
\-         Vào từng user sẽ xem được lời đề nghị kết nối bao nhiêu lần và bị từ chối bao nhiêu lần  
\-         Xem số lượt sắp hết trong gói tham gia ( ví dụ hiển thị 3/4 )  
\-         Hiển thị các thành viên mới ( nam/nữ ) trong tháng  
\-         Danh sách mã hồ sơ nam hết lượt ( ví dụ hết 3 lượt thì sẽ hiển thị \*sắp hết lượt\* , còn hết 4 lượt rồi thì hiển thị \* đã hết lượt \*

\- Quẩn trị tạo sự kiện: Thời gian, địa điểm, thông tin để các member đăng ký tham dự trên mini app.

Dữ liệu minh họa. Giao diện quản trị trên máy tính là phương án mở rộng riêng; bản cơ sở có chức năng quản trị trong Mini App.

![Hình minh họa](images/image1.png)

# 6\. Những việc được tự động hóa
* Tính thời hạn gói, kiểm tra trạng thái hội viên và số lượt.  
* Gợi ý hồ sơ phù hợp, kiểm tra điều kiện gửi/nhận lời mời, tự hết hạn lời mời.  
* Ẩn hồ sơ không đủ điều kiện, ghi lịch sử thao tác, cập nhật báo cáo và sao lưu theo lịch.  
* Thông báo kết quả duyệt, lời mời mới, kết nối thành công, lời mời sắp hết hạn và nhắc gia hạn qua Zalo Bot của CLB.  
* Cách bật thông báo: trong Mini App, hội viên bấm “Bật thông báo”, hệ thống mở chat với Zalo Bot của CLB kèm mã liên kết dùng một lần (hết hạn sau 15 phút). Hội viên gửi mã cho bot, hệ thống ghép mã hồ sơ với tài khoản Zalo. Hội viên tắt thông báo bằng cách nhắn “TẮT” cho bot hoặc trong mục Tài khoản; người chưa bật vẫn thấy chấm đỏ trong ứng dụng.

# 7\. Quy định hội viên theo phương án đã chốt V1
* Gửi tối đa 4 lời mời/ngày; nhận tối đa 4 lời mời/ngày.  
* Lời mời hết hạn sau 5 ngày; sau khi bị từ chối, phải chờ 30 ngày mới được mời lại nếu đủ điều kiện. ( sau khi bị từ chối, cả 2 user thay đổi trạng thái và có thể quan tâm hồ sơ khác nếu đủ điều kiện )  
* Tối đa 4 kết nối được chấp thuận trọn đời ( cho user nam ) , trừ lượt bổ sung do Admin cấp. Hủy không hoàn lượt, gia hạn không tự tăng lượt. ( Tối đa 4 lượt kết nối trọn đời, nếu hết 4 lượt, User bấm quan tâm, hệ thống trả về “Bạn đã hết lượt kết nối, vui lòng liên hệ Admin để được hỗ trợ”  
* Hết hạn gói: không tạo kết nối mới nhưng vẫn xem kết nối còn hiệu lực.

CLB cần công khai quyền lợi trước khi thu phí. Phương án đổi lượt theo gói hoặc hoàn lượt khi có gian lận là nội dung cần phê duyệt riêng.

# 8\. Bảo mật và an toàn
* Chỉ hồ sơ đã duyệt mới xuất hiện trong gợi ý; ảnh gốc và thông tin liên hệ không công khai trước kết nối.  
* Hội viên đồng ý điều khoản, có quyền chặn, báo cáo, rút lại đồng ý hoặc yêu cầu xóa dữ liệu.  
* Nhân viên chỉ được xem thông tin theo nhiệm vụ; thao tác quản trị có nhật ký.  
* Đề xuất lưu ảnh riêng tư và gắn mã người xem. Không bảo đảm ngăn tuyệt đối chụp màn hình hoặc phát tán.

CLB cần rà soát chính sách bảo mật, dữ liệu nhạy cảm, xử lý vi phạm và điều kiện pháp lý trước khi ra mắt.

# 9\. Chi phí vận hành dự kiến
Chi phí phát triển ban đầu và chi phí vận hành định kỳ là hai khoản khác nhau. Dưới đây là danh mục dự toán để CLB chủ động ngân sách, chưa phải báo giá.

* Máy chủ, cơ sở dữ liệu, xử lý nghiệp vụ: có thể tận dụng hạn mức miễn phí khi thử nghiệm; cần gói trả phí nếu vượt hạn mức hoặc cần bảo đảm vận hành.  
* Lưu ảnh và sao lưu: 5.000 hội viên × 5 ảnh × 300 KB ≈ 7,5 GB ảnh gốc, chưa gồm ảnh mờ, bản sao và lịch sử. Chi phí tùy dung lượng thực tế và nhà cung cấp.  
* Zalo Bot thông báo: tài liệu Zalo Bot Platform hiện chưa nêu phí và hạn mức gửi tin, cần kiểm tra khi chạy thử. Nếu phải chuyển sang Zalo OA mới phát sinh phí gói và tin mẫu.  
* Tên miền: chỉ phát sinh khi sử dụng tên miền riêng theo phương án website hoặc hạ tầng yêu cầu.  
* Bảo trì, hỗ trợ kỹ thuật: thỏa thuận theo tháng hoặc theo lần phát sinh; không mặc định đã bao gồm trong phí xây dựng.  
* Nhân sự CLB: tư vấn, duyệt hồ sơ, giải quyết phản ánh và quản lý tài khoản.

## Ước lượng số tin thông báo qua Zalo Bot
Giả định mỗi lời mời phát sinh một tin, tháng 30 ngày. Cột cuối so sánh phương án dự phòng Zalo OA/ZBS với đơn giá minh họa 300 đồng/tin, không phải giá Zalo xác nhận.

Quy mô     Hoạt động/ngày   Lời mời/người   Tin/tháng   Nếu dùng OA

200        20%              1              1.200       360.000 đ

1.000      20%              1              6.000     1.800.000 đ

5.000      20%              2             60.000    18.000.000 đ

Các số trên chưa gồm tin duyệt hồ sơ, chấp thuận và gia hạn. Với Zalo Bot, khối lượng này dùng để theo dõi hạn mức gửi; chi phí gửi dự kiến bằng 0 nếu Zalo không thay đổi chính sách. Cần đo lượng tin thực tế khi thí điểm và giữ thông báo trong ứng dụng làm kênh dự phòng.

# 10\. Phạm vi bàn giao và kế hoạch thực hiện
## Phạm vi cơ sở
* Zalo Mini App cho khách, hội viên và quản trị CLB; hồ sơ, ảnh, gói, lời mời, kết nối.  
* Nhập dữ liệu cũ theo mẫu, giữ mã hồ sơ và kích hoạt sau khi kiểm tra quyền sử dụng dữ liệu.  
* Báo cáo tổng hợp, thông báo qua Zalo Bot, tài liệu, hướng dẫn và kiểm thử nghiệm thu.

Tài khoản, dữ liệu và quyền quản lý thuộc CLB. Không bao gồm chat nội bộ, website độc lập, Telegram Mini App, thanh toán trực tuyến, xác minh giấy tờ tự động hoặc cam kết kết quả mai mối trong phạm vi cơ sở.

## Các giai đoạn triển khai
* Giai đoạn 1: thống nhất quy định, gói, giao diện mẫu và kiểm chứng nền tảng Zalo.  
* Giai đoạn 2: xây dựng chương trình và trình diễn từng nhóm chức năng.  
* Giai đoạn 3: nhập dữ liệu thử, kiểm thử, thí điểm với nhóm hội viên.  
* Giai đoạn 4: nghiệm thu, đào tạo, bàn giao và đưa vào sử dụng khi đủ điều kiện.

Dự kiến từ 10 tuần theo V1.1, chưa gồm thời gian xét duyệt bên ngoài. Tiến độ và chi phí chính thức được thống nhất trong hợp đồng.

# 11\. Phương án mở rộng trong tương lai
## 11.1. Trò chuyện trực tiếp trong Mini App
* Sau khi đồng ý kết nối, hội viên nhắn tin ngay trong ứng dụng, không cần tiết lộ số điện thoại nếu chọn chat nội bộ.  
* Ưu tiên tin văn bản, trạng thái đã đọc, thông báo và lịch sử; gửi ảnh, thoại, cuộc gọi là lựa chọn nâng cao.  
* Chặn/hủy kết nối dừng gửi tin mới. Quyền đọc hội thoại của quản trị phải giới hạn, có căn cứ, nhật ký và chính sách rõ ràng.  
* Phát sinh chi phí hạ tầng tin nhắn, lưu trữ, thông báo và kiểm duyệt; cần dự toán riêng.

## 11.2. Website riêng của CLB
* Trang công khai giới thiệu CLB, gói dịch vụ và đăng ký; không công khai danh sách/ảnh hội viên.  
* Khu vực hội viên đăng nhập, chỉnh hồ sơ, xem gợi ý, gửi lời mời và chat nếu có.  
* Web quản trị trên máy tính hỗ trợ duyệt hồ sơ, quản lý gói, phân công và báo cáo; có thể ưu tiên triển khai trước web hội viên.

## 11.3. Telegram Mini App
* Hội viên mở ứng dụng từ bot Telegram của CLB, xác thực và liên kết hồ sơ an toàn.  
* Có thể gửi lời mời giữa hội viên Zalo và Telegram; trạng thái kết nối dùng chung. Chat nội bộ cho phép giao tiếp đa kênh nếu được triển khai.  
* Thông báo qua bot phụ thuộc quyền gửi và quy định Telegram. Không ghép tài khoản chỉ dựa vào tên hoặc số điện thoại chưa xác minh.

## 11.4. Một hệ thống, nhiều kênh
   ZALO MINI APP     WEBSITE     TELEGRAM MINI APP

           ↘            ↓            ↙

              HỆ THỐNG CLB KẾT NỐI

                         ↓

     HỒ SƠ • GÓI • LỜI MỜI • KẾT NỐI • BÁO CÁO

                 CHAT (KHI TRIỂN KHAI)

Một hội viên có một mã hồ sơ. Khi liên kết tài khoản an toàn, gói, số lượt, trạng thái kết nối và quyền riêng tư đồng bộ trên các kênh. Không nhân đôi hồ sơ hoặc tính phí lại chỉ vì đổi kênh.

Lộ trình đề xuất: Zalo cơ sở → Web quản trị/web hội viên → Chat nội bộ → Telegram. Có thể đổi thứ tự theo nhu cầu và ngân sách. Ngay từ đầu nên tách phần xử lý nghiệp vụ khỏi giao diện Zalo.

# 12\. Những nội dung CLB cần xác nhận
* Tên, logo, màu thương hiệu, bảng giá và thời hạn từng gói.  
* Quy định lượt kết nối/gia hạn, tiêu chí hồ sơ, phạm vi chia sẻ.  
* Quy trình duyệt, phân công CTV, xử lý vi phạm và khiếu nại.  
* Dữ liệu hội viên cũ, quyền sử dụng dữ liệu và hình ảnh.  
* Tài khoản Google, Zalo Mini App, Zalo Bot tạo bằng tài khoản Zalo của CLB và người quản lý.  
* Phạm vi, chi phí xây dựng, vận hành, bảo trì, nghiệm thu và lựa chọn mở rộng.

Tài liệu phục vụ trao đổi và xác nhận nhu cầu. Các hạng mục mở rộng cần báo giá và nghiệm thu riêng. Chưa phải báo giá, cam kết tiến độ hay xác nhận được Zalo xét duyệt. Chi tiết kỹ thuật tham chiếu Thẻ 1 và Thẻ 2\.

# 13\. Trao đổi các nội dung với CLB
1. Tối đa bao nhiêu thành viên cho mô hình này, nếu vượt quá thì khắc phục sao? Ở đây đang dự kiến 3000 hội viên ?

*→ Dự kiến hoạt động tốt ổn định ở mức 3000 hội viên, khi vượt quá nâng cấp hệ thống chuyển dữ liệu sang nền tảng khác lưu trữ được nhiều hơn không lưu trên trang tính nữa như cloudfrale, supabase* 

2. Ảnh làm mờ thì mờ như nào? Ảnh sau khi 2 bên đồng ý thì hiển thị như nào ?

*→ Ảnh mờ nền 90% đen, 2 bên đồng ý tự động hiển thị ảnh do hội viên tải lên, khi KH tải ảnh lên sẽ tạo ngay 1 ảnh nền mờ việc lưu trữ 2 ảnh mở/ảnh gốc khác nhau*

3. Hiện tại đang sử dụng chat bot thông báo? Vậy khi nào thì cần phải chuyển sang thông báo ở zalo OA. Nếu chuyền sang OA chi phí dự kiến thế nào? Zalo Bot có phí gì không ? Có giới hạn bao nhiêu tin nhắn / user / ngày/ hay trên tổng tài khoản không?

*→ Không bắt buộc phải chuyển sang OA. với tin nhắn OA gửi ra không giới hạn, chỉ mất phí.*

*Chi phí gửi tin OA theo chính sách zalo hiện tại ước tính như mục 9\.*

4. Phí Zalo OA trong giá kia bao gồm phí năm đầu rồi đúng ko ? Từ năm thứ 2 sẽ như thế nào? 

*→ Phí OA trả nền tảng, ban đầu nên triển khai theo dang bot gửi thông tin cho KH tránh mất phí.*

5. Chia rõ clb có 2 hoạt động/ 1 là giao lưu cộng đồng, 2 là giới thiệu người phù hợp ( hiển thị ở phần giới thiệu )

*→ Phần này sẽ có trong mô tả tài liệu giới thiệu chương trình.*

6. Việc gợi ý này có khó khăn hay phát sinh phí không? Và những mục nào phát sinh phí thì bên thiết lập nói rõ

*→ Đang thiết lập miễn phí hoàn toàn, dùng code để xử lý giới thiệu không mất phí.*

7. User khởi tạo 1 năm, sau 1 năm thì phương án sao? Hoặc khu user đề xuất xin thu hồi hồ sơ thì nền tảng xử lý sao ?

*→ Tùy thuộc quy định của CLB, thu hồi cần xóa bỏ toàn bộ thông tin theo quy định về thông tin dữ liệu cá nhân, theo Nghị định 356/2025/NĐ-CP, yêu cầu của chủ thể dữ liệu được thực hiện trong thời hạn 20 ngày*

8. Có trường hợp nào bị miss thông tin/ lỗi mạng thì sao?

*→ Chưa rõ câu hỏi, trường hợp: app lỗi/mất thông tin khách hàng phía B sẽ chịu tránh nhiệm xử lý.*

9. Với mini app hiện đang sử dụng này, với hiện bao nhiêu user cùng đăng nhập thì ổn định?

*→ Cùng thời điểm \>100 người thao tác, hoặc phản hồi thao tác \>5s thì nâng cấp nền tảng dạng như dùng để chat. phí thêm cho nền tảng tùy từng loại 5\$-25\$/tháng.*

10. Mini app này đăng nhập bằng bao nhiêu thiết bị? Và mỗi lần đăng nhập có vấn đề gì ko, có đăng nhập dc bằng pc ko? Đăng nhập có cần sao lưu lại nội dung cũ không?

*→ Đăng nhập thông qua tài khoản zalo, nên chỉ đăng nhập 1 tài khoản/ 1 thiết bị theo chính sách của zalo và chỉ đăng nhập trên app điện thoại của zalo, theo chính sách zalo*

11. Cần set gg sheet form thế nào

*→ Không cần dùng sheet form.*

12. Trong trường hợp kí hợp đồng mà nền tảng ko kiểm duyệt thì sao?

*→ theo tiến độ bên B đã thực hiện nghiệm thu (bản test).*
