/**
 * Naia POS – app bán hàng tạm cho Naia, chạy trên Google Apps Script, lưu vào Google Sheet.
 * Lần đầu: chọn hàm "caiDat" ở thanh trên rồi bấm Run.
 */
function caiDat() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone(TZ);
  Object.keys(TABS).forEach(function (k) { taoTab_(ss, TABS[k]); });

  const menu = ss.getSheetByName(TABS.menu.name);
  if (menu.getLastRow() < 2) {
    const rows = MENU_MAU.map(function (m, i) {
      return ['M' + ('00' + (i + 1)).slice(-3), m[0], m[1], m[2], true];
    });
    menu.getRange(2, 1, rows.length, 5).setValues(rows);
    menu.getRange(2, 5, rows.length, 1).insertCheckboxes();
  }

  const cd = ss.getSheetByName(TABS.settings.name);
  if (cd.getLastRow() < 2) {
    const pin = String(Math.floor(100000 + Math.random() * 900000));
    const rows = CAI_DAT_MAU.map(function (r) { return [r[0], r[0] === 'Mã PIN' ? pin : r[1], r[2]]; });
    cd.getRange(2, 1, rows.length, 3).setValues(rows);
  } else {
    // Bản cũ nâng lên: thêm những mục cài đặt mới, giữ nguyên mục đang có.
    const dangCo = docCaiDat_();
    CAI_DAT_MAU.forEach(function (r) { if (!(r[0] in dangCo)) cd.appendRow(r); });
  }

  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SECRET')) props.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  console.log('Cài đặt xong. Mã PIN để mở app: ' + docCaiDat_()['Mã PIN']);
}

const TZ = 'Asia/Ho_Chi_Minh';

const TABS = {
  menu: { name: 'Menu', head: ['Mã', 'Nhóm', 'Tên món', 'Giá', 'Đang bán'], text: [1] },
  settings: { name: 'Cài đặt', head: ['Mục', 'Giá trị', 'Giải thích'], text: [2] },
  orders: {
    name: 'Đơn hàng',
    head: ['Mã đơn', 'Ngày', 'Mở lúc', 'Thanh toán lúc', 'Ghi chú khách', 'Trạng thái', 'Tổng tiền', 'Hình thức',
      'Khách đưa', 'Lý do hủy', 'ID', 'Phiên bản', 'Dữ liệu món (đừng sửa)'],
    text: [1, 2, 3, 4, 5, 10, 11, 13]
  },
  lines: {
    name: 'Chi tiết món',
    head: ['Mã đơn', 'Ngày', 'Giờ', 'Ghi chú khách', 'Mã món', 'Nhóm', 'Tên món', 'Số lượng', 'Đơn giá', 'Thành tiền',
      'Ghi chú', 'Trạng thái', 'ID đơn'],
    text: [1, 2, 3, 4, 5, 7, 11, 13]
  },
  days: {
    name: 'Doanh thu ngày',
    head: ['Ngày', 'Số đơn', 'Tổng tiền', 'Tiền mặt', 'Chuyển khoản', 'Thẻ', 'Số đơn hủy', 'Tổng chi', 'Còn lại (thu trừ chi)'],
    text: [1]
  },
  spend: {
    name: 'Khoản chi',
    head: ['Ngày', 'Giờ nhập', 'Loại chi', 'Số tiền', 'Cách trả', 'Ghi chú', 'Trạng thái', 'Lý do hủy', 'ID'],
    text: [1, 2, 3, 6, 8, 9]
  },
  closes: {
    name: 'Chốt ngày',
    head: ['Ngày', 'Chốt lúc', 'Số đơn', 'Tổng thu', 'Thu tiền mặt', 'Thu chuyển khoản', 'Thu thẻ', 'Tổng chi', 'Chi tiền mặt',
      'Còn lại (thu trừ chi)', 'Tiền mặt đầu ngày', 'Tiền mặt phải có', 'Tiền mặt đếm được', 'Chênh lệch', 'Để lại cho ca sau', 'Cất đi', 'Đơn chưa thu', 'Ghi chú', 'ID', 'Đưa tiền cho'],
    text: [1, 2, 18, 19, 20]
  },
  kitchen: {
    name: 'Bếp',
    head: ['ID', 'Mã đơn', 'Ngày', 'Báo lúc', 'Ghi chú khách', 'Món', 'Trạng thái', 'Nhận lúc', 'Xong lúc', 'ID đơn', 'Dữ liệu món (đừng sửa)'],
    text: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
  },
  queue: { name: 'Hàng đợi in', head: ['ID', 'Lúc (ms)', 'Trạng thái', 'Nội dung'], text: [1, 4] }
};

const CAI_DAT_MAU = [
  ['Mã PIN', '', 'Nhập khi mở app lần đầu trên mỗi máy. Đổi PIN thì mọi máy phải nhập lại.'],
  ['Tên quán', 'Naia Cafe', 'In ở đầu bill'],
  ['Địa chỉ', '18/2 Lê Thánh Tông, An Mỹ, Hội An', 'In trên bill'],
  ['Điện thoại', '', 'In trên bill, để trống thì không in'],
  ['Lời cảm ơn', 'Thank you & see you again!', 'In cuối bill'],
  ['Ghi chú nhanh', 'Hot, Iced, Cow milk, Oat milk, Ít đường, Không đường, Ít đá, Mang đi', 'Nút bấm nhanh khi ghi chú món'],
  ['Loại chi', 'Nguyên liệu, Rau củ và trái cây, Đồ uống, Điện nước gas, Lương, Vật dụng, Sửa chữa, Khác', 'Các loại khoản chi, cách nhau bằng dấu phẩy'],
  ['Ngân hàng', '', 'Để hiện QR khi khách chuyển khoản. Ghi tên ngắn, ví dụ: Vietcombank, MB, BIDV, Techcombank'],
  ['Số tài khoản', '', 'Tài khoản nhận tiền chuyển khoản. Ghi xong hãy quét thử và chuyển một số tiền nhỏ'],
  ['Chủ tài khoản', '', 'Hiện dưới QR để khách đối chiếu trước khi chuyển'],
  ['Nhóm quầy bar làm', 'Coffee, Matcha, Tea, Juice, Other drinks', 'Món thuộc các nhóm này không gửi sang bếp. Tên nhóm giống cột Nhóm trong tab Menu, cách nhau bằng dấu phẩy'],
  ['Kênh báo bếp', '', 'Tên kênh trong app ntfy để máy bếp kêu cả khi không mở app. App tự điền khi bật ở máy bếp, xóa đi thì tắt. Ai biết tên này đều đọc được thông báo, đừng gửi cho người ngoài'],
  ['Khổ giấy', '80', 'Khổ giấy máy in bill, tính bằng mm: 80 hoặc 58']
];

const PT = ['Tiền mặt', 'Chuyển khoản', 'Thẻ'];
const PT_CHI = ['Tiền mặt', 'Chuyển khoản'];
const DA_CHI = 'Đã chi';
const MO = 'Đang mở', DA_TT = 'Đã thanh toán', DA_HUY = 'Đã hủy';
const MON_KHAC = 'KHAC';
const B_MOI = 'Mới', B_LAM = 'Đang làm', B_XONG = 'Xong';

