/**
 * IKIPRENEUR - backend Google Spreadsheet (satu-satunya database).
 * Login, hash sandi, dan hak akses dijalankan di sini (sisi server), bukan di browser.
 * Cara pakai: lihat SETUP.md. Singkatnya: tempel file ini di Extensions > Apps Script,
 * jalankan fungsi setup() sekali, isi sheet "akun", lalu Deploy sebagai Web app (akses: Anyone).
 */
const SESSION_HOURS = 12;     // lama login
const HASH_ROUNDS = 300;      // jumlah putaran hash sandi
const MAX_GAGAL = 5;          // salah sandi berapa kali sebelum dikunci
const KUNCI_MENIT = 15;       // lama penguncian setelah terlalu banyak salah
const ROLES = ['mahasiswa', 'admin', 'super_admin'];

const SCHEMA = {
  akun:          { pk: 'email', c: ['email', 'nama', 'nim', 'role', 'aktif', 'avatar', 'sandi'], t: { aktif: 'b' } },
  menu_settings: { pk: 'key', c: ['key', 'label', 'deskripsi', 'ikon', 'href', 'urutan', 'aktif', 'roles'], t: { urutan: 'n', aktif: 'b', roles: 'a' } },
  site_settings: { pk: 'id', c: ['id', 'nama_a', 'nama_b', 'tagline', 'kampus', 'logo', 'warna', 'warna2', 'l_sub', 'l_slogan', 'l_desc', 'l_btn', 'l_gambar', 'l_latar', 'l_fitur', 'footer', 'd_sapa', 'hero', 'd_btn', 'd_gambar', 'd_kutipan', 'd_penulis', 'd_video', 'd_produk', 'd_pengumuman'], t: { id: 'n', l_fitur: 'b', d_video: 'b', d_produk: 'b', d_pengumuman: 'b' } },
  videos:        { pk: 'id', c: ['id', 'yt_id', 'judul', 'urutan'], t: { id: 'n', urutan: 'n' } },
  materi:        { pk: 'id', c: ['id', 'judul', 'deskripsi', 'subtopik', 'file_url', 'urutan'], t: { id: 'n', urutan: 'n' } },
  produk:        { pk: 'id', c: ['id', 'nama', 'tim', 'kategori', 'gambar'], t: { id: 'n' } },
  tugas:         { pk: 'id', c: ['id', 'judul', 'deskripsi'], t: { id: 'n' } },
  pengumuman:    { pk: 'id', c: ['id', 'judul', 'tanggal'], t: { id: 'n' } },
  pengumpulan:   { pk: 'id', c: ['id', 'tugas_id', 'user_id', 'tautan', 'catatan', 'nilai', 'komentar', 'waktu'], t: { id: 'n', tugas_id: 'n', nilai: 'n' } },
  soal_kuis:     { pk: 'id', c: ['id', 'pertanyaan', 'a', 'b', 'c', 'd', 'jawaban'], t: { id: 'n' } },
  skor_game:     { pk: 'id', c: ['id', 'user_id', 'skor', 'waktu'], t: { id: 'n', skor: 'n' } }
};
const KONTEN = ['menu_settings', 'site_settings', 'videos', 'materi', 'produk', 'tugas', 'pengumuman'];
const WAJIB = { videos: ['yt_id'], materi: ['judul'], produk: ['nama'], tugas: ['judul'], pengumuman: ['judul'], menu_settings: ['key', 'label', 'href'], soal_kuis: ['pertanyaan', 'a', 'b', 'c', 'd', 'jawaban'], pengumpulan: ['tugas_id', 'tautan'], akun: ['email', 'nama', 'role'] };
const ATURAN = { 'menu_settings.key': 'slug', 'menu_settings.href': 'href', 'menu_settings.roles': 'roles', 'menu_settings.ikon': 'icon', 'materi.file_url': 'href',
  'site_settings.logo': 'img', 'site_settings.l_gambar': 'img', 'site_settings.l_latar': 'img', 'site_settings.d_gambar': 'img', 'site_settings.warna': 'color', 'site_settings.warna2': 'color',
  'produk.gambar': 'img', 'akun.avatar': 'img', 'akun.role': 'role', 'akun.email': 'email', 'videos.yt_id': 'yt', 'pengumpulan.tautan': 'http', 'soal_kuis.jawaban': 'abcd' };
