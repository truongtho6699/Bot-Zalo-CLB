# PHƯƠNG ÁN TRIỂN KHAI MỚI

## Hai lựa chọn cho giai đoạn đầu của Zalo Mini App CLB Kết nối

Tài liệu trao đổi với Ban quản trị CLB \| Cập nhật 26/11/2026 \| Số tiền tính bằng đồng Việt Nam

# 1\. Tóm tắt

Đề xuất triển khai đề xuất hai phương án với cùng mức phí xây dựng để CLB lựa chọn:

* **Phương án 1 – Gói cơ bản:** thu gọn phạm vi cho vừa ngân sách, quản trị trên Google Sheet, không phát sinh phí hằng tháng, bàn giao mã nguồn khi nghiệm thu.  
* **Phương án 2 – Đầy đủ chức năng V1:** giữ toàn bộ chức năng theo tài liệu nghiệp vụ; CLB trả phí hỗ trợ 1.000.000 đồng/tháng trong 11 tháng (từ tháng thứ 2 đến hết tháng thứ 12); mã nguồn nằm trong kho của CLB từ đầu, hết thời hạn này CLB nhận toàn quyền mã nguồn và đầy đủ tài liệu.

Các phần triển khai thêm ngoài phạm vi được báo giá riêng ở mục 5\.

# 2\. Phương án 1: Gói cơ bản 15 triệu

Mục tiêu là CLB vận hành được ngay luồng chính từ đăng ký đến kết nối. Thay cho màn hình quản trị trong ứng dụng, Ban quản trị thao tác trên Google Sheet của CLB.

## Chức năng có trong gói

* Đăng nhập bằng Zalo, khách để lại thông tin đăng ký, kích hoạt hội viên bằng mã kích hoạt.  
* Đồng ý điều khoản, kiểm tra đủ 18 tuổi, tạo hồ sơ 3 bước, tải 1–5 ảnh; ảnh được làm mờ trước khi kết nối.  
* Gợi ý hồ sơ theo tiêu chí hai chiều, lọc theo năm sinh và tỉnh/thành.  
* Lời mời: gửi và nhận tối đa 4 lời mời/ngày, hết hạn sau 5 ngày, chờ 30 ngày sau khi bị từ chối, lọc nội dung lời nhắn.  
* Kết nối: giới hạn trọn đời nam 4, nữ 10 kết nối (CLB chốt ngày 05/12/2026), báo hết lượt theo đúng câu chữ ở CR-004, mở hồ sơ đầy đủ và số Zalo khi hai bên đồng ý.  
* Hủy kết nối, chặn, báo cáo vi phạm (ghi vào Google Sheet), yêu cầu xóa tài khoản.  
* Thông báo trong ứng dụng: chấm đỏ ở tab Lời mời khi có lời mời mới.  
* Quản trị trên Google Sheet: duyệt hồ sơ, chọn gói và hạn sử dụng, cấp lượt bổ sung, khóa tài khoản; tạo mã kích hoạt bằng menu riêng trong Sheet.

## Chưa có trong gói

* Màn hình quản trị trong Mini App và vai trò CTV.  
* Thông báo qua Zalo Bot (kết quả duyệt, lời mời mới, nhắc gia hạn).  
* Nhập dữ liệu hội viên cũ.  
* Tìm kiếm theo từ khóa và báo cáo thống kê nâng cao.  
* Sự kiện CLB (tạo sự kiện, hội viên đăng ký tham dự, mục sự kiện đã diễn ra), website, Telegram Mini App.

Các hạng mục này có thể bổ sung sau theo bảng giá ở mục 5\.

## Điều kiện

* Thanh toán 50% khi ký hợp đồng, 50% khi nghiệm thu.  
* Thời gian khoảng 10 ngày làm việc kể từ khi CLB cung cấp đủ tài khoản và nội dung, chưa gồm thời gian Zalo xét duyệt.  
* Bảo hành 1 tháng cho lỗi của chức năng đã bàn giao. Sau thời gian này, hỗ trợ tính theo lần phát sinh.  
* Bàn giao mã nguồn cho CLB khi nghiệm thu và thanh toán đủ.

# 3\. Phương án 2: Đầy đủ chức năng V1, phí hỗ trợ 1 triệu/tháng trong 11 tháng

