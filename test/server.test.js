const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { taoGoogleGia } = require('./mock');
const src = fs.readFileSync(path.join(__dirname, '../src/Code.gs'), 'utf8');

function moi() {
  const g = taoGoogleGia();
  const names = ['SpreadsheetApp', 'LockService', 'CacheService', 'PropertiesService', 'Utilities', 'HtmlService', 'UrlFetchApp'];
  const app = new Function(...names, 'console', src + '\nreturn { api, caiDat, soTien_ };')(...names.map(n => g[n]), { log() {}, error() {} });
  app.caiDat();
  const pin = g.sheets['Cài đặt'].d[1][1];
  const tk = app.api(null, 'login', { pin }).data.token;
  return { g, app, pin, tk, call: (a, p) => app.api(tk, a, p) };
}
const mon = (id, qty = 1, x = {}) => ({ key: 'k' + id, id, qty, note: '', ...x });
const ID = 'don-00000001';

test('cài đặt tạo đủ menu, chạy lại không mất dữ liệu', () => {
  const { g, app, call } = moi();
  assert.equal(call('boot').data.menu.length, 48);
  g.sheets['Menu'].d[1][3] = 111000;
  app.caiDat();
  assert.equal(call('boot').data.menu[0].price, 111000);
});
test('PIN: sai bị từ chối, 10 lần thì khóa, đổi PIN thì token cũ hết hiệu lực', () => {
  const { g, app, pin, tk } = moi();
  assert.equal(app.api('x', 'boot').code, 'PIN');
  for (let i = 0; i < 10; i++) assert.equal(app.api(null, 'login', { pin: '1' }).code, 'PIN');
  assert.equal(app.api(null, 'login', { pin }).code, 'KHOA');
  assert.equal(app.api(tk, 'boot').ok, true);
  g.sheets['Cài đặt'].d[1][1] = '222222';
  assert.equal(app.api(tk, 'boot').code, 'PIN');
});
test('khách trả sau: mở, thêm món, báo bếp chỉ in món mới, thanh toán', () => {
  const { g, call } = moi();
  let o = call('save', { id: ID, ver: 0, label: 'áo xanh', items: [mon('M001', 2)] }).data;
  assert.equal(o.total, 200000);
  let k = call('kitchen', { id: ID, ver: 1, label: 'áo xanh', items: [mon('M001', 2)] }).data;
  assert.deepEqual(k.job.items.map(i => i.qty), [2]);
  k = call('kitchen', { id: ID, ver: 2, label: 'áo xanh', items: [mon('M001', 3, { sent: 2 }), mon('M030')] }).data;
  assert.deepEqual(k.job.items.map(i => [i.name, i.qty]), [['Pancakes', 1], ['Mixed Smoothie', 1]]);
  assert.equal(call('kitchen', { id: ID, ver: 3, label: 'áo xanh', items: [mon('M001', 3, { sent: 3 }), mon('M030', 1, { sent: 1 })] }).code, 'TRONG');
  const pay = { id: ID, ver: 3, label: 'áo xanh', items: [mon('M001', 3), mon('M030')], method: 'Tiền mặt', received: 400000, total: 390000 };
  assert.equal(call('pay', { ...pay, received: 300000 }).code, 'SAI');
  assert.equal(call('pay', pay).data.order.status, 'Đã thanh toán');
  assert.equal(call('pay', pay).data.already, true);
  assert.equal(g.sheets['Chi tiết món'].getLastRow(), 3);
  assert.equal(g.sheets['Doanh thu ngày'].d[1][2], 390000);
  assert.equal(call('boot').data.open.length, 0);
});
test('hai máy sửa cùng đơn thì báo, không ghi đè; ghi chú khách được trùng hoặc trống', () => {
  const { call } = moi();
  call('save', { id: ID, ver: 0, label: 'áo xanh', items: [mon('M001')] });
  assert.equal(call('save', { id: ID, ver: 0, label: 'áo xanh', items: [mon('M002')] }).code, 'CU');
  assert.equal(call('save', { id: 'don-00000004', ver: 0, label: 'áo xanh', items: [mon('M002')] }).ok, true);
  assert.equal(call('save', { id: 'don-00000002', ver: 0, label: '', items: [mon('M002')] }).data.no.slice(-3), '003');
  assert.equal(call('save', { id: 'don-00000003', ver: 0, label: '', items: [mon('M002')] }).ok, true);
});
test('giá lấy từ Sheet, giữ giá lúc gọi, báo khi tổng lệch', () => {
  const { g, call } = moi();
  assert.equal(call('save', { id: ID, ver: 0, items: [mon('M001', 1, { price: 1 })] }).data.total, 100000);
  g.sheets['Menu'].d[1][3] = '120.000';
  assert.equal(call('save', { id: ID, ver: 1, items: [mon('M001')] }).data.total, 100000);
  assert.equal(call('pay', { id: 'don-00000002', ver: 0, items: [mon('M001')], method: 'Thẻ', total: 100000 }).code, 'GIA');
});
test('hủy đơn đã thu tiền trừ khỏi doanh thu', () => {
  const { g, call } = moi();
  call('pay', { id: ID, ver: 0, items: [mon('M001')], method: 'Thẻ', total: 100000 });
  assert.equal(call('void', { id: ID, ver: 1, reason: ' ' }).code, 'SAI');
  assert.equal(call('void', { id: ID, ver: 1, reason: 'Nhầm món' }).data.status, 'Đã hủy');
  const r = call('report', {}).data;
  assert.deepEqual([r.total, r.count, r.orders.length], [0, 0, 1]);
  assert.equal(g.sheets['Chi tiết món'].d[1][11], 'Đã hủy');
  assert.equal(g.sheets['Doanh thu ngày'].d[1][6], 1);
});
test('món ngoài menu, ghi chú giống công thức, số lượng sai', () => {
  const { g, call } = moi();
  const o = call('pay', { id: ID, ver: 0, items: [mon('KHAC', 2, { name: '=1+1', price: 50000, note: '+đá' })], method: 'Chuyển khoản', total: 100000 }).data.order;
  assert.equal(o.total, 100000);
  assert.equal(g.sheets['Chi tiết món'].d[1][6], '=1+1');
  assert.equal(call('save', { id: 'don-00000002', ver: 0, items: [mon('M001', -1)] }).code, 'SAI');
});
test('hàng đợi in: chỉ gửi khi máy in đang mở, mỗi lệnh in một lần, bỏ lệnh cũ', () => {
  const { g, call } = moi();
  call('pay', { id: ID, ver: 0, items: [mon('M001')], method: 'Thẻ', total: 100000 });
  assert.equal(call('printBill', { id: ID }).data.queued, false);
  call('poll');
  assert.equal(call('printBill', { id: ID }).data.queued, true);
  assert.equal(call('poll').data.jobs.length, 1);
  assert.equal(call('poll').data.jobs.length, 0);
  call('printBill', { id: ID });
  g.sheets['Hàng đợi in'].d[1][1] -= 700000;
  assert.equal(call('poll').data.jobs.length, 0);
});
test('khoản chi: ghi, chống trùng, hủy, tính số còn lại', () => {
  const { g, call } = moi();
  call('pay', { id: ID, ver: 0, items: [mon('M001', 3)], method: 'Tiền mặt', total: 300000 });
  const c = { id: 'chi-00000001', amount: 120000, type: 'Nguyên liệu', method: 'Tiền mặt', note: '=rau' };
  assert.equal(call('spend', { ...c, amount: 0 }).code, 'SAI');
  assert.equal(call('spend', { ...c, type: '' }).code, 'SAI');
  assert.equal(call('spend', { ...c, method: 'Vàng' }).code, 'SAI');
  assert.equal(call('spend', { ...c, day: '2999-01-01' }).code, 'SAI');
  assert.equal(call('spend', c).ok, true);
  call('spend', c);
  assert.equal(g.sheets['Khoản chi'].getLastRow(), 2);
  assert.equal(g.sheets['Khoản chi'].d[1][5], '=rau');
  call('spend', { ...c, id: 'chi-00000002', amount: 50000, method: 'Chuyển khoản', day: '2026-01-05' });
  let r = call('report', {}).data;
  assert.deepEqual([r.total, r.spendTotal, r.net, r.spendByMethod['Tiền mặt']], [300000, 120000, 180000, 120000]);
  assert.deepEqual(g.sheets['Doanh thu ngày'].d[1].slice(7), [120000, 180000]);
  assert.deepEqual(g.sheets['Doanh thu ngày'].d[2].slice(7), [50000, -50000]);
  assert.equal(call('voidSpend', { id: c.id, reason: '' }).code, 'SAI');
  assert.equal(call('voidSpend', { id: c.id, reason: 'Nhầm' }).ok, true);
  assert.equal(call('report', {}).data.net, 300000);
});
test('nâng từ bản chưa có khoản chi: giữ PIN, menu, đơn; chạy được cả khi quên chạy caiDat', () => {
  const { g, app, call, pin } = moi();
  call('pay', { id: ID, ver: 0, items: [mon('M001')], method: 'Thẻ', total: 100000 });
  const cd = g.sheets['Cài đặt'];
  cd.d = cd.d.filter(r => r[0] !== 'Loại chi');
  delete g.sheets['Khoản chi'];
  g.sheets['Doanh thu ngày'].d = g.sheets['Doanh thu ngày'].d.map(r => r.slice(0, 7));
  assert.equal(call('boot').data.spendTypes.length, 8);
  assert.equal(call('report', {}).data.net, 100000);
  assert.equal(call('spend', { id: 'chi-00000001', amount: 1000, type: 'Khác', method: 'Tiền mặt' }).ok, true);
  assert.equal(g.sheets['Doanh thu ngày'].d[0][7], 'Tổng chi');
  app.caiDat(); app.caiDat();
  assert.equal(cd.d.filter(r => r[0] === 'Loại chi').length, 1);
  assert.equal(cd.d[1][1], pin);
  assert.equal(call('report', {}).data.count, 1);
  assert.equal(g.sheets['Khoản chi'].getLastRow(), 2);
});
test('chốt ngày: tiền phải có, chênh lệch, chốt lại, phiếu in', () => {
  const { g, call } = moi();
  delete g.sheets['Chốt ngày']; // app nâng từ bản cũ
  call('pay', { id: ID, ver: 0, items: [mon('M001', 3)], method: 'Tiền mặt', total: 300000 });
  call('pay', { id: 'don-00000002', ver: 0, items: [mon('M001')], method: 'Thẻ', total: 100000 });
  call('spend', { id: 'chi-00000001', amount: 120000, type: 'Nguyên liệu', method: 'Tiền mặt' });
  call('spend', { id: 'chi-00000002', amount: 30000, type: 'Nguyên liệu', method: 'Chuyển khoản' });
  const day = call('report', {}).data.day, c = { id: 'chot-0000001', day, float: '500.000', counted: 670000, note: '=thiếu', total: 400000, spendTotal: 150000 };
  assert.equal(call('report', {}).data.close, null);
  assert.equal(call('printClose', { day }).code, 'KHONGCO');
  assert.equal(call('closeDay', { ...c, total: 300000 }).code, 'DOI');
  assert.equal(call('closeDay', { ...c, day: '2999-01-01' }).code, 'SAI');
  let k = call('closeDay', c).data;
  assert.deepEqual([k.due, k.counted, k.diff, k.note], [680000, 670000, -10000, '=thiếu']);
  call('closeDay', c);
  assert.equal(g.sheets['Chốt ngày'].getLastRow(), 2);
  const j = call('printClose', { day }).data;
  assert.deepEqual([j.queued, j.job.type, j.job.spendByType, j.job.items[0].qty], [false, 'close', { 'Nguyên liệu': 150000 }, 4]);
  call('pay', { id: 'don-00000003', ver: 0, items: [mon('M001')], method: 'Tiền mặt', total: 100000 });
  assert.equal(call('report', {}).data.closeStale, true);
  assert.equal(call('printClose', { day }).code, 'SAI');
  k = call('closeDay', { id: 'chot-0000002', day, float: '', counted: '', total: 500000, spendTotal: 150000 }).data;
  assert.deepEqual([k.due, k.counted, k.diff], [280000, null, null]);
  const r = call('report', {}).data;
  assert.deepEqual([r.closeStale, r.close.id], [false, 'chot-0000002']);
  k = call('closeDay', { id: 'chot-0000003', day, float: 0, counted: 0, total: 500000, spendTotal: 150000 }).data;
  assert.deepEqual([k.counted, k.diff, k.left, k.out], [0, -280000, 0, 0]);
});
test('ngày không có đơn vẫn chốt được', () => {
  const { call } = moi();
  const day = call('report', {}).data.day;
  const k = call('closeDay', { id: 'chot-0000001', day, float: 500000, counted: 500000, left: '', total: 0, spendTotal: 0 }).data;
  assert.deepEqual([k.count, k.due, k.diff, k.left], [0, 500000, 0, 500000]);
  assert.equal(call('report', {}).data.closeStale, false);
  assert.equal(call('printClose', { day }).data.job.items.length, 0);
});
test('tiền để lại lúc chốt thành tiền đầu ngày hôm sau, nhắc ngày quên chốt', () => {
  const { g, call } = moi();
  const chi = (id, day) => call('spend', { id, day, amount: 10000, type: 'Khác', method: 'Tiền mặt' });
  chi('chi-00000001', '2026-01-01');
  assert.equal(call('report', { day: '2026-01-01' }).data.prevClose, null);
  const c = { id: 'chot-0000001', day: '2026-01-01', float: 510000, counted: 500000, total: 0, spendTotal: 10000 };
  assert.equal(call('closeDay', { ...c, left: 600000 }).code, 'SAI');
  assert.equal(call('closeDay', { ...c, left: 300000, receiver: ' ' }).code, 'SAI');
  let k = call('closeDay', { ...c, left: '300.000', receiver: 'Người A' }).data;
  assert.equal(k.receiver, 'Người A');
  assert.deepEqual(call('report', { day: '2026-01-02' }).data.receivers, ['Người A']);
  assert.deepEqual([k.due, k.diff, k.left, k.out], [500000, 0, 300000, 200000]);
  assert.deepEqual(call('report', { day: '2026-01-02' }).data.prevClose, { day: '2026-01-01', left: 300000 });
  k = call('closeDay', { ...c, id: 'chot-0000002', left: '' }).data; // chốt lại, để lại hết
  assert.deepEqual([k.left, k.out], [500000, 0]);
  chi('chi-00000002', '2026-01-03');
  const r = call('report', { day: '2026-01-05' }).data;
  assert.deepEqual([r.prevClose.left, r.unclosed], [500000, ['2026-01-03']]);
  assert.equal(call('report', { day: '2025-12-31' }).data.prevClose, null);
  g.sheets['Chốt ngày'].d = g.sheets['Chốt ngày'].d.map(x => x.slice(0, 19)); // tab của bản chưa có cột Đưa tiền cho
  assert.equal(call('report', { day: '2026-01-02' }).data.prevClose.left, 500000);
  call('closeDay', { id: 'chot-0000003', day: '2026-01-03', float: 500000, left: 90000, receiver: '=B', total: 0, spendTotal: 10000 });
  assert.deepEqual([g.sheets['Chốt ngày'].d[0][19], g.sheets['Chốt ngày'].d[3][19]], ['Đưa tiền cho', '=B']);
  assert.equal(g.sheets['Chốt ngày'].d[0].length, g.sheets['Chốt ngày'].d[3].length);
});
test('báo cáo tuần và tháng: đúng khoảng ngày, bỏ đơn hủy, so với kỳ trước', () => {
  const { g, call } = moi();
  let n = 0;
  const don = (day, total, status = 'Đã thanh toán', method = 'Tiền mặt') => g.sheets['Đơn hàng'].appendRow(['D' + ++n, day, day + ' 09:00:00', day + ' 09:30:00', '',
    status, total, method, '', '', 'don-t' + n, 1, JSON.stringify([{ id: 'M001', name: 'Pancakes', qty: 2, price: total / 2 }])]);
  const chi = (id, day, amount, type = 'Khác') => call('spend', { id, day, amount, type, method: 'Tiền mặt' });
  don('2026-01-31', 50000); don('2026-02-01', 100000); don('2026-02-02', 200000, 'Đã thanh toán', 'Chuyển khoản'); don('2026-02-02', 90000, 'Đã hủy');
  don('2026-02-08', 300000); don('2026-02-28', 400000); don('2026-03-01', 800000); don('2026-02-03', 70000, 'Đang mở');
  chi('chi-00000001', '2026-02-02', 30000); chi('chi-00000002', '2026-02-08', 50000, 'Đá'); chi('chi-00000003', '2026-02-08', 9000);
  call('voidSpend', { id: 'chi-00000003', reason: 'nhầm' });
  const thang = call('period', { kind: 'month', day: '2026-02-15' }).data;
  assert.deepEqual([thang.from, thang.to, thang.days.length, thang.running], ['2026-02-01', '2026-02-28', 28, false]);
  assert.deepEqual([thang.count, thang.total, thang.spendTotal, thang.net, thang.voidCount], [4, 1000000, 80000, 920000, 1]);
  assert.deepEqual([thang.prev.from, thang.prev.to, thang.prev.total], ['2026-01-01', '2026-01-31', 50000]);
  assert.equal(thang.days.reduce((s, d) => s + d.total, 0), thang.total);
  assert.equal(Object.values(thang.byMethod).reduce((s, x) => s + x, 0), thang.total);
  assert.deepEqual(thang.items, [{ name: 'Pancakes', qty: 8, total: 1000000 }]);
  assert.deepEqual(thang.spendTypes.map(x => [x.name, x.total]), [['Đá', 50000], ['Khác', 30000]]);
  for (const day of ['2026-02-02', '2026-02-08']) { // thứ Hai và Chủ nhật cùng một tuần
    const tuan = call('period', { kind: 'week', day }).data;
    assert.deepEqual([tuan.from, tuan.to, tuan.total, tuan.prev.from, tuan.prev.total], ['2026-02-02', '2026-02-08', 500000, '2026-01-26', 150000]);
  }
  assert.equal(call('period', { kind: 'week', day: '2026-01-01' }).data.from, '2025-12-29');
  const chot = { day: '2026-02-08', float: 0, total: 300000, spendTotal: 50000 };
  call('closeDay', { ...chot, id: 'chot-0000001', left: 100000, receiver: 'Người A' });
  call('closeDay', { ...chot, id: 'chot-0000002', left: 50000, receiver: 'Người B' }); // chốt lại, chỉ lần này được tính
  assert.deepEqual(call('period', { kind: 'week', day: '2026-02-08' }).data.receivers, [{ name: 'Người B', count: 1, total: 200000 }]);
});
test('kỳ chưa hết: chỉ tính tới hôm nay, so với cùng số ngày của kỳ trước', () => {
  const { app, g } = moi();
  const luc = t => { g.Utilities.formatDate = (_d, _z, f) => f.length > 10 ? t + ' 12:00:00' : t; };
  const tk = app.api(null, 'login', { pin: g.sheets['Cài đặt'].d[1][1] }).data.token;
  const ky = (kind, day) => app.api(tk, 'period', { kind, day }).data;
  luc('2026-03-31');
  assert.deepEqual([ky('month').running, ky('month').prev.to], [false, '2026-02-28']);
  luc('2026-03-30');
  let r = ky('month'); // tháng Hai ngắn hơn, không được tràn sang tháng Ba
  assert.deepEqual([r.running, r.days.length, r.prev.from, r.prev.to], [true, 30, '2026-02-01', '2026-02-28']);
  luc('2026-12-22');
  r = ky('week', '2027-05-01'); // ngày tương lai thì về hôm nay
  assert.deepEqual([r.from, r.to, r.days.length, r.prev.from, r.prev.to], ['2026-12-21', '2026-12-27', 2, '2026-12-14', '2026-12-15']);
});
test('tài khoản nhận chuyển khoản: tên ngân hàng, số tài khoản sai, chưa điền', () => {
  const { g, call } = moi();
  const dat = (k, v) => { g.sheets['Cài đặt'].d.find(r => r[0] === k)[1] = v; }, bank = () => call('boot').data.bank;
  assert.equal(bank(), null);
  dat('Ngân hàng', 'Ngân hàng lạ'); dat('Số tài khoản', '0012 3456.789');
  assert.match(bank().error, /chưa nhận ra/);
  for (const [ten, bin] of [['vietcombank', '970436'], ['VCB', '970436'], ['MB Bank', '970422'], ['TP Bank', '970423'], ['970418', '970418']]) { dat('Ngân hàng', ten); assert.equal(bank().bin, bin); }
  assert.equal(bank().account, '00123456789');
  dat('Số tài khoản', '12'); assert.match(bank().error, /Số tài khoản/);
});
test('mã QR: mọi độ dài đều có đúng cỡ, chuỗi VietQR đúng cấu trúc và mã kiểm tra', () => {
  const html = fs.readFileSync(path.join(__dirname, '../src/Index.html'), 'utf8');
  const a = html.indexOf('function taoQR('), b = html.indexOf('function qrHtml(');
  const { taoQR, chuoiVietQR } = new Function(html.match(/const khongDau = .*/)[0] + html.slice(a, b) + '\nreturn { taoQR, chuoiVietQR };')();
  assert.equal(taoQR('a').length, 21);
  assert.equal(taoQR('a'.repeat(213)).length, 57);
  assert.throws(() => taoQR('a'.repeat(214)));
  const s = chuoiVietQR({ bin: '970415', account: '0123456789' }, 375000, 'Naia Cafe – số 261222-001');
  assert.ok(s.startsWith('00020101021238540010A00000072701240006970415011001234567890208QRIBFTTA530370454063750005802VN62'));
  let i = 0; const muc = {};
  while (i < s.length) { const n = +s.slice(i + 2, i + 4); muc[s.slice(i, i + 2)] = s.slice(i + 4, i + 4 + n); i += 4 + n; }
  assert.equal(i, s.length);
  assert.equal(muc['62'].slice(4), 'NAIA CAFE SO 261222001');
  assert.match(muc['63'], /^[0-9A-F]{4}$/);
});
test('mã đơn: số đã hiện cho khách được dùng lại, bị lấy mất hoặc sai thì cấp số mới', () => {
  const { call } = moi();
  const no = call('nextNo', {}).data.no;
  assert.match(no, /^CAFE-\d{6}-001$/);
  const pay = (id, wantNo) => call('pay', { id, wantNo, ver: 0, items: [mon('M001')], method: 'Chuyển khoản', total: 100000 }).data.order.no.slice(-3);
  assert.equal(pay('don-00000001', no), '001');
  assert.equal(pay('don-00000002', no), '002'); // máy kia vừa lấy số 001
  assert.equal(pay('don-00000003', '=1+1'), '003');
  assert.equal(pay('don-00000004', 'CAFE-200101-001'), '004');
  assert.equal(call('nextNo', {}).data.no.slice(-3), '005');
});
test('màn hình bếp: nhận món từ báo bếp và thu tiền ngay, nhận, xong, làm lại', () => {
  const { g, call } = moi();
  assert.equal(call('boot').data.kitchen, '');
  assert.deepEqual(call('bep').data.tickets, []);
  assert.equal(call('boot').data.kitchen, 'on');
  const k = call('kitchen', { id: ID, ver: 0, label: 'áo xanh', items: [mon('M001', 2, { note: 'ít đường' })] }).data;
  assert.equal(k.kitchen, 'on'); assert.equal(k.queued, false); assert.ok(!('doi' in k.order));
  const p = call('pay', { id: 'don-00000002', ver: 0, items: [mon('M030')], method: 'Thẻ', total: 90000 }).data;
  assert.equal(p.sent, 1);
  let t = call('bep').data.tickets;
  assert.deepEqual(t.map(x => [x.no.slice(-3), x.label, x.status, x.items[0].qty, x.items[0].note]), [['001', 'áo xanh', 'Mới', 2, 'ít đường'], ['002', '', 'Mới', 1, '']]);
  // Thu tiền đơn đã báo bếp thì không gửi lần hai, bấm lại cũng vậy
  const tt = { id: ID, ver: 1, label: 'áo xanh', items: [mon('M001', 2, { note: 'ít đường', sent: 2 })], method: 'Thẻ', total: 200000 };
  assert.equal(call('pay', tt).data.sent, 0); call('pay', tt);
  assert.equal(call('bep').data.tickets.length, 2);
  call('bepLam', { ids: [t[0].id, 'khong-co'], to: 'nhan' }); assert.equal(call('bep').data.tickets[1].status, 'Mới'); assert.equal(call('bep').data.tickets[0].status, 'Đang làm');
  call('bepLam', { id: t[0].id, to: 'xong' }); call('bepLam', { ids: [t[0].id], to: 'nhan' }); // báo đã thấy tới sau thì không mở lại phiếu
  let b = call('bep').data; assert.equal(b.tickets.length, 1); assert.equal(b.done[0].id, t[0].id);
  assert.equal(call('boot').data.tickets.length, 2);
  call('bepLam', { id: t[0].id, to: 'lai' }); assert.equal(call('bep').data.tickets.length, 2);
  assert.equal(call('bepLam', { id: 'x', to: 'xong' }).code, 'KHONGCO'); assert.equal(call('bepLam', { id: t[0].id, to: 'y' }).code, 'SAI');
  g.cache.may_bep.t = 0; assert.equal(call('boot').data.kitchen, 'off');
  g.sheets['Bếp'].d[1][2] = '2020-01-01'; assert.equal(call('bep').data.tickets.length, 1); // phiếu ngày cũ không hiện
});
test('màn hình bếp: bớt món, đổi ghi chú, hủy đơn sau khi đã báo thì bếp được báo', () => {
  const { call } = moi();
  call('kitchen', { id: ID, ver: 0, items: [mon('M001', 3), mon('M030', 1, { note: 'Hot' })] });
  call('save', { id: ID, ver: 1, items: [mon('M001', 2, { sent: 2 }), mon('M030', 1, { note: 'Iced', sent: 1 }), mon('M002')] });
  let t = call('bep').data.tickets;
  assert.deepEqual(t[1].items, [{ kind: 'bo', name: 'Pancakes', qty: 1, note: '' }, { kind: 'ghichu', name: 'Mixed Smoothie', qty: 1, note: 'Iced' }]);
  // Bớt rồi thêm lại trước khi lưu: bếp không bị báo thừa
  call('save', { id: ID, ver: 2, items: [mon('M001', 2, { sent: 1 }), mon('M030', 1, { note: 'Iced', sent: 1 }), mon('M002')] });
  assert.equal(call('bep').data.tickets.length, 2);
  call('save', { id: ID, ver: 3, items: [mon('M030', 1, { note: 'Iced', sent: 1 })] });
  assert.deepEqual(call('bep').data.tickets[2].items, [{ kind: 'bo', name: 'Pancakes', qty: 2, note: '' }]);
  call('bepLam', { id: t[0].id, to: 'xong' });
  call('void', { id: ID, ver: 4, reason: 'Khách đổi ý' });
  t = call('bep').data.tickets; assert.deepEqual(t.map(x => x.status), ['Đã hủy', 'Đã hủy']);
  call('bepLam', { id: t[0].id, to: 'xong' });
  const b = call('bep').data; assert.equal(b.tickets.length, 1); assert.equal(b.done.length, 1);
});
test('quầy bar: cà phê, trà, nước ép không gửi bếp; bowl, smoothie, bánh, món ngoài menu thì có; đổi được trong Sheet', () => {
  const { g, call } = moi();
  const gui = (n, items) => call('kitchen', { id: 'don-0000001' + n, ver: 0, items });
  const nhom = Object.fromEntries(call('boot').data.menu.map(m => [m.group, m.id]));
  const k = gui(0, [...Object.values(nhom).map(id => mon(id)), { key: 'kk', id: 'KHAC', name: 'Cơm chiên', price: 50000, qty: 1 }]).data;
  assert.deepEqual(k.order.items.filter(i => i.sent).map(i => i.group), ['Breakfast', 'Vegan', 'Seafood', 'Bowls & Yogurt', 'Smoothie', 'Cake', 'Khác']);
  assert.equal(call('bep').data.tickets[0].items.length, 7);
  assert.equal(gui(1, [mon('M018')]).code, 'TRONG');
  assert.equal(call('pay', { id: 'don-00000012', ver: 0, items: [mon('M018')], method: 'Thẻ', total: 75000 }).data.sent, 0);
  assert.equal(call('bep').data.tickets.length, 1);
  const d = g.sheets['Cài đặt'].d, r = d.find(x => x[0] === 'Nhóm quầy bar làm');
  r[1] = ' coffee , CAKE'; assert.deepEqual(gui(3, [mon('M018'), mon(nhom.Cake), mon(nhom.Tea)]).data.order.items.map(i => i.sent), [0, 0, 1]);
  r[1] = ''; assert.equal(gui(4, [mon('M018')]).ok, true);
  r[0] = 'x'; assert.equal(gui(5, [mon('M018')]).code, 'TRONG'); // Sheet cũ chưa có dòng này thì dùng nhóm mặc định
});
test('báo bếp qua ntfy: chỉ khi app bếp tắt, mỗi order một lần, lỗi thì gửi lại', () => {
  const { g, call } = moi(), gui = g.ntfy.gui;
  const dat = (n, items = [mon('M001', 2, { note: 'ít đường' })]) => call('kitchen', { id: 'don-0000002' + n, ver: 0, label: 'chị Lan', items });
  dat(0); assert.deepEqual(call('nhac').data, { sent: 0 }); assert.equal(call('boot').data.notify, false); // chưa bật
  assert.equal(call('thuNhac').code, 'SAI');
  const k = call('batNhac').data.topic; assert.match(k, /^naia-bep-[a-z0-9]{20}$/i); assert.equal(call('batNhac').data.topic, k);
  assert.equal(call('boot').data.notify, true);
  call('bep'); assert.deepEqual(call('nhac').data, { sent: 0, wait: true }); assert.equal(gui.length, 0); // app bếp đang mở
  call('bep', { tat: 1 }); g.ntfy.ma = 429; assert.match(call('nhac').data.error, /429/);
  g.ntfy.ma = 200; assert.equal(call('nhac').data.sent, 1); assert.equal(call('nhac').data.sent, 0);
  const m = gui[1]; assert.equal(m.topic, k); assert.equal(m.priority, 5); assert.equal(m.title, 'Order mới: Đơn 001'); assert.equal(m.message, '2 Pancakes (ít đường)');
  assert.ok(!JSON.stringify(m).includes('Lan')); // không gửi ghi chú khách ra ngoài
  dat(1, [mon('M018')]); assert.equal(call('nhac').data.sent, 0); // món quầy bar
  call('void', { id: 'don-00000020', ver: 1, reason: 'x' }); call('nhac'); assert.equal(gui[2].title, 'HỦY Đơn 001');
  dat(2); dat(3); call('nhac'); assert.equal(gui.length, 4); assert.equal(gui[3].message.split('\n').length, 2);
  g.sheets['Cài đặt'].d.find(x => x[0] === 'Kênh báo bếp')[1] = ''; dat(4); assert.equal(call('nhac').data.sent, 0);
});
test('thông báo Chrome: chữ ký VAPID đúng chuẩn, gửi lại tới khi bếp xem, bỏ máy đã tắt', () => {
  const crypto = require('crypto'), { g, call } = moi(), gui = g.day.gui, url = 'https://fcm.googleapis.com/fcm/send/abcdefghijk';
  const dat = n => call('kitchen', { id: 'don-0000003' + n, ver: 0, items: [mon('M001')] }), qua = () => { g.cache.vua_day.t = 0; };
  assert.equal(call('dangKyMay', { endpoint: 'https://fcm.googleapis.com.evil.vn/fcm/send/abcdefghijk' }).code, 'SAI'); assert.equal(call('dangKyMay', { endpoint: 'http://10.0.0.1/aaaaaaaaaaaaaa' }).code, 'SAI');
  assert.equal(call('thuDay').code, 'SAI');
  const pub = call('khoaDay').data.key; assert.equal(call('khoaDay').data.key, pub);
  call('dangKyMay', { endpoint: url }); call('dangKyMay', { endpoint: url }); assert.equal(call('boot').data.notify, true);
  assert.deepEqual(call('nhac').data, { sent: 0 }); dat(0);
  assert.deepEqual(call('nhac').data, { sent: 1, error: '', wait: true }); assert.equal(gui.length, 1);
  const [, t, k] = gui[0].h.Authorization.match(/^vapid t=([^,]+), k=(.+)$/), [a, b, c] = t.split('.'), P = Buffer.from(pub, 'base64url');
  assert.equal(k, pub); assert.equal(P.length, 65); assert.equal(P[0], 4);
  const key = crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: P.subarray(1, 33).toString('base64url'), y: P.subarray(33).toString('base64url') } });
  assert.ok(crypto.verify('sha256', Buffer.from(a + '.' + b), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(c, 'base64url')));
  const j = JSON.parse(Buffer.from(b, 'base64url')); assert.equal(j.aud, 'https://fcm.googleapis.com'); assert.ok(j.exp - Date.now() / 1000 < 86400);
  assert.equal(call('nhac').data.sent, 0); qua(); call('nhac'); assert.equal(gui.length, 2); // chưa xem thì gửi lại
  call('bep', { nen: 1 }); assert.notEqual(call('boot').data.kitchen, 'on'); // hỏi từ thông báo không tính là app đang mở
  call('bepLam', { ids: call('bep', { nen: 1 }).data.tickets.map(x => x.id), to: 'nhan' }); qua(); assert.deepEqual(call('nhac').data, { sent: 0 });
  dat(1); for (let i = 0; i < 25; i++) { call('nhac'); if (g.cache.vua_day) qua(); } assert.equal(gui.length, 22); // tối đa 20 lần một order
  dat(2); g.day.ma = 500; assert.match(call('nhac').data.error, /500/); g.day.ma = 410; assert.match(call('nhac').data.error, /bật lại/);
  assert.equal(call('boot').data.notify, false);
});
test('ES256: 20 khóa và nội dung ngẫu nhiên đều được thư viện chuẩn chấp nhận', () => {
  const crypto = require('crypto'), g = taoGoogleGia();
  const f = new Function('Utilities', src.slice(src.indexOf('function bam_('), src.indexOf('/** Bật từ máy bếp')) + '\nreturn { kyES256_, duongCong_ };')(g.Utilities), E = f.duongCong_();
  for (let i = 0; i < 20; i++) {
    const e = crypto.createECDH('prime256v1'); e.generateKeys(); const d = e.getPrivateKey('hex').padStart(64, '0'), P = e.getPublicKey();
    assert.deepEqual(Buffer.from(E.diem(E.so(E.byte(d)))), P.subarray(1));
    const key = crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: P.subarray(1, 33).toString('base64url'), y: P.subarray(33).toString('base64url') } });
    assert.ok(crypto.verify('sha256', Buffer.from('nội dung ' + i), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(f.kyES256_(d, 'nội dung ' + i))));
  }
});
test('đọc giá viết nhiều kiểu', () => {
  const { app } = moi();
  assert.deepEqual([85000, '85.000', '85,000đ', '85k', 'abc'].map(app.soTien_), [85000, 85000, 85000, 85000, 0]);
});