// Lấy từ menu F&B tháng 10/2026 của Naia. Món có nhiều loại cùng giá được tách riêng để thống kê đúng.
const MENU_MAU = [
  ['Breakfast', 'Pancakes', 100000],
  ['Breakfast', 'Spinach Omelet', 125000],
  ['Breakfast', 'Cheese Omelet', 135000],
  ['Breakfast', 'Mushroom + Avocado Toast', 145000],
  ['Breakfast', 'Grilled Cheese Toastie', 160000],
  ['Breakfast', 'Salmon + Avocado Toast', 215000],
  ['Vegan', 'Vegan Tempeh Spring Rolls', 110000],
  ['Vegan', 'Vegan Caramelised Tempeh', 145000],
  ['Vegan', 'Bún Riêu Vegan Noodle Soup', 125000],
  ['Seafood', 'Grilled Tuna Salad', 215000],
  ['Seafood', 'Bún Cá Fish Noodle Soup', 170000],
  ['Seafood', 'Bún Chả Noodle Salad', 170000],
  ['Seafood', 'Shrimp in Garlic + Olive Oil', 215000],
  ['Bowls & Yogurt', 'Green Smoothie Bowl', 125000],
  ['Bowls & Yogurt', 'Coconut Smoothie Bowl', 125000],
  ['Bowls & Yogurt', 'Blueberry Smoothie Bowl', 125000],
  ['Bowls & Yogurt', 'Seasonal Fruits with Yogurt', 100000],
  ['Coffee', 'Vietnamese Milk Coffee', 75000],
  ['Coffee', 'Cappuccino', 75000],
  ['Coffee', 'Latte', 75000],
  ['Coffee', 'Flat White', 75000],
  ['Coffee', 'Coconut Coffee', 85000],
  ['Coffee', 'Espresso', 60000],
  ['Coffee', 'Americano', 60000],
  ['Matcha', 'Coconut Matcha', 85000],
  ['Matcha', 'Matcha Latte', 75000],
  ['Tea', 'Green Tea', 60000],
  ['Tea', 'Ginger Tea', 60000],
  ['Tea', 'Brown Rice Tea', 60000],
  ['Smoothie', 'Mixed Smoothie', 90000],
  ['Smoothie', 'Mixed Coconut Smoothie', 90000],
  ['Smoothie', 'Mango Smoothie', 80000],
  ['Juice', 'Green Glow (detox)', 75000],
  ['Juice', 'Heart Beat (detox)', 75000],
  ['Juice', 'Orange Sunrise (detox)', 75000],
  ['Juice', 'Pineapple Juice', 85000],
  ['Juice', 'Orange Juice', 85000],
  ['Juice', 'Passion Fruit Juice', 85000],
  ['Juice', 'Lime Juice', 85000],
  ['Other drinks', 'Kombucha Hibiscus', 75000],
  ['Other drinks', 'Kombucha Original', 75000],
  ['Other drinks', 'Kombucha Salted Lime', 75000],
  ['Other drinks', 'Fresh Coconut', 70000],
  ['Other drinks', 'Mineral Water', 40000],
  ['Other drinks', 'Sparkling Water', 40000],
  ['Cake', 'Banana Bread', 60000],
  ['Cake', 'Carrot Cake', 60000],
  ['Cake', 'Cinnamon Roll', 60000]
];

/* ---------- Cổng vào ---------- */

const BAN = '2026-12-27'; // đổi khi sửa tệp này, để hỏi từ ngoài biết máy chủ đang chạy bản nào

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Naia POS')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** App mở từ GitHub gọi vào đây, nội dung là JSON {token, action, p}. */
function doPost(e) {
  let b = {};
  try { b = JSON.parse(e.postData.contents) || {}; } catch (x) { /* nội dung hỏng thì api báo cần PIN */ }
  return ContentService.createTextOutput(JSON.stringify(api(b.token, String(b.action || ''), b.p)))
    .setMimeType(ContentService.MimeType.JSON);
}

/** Mọi thao tác từ app đi qua đây. Trả về {ok, data} hoặc {ok:false, code, msg}. */
function api(token, action, p) {
  try {
    p = p || {};
    if (action === 'ban') return { ok: true, data: BAN };
    if (action === 'login') return { ok: true, data: { token: dangNhap_(p.pin) } };
    if (!token || token !== maToken_()) throw loi_('PIN', 'Cần nhập mã PIN.');
    const doc = { boot: khoiDong_, order: xemDon_, report: baoCao_, period: baoCaoKy_, nextNo: soKeTiep_, bep: xemBep_, nhac: nhacBep_, thuNhac: thuNhac_, khoaDay: khoaDay_, thuDay: thuDay_ };
    const ghi = { save: luuDon_, kitchen: baoBep_, pay: thanhToan_, void: huyDon_, printBill: inBill_, poll: layLenhIn_,
      spend: ghiChi_, voidSpend: huyChi_, closeDay: chotNgay_, printClose: inChot_, bepLam: lamBep_, batNhac: batNhac_, dangKyMay: dangKyMay_ };
    if (doc[action]) return { ok: true, data: doc[action](p) };
    if (!ghi[action]) throw loi_('SAI', 'Thao tác không hợp lệ.');
    // Không có lệnh in nào chờ thì khỏi khóa, để máy in hỏi liên tục không làm chậm máy bán hàng.
    if (action === 'poll' && !coLenhIn_()) return { ok: true, data: { jobs: [] } };
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(15000)) throw loi_('BAN', 'Hệ thống đang bận, bấm lại sau vài giây.');
    try {
      const data = ghi[action](p);
      SpreadsheetApp.flush();
      return { ok: true, data: data };
    } finally {
      lock.releaseLock();
    }
  } catch (e) {
    if (!e.code) console.error(e.stack || e);
    return { ok: false, code: e.code || 'LOI', msg: e.code ? e.message : 'Lỗi hệ thống: ' + e.message };
  }
}

function dangNhap_(pin) {
  const cache = CacheService.getScriptCache();
  const sai = Number(cache.get('pin_sai') || 0);
  if (sai >= 10) throw loi_('KHOA', 'Nhập sai quá nhiều lần. Đợi 10 phút rồi thử lại.');
  const dung = String(docCaiDat_()['Mã PIN'] || '').trim();
  if (!dung) throw loi_('PIN', 'Chưa có mã PIN trong tab Cài đặt.');
  if (String(pin || '').trim() !== dung) {
    cache.put('pin_sai', String(sai + 1), 600);
    throw loi_('PIN', 'Mã PIN chưa đúng.');
  }
  cache.remove('pin_sai');
  return maToken_();
}

function maToken_() {
  const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  if (!secret) throw loi_('CAIDAT', 'App chưa cài đặt. Vào Apps Script, chạy hàm caiDat.');
  const pin = String(docCaiDat_()['Mã PIN'] || '').trim();
  return Utilities.base64Encode(Utilities.computeHmacSha256Signature('naia:' + pin, secret));
}

/* ---------- Đọc ---------- */

function khoiDong_() {
  const cd = docCaiDat_();
  const m = docMenu_();
  const don = docDon_();
  // Món gọi nhiều nhất 30 ngày qua, để hiện sẵn ở đầu menu.
  const tu = Utilities.formatDate(new Date(Date.now() - 30 * 86400000), TZ, 'yyyy-MM-dd'), dem = {};
  don.forEach(function (o) {
    if (o.status === DA_TT && o.day >= tu) o.items.forEach(function (i) { if (i.id !== MON_KHAC) dem[i.id] = (dem[i.id] || 0) + i.qty; });
  });
  const tach = function (s) {
    return String(s || '').split(',').map(function (x) { return x.trim(); }).filter(String);
  };
  return {
    menu: m.items.filter(function (i) { return i.on; }),
    menuErrors: m.errors,
    spendTypes: tach(cd['Loại chi'] || CAI_DAT_MAU.filter(function (r) { return r[0] === 'Loại chi'; })[0][1]),
    bar: nhomBar_(cd),
    quickNotes: tach(cd['Ghi chú nhanh']),
    shop: {
      name: cd['Tên quán'] || 'Naia', address: cd['Địa chỉ'] || '', phone: cd['Điện thoại'] || '',
      thanks: cd['Lời cảm ơn'] || '', paper: String(cd['Khổ giấy']).trim() === '58' ? 58 : 80
    },
    bank: taiKhoan_(cd),
    top: Object.keys(dem).sort(function (a, b) { return dem[b] - dem[a]; }).slice(0, 12),
    open: don.filter(function (o) { return o.status === MO; }),
    station: coMayIn_(),
    kitchen: coBep_(),
    notify: !!kenhBep_(cd) || mayNhan_().length > 0,
    tickets: coBep_() ? docBep_().filter(function (t) { return !t.doneAt || t.status === B_XONG && t.doneAt > truocPhut_(15); }) : [],
    today: homNay_()
  };
}

function xemDon_(p) {
  const o = timDon_(p.id);
  if (!o) throw loi_('KHONGCO', 'Không tìm thấy đơn này.');
  return o;
}

