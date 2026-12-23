// Ghép Index.html + Code.gs + Google giả lập thành một trang dùng thử, dữ liệu chỉ nằm trong bộ nhớ trang.
const fs = require('fs'), path = require('path');
const r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const shim = `<script>
${r('mock.js').replace(/if \(typeof module.*\n/, '')}
${r('mau.js')}
(() => {
  const g = taoGoogleGia(), n = ['SpreadsheetApp','LockService','CacheService','PropertiesService','Utilities','HtmlService'];
  const app = new Function(...n, 'console', ${JSON.stringify(r('../src/Code.gs')).replace(/<\//g, '<\\/')} + '\\nreturn {api,caiDat};')(...n.map(k => g[k]), {log(){},error(){}});
  app.caiDat(); g.sheets['Cài đặt'].d[1][1] = '123456'; window.__g = g;
  g.sheets['Cài đặt'].d.find(r => r[0] === 'Ngân hàng')[1] = 'MẪU';
  if (!/[?#]trong/.test(location.href)) mauDuLieu(g);
  const run = (ok) => ({ withSuccessHandler: f => run(f), withFailureHandler: () => run(ok),
    api: (...a) => { const x = JSON.parse(JSON.stringify(a)); setTimeout(() => ok(JSON.parse(JSON.stringify(app.api(...x)))), 250); } });
  window.google = { script: { run: run(() => {}) } };
})();
</script>
<style>:root{--ban:33px}@media(min-width:820px){body.nav #thu{margin-left:-222px}}@media print{#thu{display:none}}</style>
<div id="thu" style="position:sticky;top:0;z-index:50;height:33px;line-height:33px;background:#2c2c2e;color:#fff;text-align:center;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden">Dùng thử với số liệu mẫu, mã PIN 123456</div>`;
const meta = '<title>Naia POS dùng thử</title>\n<meta name="claude:search" content="Bản dùng thử app bán hàng (POS) cho quán cafe: chọn món, ghi chú, thu tiền, xem bill báo cáo ngày và chốt ca. Giao diện điện thoại tiếng Việt, màu đỏ. Dữ liệu chỉ là thử, mất khi tải lại trang.">';
const html = r('../src/Index.html').replace('<title>Naia POS</title>', () => meta).replace('<body>', () => '<body>\n' + shim)
  .replaceAll('naiapos_', 'naiademo_');
fs.mkdirSync(path.join(__dirname, '../demo'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '../demo/index.html'), html);
