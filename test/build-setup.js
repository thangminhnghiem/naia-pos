// Tạo trang hướng dẫn cài đặt, có nút chép code.
const fs = require('fs'), path = require('path');
const r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const js = s => JSON.stringify(s).replace(/</g, '\\u003c');
// Link Google Sheet lấy từ biến SHEET_URL khi chạy, không ghi vào repo.
const SHEET = process.env.SHEET_URL || 'https://docs.google.com/spreadsheets';
const html = `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><title>Cài đặt Naia POS</title>
<meta name="claude:search" content="Hướng dẫn cài app bán hàng tạm Naia POS lên Google Sheet và Google Apps Script cho người không biết code. Từng bước đánh số, có nút chép code, ô đánh dấu đã làm, phần cài máy in bill và phần xử lý lỗi thường gặp.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#17171a);--ink:light-dark(#241f1e,#f0ecea);--chinh:light-dark(#b81c2b,#ff9a9a);--soft:light-dark(#fbeeef,#33201f);--line:light-dark(#eadbd6,#4a3a36)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;overflow-wrap:break-word}
header{background:#c62232;color:#fff;padding:36px 16px}
header>*,main{max-width:760px;margin-inline:auto}
h1{font-size:36px;line-height:1.1;margin-block:0 10px}header p{margin-block:0}
main{padding:8px 16px 60px}h2{font-size:23px;margin:36px 0 8px}
.st{display:grid;grid-template-columns:32px 1fr;gap:12px;padding:14px 0;border-top:1px solid var(--line)}
.st input{width:26px;height:26px;accent-color:#b81c2b;margin:2px 0 0}
.st p{margin:0 0 8px}.st:has(input:checked) div{opacity:.55}
button{font:inherit;font-weight:600;min-height:46px;padding:8px 18px;border:0;border-radius:999px;background:#c62232;color:#fff;cursor:pointer}
button:focus-visible,input:focus-visible,a:focus-visible,summary:focus-visible{outline:3px solid var(--chinh);outline-offset:2px}
a{color:var(--chinh)}code{background:var(--soft);padding:1px 6px;border-radius:5px;font-size:15px;overflow-wrap:anywhere}
.box{background:var(--soft);border-radius:12px;padding:14px 16px;margin:14px 0}.box p{margin:0}
details{border-top:1px solid var(--line);padding:12px 0}summary{font-weight:600;cursor:pointer;min-height:30px}
textarea{width:100%;height:140px;margin-top:8px;font:13px monospace}
</style></head><body>
<header><h1>Cài đặt Naia POS</h1><p>Làm trên máy tính (Mac hay Windows đều được), dùng Chrome. Cài xong thì bán hàng trên iPhone hoặc Android, không cần để máy tính ở quán. Không cần biết code: chỉ chép, dán và bấm theo từng bước. Tích vào ô khi xong một bước.</p></header>
<main>
<div class="box"><p><b>Trước khi bắt đầu:</b> bấm vào ảnh đại diện Google ở góc trên bên phải, kiểm tra đang dùng <b>hello@naiahoian.com</b>. Đây là chủ của file Naia F&amp;B, nên app cài bằng tài khoản này sẽ chạy lâu dài dù tài khoản cá nhân có thay đổi. Cách chắc nhất: mở cửa sổ ẩn danh của Chrome (Ctrl+Shift+N) rồi chỉ đăng nhập hello@naiahoian.com.</p></div>
<div id="moi"></div>
<details><summary>Cài từ đầu, dành cho lần cài đầu tiên (bạn đã làm xong)</summary><div class="box"><p><b>Chưa có máy in vẫn dùng được:</b> chỉ cần làm Phần 1 đến Phần 3, gồm 17 bước. Bill và phiếu bếp hiện trên màn hình điện thoại để đưa khách hoặc bếp xem. Máy Mac: thay phím Ctrl bằng phím Command (⌘).</p></div><div id="steps"></div></details>
<h2>Khi gặp trục trặc</h2><div id="faq"></div>
</main>
<script>
{
const CODE = { gs: ${js(r('../src/Code.gs'))}, html: ${js(r('../src/Index.html'))} };
CODE.gs1 = CODE.gs2 = CODE.gs;
// App Quản lý còn được sửa ở nơi khác, nên không chép sẵn code vào đây mà mở thẳng bản mới nhất trên GitHub.
const moi = (f, t) => '<p><a href="https://raw.githubusercontent.com/thangminhnghiem/naia-retreat/main/apps_script/' + f + '" target="_blank" rel="noopener">' + t + '</a>. Trang toàn chữ hiện ra, nhấn <b>Ctrl+A</b> rồi <b>Ctrl+C</b>, quay lại dán bằng <b>Ctrl+V</b>. Link này luôn là bản mới nhất.</p>';
const nut = (k, t) => '<button data-copy="' + k + '">' + t + '</button><div data-out="' + k + '"></div>';
const P = [
['Phần 1. Mở Google Sheet và dán code', [
 '<p>Mở Google Sheet <a href="${SHEET}" target="_blank" rel="noopener">Naia F&amp;B</a>. Tab Sheet1 đang có sẵn cứ để nguyên, app chỉ thêm các tab mới.</p>',
 '<p>Trên thanh menu của Sheet, bấm <b>Extensions</b> (Tiện ích mở rộng) → <b>Apps Script</b>. Một tab mới mở ra, đây là chỗ dán code.</p>',
 '<p>Bên trái đang chọn file <code>Code.gs</code>, bên phải có vài dòng code mẫu. Bấm vào vùng code, nhấn <b>Ctrl+A</b> rồi <b>Delete</b> để xóa hết. Bấm nút dưới đây, quay lại và nhấn <b>Ctrl+V</b>.</p>' + nut('gs1', 'Chép code 1 (Code.gs)'),
 '<p>Cạnh chữ <b>Files</b> bên trái, bấm dấu <b>+</b> → chọn <b>HTML</b> → gõ đúng tên <code>Index</code> (chữ I hoa, không gõ thêm .html) → Enter.</p>',
 '<p>Xóa hết code mẫu trong file Index vừa tạo (Ctrl+A, Delete), rồi chép và dán code 2 vào.</p>' + nut('html', 'Chép code 2 (Index.html)'),
 '<p>Nhấn <b>Ctrl+S</b> để lưu. Nhớ lưu cả hai file.</p>']],
['Phần 2. Chạy cài đặt lần đầu', [
 '<p>Bấm lại vào file <code>Code.gs</code>. Ở thanh phía trên, ô chọn hàm phải hiện <code>caiDat</code>. Bấm <b>Run</b>.</p>',
 '<p>Google hỏi quyền: bấm <b>Review permissions</b> → chọn tài khoản. Nếu hiện <b>Google hasn’t verified this app</b>, bấm <b>Advanced</b> → <b>Go to … (unsafe)</b> → <b>Allow</b>. Google cảnh báo như vậy vì app này do bạn tự tạo, chưa qua Google kiểm duyệt. App xin quyền sửa Google Sheet để ghi đơn, và code chỉ ghi vào file Naia F&amp;B này.</p>',
 '<p>Quay lại Google Sheet. Bạn sẽ thấy các tab mới: Menu, Cài đặt, Đơn hàng, Chi tiết món, Doanh thu ngày, Khoản chi, Chốt ngày, Hàng đợi in. Mở tab <b>Cài đặt</b> và ghi lại <b>Mã PIN</b> 6 số.</p>',
 '<p>Cũng ở tab <b>Cài đặt</b>, xem lại tên quán, địa chỉ và <b>Loại chi</b>. Tab <b>Menu</b> đã có sẵn 48 món và giá theo menu tháng 10/2026.</p>',
 '<p>Muốn hiện QR khi khách chuyển khoản: vẫn ở tab <b>Cài đặt</b>, điền <b>Ngân hàng</b> (tên ngắn, ví dụ Vietcombank), <b>Số tài khoản</b> và <b>Chủ tài khoản</b>. Có thể điền sau. Trước khi dùng với khách, hãy tự quét và chuyển thử một đơn nhỏ để chắc chắn tiền về đúng tài khoản.</p>']],
['Phần 3. Tạo link mở app', [
 '<p>Ở trang Apps Script, góc trên bên phải bấm <b>Deploy</b> → <b>New deployment</b>.</p>',
 '<p>Cạnh chữ <b>Select type</b> bấm hình bánh răng → chọn <b>Web app</b>.</p>',
 '<p>Mục <b>Execute as</b> chọn <b>Me</b>. Mục <b>Who has access</b> chọn <b>Anyone</b>, để điện thoại ở quán mở được mà không cần đăng nhập Google. Người lạ có link vẫn phải có mã PIN mới vào được.</p>',
 '<p>Bấm <b>Deploy</b>, rồi chép <b>Web app URL</b> (link kết thúc bằng <code>/exec</code>).</p>',
 '<p>Gửi link đó sang điện thoại, mở bằng <b>Safari</b> trên iPhone, nhập mã PIN. Bấm nút <b>Chia sẻ</b> (hình vuông có mũi tên lên) → <b>Thêm vào MH chính</b> để lần sau mở nhanh như một app.</p>',
 '<p>Có máy POS Android thì mở cùng link đó bằng Chrome trên POS và nhập cùng mã PIN. Muốn có biểu tượng thì bấm dấu ba chấm của Chrome → <b>Thêm vào màn hình chính</b>. Hai máy dùng chung dữ liệu: đơn mở ở máy này sẽ hiện ở máy kia sau khoảng 10 giây.</p>',
 '<p>Bán thử 1 đơn, rồi mở Google Sheet xem đơn đã vào tab <b>Đơn hàng</b> chưa. Sau đó hủy đơn thử trong mục Báo cáo.</p>']],
['Phần 4A. Máy in bill với máy tính Windows (không bắt buộc)', [
 '<p>Phần này chỉ dành cho quán có máy tính Windows ở quầy. Không có thì bỏ qua. Điện thoại không in thẳng ra máy in USB được, nên cần máy tính đó cắm máy in. Trên máy tính đó, cài driver của máy in và đặt nó làm <b>máy in mặc định</b> của Windows.</p>',
 '<p>Trên máy tính đó, mở link app bằng Chrome, nhập PIN, vào mục <b>Thiết bị</b>, ở ô <b>Máy này có máy in bill không?</b> chọn <b>Có, đây là máy tính</b>, rồi bấm <b>In thử</b>.</p>',
 '<p>Khi hộp in của Chrome hiện ra: chọn đúng máy in, <b>Margins</b> chọn None, bỏ tích <b>Headers and footers</b>, rồi bấm Print.</p>',
 '<p>Để bill tự ra mà không hỏi: chuột phải ngoài Desktop → <b>New</b> → <b>Shortcut</b>, dán dòng dưới (thay LINK bằng link /exec của bạn), rồi luôn mở app bằng biểu tượng này.</p><p><code>"C:\\\\Program Files\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe" --kiosk-printing --user-data-dir="C:\\\\NaiaPOS" --app=LINK</code></p><p>Cửa sổ này tách riêng với Chrome thường, nên phải nhập PIN và chọn lại ô máy in một lần.</p>',
 '<p>Để cửa sổ app mở suốt giờ bán, không thu nhỏ, và tắt chế độ ngủ của máy tính. Trên điện thoại, bấm <b>In bill</b> hoặc <b>Báo bếp</b> thì giấy ra ở quầy sau khoảng 5 đến 10 giây.</p>']],
['Phần 4B. Máy in bill với máy POS Android (không bắt buộc)', [
 '<p>Dùng phần này thay cho 4A nếu quầy có máy POS chạy Android. Trên máy POS, mở <b>Play Store</b>, cài app <a href="https://play.google.com/store/apps/details?id=ru.a402d.rawbtprinter" target="_blank" rel="noopener">RawBT print service</a>. App này chuyển bill từ trang web sang máy in. Bản miễn phí in thêm một dòng thông báo của RawBT trên bill.</p>',
 '<p>Cắm máy in USB vào máy POS. Mở RawBT, chọn kiểu kết nối <b>USB</b> và đúng máy in, rồi in thử ngay trong RawBT. In thử ra giấy rồi mới làm tiếp. Máy in gắn sẵn trong POS thì tùy hãng, có máy RawBT không nhận.</p>',
 '<p>Trên máy POS, mở link app bằng <b>Chrome</b>, nhập PIN, vào mục <b>Thiết bị</b>. Ở ô <b>Máy này có máy in bill không?</b> chọn <b>Có, đây là máy POS Android</b>. Bấm <b>In thử</b>, rồi chạm nút <b>In</b> màu cam hiện ra.</p>',
 '<p>Để app mở trên màn hình POS và đặt máy không tự tắt màn hình. Khi iPhone bấm <b>In bill</b> hoặc <b>Báo bếp</b>, nút màu cam hiện trên POS sau khoảng 5 giây. Chạm vào đó thì giấy ra.</p>']],
['Phần 5. Nối báo cáo sang app Quản lý cho Hương', [
 '<p>Làm sau khi xong Phần 3. Mở file Google Sheet <b>Retreat</b> (file của app Quản lý, <b>không phải</b> file Naia F&amp;B) → <b>Extensions</b> (Tiện ích mở rộng) → <b>Apps Script</b>. Tài khoản dùng ở đây phải mở được cả file Naia F&amp;B.</p>',
 '<p>Mở file <code>Code.gs</code>, xóa hết (Ctrl+A, Delete) rồi chép và dán bản mới.</p>' + moi('Code.gs', 'Mở code 3 (Code.gs của app Quản lý)'),
 '<p>Cạnh chữ <b>Files</b> (Tệp) bấm dấu <b>+</b> → <b>Script</b> (Tập lệnh) → gõ tên <code>Fnb</code>. Xóa hết code mẫu trong đó, chép và dán code 4.</p>' + moi('Fnb.gs', 'Mở code 4 (Fnb.gs)'),
 '<p>Trong file Fnb, tìm dòng <code>const FNB_ID_MOI = &#39;&#39;;</code>. Dán link file Naia F&amp;B vào giữa hai dấu nháy, rồi nhấn <b>Ctrl+S</b>.</p><p>Link để dán: <code>${SHEET}</code></p>',
 '<p>Ở ô chọn hàm phía trên, chọn <code>datFileFnb</code> → bấm <b>Run</b> (Chạy). Nhật ký hiện <b>Đã nối file …</b> là được. Nếu báo chưa có tab Đơn hàng thì làm Phần 2 trước.</p>',
 '<p>Xóa link vừa dán, để dòng đó trở lại như cũ, nhấn <b>Ctrl+S</b>. App đã nhớ file rồi.</p>',
 '<p>Bấm <b>Deploy</b> → <b>Manage deployments</b> → hình bút chì → mục <b>Version</b> chọn <b>New version</b> → <b>Deploy</b>. Link và các mã PIN cũ giữ nguyên.</p>',
 '<p>Nhắn “xong Phần 5” trong đoạn chat của project để tôi bật nút F&amp;B trong app Quản lý.</p>']],
['Phần 6. Mở app bằng link GitHub', [
 '<p>Mở Google Sheet <a href="${SHEET}" target="_blank" rel="noopener">Naia F&amp;B</a> → <b>Extensions</b> → <b>Apps Script</b>. Mở file <code>Code.gs</code>, xóa hết (Ctrl+A, Delete), chép và dán bản mới, nhấn <b>Ctrl+S</b>.</p>' + nut('gs2', 'Chép code 1 bản mới (Code.gs)'),
 '<p>Bấm <b>Deploy</b> → <b>Manage deployments</b> → hình bút chì → mục <b>Version</b> chọn <b>New version</b> → <b>Deploy</b>. Đơn hàng, menu và mã PIN giữ nguyên.</p>',
 '<p>Chép <b>Web app URL</b> (link kết thúc bằng <code>/exec</code>) và gửi vào đoạn chat của project. Đừng gửi mã PIN.</p>',
 '<p>Mở <a href="https://github.com/thangminhnghiem/naia-pos/settings" target="_blank" rel="noopener">cài đặt repo naia-pos</a>, kéo xuống cuối trang tới khung <b>Danger Zone</b> → <b>Change visibility</b> → <b>Change to public</b>, rồi bấm xác nhận theo các câu hỏi của GitHub.</p>',
 '<p>Mở <a href="https://github.com/thangminhnghiem/naia-pos/settings/pages" target="_blank" rel="noopener">mục Pages</a>. Ở <b>Source</b> chọn <b>Deploy from a branch</b>. Ở <b>Branch</b> chọn <b>main</b>, ô bên cạnh chọn <b>/docs</b>, rồi bấm <b>Save</b>.</p>',
 '<p>Đợi tôi báo đã nối xong, rồi mở <a href="https://thangminhnghiem.github.io/naia-pos/" target="_blank" rel="noopener">thangminhnghiem.github.io/naia-pos</a> trên điện thoại và nhập mã PIN. iPhone dùng Safari: <b>Chia sẻ</b> → <b>Thêm vào MH chính</b>. Máy POS dùng Chrome: dấu ba chấm → <b>Thêm vào màn hình chính</b>.</p>']]
];
const F = [
['Muốn đổi giá, thêm món, báo hết món', 'Sửa thẳng ở tab Menu trong Google Sheet, rồi bấm Tải lại trong app. Món tạm hết thì bỏ tích ở cột Đang bán. Món mới thì gõ thêm một dòng ở cuối.'],
['Mục nào trong Sheet không nên sửa tay?', 'Các tab Đơn hàng, Chi tiết món, Doanh thu ngày, Khoản chi, Chốt ngày và Hàng đợi in do app tự ghi. Chỉ xem, đừng sửa hay xóa dòng. Muốn phân tích thì chép sang tab khác.'],
['Muốn đổi các loại chi', 'Sửa dòng Loại chi ở tab Cài đặt trong Google Sheet, cách nhau bằng dấu phẩy, rồi bấm Tải lại trong app.'],
['Đổi tài khoản nhận chuyển khoản', 'Sửa Ngân hàng, Số tài khoản, Chủ tài khoản ở tab Cài đặt rồi bấm Tải lại trong app trên từng máy. Sau đó chuyển thử một đơn nhỏ. Nên hạn chế người có quyền sửa Google Sheet này, vì ai sửa được sẽ đổi được tài khoản nhận tiền.'],
['Lộ mã PIN hoặc nhân viên nghỉ việc', 'Đổi Mã PIN ở tab Cài đặt. Mọi máy đang mở app sẽ phải nhập PIN mới.'],
['Không thấy lựa chọn Anyone', 'Tài khoản Google của công ty có thể bị quản trị viên chặn. Bạn chụp màn hình gửi cho tôi trong đoạn chat của project.'],
['Mở link thấy lỗi của Google', 'Nếu trình duyệt đang đăng nhập nhiều tài khoản Google, thử mở link trong cửa sổ ẩn danh. Nếu ở đó mở được thì chỉ giữ một tài khoản trên máy đó.'],
['Bấm In mà không ra giấy', 'Nếu quán chưa có máy in thì bill chỉ hiện trên màn hình. Nếu có, kiểm tra máy tính ở quầy còn mở app không, ô Máy này có máy in bill không? còn chọn Có không. In lại ở mục Báo cáo → bấm vào đơn → In lại bill. Lệnh in quá 10 phút sẽ tự bỏ.'],
['Cập nhật code bản mới', 'Mở Google Sheet Naia F&B → Extensions → Apps Script. Dùng nút chép ở Bước 3 và Bước 5 để dán đè code mới vào hai file Code.gs và Index, rồi lưu. Chọn hàm caiDat và bấm Run một lần để thêm mục mới. Sau đó bấm Deploy → Manage deployments → hình bút chì → mục Version chọn New version → Deploy. Link cũ, mã PIN, menu và các đơn đã lưu đều giữ nguyên.']
];
const MOI = [
['Cập nhật 27/12. Phần A: dán code, làm trên máy tính, khoảng 5 phút', [
 '<p>Dùng Chrome đang đăng nhập <b>hello@naiahoian.com</b>. Nên làm lúc quán không có khách. Mở Google Sheet <a href="${SHEET}" target="_blank" rel="noopener">Naia F&amp;B</a>, trên thanh menu bấm <b>Extensions</b> (Tiện ích mở rộng) → <b>Apps Script</b>.</p>',
 '<p>Bấm nút dưới đây để chép code mới.</p>' + nut('gs', 'Chép code mới (Code.gs)'),
 '<p>Quay lại tab Apps Script, bên trái bấm file <code>Code.gs</code>. Bấm vào vùng code bên phải, nhấn <b>Ctrl+A</b> rồi <b>Ctrl+V</b> để dán đè lên code cũ. Nhấn <b>Ctrl+S</b> để lưu. File <code>Index</code> để nguyên, không cần sửa.</p>',
 '<p>Ở ô chọn hàm phía trên vùng code, chọn <code>caiDat</code> rồi bấm <b>Run</b> (Chạy).</p>',
 '<p>Google sẽ hỏi quyền lần nữa, vì app cần thêm quyền gửi thông báo ra ngoài. Bấm <b>Review permissions</b> (Xem lại quyền) → chọn hello@naiahoian.com. Nếu hiện cảnh báo chưa xác minh thì bấm <b>Advanced</b> (Nâng cao) → <b>Go to … (unsafe)</b>. Nếu có các ô tích thì tích hết, rồi bấm <b>Allow</b> (Cho phép). Chờ dòng <b>Execution completed</b> ở phía dưới.</p>',
 '<p>Góc trên bên phải bấm <b>Deploy</b> (Triển khai) → <b>Manage deployments</b> (Quản lý các tùy chọn triển khai) → <b>hình bút chì</b>. Ở mục <b>Version</b> (Phiên bản) chọn <b>New version</b> (Phiên bản mới) → bấm <b>Deploy</b>. Đừng chọn New deployment, vì như vậy link sẽ bị đổi.</p>',
 '<p>Nhắn <b>“xong Phần A”</b> trong đoạn chat của project. Tôi kiểm tra rồi đưa màn hình bếp lên app thật và báo lại. Trong lúc chờ, máy quầy vẫn bán hàng bình thường.</p>'
]],
['Phần B: bật trên máy POS ở bếp, làm sau khi tôi báo app thật đã có màn hình bếp', [
 '<p>Trên máy POS ở bếp, mở <b>Chrome</b>, vào <code>thangminhnghiem.github.io/naia-pos</code> rồi nhập mã PIN giống máy quầy.</p>',
 '<p>Bấm mục <b>Thiết bị</b>, kéo tới phần “Máy này đặt ở bếp?” rồi bấm <b>Dùng làm màn hình bếp</b>.</p>',
 '<p>Bấm <b>Bật chuông</b>, rồi tăng âm lượng của máy lên mức lớn nhất.</p>',
 '<p>Bấm biểu tượng máy ở góc trên bên phải → <b>Báo cả khi không mở app</b> → <b>Bật thông báo</b>. Chrome hỏi quyền thì bấm <b>Allow</b> (Cho phép).</p>',
 '<p>Bấm <b>Gửi thử</b> rồi tắt màn hình ngay. Máy phải kêu 3 lần, cách nhau 5 giây.</p>',
 '<p>Để chuông to và dài hơn: khi thông báo hiện ra, giữ ngón tay vào thông báo, vào phần cài đặt âm thanh, chọn một nhạc chuông dài. Tên mục có thể hơi khác tùy máy.</p>',
 '<p>Để máy không chặn thông báo khi nghỉ: vào <b>Cài đặt</b> của Android → <b>Ứng dụng</b> → <b>Chrome</b> → <b>Pin</b>, chọn không hạn chế hoặc không tối ưu hóa. Tên mục có thể hơi khác tùy máy.</p>',
 '<p>Thử thật: đóng hẳn app ở bếp, tắt màn hình, rồi ở máy quầy tạo một đơn đồ ăn và bấm <b>Báo bếp</b>. Nhắn cho tôi biết: máy kêu sau mấy giây, và đứng ở bếp có nghe rõ không. Thử xong nhớ hủy đơn thử.</p>'
]]];
let da = {}; try { da = JSON.parse(localStorage.naiaSetup || '{}'); } catch (e) {}
let n = 0;
document.getElementById('moi').innerHTML = MOI.map((p, k) => '<h2>' + p[0] + '</h2>' + p[1].map((s, i) => { const id = 'bep' + k + '_' + i; return '<div class="st"><input type="checkbox" id="' + id + '" aria-label="Xong bước ' + 'AB'[k] + (i + 1) + '"' + (da[id] ? ' checked' : '') + '><div><b>Bước ' + 'AB'[k] + (i + 1) + '</b>' + s + '</div></div>'; }).join('')).join('');
document.getElementById('steps').innerHTML = P.map(p => '<h2>' + p[0] + '</h2>' + p[1].map(s => { n++; return '<div class="st"><input type="checkbox" id="b' + n + '" aria-label="Xong bước ' + n + '"' + (da['b' + n] ? ' checked' : '') + '><div><b>Bước ' + n + '</b>' + s + '</div></div>'; }).join('')).join('');
document.getElementById('faq').innerHTML = F.map(f => '<details><summary>' + f[0] + '</summary><p>' + f[1] + '</p></details>').join('');
document.addEventListener('change', e => { if (e.target.type === 'checkbox') { da[e.target.id] = e.target.checked; try { localStorage.naiaSetup = JSON.stringify(da); } catch (x) {} } });
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-copy]'); if (!b) return;
  const k = b.dataset.copy, out = document.querySelector('[data-out="' + k + '"]'), cu = b.textContent;
  try { await navigator.clipboard.writeText(CODE[k]); b.textContent = 'Đã chép, quay lại dán bằng Ctrl+V'; setTimeout(() => { b.textContent = cu; }, 4000); }
  catch (x) {
    out.innerHTML = '<p>Trình duyệt chặn chép tự động. Bấm vào ô dưới, nhấn Ctrl+A rồi Ctrl+C.</p><textarea readonly aria-label="Code"></textarea>';
    out.lastChild.value = CODE[k]; out.lastChild.focus(); out.lastChild.select();
  }
});
}
</script></body></html>`;
fs.mkdirSync(path.join(__dirname, '../setup'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '../setup/index.html'), html);