function baoCao_(p) {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(p.day || '') ? p.day : homNay_();
  const all = docDon_();
  const don = all.filter(function (o) { return o.day === day && o.status !== MO; });
  const paid = don.filter(function (o) { return o.status === DA_TT; });
  const byMethod = {};
  PT.forEach(function (m) { byMethod[m] = 0; });
  const mon = {};
  let total = 0;
  paid.forEach(function (o) {
    total += o.total;
    byMethod[o.method] = (byMethod[o.method] || 0) + o.total;
    o.items.forEach(function (i) {
      const x = mon[i.name] || (mon[i.name] = { name: i.name, qty: 0, total: 0 });
      x.qty += i.qty;
      x.total += i.qty * i.price;
    });
  });
  const chi = docChi_().filter(function (c) { return c.day === day; });
  const chiTheo = {};
  PT_CHI.forEach(function (m) { chiTheo[m] = 0; });
  let tongChi = 0;
  chi.forEach(function (c) {
    if (c.status === DA_HUY) return;
    tongChi += c.amount;
    chiTheo[c.method] = (chiTheo[c.method] || 0) + c.amount;
  });
  const huy = don.filter(function (o) { return o.status === DA_HUY; });
  const cacChot = docChot_();
  const chot = cacChot.filter(function (c) { return c.day === day; }).pop() || null;
  // Tiền đầu ngày là tiền để lại ở lần chốt gần nhất của những ngày trước.
  const truoc = cacChot.reduce(function (m, c) { return c.day < day && (!m || c.day >= m.day) ? c : m; }, null);
  const nguoiNhan = []; // những người nhận gần đây, để lần sau chỉ cần chạm chọn
  cacChot.slice().reverse().forEach(function (c) {
    if (c.receiver && nguoiNhan.indexOf(c.receiver) < 0 && nguoiNhan.length < 6) nguoiNhan.push(c.receiver);
  });
  const quenChot = {};
  if (truoc) {
    all.forEach(function (o) { if (o.status === DA_TT && o.day > truoc.day && o.day < day) quenChot[o.day] = 1; });
    docChi_().forEach(function (c) { if (c.status !== DA_HUY && c.day > truoc.day && c.day < day) quenChot[c.day] = 1; });
  }
  return {
    close: chot, receivers: nguoiNhan,
    prevClose: truoc && { day: truoc.day, left: truoc.left }, unclosed: Object.keys(quenChot).sort(),
    // Có bán thêm, hủy đơn hoặc sửa khoản chi sau lúc chốt thì phiếu cũ không còn đúng.
    closeStale: !!chot && (chot.total !== total || chot.count !== paid.length || chot.cash !== byMethod[PT[0]] ||
      chot.spendTotal !== tongChi || chot.spendCash !== chiTheo[PT_CHI[0]]),
    voidCount: huy.length, voidTotal: huy.reduce(function (s, o) { return s + o.total; }, 0),
    spend: chi.reverse(), spendTotal: tongChi, spendByMethod: chiTheo, net: total - tongChi, today: homNay_(),
    day: day, total: total, count: paid.length, byMethod: byMethod,
    items: Object.keys(mon).map(function (k) { return mon[k]; }).sort(function (a, b) { return b.qty - a.qty; }),
    orders: don.reverse(),
    openCount: all.filter(function (o) { return o.status === MO; }).length
  };
}

/* ---------- Báo cáo tuần và tháng ---------- */

function congNgay_(day, n) {
  const p = day.split('-').map(Number);
  return new Date(Date.UTC(p[0], p[1] - 1, p[2] + n)).toISOString().slice(0, 10);
}

/** Ngày đầu và ngày cuối của tuần (thứ Hai đến Chủ nhật) hoặc tháng có chứa ngày đã cho. */
function khoangKy_(kind, day) {
  if (kind === 'month') {
    const dau = day.slice(0, 8) + '01';
    return { from: dau, to: congNgay_(congNgay_(dau, 31).slice(0, 8) + '01', -1) };
  }
  const p = day.split('-').map(Number);
  const dau = congNgay_(day, -((new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay() + 6) % 7));
  return { from: dau, to: congNgay_(dau, 6) };
}

function baoCaoKy_(p) {
  const nay = homNay_(), kind = p.kind === 'month' ? 'month' : 'week';
  let day = /^\d{4}-\d{2}-\d{2}$/.test(p.day || '') ? p.day : nay;
  if (day > nay) day = nay;
  const ky = khoangKy_(kind, day), truoc = khoangKy_(kind, congNgay_(ky.from, -1));
  // Kỳ chưa hết thì chỉ so với cùng số ngày của kỳ trước, nếu không kỳ này luôn trông như bị giảm.
  const dangChay = ky.to > nay;
  if (dangChay) {
    let het = truoc.from;
    for (let d = ky.from; d < nay && het < truoc.to; d = congNgay_(d, 1)) het = congNgay_(het, 1);
    truoc.to = het;
  }
  const don = docDon_(), chi = docChi_().filter(function (c) { return c.status !== DA_HUY; });
  const cong = function (k) {
    const trong = function (x) { return x.day >= k.from && x.day <= k.to; };
    const paid = don.filter(function (o) { return o.status === DA_TT && trong(o); }), tien = chi.filter(trong);
    const total = paid.reduce(function (s, o) { return s + o.total; }, 0);
    const spendTotal = tien.reduce(function (s, c) { return s + c.amount; }, 0);
    return { paid: paid, spend: tien, sum: { from: k.from, to: k.to, count: paid.length, total: total, spendTotal: spendTotal, net: total - spendTotal } };
  };
  const a = cong(ky), ngay = {}, byMethod = {}, chiTheo = {}, mon = {}, loai = {}, nhan = {};
  PT.forEach(function (m) { byMethod[m] = 0; });
  PT_CHI.forEach(function (m) { chiTheo[m] = 0; });
  for (let d = ky.from; d <= ky.to && d <= nay; d = congNgay_(d, 1)) ngay[d] = { day: d, count: 0, total: 0, spend: 0, close: null };
  a.paid.forEach(function (o) {
    ngay[o.day].count++;
    ngay[o.day].total += o.total;
    byMethod[o.method] = (byMethod[o.method] || 0) + o.total;
    o.items.forEach(function (i) {
      const x = mon[i.name] || (mon[i.name] = { name: i.name, qty: 0, total: 0 });
      x.qty += i.qty;
      x.total += i.qty * i.price;
    });
  });
  a.spend.forEach(function (c) {
    ngay[c.day].spend += c.amount;
    chiTheo[c.method] = (chiTheo[c.method] || 0) + c.amount;
    const x = loai[c.type] || (loai[c.type] = { name: c.type, count: 0, total: 0 });
    x.count++;
    x.total += c.amount;
  });
  // Một ngày có thể chốt lại nhiều lần, chỉ lần cuối được tính.
  docChot_().forEach(function (c) { if (ngay[c.day]) ngay[c.day].close = { diff: c.diff, out: c.out, receiver: c.receiver }; });
  const days = Object.keys(ngay).sort().map(function (k) { return ngay[k]; });
  days.forEach(function (d) {
    if (!d.close || !(d.close.out > 0)) return;
    const ten = d.close.receiver || 'Chưa ghi tên', x = nhan[ten] || (nhan[ten] = { name: ten, count: 0, total: 0 });
    x.count++;
    x.total += d.close.out;
  });
  const xep = function (o, k) { return Object.keys(o).map(function (n) { return o[n]; }).sort(function (x, y) { return y[k] - x[k] || y.total - x.total; }); };
  const huy = don.filter(function (o) { return o.status === DA_HUY && o.day >= ky.from && o.day <= ky.to; });
  return Object.assign({}, a.sum, {
    kind: kind, today: nay, running: dangChay, prev: cong(truoc).sum, byMethod: byMethod, spendByMethod: chiTheo,
    items: xep(mon, 'qty'), spendTypes: xep(loai, 'total'), receivers: xep(nhan, 'total'), days: days,
    voidCount: huy.length, voidTotal: huy.reduce(function (s, o) { return s + o.total; }, 0)
  });
}

/* ---------- Ghi ---------- */

function luuDon_(p) {
  const o = apDung_(p);
  ghiDon_(o);
  guiBep_(o, []);
  return o;
}

/** Lưu đơn rồi in phiếu bếp, chỉ gồm món chưa báo bếp. */
function baoBep_(p) {
  const o = apDung_(p);
  const moi = monMoi_(o);
  if (!moi.length) throw loi_('TRONG', 'Đơn này không có món nào cần báo bếp.');
  ghiDon_(o);
  guiBep_(o, moi);
  const job = { type: 'kitchen', no: o.no, label: o.label, time: bayGio_(), items: moi };
  const bep = coBep_();
  // Màn hình bếp đang mở thì không cần phiếu giấy nữa.
  return { order: o, job: job, kitchen: bep, queued: bep !== 'on' && guiIn_(job, p.local) };
}

