// Tạo apps_script/Fnb.gs cho naia-retreat: chép nguyên các hàm đọc báo cáo từ Code.gs để hai app luôn tính giống nhau.
// NAIA_RETREAT=<thư mục naia-retreat> node test/build-fnb-gs.js   (sửa cách tính trong Code.gs xong thì chạy lại)
const fs = require('fs'), path = require('path');
const s = fs.readFileSync(path.join(__dirname, '../src/Code.gs'), 'utf8');
const ham = t => { const m = s.match(new RegExp('^function ' + t + '\\([^\\n]*\\}$', 'm')) || s.match(new RegExp('^function ' + t + '\\([\\s\\S]*?\\n\\}', 'm')); if (!m) throw new Error('Không thấy hàm ' + t); return m[0]; };
const hang = t => { const m = s.match(new RegExp('^const ' + t + ' = [^\\n]*', 'm')); if (!m) throw new Error('Không thấy ' + t); return m[0]; };
const bang = ['orders', 'spend', 'closes'].map(k => { const m = s.match(new RegExp('^  ' + k + ': \\{[\\s\\S]*?\\n  \\}', 'm')); if (!m) throw new Error('Không thấy tab ' + k); return m[0]; });
const than = [hang('TZ'), 'const TABS = {\n' + bang.join(',\n') + '\n};', hang('PT'), hang('PT_CHI'), hang('MO'),
  ...['baoCao_', 'congNgay_', 'khoangKy_', 'baoCaoKy_', 'docChi_', 'docChot_', 'tab_', 'docBang_', 'docDon_', 'loi_', 'bayGio_', 'homNay_'].map(ham)].join('\n')
  .replaceAll('SpreadsheetApp.getActiveSpreadsheet()', 'fnbSs_()');
const ra = `/**
 * Naia F&B: báo cáo ngày / tuần / tháng cho chế độ Hương, chỉ ĐỌC. File thứ 3 trong CÙNG dự án Apps Script với Code.gs, Mini.gs.
 *
 * Dữ liệu nằm ở Google Sheet RIÊNG "Naia F&B" của app bán hàng. Script mở bằng ID lưu trong Script Properties (FNB_SHEET_ID).
 * Có số tiền → chỉ PIN Hương lấy được (kiểm tra trong doPost, Code.gs).
 *
 * Cài (1 lần, xem HUONG_DAN.md): tạo tệp tên "Fnb", dán file này, dán link Sheet vào FNB_ID_MOI, chạy datFileFnb(), xoá link, Triển khai phiên bản mới.
 *
 * TỆP TỰ TẠO từ repo naia-pos (test/build-fnb-gs.js). Muốn đổi cách tính thì sửa Code.gs bên đó rồi tạo lại, đừng sửa tay ở đây.
 */
const FNB_ID_MOI = '';   // dán link file Naia F&B vào đây, chạy datFileFnb(), rồi xoá đi
function datFileFnb() {
  const p = PropertiesService.getScriptProperties();
  const id = String(FNB_ID_MOI || '').trim().replace(/^.*\\/d\\/([\\w-]+).*$/, '$1') || p.getProperty('FNB_SHEET_ID');
  if (!id) throw new Error('Dán link file Naia F&B vào dòng FNB_ID_MOI trước.');
  const ss = SpreadsheetApp.openById(id);   // báo lỗi ngay nếu sai ID / không có quyền
  if (!ss.getSheetByName('Đơn hàng')) throw new Error('File "' + ss.getName() + '" chưa có tab Đơn hàng. Cài app F&B (chạy caiDat) trước, hoặc kiểm tra lại link.');
  p.setProperty('FNB_SHEET_ID', id);
  Logger.log('Đã nối file ' + ss.getName() + '. Chỉ đọc, không ghi gì vào file này.');
}
function fnbSs_() {
  return nhoTrong_('fnb_ss', function () {
    const id = PropertiesService.getScriptProperties().getProperty('FNB_SHEET_ID');
    if (!id) throw new Error('chua_noi');
    return SpreadsheetApp.openById(id);
  });
}
// b = { kieu: 'day' | 'week' | 'month', ngay: 'yyyy-MM-dd' }. Theo ngày thì gửi kèm số của hôm trước để so sánh.
function fnbBaoCao_(b) {
  try { fnbSs_(); } catch (e) {
    return String(e.message) === 'chua_noi' ? { ok: false, loi: 'chua_noi', thongBao: 'Chưa nối file Naia F&B.' }
      : { ok: false, loi: 'khong_mo_duoc', thongBao: 'Không mở được file Naia F&B. Kiểm tra quyền xem file.' };
  }
  if (!fnbSs_().getSheetByName('Đơn hàng')) return { ok: false, loi: 'chua_cai', thongBao: 'App F&B chưa được cài.' };
  if (b.kieu === 'week' || b.kieu === 'month') return { ok: true, d: FNB_.ky({ kind: b.kieu, day: b.ngay }) };
  const d = FNB_.ngay({ day: b.ngay }), tr = FNB_.ngay({ day: FNB_.congNgay(d.day, -1) });
  delete d.orders;   // từng đơn có ghi chú tên khách, báo cáo không cần
  return { ok: true, d: d, truoc: { day: tr.day, total: tr.total, spendTotal: tr.spendTotal } };
}

// ---------- Chép nguyên từ Code.gs của Naia POS (bọc lại để không trùng tên hàm với Code.gs ở đây) ----------
const FNB_ = (function () {
${than}
return { ngay: baoCao_, ky: baoCaoKy_, congNgay: congNgay_ };
})();
`;
if (process.env.NAIA_RETREAT) fs.writeFileSync(path.join(process.env.NAIA_RETREAT, 'apps_script/Fnb.gs'), ra); else process.stdout.write(ra);