CLB có ngay toàn bộ chức năng V1 theo tài liệu nghiệp vụ với cùng mức phí xây dựng 15 triệu đồng. Phần chi phí còn lại được bù qua 11 tháng phí hỗ trợ; hết 11 tháng, CLB nhận đầy đủ mã nguồn và tài liệu.

## Chức năng có trong gói

* Toàn bộ chức năng của Phương án 1\.  
* Màn hình quản trị trong Mini App: duyệt hồ sơ, quản lý khách đăng ký, kích hoạt, gia hạn, khóa và mở khóa, cấp lượt bổ sung, xử lý báo cáo, nhật ký thao tác.  
* Phân quyền Owner, Admin và CTV.  
* Thông báo qua Zalo Bot của CLB: khi vào Mini App, hội viên bấm "Bật thông báo" và nhắn bot một lần để liên kết mã hồ sơ với Zalo ID; từ đó bot tự gửi kết quả duyệt hồ sơ, lời mời mới, kết nối thành công, lời mời sắp hết hạn và nhắc gia hạn gói.  
* Nhập dữ liệu hội viên cũ theo mẫu, giữ nguyên mã hồ sơ và gửi mã kích hoạt cho từng người.  
* Tìm kiếm chủ động theo năm sinh, khu vực và nội dung được phép; cập nhật trạng thái hai bên sau khi từ chối.  
* Báo cáo tổng hợp trên Google Sheet: hội viên mới, còn hạn, sắp hết hạn, khách đăng ký, lời mời, kết nối và thực thu.  
* Sao lưu dữ liệu tự động hằng tuần.  
* **Không bao gồm:** Sự kiện CLB (yêu cầu bổ sung ngày 05/12/2026), website và Telegram Mini App; các hạng mục này được báo giá ở mục 5\. CLB đã chốt không làm trò chuyện trong Mini App.

## Phí hỗ trợ hằng tháng 1 triệu đồng trong 11 tháng

* Bắt đầu từ tháng thứ 2 sau khi đưa vào sử dụng, thanh toán đầu mỗi tháng. Tháng đầu là thời gian bảo hành, không tính phí. Tháng chưa thanh toán thì tạm ngừng hỗ trợ.  
* Áp dụng trong 11 tháng, từ tháng thứ 2 đến hết tháng thứ 12, tổng 11.000.000 đồng. Nếu CLB triển khai giai đoạn nâng cấp trong thời gian này, hai bên thống nhất lại mức hỗ trợ trong hợp đồng mới.  
* **Bao gồm:** sửa lỗi; cập nhật khi Zalo hoặc Google thay đổi nền tảng; theo dõi vận hành và sao lưu; hỗ trợ Admin sử dụng; điều chỉnh cấu hình nhỏ như gói, giới hạn lượt, danh mục (tối đa 2 giờ mỗi tháng).  
* **Không bao gồm:** chức năng mới, thay đổi luồng nghiệp vụ, phí nền tảng Zalo, tin nhắn và hạ tầng.  
* Nếu CLB ngừng trả phí hỗ trợ trước khi đủ 11 tháng, ứng dụng vẫn hoạt động bình thường; lỗi phát sinh và yêu cầu hỗ trợ khi đó tính theo lần. Muốn tự sửa hoặc thuê bên khác phát triển tiếp, CLB trả phần phí hỗ trợ còn lại hoặc phí mua lại 8.000.000 đồng, tùy khoản nào thấp hơn.

## Sau 11 tháng hỗ trợ

* Hết 11 tháng, đơn vị triển khai chuyển toàn bộ quyền tác giả mã nguồn cho CLB và bàn giao đầy đủ tài liệu kỹ thuật, hướng dẫn cài đặt, triển khai và vận hành, không thu thêm phí.  
* Việc bàn giao áp dụng cả khi CLB không có nhu cầu triển khai giai đoạn nâng cấp nào sau đó.  
* Sau bàn giao, CLB tự chọn: ký tiếp hợp đồng hỗ trợ hằng tháng với mức thống nhất lại, gọi hỗ trợ theo lần, hoặc tự vận hành hay thuê đơn vị khác. CLB không bắt buộc ký tiếp.

## Cam kết an toàn vận hành