const CEK = {
  slug: v => /^[a-z0-9_-]{1,30}$/.test(v), icon: v => /^[a-z]{2,15}$/.test(v),
  href: v => v.length <= 500 && /^(https?:\/\/\S+|[\w\-\/.]+(\?[\w=%&.\-]*)?(#[\w\-]*)?)$/.test(v),
  img: v => v.length <= 500 && /^(https?:\/\/\S+|img\/[\w.\-\/]+|[\w.\-]+)$/.test(v),
  http: v => v.length <= 500 && /^https?:\/\/\S+$/.test(v), color: v => /^#[0-9a-fA-F]{6}$/.test(v),
  yt: v => /^[\w-]{6,20}$/.test(v), abcd: v => /^[abcd]$/.test(v), role: v => ROLES.indexOf(v) >= 0,
  email: v => v.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
  roles: v => Array.isArray(v) && v.every(r => ROLES.indexOf(r) >= 0)
};
const MENULIS = ['insert', 'update', 'remove', 'akun_create', 'akun_update', 'akun_remove', 'ganti_sandi', 'update_profil', 'submit_kuis'];

function doGet() { return ContentService.createTextOutput('IKIPRENEUR API aktif'); }

function doPost(e) {
  const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  const lock = LockService.getScriptLock();
  let locked = false;
  try {
    const p = JSON.parse(e.postData.contents);
    if (MENULIS.indexOf(p.a) >= 0) { lock.waitLock(25000); locked = true; }   // hanya penulisan yang diantre
    return out({ ok: true, data: handle_(p) });
  } catch (err) {
    return out({ ok: false, error: String(err && err.message || err), code: err && err.code });
  } finally {
    if (locked) lock.releaseLock();
  }
}

function fail_(msg, code) { const e = new Error(msg); e.code = code || 'ERR'; throw e; }

// ===== Aksi =====
function handle_(p) {
  if (p.a === 'login') return login_(p);
  const u = user_(p.session);
  switch (p.a) {
    case 'me': need_(u); return pub_(u);
    case 'profiles': {
      need_(u);
      return rows_('akun').filter(r => u.role !== 'mahasiswa' || low_(r.email) === u.email).map(pub_);
    }
    case 'list': {
      const t = tbl_(p.t);
      if (t === 'akun') fail_('Tidak diizinkan.', 'FORBIDDEN');
      if (t === 'site_settings' || t === 'menu_settings') return rows_(t).map(strip_);
      need_(u);
      if (t === 'soal_kuis') need_(u, 'admin', 'super_admin');
      let r = rows_(t).map(strip_);
      if ((t === 'pengumpulan' || t === 'skor_game') && u.role === 'mahasiswa') r = r.filter(x => x.user_id === u.email);
      return r;
    }
    case 'soal_publik': need_(u); return rows_('soal_kuis').map(strip_).map(q => { delete q.jawaban; return q; });
    case 'submit_kuis': {
      need_(u);
      const qs = rows_('soal_kuis'), a = p.answers || {};
      const benar = qs.filter(q => a[q.id] === q.jawaban).length;
      const skor = qs.length ? Math.round(benar * 100 / qs.length) : 0;
      put_('skor_game', null, { id: nextId_('skor_game'), user_id: u.email, skor: skor, waktu: new Date().toISOString() });
      return skor;
    }
    case 'insert': return insert_(u, p);
    case 'update': return update_(u, p);
    case 'remove': return remove_(u, p);
    case 'update_profil': {
      need_(u);
      const r = find_('akun', u.email), pt = p.patch || {};
      if (pt.nama != null && !String(pt.nama).trim()) fail_('Nama wajib diisi.');
      const c = clean_('akun', { nama: pt.nama, nim: pt.nim, avatar: pt.avatar }, false);
      put_('akun', r._row, Object.assign(strip_(r), c));
      return true;
    }
    case 'ganti_sandi': {
      need_(u);
      const r = find_('akun', u.email);
      if (!cekSandi_(String(p.lama || ''), r.sandi)) fail_('Kata sandi lama salah.');
      const b = String(p.baru || '');
      if (b.length < 8 || b.length > 100) fail_('Kata sandi baru minimal 8 karakter.');
      put_('akun', r._row, Object.assign(strip_(r), { sandi: mkSandi_(b) }));
      return true;
    }
    case 'akun_list': need_(u, 'super_admin'); return rows_('akun').map(pub_);
    case 'akun_create': {
      need_(u, 'super_admin');
      const c = clean_('akun', p.row, true), pw = String((p.row || {}).password || '');
      c.email = low_(c.email);
      if (pw.length < 8 || pw.length > 100) fail_('Kata sandi minimal 8 karakter.');
      if (find_('akun', c.email)) fail_('Email sudah terdaftar.');
      if (c.aktif === undefined || c.aktif === null) c.aktif = true;
      c.sandi = mkSandi_(pw);
      put_('akun', null, c);
      return true;
    }
    case 'akun_update': {
      need_(u, 'super_admin');
      const em = low_(p.email), r = find_('akun', em);
      if (!r) fail_('Akun tidak ditemukan.');
      const pt = p.patch || {};
      if (em === u.email && ((pt.role !== undefined && pt.role !== r.role) || pt.aktif === false)) fail_('Role dan status akun sendiri tidak bisa diubah.');
      const c = clean_('akun', { nama: pt.nama, nim: pt.nim, role: pt.role, aktif: pt.aktif, avatar: pt.avatar }, false);
      if (pt.password) { if (String(pt.password).length < 8) fail_('Kata sandi minimal 8 karakter.'); c.sandi = mkSandi_(String(pt.password)); }
      const nx = Object.assign(strip_(r), c);
      if (r.role === 'super_admin' && (nx.role !== 'super_admin' || nx.aktif === false) && sisaSuper_(em) < 1) fail_('Harus ada minimal satu super admin aktif.');
      put_('akun', r._row, nx);
      return true;
    }
    case 'akun_remove': {
      need_(u, 'super_admin');
      const em = low_(p.email), r = find_('akun', em);
      if (!r) fail_('Akun tidak ditemukan.');
      if (em === u.email) fail_('Akun sendiri tidak bisa dihapus.');
      if (r.role === 'super_admin' && sisaSuper_(em) < 1) fail_('Harus ada minimal satu super admin aktif.');
      sheet_('akun').deleteRow(r._row);
      return true;
    }
    default: fail_('Aksi tidak dikenal.');
  }
}

function sisaSuper_(kecuali) { return rows_('akun').filter(r => r.role === 'super_admin' && r.aktif && low_(r.email) !== kecuali).length; }
function need_(u, ...roles) {
  if (!u) fail_('Silakan login terlebih dahulu.', 'AUTH');
  if (roles.length && roles.indexOf(u.role) < 0) fail_('Tidak diizinkan.', 'FORBIDDEN');
}

function insert_(u, p) {
  const t = tbl_(p.t); need_(u);
  if (t === 'pengumpulan') {
    const src = p.row || {};
    const c = clean_(t, { tugas_id: src.tugas_id, tautan: src.tautan, catatan: src.catatan }, true);
    if (!rows_('tugas').some(x => x.id === c.tugas_id)) fail_('Tugas tidak ditemukan.');
    Object.assign(c, { id: nextId_(t), user_id: u.email, nilai: null, komentar: null, waktu: new Date().toISOString() });
    put_(t, null, c); return c;
  }
  need_(u, 'super_admin');
  if (t === 'akun' || t === 'skor_game') fail_('Tidak diizinkan.', 'FORBIDDEN');
  const c = clean_(t, p.row, true), sc = SCHEMA[t];
  if (sc.pk === 'key') { if (find_(t, c.key)) fail_('Kunci sudah dipakai.'); }
  else c.id = nextId_(t);
  if (t === 'menu_settings') { if (c.aktif == null) c.aktif = true; if (!c.ikon) c.ikon = 'play'; if (!c.roles || !c.roles.length) c.roles = ROLES.slice(); }
  if (t === 'produk' && !c.kategori) c.kategori = 'Lainnya';
  if (sc.c.indexOf('urutan') >= 0 && c.urutan == null) c.urutan = rows_(t).reduce((m, r) => Math.max(m, Number(r.urutan) || 0), 0) + 1;
  put_(t, null, c); return c;
}

function update_(u, p) {
  const t = tbl_(p.t); need_(u);
  const hit = cocok_(t, p.where);
  if (!hit.length) fail_('Data tidak ditemukan.');
  let patch;
  if (t === 'pengumpulan') {
    need_(u, 'admin', 'super_admin');
    const pt = p.patch || {};
    patch = {};
    if ('nilai' in pt) { const n = pt.nilai === null || pt.nilai === '' ? null : Number(pt.nilai); if (n !== null && !(isFinite(n) && n >= 0 && n <= 100)) fail_('Nilai harus 0 sampai 100.'); patch.nilai = n; }
    if ('komentar' in pt) patch.komentar = pt.komentar == null || pt.komentar === '' ? null : String(pt.komentar).slice(0, 500);
  } else {
    need_(u, 'super_admin');
    if (t === 'akun' || t === 'skor_game') fail_('Tidak diizinkan.', 'FORBIDDEN');
    patch = clean_(t, p.patch, false);
  }
  hit.slice(0, 200).forEach(r => put_(t, r._row, Object.assign(strip_(r), patch)));
  return hit.length;
}

function remove_(u, p) {
  const t = tbl_(p.t); need_(u, 'super_admin');
  if (t === 'akun') fail_('Gunakan menu Akun.', 'FORBIDDEN');
  const hit = cocok_(t, p.where);
  if (!hit.length) fail_('Data tidak ditemukan.');
  const s = sheet_(t);
  if (t === 'tugas') {
    const ids = hit.map(r => r.id);
    rows_('pengumpulan').filter(x => ids.indexOf(x.tugas_id) >= 0).sort((a, b) => b._row - a._row).forEach(x => sheet_('pengumpulan').deleteRow(x._row));
  }
  hit.slice().sort((a, b) => b._row - a._row).slice(0, 200).forEach(r => s.deleteRow(r._row));
  return hit.length;
}

// ===== Validasi =====
function clean_(t, row, isNew) {
  const sc = SCHEMA[t], o = {}, src = row || {};
  sc.c.forEach(k => {
    if (!(k in src) || src[k] === undefined) return;
    if (k === sc.pk && (!isNew || k === 'id')) return;
    if (k === 'sandi') return;
    const ty = sc.t[k], rule = ATURAN[t + '.' + k];
    let v = src[k];
    if (ty === 'n') { v = v === null || v === '' ? null : Number(v); if (v !== null && !isFinite(v)) fail_('Kolom ' + k + ' harus angka.'); }
    else if (ty === 'b') v = !!v;
    else if (ty === 'a') { v = Array.isArray(v) ? v.map(x => String(x).trim()).filter(Boolean) : []; }
    else { v = v === null ? null : String(v).trim(); if (v === '') v = null; if (v !== null && v.length > 2000) fail_('Kolom ' + k + ' terlalu panjang.'); }
    if (v !== null && rule && !CEK[rule](v)) fail_('Isi kolom ' + k + ' tidak valid.');
    if ((WAJIB[t] || []).indexOf(k) >= 0 && (v === null || v === '')) fail_('Kolom ' + k + ' wajib diisi.');
    o[k] = v;
  });
  if (isNew) (WAJIB[t] || []).forEach(k => { if (o[k] === undefined || o[k] === null) fail_('Kolom ' + k + ' wajib diisi.'); });
  return o;
}
function tbl_(t) { if (!Object.prototype.hasOwnProperty.call(SCHEMA, t)) fail_('Tabel tidak dikenal.'); return t; }
function cocok_(t, where) {
  if (!Array.isArray(where) || !where.length) fail_('Kondisi data wajib ada.');
  const sc = SCHEMA[t];
  where.forEach(w => { if (!Array.isArray(w) || sc.c.indexOf(w[0]) < 0) fail_('Kondisi tidak valid.'); });
  return rows_(t).filter(r => where.every(w => String(r[w[0]]) === String(w[1])));
}

// ===== Sandi, token, login =====
function hex_(b) { return b.map(x => ('0' + (x < 0 ? x + 256 : x).toString(16)).slice(-2)).join(''); }
function hash_(salt, pw) {
  const D = Utilities.DigestAlgorithm.SHA_256;
  let h = hex_(Utilities.computeDigest(D, salt + pw));
  for (let i = 0; i < HASH_ROUNDS; i++) h = hex_(Utilities.computeDigest(D, h + salt + pw));
  return h;
}
function mkSandi_(pw) { const salt = Utilities.getUuid().replace(/-/g, '').slice(0, 16); return 'v1$' + salt + '$' + hash_(salt, pw); }
function sama_(a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
function cekSandi_(pw, stored) {
  const s = String(stored || '').split('$');
  if (s.length !== 3 || s[0] !== 'v1') return false;
  return sama_(hash_(s[1], pw), s[2]);
}
function rahasia_() {
  const P = PropertiesService.getScriptProperties();
  let s = P.getProperty('SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); P.setProperty('SECRET', s); }
  return s;
}
function mkToken_(email) {
  const base = email + '|' + (Date.now() + SESSION_HOURS * 3600000);
  return base + '|' + hex_(Utilities.computeHmacSha256Signature(base, rahasia_()));
}
function low_(e) { return String(e || '').trim().toLowerCase(); }
function user_(token) {
  if (!token) return null;
  const s = String(token).split('|');
  if (s.length !== 3 || !(Number(s[1]) > Date.now())) fail_('Sesi berakhir. Silakan login lagi.', 'AUTH');
  if (!sama_(hex_(Utilities.computeHmacSha256Signature(s[0] + '|' + s[1], rahasia_())), s[2])) fail_('Sesi tidak valid. Silakan login lagi.', 'AUTH');
  const r = find_('akun', s[0]);
  if (!r || !r.aktif) fail_('Akun tidak aktif. Silakan login lagi.', 'AUTH');
  return Object.assign(strip_(r), { email: low_(r.email) });
}
function pub_(r) { return { id: low_(r.email), email: low_(r.email), nama: r.nama || null, nim: r.nim || null, role: r.role, aktif: !!r.aktif, avatar: r.avatar || null }; }
function login_(p) {
  const email = low_(p.email), pw = String(p.password || '');
  if (!email || !pw || pw.length > 200) fail_('Email dan kata sandi wajib diisi.');
  const cache = CacheService.getScriptCache(), key = 'gagal_' + email, n = Number(cache.get(key) || 0);
  if (n >= MAX_GAGAL) fail_('Terlalu banyak percobaan salah. Coba lagi dalam ' + KUNCI_MENIT + ' menit.');
  const r = find_('akun', email);
  const ok = r ? (r.aktif && cekSandi_(pw, r.sandi)) : (hash_('x', 'x'), false);   // hash tiruan agar waktu respons sama
  if (!ok) { cache.put(key, String(n + 1), KUNCI_MENIT * 60); fail_('Email atau kata sandi salah.'); }
  cache.remove(key);
  return { token: mkToken_(low_(r.email)), user: pub_(r) };
}

// ===== Akses spreadsheet =====
function sheet_(t) {
  const sc = SCHEMA[t], ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(t);
  if (!s) {
    s = ss.insertSheet(t);
    s.getRange(1, 1, s.getMaxRows(), sc.c.length).setNumberFormat('@');   // semua teks: cegah konversi tanggal/angka otomatis
    s.getRange(1, 1, 1, sc.c.length).setValues([sc.c]);
    s.setFrozenRows(1);
  } else {
    const lc = s.getLastColumn(), head = lc ? s.getRange(1, 1, 1, lc).getValues()[0] : [];
    const miss = sc.c.filter(c => head.indexOf(c) < 0);
    if (miss.length) {
      s.getRange(1, head.length + 1, s.getMaxRows(), miss.length).setNumberFormat('@');
      s.getRange(1, head.length + 1, 1, miss.length).setValues([miss]);
    }
  }
  return s;
}
function parse_(ty, v) {
  if (v instanceof Date) v = v.toISOString();
  if (ty === 'n') return v === '' || v === null ? null : Number(v);
  if (ty === 'b') return v === true || String(v).toUpperCase() === 'TRUE';
  if (ty === 'a') return v === '' || v === null ? [] : String(v).split(',').map(x => x.trim()).filter(Boolean);
  return v === '' || v === null ? null : String(v);
}
function ser_(ty, v) {
  if (v === null || v === undefined) return '';
  if (ty === 'a') return Array.isArray(v) ? v.join(',') : String(v);
  if (ty === 'b') return v ? 'TRUE' : 'FALSE';
  return String(v);
}
function rows_(t) {
  const s = sheet_(t), sc = SCHEMA[t], lr = s.getLastRow(), lc = s.getLastColumn();
  if (lr < 2) return [];
  const head = s.getRange(1, 1, 1, lc).getValues()[0], vals = s.getRange(2, 1, lr - 1, lc).getValues(), out = [];
  vals.forEach((v, i) => {
    const o = {};
    head.forEach((h, j) => { if (h) o[h] = parse_(sc.t[h], v[j]); });
    if (o[sc.pk] === null || o[sc.pk] === undefined || o[sc.pk] === '') return;
    o._row = i + 2; out.push(o);
  });
  return out;
}
function strip_(r) { const o = Object.assign({}, r); delete o._row; return o; }
function find_(t, key) { const pk = SCHEMA[t].pk, k = t === 'akun' ? low_(key) : String(key); return rows_(t).filter(r => (t === 'akun' ? low_(r[pk]) : String(r[pk])) === k)[0]; }
function nextId_(t) { return rows_(t).reduce((m, r) => Math.max(m, Number(r.id) || 0), 0) + 1; }
function put_(t, rowNum, obj) {
  const s = sheet_(t), sc = SCHEMA[t], head = s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0];
  const arr = head.map(h => ser_(sc.t[h], obj[h]));
  s.getRange(rowNum || (s.getLastRow() + 1), 1, 1, head.length).setValues([arr]);
}

// ===== Dijalankan manual dari editor Apps Script =====
/** Jalankan SEKALI: membuat semua sheet dan mengisi data awal bila masih kosong. */
function setup() {
  Object.keys(SCHEMA).forEach(sheet_);
  if (!rows_('menu_settings').length && !rows_('site_settings').length) {
    Object.keys(SEED).forEach(t => SEED[t].forEach(r => put_(t, null, r)));
  }
  rahasia_();
  Logger.log('Selesai. Sekarang isi sheet "akun" (lihat SETUP.md), lalu Deploy sebagai Web app.');
}
/** Lupa sandi super admin? Isi EMAIL dan PASSWORD di bawah, lalu jalankan fungsi ini. */
function resetSuperAdmin() {
  const EMAIL = 'super@ikipreneur.test', PASSWORD = 'GANTI_SANDI_BARU';
  if (PASSWORD === 'GANTI_SANDI_BARU' || PASSWORD.length < 8) throw new Error('Isi PASSWORD (minimal 8 karakter) dulu.');
  const r = find_('akun', EMAIL), baru = { email: EMAIL, nama: 'Super Admin', nim: '', role: 'super_admin', aktif: true, avatar: '', sandi: mkSandi_(PASSWORD) };
  if (r) put_('akun', r._row, Object.assign(strip_(r), { role: 'super_admin', aktif: true, sandi: baru.sandi })); else put_('akun', null, baru);
  Logger.log('Super admin ' + EMAIL + ' siap dipakai.');
}
/** Membuat teks sandi ter-hash untuk ditempel manual di kolom "sandi" sheet akun. */
function cetakHash() {
  const PASSWORD = 'ISI_SANDI_DI_SINI';
  Logger.log(mkSandi_(PASSWORD));
}

// ===== Data awal =====
const SEED = {"site_settings":[{"id":1,"nama_a":"IKIP","nama_b":"RENEUR","tagline":"LABORATORIUM KEWIRAUSAHAAN DIGITAL","kampus":"IKIP PGRI BOJONEGORO","logo":null,"warna":"#0B2A6F","warna2":"#D4A53A","l_sub":"Laboratorium Kewirausahaan Digital IKIP PGRI Bojonegoro","l_slogan":"Dari Ide, Jadi Aksi!","l_desc":"Tempat belajar, berinovasi, dan mempraktikkan kewirausahaan untuk mahasiswa IKIP PGRI Bojonegoro.","l_btn":"Mulai Belajar","l_gambar":null,"l_latar":null,"l_fitur":true,"footer":"","d_sapa":"Halo, {nama}!","hero":"Mari belajar, berinovasi, dan wujudkan ide menjadi peluang nyata melalui kewirausahaan.","d_btn":"Mulai Jelajahi Fitur","d_gambar":null,"d_kutipan":"Kreativitas hari ini, peluang besar untuk masa depan.","d_penulis":"IKIPRENEUR","d_video":true,"d_produk":true,"d_pengumuman":true}],"menu_settings":[{"key":"beranda","label":"Beranda","deskripsi":"","ikon":"home","href":"dashboard.html","urutan":1,"aktif":true,"roles":["mahasiswa","admin","super_admin"]},{"key":"video","label":"Video Inspirasi","deskripsi":"Kisah dari pengusaha sukses","ikon":"play","href":"video-inspirasi.html","urutan":2,"aktif":true,"roles":["mahasiswa","admin","super_admin"]},{"key":"materi","label":"Materi Kewirausahaan","deskripsi":"Materi lengkap dan mudah dipahami","ikon":"book","href":"materi.html","urutan":3,"aktif":true,"roles":["mahasiswa","admin","super_admin"]},{"key":"pretest","label":"Pre Test","deskripsi":"Uji pengetahuan sebelum memulai","ikon":"doc","href":"segera.html?m=Pre%20Test","urutan":4,"aktif":false,"roles":["mahasiswa","admin","super_admin"]},{"key":"kuis","label":"Kuis & Game","deskripsi":"Belajar sambil bermain","ikon":"gamepad","href":"kuis-game.html","urutan":5,"aktif":true,"roles":["mahasiswa","admin","super_admin"]},{"key":"galeri","label":"Galeri Produk","deskripsi":"Lihat karya dan produk mahasiswa","ikon":"store","href":"galeri-produk.html","urutan":6,"aktif":true,"roles":["mahasiswa","admin","super_admin"]},{"key":"wiralive","label":"WiraLive (Jualan)","deskripsi":"Praktik jualan seperti TikTok Live","ikon":"video","href":"segera.html?m=WiraLive","urutan":7,"aktif":false,"roles":["mahasiswa","admin","super_admin"]},{"key":"tugas","label":"Pengumpulan Tugas","deskripsi":"Kumpulkan tugas perkuliahan","ikon":"folder","href":"pengumpulan-tugas.html","urutan":8,"aktif":true,"roles":["mahasiswa","admin","super_admin"]},{"key":"admin","label":"Admin (Nilai)","deskripsi":"","ikon":"gear","href":"admin.html","urutan":9,"aktif":true,"roles":["admin","super_admin"]},{"key":"pengaturan","label":"Pengaturan Web","deskripsi":"","ikon":"gear","href":"pengaturan.html","urutan":10,"aktif":true,"roles":["super_admin"]}],"videos":[{"id":1,"yt_id":"dDXUc5P2wpc","judul":null,"urutan":1},{"id":2,"yt_id":"7yUitsWTqho","judul":null,"urutan":2},{"id":3,"yt_id":"XWomJfEthUo","judul":null,"urutan":3},{"id":4,"yt_id":"Ra_YNuqFCU4","judul":null,"urutan":4},{"id":5,"yt_id":"eOwtRnJemrg","judul":null,"urutan":5}],"materi":[{"id":1,"judul":"Konsep dan Karakteristik Wirausaha","deskripsi":"Memahami pengertian kewirausahaan, perannya dalam ekonomi, dan ciri wirausahawan sukses.","subtopik":"Pengertian dan ruang lingkup kewirausahaan\nPeran wirausaha dalam perekonomian\nKarakteristik wirausahawan sukses","file_url":null,"urutan":1},{"id":2,"judul":"Mindset dan Motivasi Berwirausaha","deskripsi":"Membangun pola pikir, motivasi, dan keberanian mengambil risiko usaha.","subtopik":"Pola pikir wirausaha\nMotivasi dan keberanian mengambil risiko\nKreativitas dan inovasi","file_url":null,"urutan":2},{"id":3,"judul":"Identifikasi Peluang dan Ide Bisnis","deskripsi":"Menemukan peluang usaha dan menyaring ide bisnis yang layak dikembangkan.","subtopik":"Menemukan peluang usaha\nAnalisis kebutuhan pasar\nMenyaring ide bisnis","file_url":null,"urutan":3},{"id":4,"judul":"Business Model Canvas","deskripsi":"Merancang model bisnis dengan kerangka sembilan blok.","subtopik":"Sembilan blok BMC\nProposisi nilai\nMenyusun BMC usaha sendiri","file_url":null,"urutan":4},{"id":5,"judul":"Perencanaan dan Studi Kelayakan Usaha","deskripsi":"Menyusun rencana usaha dan menilai kelayakannya dari berbagai aspek.","subtopik":"Aspek pasar, teknis, dan keuangan\nMenyusun rencana usaha\nAnalisis SWOT","file_url":null,"urutan":5},{"id":6,"judul":"Pemasaran Digital dan Technopreneurship","deskripsi":"Memanfaatkan teknologi digital untuk memasarkan dan mengembangkan usaha.","subtopik":"Media sosial dan marketplace\nKonten dan live selling\nPemanfaatan teknologi dalam usaha","file_url":null,"urutan":6},{"id":7,"judul":"Manajemen Keuangan Usaha","deskripsi":"Mengelola modal, biaya, harga jual, dan pencatatan keuangan sederhana.","subtopik":"Modal dan biaya\nHarga pokok dan harga jual\nPencatatan keuangan sederhana","file_url":null,"urutan":7}],"produk":[{"id":1,"nama":"Keripik Pisang Manis Gurih","tim":"Tim EduSnack","kategori":"Makanan","gambar":"produk-1.jpg"},{"id":2,"nama":"Totebag Ecoprint Motif Lokal","tim":"KreatifIKIP","kategori":"Kerajinan","gambar":"produk-2.jpg"},{"id":3,"nama":"Minuman Herbal Daun Kelor","tim":"SehatKita","kategori":"Minuman","gambar":"produk-3.jpg"},{"id":4,"nama":"Tanaman Hias Mini Paket Edukasi","tim":"Grow","kategori":"Lainnya","gambar":"produk-4.jpg"}],"tugas":[{"id":1,"judul":"Tugas Modul 1: Profil Wirausahawan","deskripsi":null},{"id":2,"judul":"Tugas Modul 2: Identifikasi Ide Bisnis","deskripsi":null},{"id":3,"judul":"Tugas Modul 3: Business Model Canvas","deskripsi":null},{"id":4,"judul":"Laporan Praktik Jualan","deskripsi":null}],"pengumuman":[{"id":1,"judul":"Lomba Ide Bisnis Mahasiswa","tanggal":"20 Oktober 2026"},{"id":2,"judul":"Pengumpulan Tugas Modul 3","tanggal":"18 Oktober 2026"},{"id":3,"judul":"Live Selling Week","tanggal":"15 - 20 Oktober 2026"}],"soal_kuis":[{"id":1,"pertanyaan":"Orang yang berani mengambil risiko untuk membuka dan mengelola usaha disebut ...","a":"Konsumen","b":"Wirausahawan","c":"Distributor","d":"Kreditur","jawaban":"b"},{"id":2,"pertanyaan":"Kerangka sembilan blok untuk merancang model bisnis disebut ...","a":"SWOT","b":"Balanced Scorecard","c":"Business Model Canvas","d":"Break Even Point","jawaban":"c"},{"id":3,"pertanyaan":"Langkah awal yang umum dalam memulai usaha adalah ...","a":"Menentukan harga jual","b":"Mengidentifikasi peluang dan ide","c":"Membuat laporan pajak","d":"Mengiklankan produk","jawaban":"b"}]};
