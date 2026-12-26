// Giả lập các dịch vụ Google để chạy đúng Code.gs trong Node và trong bản dùng thử.
function taoGoogleGia() {
  class R {
    constructor(s, r, c, n, m) { Object.assign(this, { s, r, c, n, m }); }
    getValues() { return Array.from({ length: this.n }, (_, i) => Array.from({ length: this.m }, (_, j) => (this.s.d[this.r - 1 + i] || [])[this.c - 1 + j] ?? '')); }
    setValues(v) {
      if (v.length !== this.n || v.some(x => x.length !== this.m)) throw new Error('Sai kích thước vùng');
      if (this.r + this.n - 1 > this.s.max) throw new Error('Vượt quá số dòng');
      v.forEach((row, i) => row.forEach((x, j) => {
        const d = this.s.d, y = this.r - 1 + i;
        while (d.length <= y) d.push([]);
        if (typeof x === 'string' && /^[=+]/.test(x)) x = '#CONGTHUC';
        if (typeof x === 'string' && x[0] === "'") x = x.slice(1);
        d[y][this.c - 1 + j] = x;
      }));
      return this;
    }
    setValue(v) { return this.setValues([[v]]); }
    clearContent() { return this.setValues(Array.from({ length: this.n }, () => Array(this.m).fill(''))); }
    setNumberFormat() { return this; } setFontWeight() { return this; } setBackground() { return this; } insertCheckboxes() { return this; }
  }
  class S {
    constructor(name) { this.name = name; this.d = []; this.max = 1000; }
    getLastRow() { let n = this.d.length; while (n && !this.d[n - 1].some(x => x !== '' && x != null)) n--; return n; }
    getMaxRows() { return this.max; }
    insertRowsAfter(_, n) { this.max += n; }
    getRange(r, c, n = 1, m = 1) { return new R(this, r, c, n, m); }
    appendRow(v) { this.getRange(this.getLastRow() + 1, 1, 1, v.length).setValues([v]); }
    setFrozenRows() {}
  }
  const sheets = {}, cache = {}, props = {}, ntfy = { gui: [], ma: 200 }, day = { gui: [], ma: 201 };
  const ss = { getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = new S(n)), setSpreadsheetTimeZone() {} };
  const p2 = x => String(x).padStart(2, '0');
  return {
    sheets, cache,
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, flush() {} },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({
      get: k => cache[k] && cache[k].t > Date.now() ? cache[k].v : null,
      put: (k, v, s) => { cache[k] = { v, t: Date.now() + s * 1000 }; }, remove: k => { delete cache[k]; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
    Utilities: {
      getUuid: () => 'u' + Math.random().toString(36).slice(2) + Date.now().toString(36),
      DigestAlgorithm: { SHA_256: 1 }, newBlob: t => ({ getBytes: () => [...new TextEncoder().encode(t)].map(b => b > 127 ? b - 256 : b) }),
      base64EncodeWebSafe: b => btoa(String.fromCharCode(...b.map(x => x & 255))).replace(/\+/g, '-').replace(/\//g, '_'),
      // Trong trang dùng thử không cần băm thật, vì không gửi đi đâu.
      computeDigest: (_, t) => typeof require === 'function' ? [...require('crypto').createHash('sha256').update(t).digest()].map(b => b > 127 ? b - 256 : b) : Array.from({ length: 32 }, () => Math.floor(Math.random() * 256) - 128),
      computeHmacSha256Signature: (a, b) => a + '|' + b, base64Encode: x => 'tk:' + x,
      formatDate: (d, _tz, f) => {
        const t = new Date(d.getTime() + 7 * 3600e3);
        return f.replace('yyyy', t.getUTCFullYear()).replace('yy', p2(t.getUTCFullYear() % 100)).replace('MM', p2(t.getUTCMonth() + 1))
          .replace('dd', p2(t.getUTCDate())).replace('HH', p2(t.getUTCHours())).replace('mm', p2(t.getUTCMinutes())).replace('ss', p2(t.getUTCSeconds()));
      }
    },
    HtmlService: {},
    ntfy, day, UrlFetchApp: { fetch(url, o) {
      if (url !== 'https://ntfy.sh/') { day.gui.push({ url, h: o.headers }); if (day.khi) day.khi(url); return { getResponseCode: () => day.ma, getContentText: () => '' }; }
      ntfy.gui.push(JSON.parse(o.payload)); if (ntfy.khi) ntfy.khi(ntfy.gui[ntfy.gui.length - 1]); return { getResponseCode: () => ntfy.ma, getContentText: () => '' };
    } }
  };
}
if (typeof module !== 'undefined') module.exports = { taoGoogleGia };
