// Nhận thông báo order cho màn hình bếp khi app đang đóng. Không lưu trang, nên app luôn tải bản mới.
self.window = self; // config.js ghi vào window
importScripts('config.js');
const TAG = 'bep', LAP = 3, CACH = 5000;
let dangReo = false;

function kho(ghi) {
  return new Promise((ok, loi) => {
    const m = indexedDB.open('naiapos', 1);
    m.onupgradeneeded = () => m.result.createObjectStore('kv');
    m.onerror = () => loi(m.error);
    m.onsuccess = () => {
      const t = m.result.transaction('kv', ghi ? 'readwrite' : 'readonly').objectStore('kv'), q = ghi ? t.put(ghi, 'token') : t.get('token');
      q.onsuccess = () => { m.result.close(); ok(q.result); };
      q.onerror = () => { m.result.close(); loi(q.error); };
    };
  });
}
async function goi(action, p) {
  const token = await kho();
  const r = await (await fetch(self.NAIA_POS_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ token, action, p }) })).json();
  if (!r.ok) throw new Error(r.msg);
  return r.data;
}
const so = t => 'Đơn ' + t.no.slice(-3);
const chuMon = i => (i.kind === 'bo' ? 'BỎ ' : i.kind === 'ghichu' ? 'ĐỔI ' : '') + i.qty + ' ' + i.name + (i.note ? ' (' + i.note + ')' : '');

/** Thông báo gửi tới không kèm nội dung; máy bếp tự hỏi máy chủ, nên tên món không đi qua dịch vụ trung gian. */
async function bao() {
  const dangMo = async () => (await clients.matchAll({ type: 'window' })).some(c => c.visibilityState === 'visible');
  let ds = null, thu = false;
  try { const b = await goi('bep', { nen: 1 }); thu = b.thu; ds = b.tickets.filter(t => t.status === 'Mới' || t.status === 'Đã hủy'); } catch (e) { /* mất mạng hoặc đổi PIN */ }
  if (!thu && await dangMo()) return; // app đang mở thì tự kêu
  if (!thu && ds && !ds.length) { // vừa có người xem xong; trình duyệt vẫn bắt hiện một thông báo
    await self.registration.showNotification('Bếp đã xem hết order', { tag: TAG, silent: true, icon: 'icons/icon-192.png' });
    (await self.registration.getNotifications({ tag: TAG })).forEach(n => n.close());
    return;
  }
  const huy = ds && ds.every(t => t.status === 'Đã hủy');
  const nhan = thu || !ds ? [] : ds.filter(t => huy || t.status === 'Mới').map(t => t.id);
  const ten = thu ? 'Thông báo thử' : !ds ? 'Có order mới' : ds.length > 1 ? ds.length + ' thông báo cho bếp' : (huy ? 'HỦY ' : 'Order mới: ') + so(ds[0]);
  const chu = thu ? 'Máy bếp nhận được thông báo.' : !ds ? 'Chạm để mở màn hình bếp.' : ds.map(t => (ds.length > 1 ? so(t) + ': ' : '') + (t.status === 'Đã hủy' ? 'đã hủy, không làm nữa' : t.items.map(chuMon).join(', '))).join('\n');
  const hien = () => self.registration.showNotification(ten, {
    body: chu, tag: TAG, renotify: true, requireInteraction: true, vibrate: [500, 150, 500, 150, 500], lang: 'vi',
    icon: 'icons/icon-192.png', data: { ids: nhan, to: huy ? 'xong' : 'nhan' },
    actions: nhan.length ? [{ action: 'nhan', title: huy ? 'Đã biết' : nhan.length > 1 ? 'Nhận cả ' + nhan.length + ' đơn' : 'Nhận đơn' }] : []
  });
  await hien();
  if (dangReo) return;
  dangReo = true;
  try { // tự kêu lại vài lần; sau đó máy quầy nhờ máy chủ gửi tiếp
    for (let i = 1; i < LAP; i++) {
      await new Promise(r => setTimeout(r, CACH));
      if (!thu && await dangMo() || !(await self.registration.getNotifications({ tag: TAG })).length) break;
      await hien();
    }
  } finally { dangReo = false; }
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('push', e => e.waitUntil(bao()));
/** Bấm Nhận đơn ngay trong thông báo. Gạt thông báo đi thì chưa tính là nhận, máy quầy sẽ cho nhắc lại. */
async function nhanDon({ ids, to }) {
  try {
    if (to === 'nhan') await goi('bepLam', { ids, to });
    else for (const id of ids) await goi('bepLam', { id, to });
  } catch (e) {
    await self.registration.showNotification('Chưa nhận được đơn', { body: 'Kiểm tra mạng, rồi chạm để mở màn hình bếp.', tag: TAG, requireInteraction: true, lang: 'vi', icon: 'icons/icon-192.png' });
  }
}
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(e.action === 'nhan' ? nhanDon(e.notification.data)
    : clients.matchAll({ type: 'window' }).then(ds => ds.length ? ds[0].focus() : clients.openWindow('./')));
});