* Áp dụng cho cả hai phương án. Mục tiêu: CLB tự kiểm soát ứng dụng, không phụ thuộc vào đơn vị triển khai.  
* Ứng dụng chạy hoàn toàn trên tài khoản của CLB: Apps Script, Google Sheet, Drive, Zalo Mini App, Zalo Bot và máy chủ trung gian của bot. Đơn vị triển khai chỉ được cấp quyền cộng tác; CLB thu hồi bất kỳ lúc nào mà ứng dụng vẫn chạy.  
* Mỗi lần cập nhật đều lưu phiên bản. Chủ tài khoản CLB tự quay về phiên bản trước trong vài phút theo hướng dẫn kèm theo.  
* Dữ liệu sao lưu hằng tuần vào thư mục Drive mà đơn vị triển khai chỉ có quyền xem; Google Sheet giữ lịch sử phiên bản để khôi phục khi cần.  
* Các khóa bí mật (khóa ứng dụng Zalo, mã bot) lưu trong tài khoản CLB. Khi ngừng hợp tác, CLB tự cắt quyền và đổi khóa theo quy trình khoảng 1 giờ, có hướng dẫn từng bước.  
* Đơn vị triển khai cam kết không cài mã ẩn, cửa hậu hay cơ chế khóa ứng dụng. CLB được thuê bên thứ ba kiểm tra mã nguồn bất kỳ lúc nào.

## Quyền sở hữu và cam kết

* Tài khoản Mini App, Zalo Bot, Google Sheet dữ liệu, kho ảnh và kho mã nguồn (GitHub) thuộc CLB. CLB có thể thu hồi quyền truy cập của đơn vị triển khai bất kỳ lúc nào.  
* Mã nguồn được cập nhật vào kho đứng tên CLB sau mỗi lần phát hành; CLB luôn có bản mới nhất và được dùng để vận hành ứng dụng không thời hạn.  
* Đơn vị triển khai giữ quyền tác giả mã nguồn cho đến khi hết 11 tháng hỗ trợ, khi nghiệm thu giai đoạn nâng cấp tiếp theo, hoặc khi CLB trả phần phí còn lại hay phí mua lại 8.000.000 đồng (tùy khoản thấp hơn), mốc nào đến trước. Trước thời điểm đó CLB không giao mã nguồn cho bên khác chỉnh sửa hay phát triển tiếp.  
* Nếu lỗi làm ứng dụng không dùng được mà đơn vị triển khai không xử lý trong 7 ngày, hoặc đơn vị triển khai ngừng hỗ trợ, toàn bộ quyền mã nguồn chuyển cho CLB ngay, không thu thêm phí.  
* Đơn vị triển khai cam kết bảo mật, không sao chép hoặc sử dụng dữ liệu hội viên ngoài mục đích vận hành ứng dụng.

## Điều kiện

* Thanh toán 50% khi ký hợp đồng, 50% khi nghiệm thu.  
* Thời gian khoảng 14 ngày làm việc theo thẻ Timeline, chưa gồm thời gian Zalo xét duyệt.  
* Bảo hành tháng đầu tiên sau khi đưa vào sử dụng.

# 4\. So sánh hai phương án

Bảng dưới tóm tắt khác biệt chính. Tổng chi phí 12 tháng đầu tính khi chưa triển khai thêm hạng mục nào, kể cả Sự kiện CLB.

| Tiêu chí | Phương án 1 – Gói cơ bản | Phương án 2 – Đầy đủ V1 |
| :---- | :---- | :---- |
| Phí xây dựng | 15.000.000 đ | 15.000.000 đ |
| Phí hằng tháng | Không. Sau bảo hành, hỗ trợ tính theo lần | 1.000.000 đ/tháng, từ tháng thứ 2 đến tháng thứ 12 (11 tháng) |
| Tổng chi phí 12 tháng đầu | 15.000.000 đ, cộng hỗ trợ phát sinh nếu có | 26.000.000 đ (15 triệu \+ 11 tháng hỗ trợ) |
| Hồ sơ, gợi ý, lời mời, kết nối | Có | Có |
| Tìm kiếm chủ động | Lọc năm sinh, tỉnh/thành | Năm sinh, khu vực, nội dung được phép |
| Quản trị | Trên Google Sheet | Trong Mini App, phân quyền Owner, Admin, CTV |
| Thông báo qua Zalo Bot | Không | Có |
| Nhập dữ liệu hội viên cũ | Không | Có |
| Sự kiện CLB | Báo giá thêm (mục 5); quản lý trên Google Sheet | Báo giá thêm (mục 5); quản lý trong Mini App, nhắc qua Zalo Bot |
| Thời gian triển khai | Khoảng 10 ngày làm việc | Khoảng 14 ngày làm việc |
| Mã nguồn | Bàn giao khi nghiệm thu | Nằm trong kho của CLB từ đầu; chuyển toàn quyền sau 11 tháng hỗ trợ |
| Phù hợp khi | CLB muốn chạy thử với chi phí cố định | CLB vận hành lâu dài, có nhiều hội viên cũ và đội CTV |