function thanhToan_(p) {
  const cu = timDon_(p.id);
  if (cu && cu.status === DA_TT) {
    ghiChiTiet_(cu); // lần trước có thể đứt mạng giữa chừng
    return { order: cu, already: true };
  }
  if (PT.indexOf(p.method) < 0) throw loi_('SAI', 'Chưa chọn hình thức thanh toán.');
  const o = apDung_(p);
  if (Number(p.total) !== o.total) {
    throw loi_('GIA', 'Giá trong menu vừa thay đổi. Tổng đúng là ' + o.total.toLocaleString('vi-VN') + 'đ, hãy kiểm tra lại đơn.');
  }
  const dua = p.method === PT[0] && p.received ? soTien_(p.received) : 0;
  if (dua && dua < o.total) throw loi_('SAI', 'Tiền khách đưa ít hơn tổng tiền.');
  o.status = DA_TT;
  o.method = p.method;
  o.received = dua;
  o.paidAt = bayGio_();
  o.day = o.paidAt.slice(0, 10);
  const moi = monMoi_(o); // khách trả ngay thì thường chưa bấm Báo bếp
  ghiDon_(o);
  guiBep_(o, moi);
  ghiChiTiet_(o);
  capNhatDoanhThu_();
  return { order: o, already: false, sent: moi.length, kitchen: coBep_() };
}

function huyDon_(p) {
  const o = timDon_(p.id);
  if (!o) throw loi_('KHONGCO', 'Không tìm thấy đơn này.');
  if (o.status === DA_HUY) return o;
  if (Number(p.ver) !== o.ver) throw loi_('CU', 'Đơn này vừa được sửa trên máy khác.');
  const lyDo = chu_(p.reason, 200);
  if (!lyDo) throw loi_('SAI', 'Hãy ghi lý do hủy.');
  const daTra = o.status === DA_TT;
  o.status = DA_HUY;
  o.reason = lyDo;
  o.ver++;
  if (!daTra) o.day = homNay_();
  ghiDon_(o);
  docBep_().forEach(function (t) { if (t.orderId === o.id && !t.doneAt) ghiBep_(t.row, DA_HUY, '', ''); });
  if (daTra) {
    const sh = tab_(TABS.lines);
    docBang_(TABS.lines).forEach(function (r, i) {
      if (r[12] === o.id) sh.getRange(i + 2, 12).setValue(DA_HUY);
    });
  }
  capNhatDoanhThu_();
  return o;
}

/* ---------- Màn hình bếp ---------- */

/** Các nhóm món do quầy bar làm, viết thường. Nhóm không có tên ở đây đều gửi bếp, để món mới không bị sót. */
function nhomBar_(cd) {
  const k = 'Nhóm quầy bar làm';
  return String(k in cd ? cd[k] : CAI_DAT_MAU.filter(function (r) { return r[0] === k; })[0][1])
    .split(',').map(function (x) { return x.trim().toLowerCase(); }).filter(String);
}

/** Lấy các món bếp làm mà chưa báo, và đánh dấu là đã báo. */
function monMoi_(o) {
  const moi = [], bar = nhomBar_(docCaiDat_());
  o.items.forEach(function (i) {
    if (i.qty > i.sent && bar.indexOf(String(i.group).trim().toLowerCase()) < 0) {
      moi.push({ name: i.name, qty: i.qty - i.sent, note: i.note });
      i.sent = i.qty;
    }
  });
  return moi;
}

/** Thêm một phiếu cho màn hình bếp: món mới, kèm món bị bớt hoặc đổi ghi chú sau khi đã báo. */
function guiBep_(o, moi) {
  const mon = o.doi.concat(moi);
  delete o.doi;
  if (!mon.length) return;
  taoTab_(SpreadsheetApp.getActiveSpreadsheet(), TABS.kitchen); // app nâng từ bản cũ chưa có tab này
  const chu = mon.map(function (i) {
    return (i.kind === 'bo' ? 'BỎ ' : i.kind === 'ghichu' ? 'ĐỔI GHI CHÚ ' : '') + i.qty + ' ' + i.name + (i.note ? ' (' + i.note + ')' : '');
  }).join(', ');
  tab_(TABS.kitchen).appendRow([Utilities.getUuid(), o.no, homNay_(), bayGio_(), o.label, chu, B_MOI, '', '', o.id, JSON.stringify(mon)].map(oAnToan_));
}

/** Phiếu bếp của hôm nay. Chỉ đọc 200 dòng cuối để tab dài ra vẫn nhanh. */
function docBep_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TABS.kitchen.name);
  if (!sh || sh.getLastRow() < 2) return [];
  const dau = Math.max(2, sh.getLastRow() - 199), nay = homNay_();
  return sh.getRange(dau, 1, sh.getLastRow() - dau + 1, TABS.kitchen.head.length).getValues().map(function (r, i) {
    let items = [];
    try { items = JSON.parse(r[10]); } catch (e) { items = [{ name: String(r[5]), qty: 1, note: '' }]; /* dòng bị sửa tay */ }
    return {
      id: String(r[0]), no: String(r[1]), day: String(r[2]), at: String(r[3]), label: String(r[4]), status: String(r[6]),
      seenAt: String(r[7]), doneAt: String(r[8]), orderId: String(r[9]), items: items, row: dau + i
    };
  }).filter(function (t) { return t.id && t.day === nay; });
}

function ghiBep_(row, status, seenAt, doneAt) {
  tab_(TABS.kitchen).getRange(row, 7, 1, 3).setValues([[status, seenAt, doneAt]]);
}

/** Màn hình bếp hỏi mỗi 10 giây. Lần hỏi này cũng cho máy quầy biết màn hình bếp đang mở. */
function xemBep_(p) {
  if (p.tat) { CacheService.getScriptCache().remove('may_bep'); return {}; } // app ở bếp vừa bị đóng hoặc tắt màn hình
  if (!p.nen) CacheService.getScriptCache().put('may_bep', '1', 45); // nen: hỏi từ thông báo, app không mở
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('CO_BEP')) props.setProperty('CO_BEP', '1');
  const all = docBep_();
  return {
    now: bayGio_(), thu: !!p.nen && !!CacheService.getScriptCache().get('thu_day'), tickets: all.filter(function (t) { return !t.doneAt; }),
    done: all.filter(function (t) { return t.doneAt && t.status === B_XONG; }).sort(function (a, b) { return a.doneAt < b.doneAt ? 1 : -1; }).slice(0, 12)
  };
}

/** 'on': màn hình bếp đang mở. 'off': quán có dùng nhưng đang tắt hoặc mất mạng. '': chưa dùng màn hình bếp. */
function coBep_() {
  if (CacheService.getScriptCache().get('may_bep')) return 'on';
  return PropertiesService.getScriptProperties().getProperty('CO_BEP') ? 'off' : '';
}

function lamBep_(p) {
  if (p.to === 'nhan') { // bếp bấm Nhận đơn, trên màn hình hoặc ngay trong thông báo
    const ids = [].concat(p.ids || []), luc = bayGio_();
    docBep_().forEach(function (t) { if (t.status === B_MOI && ids.indexOf(t.id) >= 0) ghiBep_(t.row, B_LAM, luc, ''); });
    return {};
  }
  const t = docBep_().filter(function (x) { return x.id === p.id; })[0];
  if (!t) throw loi_('KHONGCO', 'Không tìm thấy phiếu bếp này.');
  const nay = bayGio_();
  // Đơn bị hủy thì giữ trạng thái hủy, chỉ ghi là bếp đã biết.
  if (p.to === 'xong') { if (!t.doneAt) ghiBep_(t.row, t.status === DA_HUY ? DA_HUY : B_XONG, t.seenAt || nay, nay); }
  else if (p.to === 'lai') { if (t.status === B_XONG) ghiBep_(t.row, B_LAM, t.seenAt, ''); }
  else throw loi_('SAI', 'Thao tác không hợp lệ.');
  return {};
}

/* Báo bếp khi app không mở: gửi qua ntfy (ntfy.sh), app ntfy trên máy bếp nhận và kêu tới khi có người tắt. */

function kenhBep_(cd) {
  const k = String(cd['Kênh báo bếp'] || '').trim();
  return /^[A-Za-z0-9_-]{8,64}$/.test(k) ? k : '';
}

/** Trả về câu báo lỗi, hoặc '' nếu đã gửi được. */
function guiNtfy_(kenh, title, message) {
  try {
    const r = UrlFetchApp.fetch('https://ntfy.sh/', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      payload: JSON.stringify({ topic: kenh, title: title, message: message, priority: 5, click: 'https://thangminhnghiem.github.io/naia-pos/' })
    }), ma = r.getResponseCode();
    if (ma < 300) return '';
    console.error('ntfy ' + ma + ': ' + String(r.getContentText()).slice(0, 200));
    return ma === 429 ? 'ntfy đang giới hạn lượt gửi (lỗi 429).' : 'ntfy báo lỗi ' + ma + '.';
  } catch (e) {
    console.error('ntfy: ' + e);
    return loiMang_(e, 'Không gọi được ntfy.');
  }
}

/** Máy quầy gọi sau mỗi order, và gọi lại khi còn order bếp chưa xem. Màn hình bếp đang mở thì thôi, vì nó tự kêu.
    Không giữ khóa để không làm chậm bán hàng. */
