// Dựng trang xem thử app Quản lý (chế độ Hương) có báo cáo F&B: lấy nguyên bản đang có của naia-retreat, chạy chế độ DEMO với số liệu F&B mẫu.
// Chỉ đọc naia-retreat. NAIA_RETREAT=<thư mục naia-retreat> node test/build-huong.js → demo-huong/index.html
const fs = require('fs'), path = require('path');
const R = process.env.NAIA_RETREAT; if (!R) throw new Error('Thiếu NAIA_RETREAT');
const nr = f => fs.readFileSync(path.join(R, f), 'utf8'), r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const thay = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('Không khớp đúng 1 chỗ: ' + a); return s.replace(a, () => b); };
const js = s => '<script>\n' + s.replace(/<\/script/g, '<\\/script') + '\n</script>';

let app = nr('app.js');
// Chỉ cho bản xem thử: mở thẳng Báo cáo, không rời trang, không cài service worker.
app = thay(app, "[0, 'sap-toi'])[1]", "[0, 'bao-cao'])[1]").replace(/location\.href = /g, 'window.NaiaDemoDi = ').replace("'serviceWorker' in navigator &&", 'false &&');

const ketNoi = nr('ket_noi.js').replace(/\(function kieuApple\(\) \{[\s\S]*?\n\}\)\(\);/, "document.documentElement.classList.add('glass');");
if (/apple\.css/.test(ketNoi)) throw new Error('Chưa bỏ được đoạn nạp apple.css');
const nguon = js(`try { localStorage.setItem('naia_che_do', 'chu'); localStorage.setItem('naia_bc_mini', '2'); } catch (e) {}
Object.defineProperty(window, 'NaiaDemoDi', { set() { NaiaHoi.bao('Trang này không có trong bản xem thử.'); } });`) + js(r('mock.js').replace(/if \(typeof module.*\n/, '') + r('mau.js') + `
(() => {
  const g = taoGoogleGia(), n = ['SpreadsheetApp','LockService','CacheService','PropertiesService','Utilities','HtmlService','UrlFetchApp'];
  new Function(...n, 'console', ${JSON.stringify(r('../src/Code.gs'))} + '\\nreturn {caiDat};')(...n.map(k => g[k]), {log(){},error(){}}).caiDat();
  mauDuLieu(g, true);
  const nho = {}, P = { getScriptProperties: () => ({ getProperty: () => 'mau' }) }, S = { openById: () => g.SpreadsheetApp.getActiveSpreadsheet() };
  const doc = new Function('SpreadsheetApp', 'PropertiesService', 'Utilities', 'nhoTrong_', ${JSON.stringify(nr('apps_script/Fnb.gs'))} + '\\nreturn fnbBaoCao_;')(S, P, g.Utilities, (k, f) => nho[k] || (nho[k] = f()));
  window.NaiaFnbNguon = (b) => new Promise((ok) => setTimeout(() => ok(JSON.parse(JSON.stringify(doc(b)))), 250));
})();`);

let h = nr('quan-ly/index.html');
h = h.replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\s*/g, '').replace(/<img src="icons[^>]*>/, '');
h = h.replace('<title>Naia Retreat</title>', '<title>Demo báo cáo F&amp;B cho Hương</title>');
h = thay(h, '<link rel="stylesheet" href="../style.css">', ['style.css', 'apple.css', 'glass.css'].map(f => '<style>\n' + nr(f) + '\n</style>').join('\n'));
h = thay(h, '<b>DEMO</b> Khách giả · chưa nối Google Sheet', '<b>DEMO</b> Số liệu mẫu · chưa nối dữ liệu thật');
h = thay(h, '<script src="../config.js"></script>', js("window.NAIA_API_URL = ''; window.NAIA_FIREBASE = null; window.NAIA_VAPID_KEY = '';") + nguon);
h = thay(h, '<script src="../ket_noi.js"></script>', js(ketNoi));
for (const f of ['mini.js', 'fnb.js', 'nhan_su.js', 'viec_owner.js']) h = thay(h, `<script src="../${f}"></script>`, js(nr(f)));
h = thay(h, '<script src="../app.js"></script>', js(app) + js(nr('apple.js')));
const ra = path.join(__dirname, '../demo-huong'); fs.mkdirSync(ra, { recursive: true });
fs.writeFileSync(path.join(ra, 'index.html'), h);
