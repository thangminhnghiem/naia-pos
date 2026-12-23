# Naia POS

App bán hàng tạm cho Naia Cafe, dùng đến khi chuyển sang KiotViet. Chạy trên Google Apps Script, dữ liệu nằm trong Google Sheet.

- `src/Code.gs`, `src/Index.html`: hai file dán vào Apps Script.
- `test/server.test.js`: kiểm tra phần tính tiền, đơn, khoản chi, chốt ngày, hàng đợi in. Chạy: `node --test test/server.test.js`
- `docs/`: bản mở bằng GitHub Pages, tạo bằng `node test/build-web.js` từ `src/Index.html`; link `/exec` điền ở `docs/config.js`.
- `test/build-demo.js`: tạo bản dùng thử ở `demo/`. `test/build-setup.js`: tạo trang hướng dẫn cài đặt ở `setup/`.

Giá luôn lấy từ tab Menu. Đơn bị hủy vẫn được giữ lại, không xóa.

## Cài đặt và cập nhật

Trang hướng dẫn từng bước: chạy `NAIA_RETREAT=<thư mục naia-retreat> SHEET_URL="<link Google Sheet>" node test/build-setup.js`, mở `setup/index.html`. Khi sửa code, dán đè hai file trong `src/`, chạy lại `caiDat`, rồi Deploy bản mới (link cũ giữ nguyên).

Repo công khai: không đưa link Google Sheet, mã PIN, số tài khoản hay dữ liệu bán hàng vào repo. Riêng link `/exec` nằm ở `docs/config.js` vì app cần để chạy, mọi thao tác vẫn phải có mã PIN.

## Giao diện

Theo phong cách app Naia Retreat (kính mờ, chữ hệ thống, tiêu đề lớn), màu nhấn đỏ `#c62232`. Chạy trên iPhone và máy POS Android: từ 820px trở lên, menu và đơn nằm cạnh nhau. Khách trả sau nằm ở danh sách đơn chưa thu tiền, không chọn bàn.

## Chốt ngày

Mục Báo cáo trong app này chỉ xem theo ngày, kể cả các ngày trước. Báo cáo ngày, tuần, tháng cho Hương nằm ở app Quản lý (repo naia-retreat, `fnb.js` và `apps_script/Fnb.gs`), chỉ đọc. Sửa cách tính trong `Code.gs` thì chạy lại `test/build-fnb-gs.js` để tạo lại `Fnb.gs`. Xem thử bằng `test/build-huong.js`.

Mỗi ngày chốt một lần, ở mục Báo cáo. Tiền đầu ngày lấy từ "Để lại cho ca sau" của lần chốt gần nhất. Chốt lại thì thêm dòng mới trong tab Chốt ngày, dòng cuối của ngày là dòng đang dùng.

## QR chuyển khoản

Chọn Chuyển khoản lúc thu tiền thì app tự vẽ mã VietQR có sẵn số tiền của đơn, không gọi dịch vụ ngoài. Tài khoản lấy từ ba dòng Ngân hàng, Số tài khoản, Chủ tài khoản ở tab Cài đặt trong Sheet, không để trong repo. App không biết tiền đã về hay chưa.

Mã đơn có dạng CAFE-năm tháng ngày-số thứ tự trong ngày, ví dụ CAFE-261222-003. Nội dung chuyển khoản trong QR là "NAIA" kèm mã này, bỏ dấu gạch.