function nhacBep_() {
  const kenh = kenhBep_(docCaiDat_()), may = mayNhan_();
  if (!kenh && !may.length) return { sent: 0 };
  const cache = CacheService.getScriptCache(), tu = truocPhut_(120);
  const khoa = function (t) { return 'nhac_' + t.id + (t.status === DA_HUY ? '_huy' : ''); };
  const cho = docBep_().filter(function (t) { return !t.doneAt && t.at > tu && (t.status === B_MOI || t.status === DA_HUY); });
  if (!cho.length) return { sent: 0 };
  const moi = cho.filter(function (t) { return !cache.get(khoa(t)); });
  // Chrome chỉ kêu ngắn nên gửi lại tới khi bếp xem, nhiều nhất khoảng 5 phút. Đơn hủy thì 3 lần là đủ.
  const lap = !may.length ? [] : cho.filter(function (t) { return Number(cache.get(khoa(t) + '_day') || 0) < (t.status === DA_HUY ? 3 : 20); });
  if (!lap.length && (!kenh || !moi.length)) return { sent: 0 };
  if (coBep_() === 'on') return { sent: 0, wait: true }; // app bếp vừa tắt đột ngột thì lần hỏi sau mới biết

  const loi = [];
  if (lap.length) {
    if (cache.get('vua_day')) return { sent: 0, wait: true }; // hai máy bán hàng cùng hỏi thì chỉ gửi một lần
    cache.put('vua_day', '1', 10);
    const l = dayMay_(may);
    if (l) { loi.push(l); cache.remove('vua_day'); }
    else lap.forEach(function (t) { const k = khoa(t) + '_day'; cache.put(k, String(Number(cache.get(k) || 0) + 1), 21600); });
  }
  if (kenh && moi.length) {
    moi.forEach(function (t) { cache.put(khoa(t), '1', 21600); });
    const l = guiNtfy_(kenh, tieuDeBep_(moi), noiDungBep_(moi));
    if (l) { loi.push(l); moi.forEach(function (t) { cache.remove(khoa(t)); }); }
  }
  const duong = (lap.length ? 1 : 0) + (kenh && moi.length ? 1 : 0);
  // Chỉ báo lỗi khi không đường nào tới được bếp.
  return { sent: loi.length < duong ? cho.length : 0, error: loi.length < duong ? '' : loi.join(' '), wait: lap.length > 0 };
}

function tieuDeBep_(ds) {
  if (ds.length > 1) return ds.length + ' thông báo cho bếp';
  return (ds[0].status === DA_HUY ? 'HỦY ' : 'Order mới: ') + 'Đơn ' + ds[0].no.slice(-3);
}

function noiDungBep_(ds) {
  return ds.map(function (t) {
    return (ds.length > 1 ? 'Đơn ' + t.no.slice(-3) + ': ' : '') + (t.status === DA_HUY ? 'đã hủy, không làm nữa' : t.items.map(function (i) {
      return (i.kind === 'bo' ? 'BỎ ' : i.kind === 'ghichu' ? 'ĐỔI ' : '') + i.qty + ' ' + i.name + (i.note ? ' (' + i.note + ')' : '');
    }).join(', '));
  }).join('\n').slice(0, 1500);
}

/* ---------- Thông báo của Chrome (Web Push) ----------
   Gửi thẳng tới dịch vụ thông báo của trình duyệt, không cần tạo project Firebase. Chuẩn VAPID (RFC 8292) đòi mỗi lần gửi
   có chữ ký ES256; Apps Script không có sẵn nên tính ở đây. Khóa riêng tự tạo, chỉ nằm trong Script Properties. */

function mayNhan_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('MAY_NHAN') || '[]'); } catch (e) { return []; }
}
function luuMay_(ds) { PropertiesService.getScriptProperties().setProperty('MAY_NHAN', JSON.stringify(ds)); }

/** Máy bếp đăng ký hoặc hủy nhận thông báo. Chỉ nhận địa chỉ của các dịch vụ thông báo đã biết. */
function dangKyMay_(p) {
  const url = String(p.endpoint || '');
  if (!/^https:\/\/(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)\/[^\s]{10,900}$/.test(url)) throw loi_('SAI', 'Trình duyệt này không nhận được thông báo.');
  const ds = mayNhan_().filter(function (u) { return u !== url; });
  if (!p.bo) ds.push(url);
  luuMay_(ds.slice(-3));
  return {};
}

function khoaDay_() { return { key: khoaVapid_().pub }; }

function thuDay_() {
  const may = mayNhan_();
  if (!may.length) throw loi_('SAI', 'Máy bếp chưa bật thông báo.');
  CacheService.getScriptCache().put('thu_day', '1', 60); // để máy bếp biết đây là lần thử
  return { error: dayMay_(may) };
}

/** Đánh thức các máy đã đăng ký. Không gửi kèm tên món; máy bếp tự hỏi lại máy chủ. Trả về '' nếu ít nhất một máy nhận. */
function dayMay_(may) {
  let duoc = 0, loi = '';
  const hong = [];
  may.forEach(function (url) {
    try {
      const r = UrlFetchApp.fetch(url, {
        method: 'post', muteHttpExceptions: true,
        headers: { Authorization: chuKyDay_(url.split('/').slice(0, 3).join('/')), TTL: '300', Urgency: 'high', Topic: 'bep' }
      }), ma = r.getResponseCode();
      if (ma < 300) { duoc++; return; }
      if (ma === 404 || ma === 410) { hong.push(url); loi = 'Máy bếp đã tắt thông báo, cần bật lại.'; return; }
      console.error('Web Push ' + ma + ': ' + String(r.getContentText()).slice(0, 200));
      loi = 'Dịch vụ thông báo báo lỗi ' + ma + '.';
    } catch (e) {
      console.error('Web Push: ' + e);
      loi = loiMang_(e, 'Không gọi được dịch vụ thông báo.');
    }
  });
  if (hong.length) luuMay_(mayNhan_().filter(function (u) { return hong.indexOf(u) < 0; }));
  return duoc ? '' : loi;
}

function loiMang_(e, khac) {
  return /permission|authoriz|quyền/i.test(String(e)) ? 'Google chưa cho phép gửi ra ngoài. Vào Apps Script, chạy lại hàm caiDat và bấm cho phép.' : khac;
}

function khoaVapid_() {
  const props = PropertiesService.getScriptProperties(), cu = props.getProperty('VAPID');
  if (cu) return JSON.parse(cu);
  const lock = LockService.getScriptLock(); // hai máy cùng bật thì vẫn chỉ có một khóa
  lock.waitLock(10000);
  try {
    const co = props.getProperty('VAPID');
    if (co) return JSON.parse(co);
    const E = duongCong_(), d = E.so(bam_(Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid())) % (E.n - E.mot) + E.mot;
    const k = { priv: E.hex(d), pub: b64_([4].concat(E.diem(d))) };
    props.setProperty('VAPID', JSON.stringify(k));
    return k;
  } finally { lock.releaseLock(); }
}

function chuKyDay_(goc) {
  const cache = CacheService.getScriptCache(), nho = 'vapid_' + goc, co = cache.get(nho);
  if (co) return co;
  const k = khoaVapid_(), chu = function (o) { return b64_(Utilities.newBlob(JSON.stringify(o)).getBytes()); };
  const than = chu({ typ: 'JWT', alg: 'ES256' }) + '.' + chu({ aud: goc, exp: Math.floor(Date.now() / 1000) + 43200, sub: 'https://thangminhnghiem.github.io/naia-pos/' });
  const ra = 'vapid t=' + than + '.' + b64_(kyES256_(k.priv, than)) + ', k=' + k.pub;
  cache.put(nho, ra, 21600);
  return ra;
}

function bam_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s).map(function (b) { return b & 255; }); }
function b64_(bytes) { return Utilities.base64EncodeWebSafe(bytes.map(function (b) { return b > 127 ? b - 256 : b; })).replace(/=+$/, ''); }

function kyES256_(priv, chu) {
  const E = duongCong_(), d = E.so(E.byte(priv)), z = E.so(bam_(chu));
  for (let lan = 0; ; lan++) {
    // Số ngẫu nhiên rút từ khóa riêng và nội dung (kiểu RFC 6979), nên không bao giờ dùng lại cho nội dung khác.
    const k = E.so(bam_(priv + '|' + E.hex(z) + '|' + lan)) % E.n;
    if (k === E.khong) continue;
    const r = E.so(E.diem(k).slice(0, 32)) % E.n, s = E.nghich(k, E.n) * (z + r * d) % E.n;
    if (r !== E.khong && s !== E.khong) return E.byte(E.hex(r)).concat(E.byte(E.hex(s)));
  }
}

