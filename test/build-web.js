// Tạo docs/index.html cho GitHub Pages từ src/Index.html. Link máy chủ (/exec) nằm ở docs/config.js, không bị ghi đè.
const fs = require('fs'), path = require('path');
const D = path.join(__dirname, '../docs'), s = fs.readFileSync(path.join(__dirname, '../src/Index.html'), 'utf8');
const ra = s.replace('initial-scale=1"', 'initial-scale=1, viewport-fit=cover"').replace('<title>Naia POS</title>', `<title>Naia POS</title>
<meta name="robots" content="noindex, nofollow">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Naia POS">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<script src="config.js"></script>`);
if (!ra.includes('config.js')) throw new Error('Không chèn được phần đầu trang');
fs.mkdirSync(D, { recursive: true });
fs.writeFileSync(path.join(D, 'index.html'), ra);
fs.copyFileSync(path.join(__dirname, '../src/sw.js'), path.join(D, 'sw.js')); // nhận thông báo cho máy bếp
