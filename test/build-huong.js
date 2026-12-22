// Dựng trang xem thử app Quản lý (chế độ Hương) có báo cáo F&B: lấy bản đang có của naia-retreat, chạy chế độ DEMO, thêm quan-ly/fnb.*.
// Chỉ đọc naia-retreat. NAIA_RETREAT=<thư mục naia-retreat> node test/build-huong.js → demo-huong/index.html
const fs = require('fs'), path = require('path');
const R = process.env.NAIA_RETREAT; if (!R) throw new Error('Thiếu NAIA_RETREAT');
const nr = f => fs.readFileSync(path.join(R, f), 'utf8'), r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const thay = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('Không khớp đúng 1 chỗ: ' + a); return s.replace(a, () => b); };
const js = s => '<script>\n' + s.replace(/<\/script/g, '<\\/script') + '\n</script>';

let app = nr('app.js');
// Phần dưới đây cũng chính là các dòng cần thêm vào app.js khi làm thật.
app = thay(app, "function bcMini() {", "function bcFnb() { return !!window.NaiaFnb && cheDoChu() && localStorage.getItem(KHOA_BC_MINI) === '2'; }\n  function bcMini() {");
app = thay(app, "    const m = bcMini();\n    return '<div class=\"phan-doan mr-seg\" role=\"group\" aria-label=\"Loại báo cáo\">'", "    const m = bcMini(), f = bcFnb();\n    return '<div class=\"phan-doan mr-seg\" role=\"group\" aria-label=\"Loại báo cáo\">'");
app = thay(app, `data-bc-mini="0" aria-pressed="' + !m + '"' + (m ?`, `data-bc-mini="0" aria-pressed="' + !(m || f) + '"' + (m || f ?`);
app = thay(app, `'>Mini-retreat</button></div>';\n  }\n  function veBaoCaoMini`, `'>Mini-retreat</button>' +\n      (window.NaiaFnb && cheDoChu() ? '<button type="button" data-bc-mini="2" aria-pressed="' + f + '"' + (f ? ' class="chon"' : '') + '>F&amp;B</button>' : '') + '</div>';\n  }\n  function veBaoCaoMini`);
app = thay(app, "segBc() + (bcMini() ?", "segBc() + (bcFnb() ? NaiaFnb.html() : bcMini() ?");
app = thay(app, "    } else if (man === 'bao-cao') {\n", "    } else if (man === 'bao-cao' && bcFnb()) {\n      NaiaFnb.gan(nd, () => { if (man === 'bao-cao' && bcFnb()) ve(); });\n    } else if (man === 'bao-cao') {\n");
// Chỉ cho bản xem thử: mở thẳng Báo cáo, không rời trang, không cài service worker.
app = thay(app, "[0, 'sap-toi'])[1]", "[0, 'bao-cao'])[1]").replace(/location\.href = /g, 'window.NaiaDemoDi = ').replace("'serviceWorker' in navigator &&", 'false &&');

const ketNoi = nr('ket_noi.js').replace(/\(function kieuApple\(\) \{[\s\S]*?\n\}\)\(\);/, "document.documentElement.classList.add('glass');");
if (/apple\.css/.test(ketNoi)) throw new Error('Chưa bỏ được đoạn nạp apple.css');
const nguon = js(`try { localStorage.setItem('naia_che_do', 'chu'); localStorage.setItem('naia_bc_mini', '2'); } catch (e) {}
Object.defineProperty(window, 'NaiaDemoDi', { set() { NaiaHoi.bao('Trang này không có trong bản xem thử.'); } });`) + js(r('mock.js').replace(/if \(typeof module.*\n/, '') + r('mau.js') + `
(() => {
  const g = taoGoogleGia(), n = ['SpreadsheetApp','LockService','CacheService','PropertiesService','Utilities','HtmlService'];
  const app = new Function(...n, 'console', ${JSON.stringify(r('../src/Code.gs'))} + '\\nreturn {api,caiDat};')(...n.map(k => g[k]), {log(){},error(){}});
  app.caiDat(); g.sheets['Cài đặt'].d[1][1] = '123456'; mauDuLieu(g, true); window.__g = g;
  const tk = app.api('', 'login', { pin: '123456' }).data;
  window.NaiaFnbNguon = (lenh, p) => new Promise((ok, loi) => setTimeout(() => { const k = app.api(tk && tk.token || tk, lenh, p); k.ok ? ok(JSON.parse(JSON.stringify(k.data))) : loi(new Error(k.error)); }, 250));
})();`);

let h = nr('quan-ly/index.html');
h = h.replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\s*/g, '').replace(/<img src="icons[^>]*>/, '');
h = h.replace('<title>Naia Retreat</title>', '<title>Demo báo cáo F&amp;B cho Hương</title>');
h = thay(h, '<link rel="stylesheet" href="../style.css">', ['style.css', 'apple.css', 'glass.css'].map(f => '<style>\n' + nr(f) + '\n</style>').join('\n') + '\n<style>\n' + r('../quan-ly/fnb.css') + '</style>');
h = thay(h, '<b>DEMO</b> Khách giả · chưa nối Google Sheet', '<b>DEMO</b> Số liệu mẫu · chưa nối dữ liệu thật');
h = thay(h, '<script src="../config.js"></script>', js("window.NAIA_API_URL = ''; window.NAIA_FIREBASE = null; window.NAIA_VAPID_KEY = '';") + nguon);
h = thay(h, '<script src="../ket_noi.js"></script>', js(ketNoi) + js(r('../quan-ly/fnb.js')));
for (const f of ['mini.js', 'nhan_su.js', 'viec_owner.js']) h = thay(h, `<script src="../${f}"></script>`, js(nr(f)));
h = thay(h, '<script src="../app.js"></script>', js(app) + js(nr('apple.js')));
const ra = path.join(__dirname, '../demo-huong'); fs.mkdirSync(ra, { recursive: true });
fs.writeFileSync(path.join(ra, 'index.html'), h);