/** Đường cong P-256, tính bằng BigInt. */
function duongCong_() {
  const B = function (h) { return BigInt('0x' + h); }, O = BigInt(0), M = BigInt(1), HAI = BigInt(2), BA = BigInt(3), BON = BigInt(4), TAM = BigInt(8);
  const p = B('ffffffff00000001000000000000000000000000ffffffffffffffffffffffff'), n = B('ffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551');
  const gx = B('6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), gy = B('4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5');
  const du = function (a, m) { const x = a % m; return x < O ? x + m : x; };
  const nghich = function (a, m) { let x = du(a, m), y = m, u = M, v = O; while (x > M) { const q = y / x; const t = y - q * x; y = x; x = t; const w = v - q * u; v = u; u = w; } return du(u, m); };
  const hex = function (x) { return ('0'.repeat(64) + x.toString(16)).slice(-64); };
  const byte = function (h) { return h.match(/../g).map(function (x) { return parseInt(x, 16); }); };
  const doi = function (P) { // nhân đôi, tọa độ Jacobi
    const X = P[0], Y = P[1], Z = P[2], yy = Y * Y % p, S = BON * X * yy % p, zz = Z * Z % p, T = BA * (X - zz) * (X + zz) % p, x = du(T * T - HAI * S, p);
    return [x, du(T * (S - x) - TAM * yy * yy, p), du(HAI * Y * Z, p)];
  };
  const cong = function (P, Q) {
    if (P[2] === O) return Q;
    const z1 = P[2] * P[2] % p, z2 = Q[2] * Q[2] % p, u1 = P[0] * z2 % p, u2 = Q[0] * z1 % p, s1 = P[1] * z2 * Q[2] % p, s2 = Q[1] * z1 * P[2] % p;
    if (u1 === u2) return s1 === s2 ? doi(P) : [M, M, O];
    const h = du(u2 - u1, p), r = du(s2 - s1, p), hh = h * h % p, hhh = hh * h % p, v = u1 * hh % p, x = du(r * r - hhh - HAI * v, p);
    return [x, du(r * (v - x) - s1 * hhh, p), h * P[2] * Q[2] % p];
  };
  return {
    n: n, mot: M, khong: O, nghich: nghich, hex: hex, byte: byte,
    so: function (b) { return B(b.map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('')); },
    /** k lần điểm gốc, trả về 64 byte x rồi y. */
    diem: function (k) {
      let R = [M, M, O];
      const bit = k.toString(2);
      for (let i = 0; i < bit.length; i++) { R = R[2] === O ? R : doi(R); if (bit[i] === '1') R = cong(R, [gx, gy, M]); }
      const z = nghich(R[2], p), z2 = z * z % p;
      return byte(hex(du(R[0] * z2, p)) + hex(du(R[1] * z2 * z, p)));
    }
  };
}

/** Bật từ máy bếp: tạo tên kênh khó đoán rồi ghi vào tab Cài đặt. */
function batNhac_() {
  const cu = kenhBep_(docCaiDat_());
  if (cu) return { topic: cu };
  const kenh = 'naia-bep-' + (Utilities.getUuid() + Utilities.getUuid()).replace(/[^A-Za-z0-9]/g, '').slice(0, 20), sh = tab_(TABS.settings);
  let dong = 0;
  docBang_(TABS.settings).forEach(function (r, i) { if (String(r[0]).trim() === 'Kênh báo bếp') dong = i + 2; });
  if (dong) sh.getRange(dong, 2).setValue(kenh);
  else sh.appendRow(['Kênh báo bếp', kenh, 'Tên kênh trong app ntfy, đừng gửi cho người ngoài. Xóa đi thì tắt']);
  return { topic: kenh };
}

function thuNhac_() {
  const kenh = kenhBep_(docCaiDat_());
  if (!kenh) throw loi_('SAI', 'Chưa bật báo bếp qua ntfy.');
  return { error: guiNtfy_(kenh, 'Thử chuông bếp', 'Thông báo từ Naia POS đã tới máy này. Chạm hoặc gạt đi để tắt chuông.') };
}

function truocPhut_(n) { return Utilities.formatDate(new Date(Date.now() - n * 60000), TZ, 'yyyy-MM-dd HH:mm:ss'); }

/* ---------- Khoản chi ---------- */

function ghiChi_(p) {
  if (!/^[A-Za-z0-9-]{8,64}$/.test(p.id || '')) throw loi_('SAI', 'Mã khoản chi không hợp lệ.');
  const cu = docChi_().filter(function (c) { return c.id === p.id; })[0];
  if (cu) return cu; // bấm lại sau khi rớt mạng thì không ghi hai lần
  const c = {
    id: p.id, day: p.day || homNay_(), time: bayGio_().slice(11, 16), type: chu_(p.type, 60), amount: soTien_(p.amount),
    method: p.method, note: chu_(p.note, 200), status: DA_CHI, reason: ''
  };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.day) || c.day > homNay_()) throw loi_('SAI', 'Ngày chi không được sau hôm nay.');
  if (!(c.amount > 0)) throw loi_('SAI', 'Hãy nhập số tiền chi.');
  if (!c.type) throw loi_('SAI', 'Hãy chọn loại chi.');
  if (PT_CHI.indexOf(c.method) < 0) throw loi_('SAI', 'Hãy chọn cách trả.');
  taoTab_(SpreadsheetApp.getActiveSpreadsheet(), TABS.spend); // app nâng từ bản cũ chưa có tab này
  const sh = tab_(TABS.spend);
  const dong = sh.getLastRow() + 1;
  if (dong > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 200);
  sh.getRange(dong, 1, 1, 9).setValues([[c.day, c.time, c.type, c.amount, c.method, c.note, c.status, '', c.id].map(oAnToan_)]);
  capNhatDoanhThu_();
  return c;
}

function huyChi_(p) {
  const c = docChi_().filter(function (x) { return x.id === p.id; })[0];
  if (!c) throw loi_('KHONGCO', 'Không tìm thấy khoản chi này.');
  if (c.status === DA_HUY) return c;
  c.reason = chu_(p.reason, 200);
  if (!c.reason) throw loi_('SAI', 'Hãy ghi lý do hủy.');
  c.status = DA_HUY;
  tab_(TABS.spend).getRange(c.row, 7, 1, 2).setValues([[c.status, c.reason].map(oAnToan_)]);
  capNhatDoanhThu_();
  return c;
}

function docChi_() {
  if (!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TABS.spend.name)) return [];
  return docBang_(TABS.spend).map(function (r, i) {
    return {
      day: String(r[0]), time: String(r[1]), type: String(r[2]), amount: Number(r[3]) || 0, method: r[4],
      note: String(r[5]), status: r[6], reason: String(r[7]), id: String(r[8]), row: i + 2
    };
  }).filter(function (c) { return c.id; });
}

/* ---------- Chốt ngày ---------- */

/** Ghi một dòng chốt ngày. Chốt lại thì thêm dòng mới, dòng cũ giữ nguyên; dòng cuối của ngày là dòng đang dùng. */
function chotNgay_(p) {
  if (!/^[A-Za-z0-9-]{8,64}$/.test(p.id || '')) throw loi_('SAI', 'Mã chốt ngày không hợp lệ.');
  const cu = docChot_().filter(function (c) { return c.id === p.id; })[0];
  if (cu) return cu;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.day || '') || p.day > homNay_()) throw loi_('SAI', 'Ngày chốt không được sau hôm nay.');
  const r = baoCao_({ day: p.day });
  if (Number(p.total) !== r.total || Number(p.spendTotal) !== r.spendTotal) {
    throw loi_('DOI', 'Vừa có đơn hoặc khoản chi mới. Số liệu đã được cập nhật, hãy xem lại rồi chốt.');
  }
  const trong = function (v) { return v === '' || v == null; };
  const dau = trong(p.float) ? 0 : soTien_(p.float);
  const phaiCo = dau + r.byMethod[PT[0]] - r.spendByMethod[PT_CHI[0]];
  const dem = trong(p.counted) ? null : soTien_(p.counted);
  const conLai = dem === null ? phaiCo : dem;
  const deLai = trong(p.left) ? Math.max(0, conLai) : soTien_(p.left);
  const cat = Math.max(0, conLai) - deLai, nguoi = cat > 0 ? chu_(p.receiver, 60) : '';
  if (deLai > Math.max(0, conLai)) throw loi_('SAI', 'Tiền để lại nhiều hơn số tiền mặt đang có trong két.');
  if (cat > 0 && !nguoi) throw loi_('SAI', 'Hãy ghi tiền cất đi đưa cho ai.');
  taoTab_(SpreadsheetApp.getActiveSpreadsheet(), TABS.closes); // app nâng từ bản cũ chưa có tab này
  tab_(TABS.closes).getRange(1, 1, 1, TABS.closes.head.length).setValues([TABS.closes.head]).setFontWeight('bold').setBackground('#ececef'); // bản cũ thiếu cột mới
  tab_(TABS.closes).appendRow([p.day, bayGio_(), r.count, r.total, r.byMethod[PT[0]], r.byMethod[PT[1]], r.byMethod[PT[2]], r.spendTotal,
    r.spendByMethod[PT_CHI[0]], r.net, dau, phaiCo, dem === null ? '' : dem, dem === null ? '' : dem - phaiCo, deLai, cat, r.openCount,
    chu_(p.note, 200), p.id, nguoi].map(oAnToan_));
  return docChot_().pop();
}