# 5\. Báo giá các phần triển khai thêm

Chi phí dự kiến, chốt chính thức sau khi khảo sát chi tiết từng hạng mục. Chưa gồm phí nền tảng Zalo, tin nhắn, hạ tầng và thuế.

| Hạng mục | Nội dung | Chi phí dự kiến (đồng) |
| ----- | ----- | ----- |
| Màn hình quản trị trong Mini App và phân quyền CTV | Dành cho Phương án 1 | 4.000.000 – 5.000.000 |
| Thông báo qua Zalo Bot | Dành cho Phương án 1 | 2.000.000 – 3.000.000 |
| Nhập dữ liệu hội viên cũ | Dành cho Phương án 1; tùy độ sạch của dữ liệu | 2.000.000 – 3.000.000 |
| Tìm kiếm theo từ khóa, báo cáo thống kê | Dành cho Phương án 1 | 2.000.000 – 3.000.000 |
| Sự kiện CLB (yêu cầu bổ sung 05/12/2026) | Admin tạo sự kiện (thời gian, địa điểm, nội dung, số chỗ); hội viên còn hạn đăng ký hoặc hủy; nhắc trước 1 ngày; mục sự kiện đã diễn ra có tóm tắt, ảnh, khách cũng xem được. Phương án 1 quản lý sự kiện trên Google Sheet, không nhắc qua Zalo Bot. | Phương án 1: 2.000.000 – 2.500.000 Phương án 2: 2.500.000 – 3.000.000 |
| Trò chuyện trực tiếp trong Mini App (CR-001) | CLB đã chốt không làm ở giai đoạn này (05/12/2026); giữ giá để tham khảo nếu cần sau này | 10.000.000 – 14.000.000 |
| Chuyển sang cơ sở dữ liệu chuyên dụng | Khi vượt khoảng 3.000 hội viên, nếu chưa làm cùng hạng mục trò chuyện | 5.000.000 – 7.000.000 |
| Web quản trị trên máy tính | Duyệt hồ sơ, quản lý gói, phân công, báo cáo | 6.000.000 – 8.000.000 |
| Website giới thiệu và khu vực hội viên | Trang công khai, đăng ký, khu hội viên đăng nhập | 8.000.000 – 12.000.000 |
| Telegram Mini App | Dùng chung hồ sơ, lời mời và kết nối với Zalo | 8.000.000 – 10.000.000 |
| Mua lại mã nguồn | Phương án 2, khi CLB muốn toàn quyền mã nguồn trước khi hết 11 tháng hỗ trợ | 8.000.000 |
| Thay đổi nhỏ ngoài phạm vi | Tính theo ngày công | 1.500.000/ngày |

# 6\. Chi phí CLB tự chi trả

* Phí Zalo Bot hoặc Zalo OA nếu Zalo áp dụng thu phí tại thời điểm triển khai (tài liệu Zalo Bot hiện chưa nêu phí gửi tin).  
* Dung lượng Google Drive nếu ảnh vượt 15 GB miễn phí (dự kiến khoảng 7,5 GB cho 5.000 hội viên).  
* Hạ tầng cơ sở dữ liệu khi triển khai trò chuyện trực tiếp hoặc vượt khoảng 3.000 hội viên, ước khoảng 25 USD/tháng.  
* Tên miền khi triển khai website.

# 7\. Chi tiết các đề xuất thay đổi CR-001 đến CR-005

