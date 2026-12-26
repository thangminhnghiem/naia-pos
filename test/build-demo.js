// Ghép Index.html + Code.gs + Google giả lập thành một trang dùng thử, dữ liệu chỉ nằm trong bộ nhớ trang.
const fs = require('fs'), path = require('path');
const r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const nut = (v, t) => `<button data-a="vai" data-v="${v}" style="min-height:44px;border-radius:0;padding:0 14px;font-size:14px;background:#b81c2b;color:#fff;flex:none">${t}</button>`;
const shim = `<script>
${r('mock.js').replace(/if \(typeof module.*\n/, '')}
${r('mau.js')}
(() => {
  const g = taoGoogleGia(), n = ['SpreadsheetApp','LockService','CacheService','PropertiesService','Utilities','HtmlService','UrlFetchApp'];
  const app = new Function(...n, 'console', ${JSON.stringify(r('../src/Code.gs')).replace(/<\//g, '<\\/')} + '\\nreturn {api,caiDat};')(...n.map(k => g[k]), {log(){},error(){}});
  app.caiDat(); g.cache.may_bep = { v: '1', t: Infinity }; g.sheets['Cài đặt'].d[1][1] = '123456'; window.__g = g;
  // Bản dùng thử không gửi ra ngoài, chỉ vẽ thông báo mẫu.
  g.ntfy.khi = m => { const x = document.createElement('div'); x.style.cssText = 'position:fixed;z-index:60;top:52px;left:12px;right:12px;max-width:420px;margin:auto;background:#fff;color:#000;border-radius:18px;padding:12px 16px;box-shadow:0 10px 40px #0006;font-size:15px;white-space:pre-line'; x.textContent = 'ntfy (thông báo mẫu)\\n' + m.title + '\\n' + m.message; document.body.append(x); setTimeout(() => x.remove(), 5000); };
  // Thông báo Chrome cũng chỉ là mẫu: hiện khi đang ở Máy quầy, chạm vào thì sang Máy bếp.
  let mau; const doi = v => document.querySelector('#thu [data-v="' + v + '"]');
  g.day.khi = () => {
    const thu = g.cache.thu_day && g.cache.thu_day.t > Date.now(); delete g.cache.thu_day;
    const ds = thu ? [] : app.api(tk, 'bep', { nen: 1 }).data.tickets.filter(t => t.status === 'Mới' || t.status === 'Đã hủy');
    if (mau) mau.remove();
    const x = mau = document.createElement('button'); x.style.cssText = 'position:fixed;z-index:60;top:52px;left:12px;right:12px;max-width:420px;height:auto;margin:auto;background:#fff;color:#000;border-radius:18px;padding:12px 16px;box-shadow:0 10px 40px #0006;font-size:15px;font-weight:500;text-align:left;white-space:pre-line';
    x.textContent = 'Chrome trên máy bếp (thông báo mẫu)\\n' + (thu ? 'Thông báo thử' : ds.map(t => 'Đơn ' + t.no.slice(-3) + ': ' + (t.status === 'Đã hủy' ? 'đã hủy' : t.items.map(i => i.qty + ' ' + i.name).join(', '))).join('\\n'));
    x.onclick = () => { x.remove(); if (!thu) doi('bep').click(); };
    document.body.append(x); setTimeout(() => x.remove(), 7000);
  };
  let sub = null; const reg = { getNotifications: async () => [], pushManager: { getSubscription: async () => sub, subscribe: async () => sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/ban-dung-thu', unsubscribe: async () => { sub = null; } } } };
  const gia = (o, k, v) => Object.defineProperty(o, k, { value: v, configurable: true });
  gia(window, 'Notification', { permission: 'default', requestPermission: async () => window.Notification.permission = 'granted' }); gia(window, 'PushManager', {});
  gia(navigator, 'serviceWorker', { register: async () => reg, ready: Promise.resolve(reg), getRegistration: async () => reg });
  document.addEventListener('click', e => { if (sub && e.target.closest('#thu [data-v=""]')) setTimeout(() => { delete g.cache.may_bep; }, 600); });
  g.sheets['Cài đặt'].d.find(r => r[0] === 'Ngân hàng')[1] = 'MẪU';
  if (!/[?#]trong/.test(location.href)) mauDuLieu(g);
  // Vài order mẫu để màn hình bếp có sẵn việc. Chạy sau khi có mã đăng nhập.
  const tk = app.api('', 'login', { pin: '123456' }).data.token, k = (id, label, items) => app.api(tk, 'kitchen', { id, ver: 0, label, items: items.map(([m, qty, note], i) => ({ key: 'b' + i, id: m, qty, note: note || '' })) });
  if (!/[?#]trong/.test(location.href)) {
    k('mau-bep-0001', 'áo xanh', [['M001', 2], ['M014', 1, 'Ít đường'], ['M019', 1, 'Oat milk']]);
    k('mau-bep-0002', '', [['M011', 1, 'Không hành'], ['M009', 1], ['M032', 2]]);
    const d = g.sheets['Bếp'].d, luc = m => new Date(Date.now() + 7 * 3600e3 - m * 6e4).toISOString().slice(0, 19).replace('T', ' ');
    if (luc(17).slice(0, 10) === d[1][2]) { d[1][3] = luc(17); d[1][6] = 'Đang làm'; d[1][7] = luc(16); d[2][3] = luc(1); }
  }
  const run = (ok) => ({ withSuccessHandler: f => run(f), withFailureHandler: () => run(ok),
    api: (...a) => { const x = JSON.parse(JSON.stringify(a)); setTimeout(() => ok(JSON.parse(JSON.stringify(app.api(...x)))), 250); } });
  window.google = { script: { run: run(() => {}) } };
})();
</script>
<style>:root{--ban:44px}@media(min-width:820px){body.nav #thu{margin-left:-222px}}#thu button{background:#48484a!important}body:not(:has(.kb)) #thu [data-v=""],body:has(.kb) #thu [data-v=bep]{background:#b81c2b!important}@media print{#thu{display:none}}</style>
<div id="thu" style="position:sticky;top:0;z-index:50;height:44px;background:#2c2c2e;color:#fff;text-align:center;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;display:flex;justify-content:center;align-items:center;gap:6px"><span style="overflow:hidden;text-overflow:ellipsis">Dùng thử, PIN 123456</span>${nut("", "Máy quầy")}${nut("bep", "Máy bếp")}</div>`;
const meta = '<title>Naia POS dùng thử</title>\n<meta name="claude:search" content="Bản dùng thử app bán hàng (POS) cho quán cafe: chọn món, ghi chú, thu tiền, xem bill báo cáo ngày và chốt ca. Giao diện điện thoại tiếng Việt, màu đỏ. Dữ liệu chỉ là thử, mất khi tải lại trang.">';
const html = r('../src/Index.html').replace('<title>Naia POS</title>', () => meta).replace('<body>', () => '<body>\n' + shim)
  .replaceAll('naiapos_', 'naiademo_')
  // Hai máy nằm chung một trang, nên đổi sang Máy quầy không tắt thông báo của Máy bếp.
  .replace("    if (nho.get('day') && token) tatDay().catch(() => {}); // máy bán hàng thì không cần kêu\n", '').replace('  await luuToken(token);\n', '');
fs.mkdirSync(path.join(__dirname, '../demo'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '../demo/index.html'), html);