function docChot_() {
  if (!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TABS.closes.name)) return [];
  return docBang_(TABS.closes).map(function (r) {
    return {
      day: String(r[0]), at: String(r[1]), count: Number(r[2]) || 0, total: Number(r[3]) || 0, cash: Number(r[4]) || 0,
      spendTotal: Number(r[7]) || 0, spendCash: Number(r[8]) || 0, float: Number(r[10]) || 0, due: Number(r[11]) || 0,
      counted: r[12] === '' ? null : Number(r[12]), diff: r[13] === '' ? null : Number(r[13]), left: Number(r[14]) || 0, out: Number(r[15]) || 0,
      openCount: Number(r[16]) || 0, note: String(r[17]), id: String(r[18]), receiver: String(r[19])
    };
  }).filter(function (c) { return c.id; });
}

function inChot_(p) {
  const r = baoCao_(p);
  if (!r.close) throw loi_('KHONGCO', 'Ngày này chưa chốt.');
  if (r.closeStale) throw loi_('SAI', 'Số liệu đã thay đổi sau khi chốt. Hãy chốt lại rồi in.');
  const loai = {};
  r.spend.forEach(function (c) { if (c.status !== DA_HUY) loai[c.type] = (loai[c.type] || 0) + c.amount; });
  const job = {
    type: 'close', close: r.close, day: r.day, count: r.count, total: r.total, byMethod: r.byMethod, net: r.net,
    spendTotal: r.spendTotal, spendByType: loai, voidCount: r.voidCount, voidTotal: r.voidTotal, items: r.items
  };
  return { job: job, queued: guiIn_(job, p.local) };
}

/** Kiểm tra dữ liệu từ app gửi lên và ghép vào đơn đang có. Giá luôn lấy từ Sheet, không tin giá app gửi. */
function apDung_(p) {
  if (!/^[A-Za-z0-9-]{8,64}$/.test(p.id || '')) throw loi_('SAI', 'Mã đơn không hợp lệ.');
  const all = docDon_();
  const cu = all.filter(function (o) { return o.id === p.id; })[0];
  if (cu && cu.status !== MO) throw loi_('CU', 'Đơn này đã đóng (' + cu.status.toLowerCase() + ').');
  if ((cu ? cu.ver : 0) !== Number(p.ver || 0)) throw loi_('CU', 'Đơn này vừa được sửa trên máy khác.');

  const label = chu_(p.label, 60); // chỉ để nhận ra khách, có thể trống hoặc trùng

  const menu = {};
  docMenu_().items.forEach(function (i) { menu[i.id] = i; });
  const giaCu = {};
  (cu ? cu.items : []).forEach(function (i) { giaCu[i.key] = i; });

  const items = (p.items || []).map(function (i) {
    const qty = Math.floor(Number(i.qty));
    if (!(qty >= 1 && qty <= 999)) throw loi_('SAI', 'Số lượng không hợp lệ.');
    const key = chu_(i.key, 40);
    const truoc = giaCu[key] && giaCu[key].id === i.id ? giaCu[key] : null;
    let goc = truoc; // món đã gọi thì giữ giá lúc gọi
    if (!goc && i.id === MON_KHAC) {
      goc = { id: MON_KHAC, group: 'Khác', name: chu_(i.name, 80), price: soTien_(i.price) };
      if (!goc.name || !(goc.price > 0)) throw loi_('SAI', 'Món ngoài menu cần có tên và giá.');
    }
    if (!goc) goc = menu[i.id];
    if (!goc) throw loi_('GIA', 'Món “' + chu_(i.name, 80) + '” không còn trong menu.');
    return {
      key: key, id: goc.id, group: goc.group, name: goc.name, price: goc.price, qty: qty,
      note: chu_(i.note, 200), sent: truoc ? Math.min(truoc.sent, qty) : 0
    };
  });
  if (!items.length) throw loi_('TRONG', 'Đơn chưa có món nào.');

  // Món đã báo bếp mà bị bớt, bỏ hoặc đổi ghi chú thì bếp phải biết.
  const doi = [];
  (cu ? cu.items : []).forEach(function (t) {
    if (!t.sent) return;
    const m = items.filter(function (i) { return i.key === t.key && i.id === t.id; })[0], con = m ? m.sent : 0;
    if (con < t.sent) doi.push({ kind: 'bo', name: t.name, qty: t.sent - con, note: t.note });
    if (con && m.note !== t.note) doi.push({ kind: 'ghichu', name: t.name, qty: con, note: m.note || 'Bỏ ghi chú “' + t.note + '”' });
  });

  const o = cu || { id: p.id, no: soDonMoi_(all, p.wantNo), openedAt: bayGio_(), status: MO, ver: 0, row: 0, method: '', received: 0, paidAt: '', reason: '' };
  o.day = o.openedAt.slice(0, 10);
  o.label = label;
  o.items = items;
  o.total = items.reduce(function (s, i) { return s + i.qty * i.price; }, 0);
  o.ver++;
  o.doi = doi;
  return o;
}

/** Số kế tiếp, chưa giữ chỗ: để QR và bill có mã đơn ngay từ lúc thu tiền. */
function soKeTiep_() { return { no: soDonMoi_(docDon_()) }; }

/** Mã đơn: CAFE-năm tháng ngày-số thứ tự trong ngày. Dùng lại số đã hiện cho khách (muon) nếu chưa đơn nào lấy. */
function soDonMoi_(all, muon) {
  const dau = 'CAFE-' + Utilities.formatDate(new Date(), TZ, 'yyMMdd') + '-';
  if (typeof muon === 'string' && muon.indexOf(dau) === 0 && /^\d{3,4}$/.test(muon.slice(dau.length)) &&
    !all.some(function (o) { return o.no === muon; })) return muon;
  const max = all.reduce(function (m, o) {
    return o.no.indexOf(dau) === 0 ? Math.max(m, Number(o.no.slice(dau.length)) || 0) : m;
  }, 0);
  return dau + ('00' + (max + 1)).slice(-3);
}

/* ---------- In qua máy in ở quầy ---------- */

function inBill_(p) {
  const o = xemDon_(p);
  const job = { type: 'bill', order: o };
  return { job: job, queued: guiIn_(job, p.local) };
}

/** Trả về true nếu đã gửi sang máy tính ở quầy; false nếu máy đang bấm phải tự in. */
function guiIn_(job, local) {
  if (local || !coMayIn_()) return false;
  tab_(TABS.queue).appendRow([Utilities.getUuid(), Date.now(), 'Chờ', JSON.stringify(job)]);
  CacheService.getScriptCache().put('co_lenh_in', '1', 600);
  return true;
}

function coMayIn_() {
  return !!CacheService.getScriptCache().get('may_in');
}

function coLenhIn_() {
  const cache = CacheService.getScriptCache();
  cache.put('may_in', '1', 40); // máy in còn đang mở app
  return !!cache.get('co_lenh_in');
}

function layLenhIn_() {
  const sh = tab_(TABS.queue);
  const jobs = [];
  const rows = docBang_(TABS.queue);
  rows.forEach(function (r) {
    // Lệnh quá 10 phút thì bỏ, tránh in dồn giấy khi mở lại máy.
    if (r[2] === 'Chờ' && Date.now() - Number(r[1]) < 600000) jobs.push(JSON.parse(r[3]));
  });
  if (rows.length) sh.getRange(2, 1, rows.length, 4).clearContent();
  CacheService.getScriptCache().remove('co_lenh_in');
  return { jobs: jobs };
}

/* ---------- Bảng tính ---------- */

