// Ghép Index.html + Code.gs + Google giả lập thành một trang dùng thử, dữ liệu chỉ nằm trong bộ nhớ trang.
const fs = require('fs'), path = require('path');
const r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const shim = `<script>
${r('mock.js').replace(/if \(typeof module.*\n/, '')}
// Dữ liệu mẫu từ đầu tháng trước tới hôm qua để xem thử báo cáo. Mở trang với #trong thì không có dữ liệu mẫu.
function mauDuLieu(g) {
  let h = 7; const r = n => (h = (h * 16807) % 2147483647) % n, p2 = x => String(x).padStart(2, '0');
  const mon = g.sheets['Menu'].d.slice(1), nay = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const d = new Date(nay.slice(0, 8) + '01T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() - 1);
  let n = 0, dau = 500000;
  for (; d.toISOString().slice(0, 10) < nay; d.setUTCDate(d.getUTCDate() + 1)) {
    const day = d.toISOString().slice(0, 10), t = { 'Tiền mặt': 0, 'Chuyển khoản': 0, 'Thẻ': 0 }, so = 4 + r(5) + (d.getUTCDay() % 6 ? 0 : 4);
    for (let i = 0; i < so; i++) {
      const items = Array.from({ length: 1 + r(3) }, (_, k) => { const m = mon[r(3) ? r(14) : r(mon.length)]; return { key: 'k' + k, id: m[0], group: m[1], name: m[2], price: m[3], qty: 1 + (r(4) ? 0 : 1), note: '', sent: 0 }; });
      const total = items.reduce((s, x) => s + x.price * x.qty, 0), pt = Object.keys(t)[[0, 0, 0, 1, 1, 2][r(6)]], gio = day + ' ' + p2(8 + i) + ':' + p2(r(60)) + ':00';
      t[pt] += total; n++;
      g.sheets['Đơn hàng'].appendRow(['CAFE-' + day.slice(2).replace(/-/g, '') + '-' + String(i + 1).padStart(3, '0'), day, gio, gio, '', 'Đã thanh toán', total, pt, '', '', 'mau-' + n, 1, JSON.stringify(items)]);
    }
    const loai = ['Rau củ và trái cây', 'Đồ uống', 'Nguyên liệu'][r(3)], chi = 20000 + r(18) * 10000;
    g.sheets['Khoản chi'].appendRow([day, '08:10', loai, chi, 'Tiền mặt', '', 'Đã chi', '', 'mauchi-' + n]);
    const co = dau + t['Tiền mặt'] - chi, thu = t['Tiền mặt'] + t['Chuyển khoản'] + t['Thẻ'], lech = r(9) ? 0 : -5000, cat = Math.max(0, co + lech - 500000);
    g.sheets['Chốt ngày'].appendRow([day, day + ' 21:00:00', so, thu, t['Tiền mặt'], t['Chuyển khoản'], t['Thẻ'], chi, chi, thu - chi, dau, co, co + lech, lech, co + lech - cat, cat, 0, '', 'mauchot-' + n, cat ? ['Người A', 'Người B'][r(2)] : '']);
    dau = co + lech - cat;
  }
}
(() => {
  const g = taoGoogleGia(), n = ['SpreadsheetApp','LockService','CacheService','PropertiesService','Utilities','HtmlService'];
  const app = new Function(...n, 'console', ${JSON.stringify(r('../src/Code.gs')).replace(/<\//g, '<\\/')} + '\\nreturn {api,caiDat};')(...n.map(k => g[k]), {log(){},error(){}});
  app.caiDat(); g.sheets['Cài đặt'].d[1][1] = '123456'; window.__g = g;
  g.sheets['Cài đặt'].d.find(r => r[0] === 'Ngân hàng')[1] = 'MẪU';
  if (!/[?#]trong/.test(location.href)) mauDuLieu(g, app);
  const run = (ok) => ({ withSuccessHandler: f => run(f), withFailureHandler: () => run(ok),
    api: (...a) => { const x = JSON.parse(JSON.stringify(a)); setTimeout(() => ok(JSON.parse(JSON.stringify(app.api(...x)))), 250); } });
  window.google = { script: { run: run(() => {}) } };
})();
</script>
<style>:root{--ban:33px}@media(min-width:820px){body.nav #thu{margin-left:-222px}}@media print{#thu{display:none}}</style>
<div id="thu" style="position:sticky;top:0;z-index:50;height:33px;line-height:33px;background:#2c2c2e;color:#fff;text-align:center;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden">Dùng thử với số liệu mẫu, mã PIN 123456</div>`;
const meta = '<title>Naia POS dùng thử</title>\n<meta name="claude:search" content="Bản dùng thử app bán hàng (POS) cho quán cafe: chọn món, ghi chú, thu tiền, xem bill và báo cáo theo ngày, tuần, tháng. Giao diện điện thoại tiếng Việt, màu đỏ. Dữ liệu chỉ là thử, mất khi tải lại trang.">';
const html = r('../src/Index.html').replace('<title>Naia POS</title>', () => meta).replace('<body>', () => '<body>\n' + shim)
  .replaceAll('naia_', 'naiademo_');
fs.mkdirSync(path.join(__dirname, '../demo'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '../demo/index.html'), html);
