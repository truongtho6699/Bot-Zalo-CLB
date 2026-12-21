# V20 — Build và kiểm thử ngày 21/12/2026

- Frontend/GAS tested source: commit 30f6a94adc984665d299087992a6830c173928cb.
- Build: npm ci; npm run build (tsc --noEmit, Vite); 543 modules, thành công. Bundle JS 515.02 kB / gzip 160.25 kB. Cảnh báo chunk >500 kB (không chặn build).
- GAS: `node tests/gas-smoke.test.js` 22/22 bước; `node tests/profile-self-completion.cjs` 10/10 ca.
- Browser: 10/10 ca trên bản production bundle ở Chromium, viewport 390×844 và 360×800, Google services in-memory; yêu cầu API production được chuyển đến local harness, không gọi production.
- Ca browser: mở trang chưa hoàn thiện; không có gửi duyệt; lưu nháp thiếu trường; thiếu ảnh; upload ảnh bằng file picker; thay ảnh; sửa tên; dưới 18 bị từ chối; vào lại app thấy hồ sơ hoàn thiện; Admin không có menu duyệt, vẫn có báo cáo vi phạm.
- Native Zalo SDK login báo -2000 ngoài Zalo WebView; browser test dùng phiên giả lập do GAS local cấp. Chưa xác minh OAuth/SDK trên Zalo thật, camera vật lý, hoặc Web App thực tế.
- ZIP release candidate: 203329 bytes, SHA256 9c2539fd3d356e495e4d24f59d001935ae968b88782ce102aa9c19d5f3f269e3. Gắn URL Web App hiện hữu; deployment GAS vẫn version 21 cũ, phải cập nhật trước UAT. Không upload Zalo hoặc phát hành.
- Kiểm duyệt Zalo vẫn có yêu cầu riêng về chức năng mạng xã hội; chưa xử lý trong phạm vi này.

## Chạy lại UI test
`cd miniapp && VITE_API_URL=/api npm run build`, rồi ở repo root chạy `node tests/ui-local-server.cjs` và `python tests/miniapp-ui-local.py` (Python Playwright + Chromium; CHROMIUM_PATH nếu cần). Với build production, đặt RELEASE_API_URL đúng URL đã build để chỉ route về local test server. Không dùng dữ liệu thật.