function taoTab_(ss, t) {
  if (ss.getSheetByName(t.name)) return;
  const sh = ss.insertSheet(t.name);
  t.text.forEach(function (c) { sh.getRange(1, c, sh.getMaxRows(), 1).setNumberFormat('@'); });
  sh.getRange(1, 1, 1, t.head.length).setValues([t.head]).setFontWeight('bold').setBackground('#ececef');
  sh.setFrozenRows(1);
}

function tab_(t) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(t.name);
  if (!sh) throw loi_('CAIDAT', 'Thiếu tab “' + t.name + '”. Vào Apps Script, chạy lại hàm caiDat.');
  return sh;
}

function docBang_(t) {
  const sh = tab_(t);
  const n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, 1, n, t.head.length).getValues() : [];
}

// Mã BIN theo danh sách của Ngân hàng Nhà nước (31/12/2023). Ngân hàng không có ở đây thì ghi thẳng mã 6 số vào ô Ngân hàng.
const NGAN_HANG = {
  '970400': 'Saigonbank', '970403': 'Sacombank', '970405': 'Agribank', '970406': 'DongA Bank', '970407': 'Techcombank', '970408': 'GPBank',
  '970409': 'Bac A Bank', '970410': 'Standard Chartered', '970412': 'PVcomBank', '970414': 'OceanBank', '970415': 'VietinBank', '970416': 'ACB',
  '970418': 'BIDV', '970419': 'NCB', '970421': 'VRB', '970422': 'MB', '970423': 'TPBank', '970424': 'Shinhan Bank', '970425': 'ABBank',
  '970426': 'MSB', '970427': 'VietABank', '970428': 'Nam A Bank', '970429': 'SCB', '970430': 'PGBank', '970431': 'Eximbank', '970432': 'VPBank',
  '970433': 'VietBank', '970434': 'Indovina Bank', '970436': 'Vietcombank', '970437': 'HDBank', '970438': 'BaoViet Bank', '970439': 'Public Bank',
  '970440': 'SeABank', '970441': 'VIB', '970442': 'Hong Leong Bank', '970443': 'SHB', '970446': 'Co-opBank', '970448': 'OCB', '970449': 'LPBank',
  '970452': 'KienlongBank', '970454': 'BVBank', '970457': 'Woori Bank', '970458': 'UOB', '970459': 'CIMB'
};
const TEN_KHAC = { vcb: '970436', mbbank: '970422', tcb: '970407', ctg: '970415', tienphongbank: '970423', lienvietpostbank: '970449', vietcapitalbank: '970454', abb: '970425' };

/** Tài khoản nhận chuyển khoản. Trả null khi chưa điền, có error khi điền chưa đúng. */
function taiKhoan_(cd) {
  const ten = String(cd['Ngân hàng'] || '').trim(), so = String(cd['Số tài khoản'] || '').replace(/[\s.\-]/g, '');
  if (ten.toUpperCase() === 'MẪU') return { sample: true };
  if (!ten && !so) return null;
  const gon = function (x) { return x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]/g, ''); };
  const khoa = gon(ten);
  const bin = /^\d{6}$/.test(khoa) ? khoa : TEN_KHAC[khoa] || Object.keys(NGAN_HANG).filter(function (b) { return gon(NGAN_HANG[b]) === khoa; })[0];
  if (!bin) return { error: ten ? 'App chưa nhận ra ngân hàng “' + ten + '”.' : 'Chưa ghi tên ngân hàng.' };
  if (!/^[A-Za-z0-9]{4,19}$/.test(so)) return { error: 'Số tài khoản chưa đúng.' };
  return { bin: bin, name: NGAN_HANG[bin] || ten, account: so, holder: String(cd['Chủ tài khoản'] || '').trim() };
}

function docCaiDat_() {
  const kq = {};
  docBang_(TABS.settings).forEach(function (r) { kq[String(r[0]).trim()] = r[1]; });
  return kq;
}

function docMenu_() {
  const items = [], errors = [], daCo = {};
  docBang_(TABS.menu).forEach(function (r, i) {
    const name = String(r[2]).trim();
    if (!name) return;
    const id = String(r[0]).trim() || 'T:' + name;
    const price = soTien_(r[3]);
    if (!(price > 0)) { errors.push('Dòng ' + (i + 2) + ' (' + name + '): giá chưa đúng'); return; }
    if (daCo[id]) { errors.push('Dòng ' + (i + 2) + ' (' + name + '): trùng mã ' + id); return; }
    daCo[id] = true;
    const on = r[4] !== false && ['false', 'không', 'hết'].indexOf(String(r[4]).trim().toLowerCase()) < 0;
    items.push({ id: id, group: String(r[1]).trim() || 'Khác', name: name, price: price, on: on });
  });
  return { items: items, errors: errors };
}

function docDon_() {
  return docBang_(TABS.orders).map(function (r, i) {
    let items = [];
    try { items = JSON.parse(r[12]); } catch (e) { /* dòng bị sửa tay */ }
    return {
      no: String(r[0]), day: String(r[1]), openedAt: String(r[2]), paidAt: String(r[3]), label: String(r[4]),
      status: r[5], total: Number(r[6]) || 0, method: r[7], received: Number(r[8]) || 0, reason: String(r[9]),
      id: String(r[10]), ver: Number(r[11]) || 0, items: items, row: i + 2
    };
  }).filter(function (o) { return o.id; });
}

function timDon_(id) {
  return docDon_().filter(function (o) { return o.id === id; })[0] || null;
}

function ghiDon_(o) {
  const sh = tab_(TABS.orders);
  if (!o.row) o.row = sh.getLastRow() + 1;
  if (o.row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 200);
  sh.getRange(o.row, 1, 1, 13).setValues([[o.no, o.day, o.openedAt, o.paidAt, o.label, o.status, o.total, o.method,
    o.received || '', o.reason, o.id, o.ver, JSON.stringify(o.items)].map(oAnToan_)]);
}

function ghiChiTiet_(o) {
  const daCo = docBang_(TABS.lines).some(function (r) { return r[12] === o.id; });
  if (daCo) return;
  const sh = tab_(TABS.lines);
  const rows = o.items.map(function (i) {
    return [o.no, o.day, o.paidAt.slice(11, 16), o.label, i.id, i.group, i.name, i.qty, i.price, i.qty * i.price,
      i.note, o.status, o.id].map(oAnToan_);
  });
  const dau = sh.getLastRow() + 1;
  const thieu = dau + rows.length - 1 - sh.getMaxRows();
  if (thieu > 0) sh.insertRowsAfter(sh.getMaxRows(), thieu + 500);
  sh.getRange(dau, 1, rows.length, 13).setValues(rows);
}

function capNhatDoanhThu_() {
  const ngay = {};
  const lay = function (n) { return ngay[n] || (ngay[n] = [n, 0, 0, 0, 0, 0, 0, 0, 0]); };
  docDon_().forEach(function (o) {
    if (o.status === MO) return;
    const d = lay(o.day);
    if (o.status === DA_HUY) { d[6]++; return; }
    d[1]++;
    d[2] += o.total;
    const cot = PT.indexOf(o.method);
    if (cot >= 0) d[3 + cot] += o.total;
  });
  docChi_().forEach(function (c) { if (c.status !== DA_HUY) lay(c.day)[7] += c.amount; });
  Object.keys(ngay).forEach(function (k) { ngay[k][8] = ngay[k][2] - ngay[k][7]; });
  const rows = Object.keys(ngay).sort().reverse().map(function (k) { return ngay[k]; });
  const sh = tab_(TABS.days);
  sh.getRange(1, 1, 1, 9).setValues([TABS.days.head]).setFontWeight('bold').setBackground('#ececef');
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 9).clearContent();
  if (rows.length) sh.getRange(2, 1, rows.length, 9).setValues(rows);
}

/* ---------- Tiện ích ---------- */

function loi_(code, msg) { const e = new Error(msg); e.code = code; return e; }
function chu_(s, max) { return String(s == null ? '' : s).trim().slice(0, max); }
function bayGio_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'); }
function homNay_() { return bayGio_().slice(0, 10); }

/** Chữ bắt đầu bằng = + - @ sẽ bị Sheet hiểu là công thức, nên thêm dấu ' phía trước. */
function oAnToan_(v) { return typeof v === 'string' && /^[=+\-@']/.test(v) ? "'" + v : v; }

/** Đọc được 85000, "85.000", "85,000đ", "85k". */
function soTien_(v) {
  if (typeof v === 'number') return Math.round(v);
  const s = String(v == null ? '' : v).trim().toLowerCase();
  const n = Number(s.replace(/\D/g, '')) || 0;
  return /^\d+\s*k$/.test(s) ? n * 1000 : n;
}