Năm đề xuất dưới đây đến từ góp ý của Dương Thùy ngày 26/11/2026. Bảng ghi cách xử lý, phạm vi trong từng phương án và điểm CLB cần chốt trước khi ký hợp đồng.

| Mã và nội dung | Cách xử lý đề xuất | Phạm vi trong hai phương án | CLB cần xác nhận |
| :---- | :---- | :---- | :---- |
| CR-001 – Trò chuyện trực tiếp trong Mini App | Sau khi hai bên đồng ý kết nối, hội viên nhắn tin văn bản ngay trong Mini App; số Zalo không tự hiện, mỗi người tự chia sẻ khi thấy phù hợp. Có trạng thái đã đọc, thông báo, chặn và báo cáo. Tin nhắn phải lưu ở cơ sở dữ liệu chuyên dụng vì Google Sheet không đáp ứng được. | CLB đã chốt ngày 05/12/2026: không làm. Sau khi kết nối, hai người liên hệ qua link Zalo. | Đã chốt. |
| CR-002 – Tìm kiếm hội viên chủ động | Thêm tab Tìm kiếm lọc theo năm sinh, khu vực và nội dung được phép tìm. Kết quả chỉ hiện ảnh mờ, mã hồ sơ, năm sinh và khu vực; chỉ gồm hồ sơ đã duyệt, còn hạn, chưa chặn nhau. | Phương án 1: chỉ có bộ lọc năm sinh và tỉnh/thành trong màn Gợi ý. Phương án 2: đủ tab Tìm kiếm. | Tìm kiếm là tab riêng hay nằm trong Gợi ý; những trường nào được tìm theo từ khóa; tối đa bao nhiêu kết quả mỗi lần. |
| CR-003 – Trạng thái sau khi từ chối | Khi một bên từ chối, lời mời ở cả hai phía chuyển sang “Đã từ chối” và cả hai tiếp tục quan tâm hồ sơ khác nếu còn lượt. Lượt gửi trong ngày không được hoàn. Cùng một cặp phải chờ 30 ngày mới mời lại. | Có trong cả hai phương án. | Có hoàn lượt gửi trong ngày khi bị từ chối không (đề xuất: không); có giữ thời gian chờ 30 ngày cho cùng cặp không. |
| CR-004 – Thông báo khi hết lượt kết nối | Hội viên đã đủ lượt kết nối bấm “Quan tâm”: máy chủ chặn, không tạo lời mời và hiện đúng câu “Bạn đã hết lượt kết nối, vui lòng liên hệ Admin để được hỗ trợ”. Admin có thể cấp lượt bổ sung. | Có trong cả hai phương án. Phương án 1 cấp lượt trên Google Sheet, Phương án 2 cấp trong màn quản trị. | “Quan tâm” có phải tên mới của nút “Gửi lời mời” không; Admin được cấp tối đa bao nhiêu lượt bổ sung cho một người. |
| CR-005 – Giới hạn kết nối trọn đời theo giới tính | Hội viên nam tối đa 4, hội viên nữ tối đa 10 kết nối được chấp thuận trọn đời; hủy kết nối không hoàn lượt, gia hạn gói không cộng lượt. Giới hạn đặt trong cấu hình theo giới tính, CLB đổi số lượt không cần sửa mã nguồn. | Có trong cả hai phương án. | Đã chốt ngày 05/12/2026: nam 4, nữ 10; gửi và nhận 4 lời mời/ngày cho cả hai giới. Còn cần xác nhận: kết nối cùng giới tính tính theo giới tính của ai; kết nối cũ của hội viên chuyển sang có tính vào lượt không. |

Nguyên văn góp ý và lịch sử thay đổi của từng mã xem [thẻ Lịch sử phiên bản](), mục 5\.

# 8\. Bước tiếp theo

* CLB chọn Phương án 1 hoặc Phương án 2\.  
* CLB xác nhận các đề xuất CR-001 đến CR-005 theo mục 7, và phần báo giá Sự kiện CLB ở mục 5\.  
* CLB cung cấp tài khoản Google, Mini App, Zalo Bot tạo bằng tài khoản Zalo của CLB, logo, bảng giá gói và mẫu dữ liệu.  
* Hai bên ký hợp đồng và CLB thanh toán đợt 1 (50%).

