# Naia POS

App bán hàng tạm cho Naia Cafe, dùng đến khi chuyển sang KiotViet. Chạy trên Google Apps Script, dữ liệu nằm trong Google Sheet.

- `src/Code.gs`, `src/Index.html`: hai file dán vào Apps Script.
- `test/server.test.js`: kiểm tra phần tính tiền, đơn, khoản chi, hàng đợi in. Chạy: `node --test test/server.test.js`
- `test/build-demo.js`: tạo bản dùng thử ở `demo/`. `test/build-setup.js`: tạo trang hướng dẫn cài đặt ở `setup/`.

Giá luôn lấy từ tab Menu. Đơn bị hủy vẫn được giữ lại, không xóa.

## Cài đặt và cập nhật

Trang hướng dẫn từng bước: chạy `SHEET_URL="<link Google Sheet>" node test/build-setup.js`, mở `setup/index.html`. Khi sửa code, dán đè hai file trong `src/`, chạy lại `caiDat`, rồi Deploy bản mới (link cũ giữ nguyên).

Không đưa link Google Sheet, link `/exec`, mã PIN hay dữ liệu bán hàng vào repo.

## Giao diện

Theo phong cách app Naia Retreat (kính mờ, chữ hệ thống, tiêu đề lớn), màu nhấn coral `#ff8369` (chữ coral `#b23a22`). Chạy trên iPhone và máy POS Android: từ 820px trở lên, menu và đơn nằm cạnh nhau. Khách trả sau nằm ở danh sách đơn chưa thu tiền, không chọn bàn.
