// Lapisan data: SEMUA data dan login ada di Google Spreadsheet lewat Apps Script (apps-script/Code.gs).
// Hak akses diperiksa di server; file ini hanya mengirim permintaan dan menyaring hasil untuk tampilan.
(function () {
  const URL_API = (window.IKIP_CONFIG || {}).SHEET_URL || '';
  const TK = 'ikipreneur_token';
  const clone = x => x == null ? x : JSON.parse(JSON.stringify(x));
  const token = () => { const t = localStorage.getItem(TK), x = t && Number(t.split('|')[1]); return x && x > Date.now() ? t : null; };
  const STATIC = ['menu_settings', 'site_settings', 'videos', 'materi', 'produk', 'tugas', 'pengumuman'], TTL = 120000;
  const mem = {}, fly = {};
  const drop = t => { delete mem[t]; try { sessionStorage.removeItem('ikip_c_' + t); } catch (e) {} };
  const dropAll = () => STATIC.forEach(drop);

  async function call(body) {
    if (!/^https?:\/\//.test(URL_API)) throw new Error('Spreadsheet belum disambungkan. Isi SHEET_URL di js/config.js (lihat SETUP.md).');
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 30000);
    let r;
    try { r = await fetch(URL_API, { method: 'POST', body: JSON.stringify(Object.assign({ session: token() }, body)), signal: ctl.signal }); }
    catch (e) { throw new Error(e.name === 'AbortError' ? 'Spreadsheet terlalu lama merespons. Coba lagi.' : 'Tidak bisa terhubung ke Spreadsheet. Periksa internet dan SHEET_URL di js/config.js.'); }
    finally { clearTimeout(tm); }
    let j;
    try { j = await r.json(); } catch (e) { throw new Error('Respons Spreadsheet tidak valid. Pastikan Apps Script di-deploy dengan akses "Anyone" dan URL berakhiran /exec.'); }
    if (!j.ok) {
      if (j.code === 'AUTH') { localStorage.removeItem(TK); dropAll(); if (document.body.dataset.page) location.replace('login.html?e=sesi'); }
      throw new Error(j.error || 'Gagal.');
    }
    return j.data;
  }

  async function rowsOf(t) {
    if (t === 'soal_publik') return call({ a: 'soal_publik' });
    if (t === 'profiles') return call({ a: 'profiles' });
    if (STATIC.includes(t)) {
      if (mem[t] && Date.now() - mem[t].ts < TTL) return clone(mem[t].rows);
      try { const c = JSON.parse(sessionStorage.getItem('ikip_c_' + t)); if (c && Date.now() - c.ts < TTL) { mem[t] = c; return clone(c.rows); } } catch (e) {}
    }
    if (!fly[t]) fly[t] = call({ a: 'list', t }).finally(() => { delete fly[t]; });
    const rows = await fly[t];
    if (STATIC.includes(t)) { mem[t] = { ts: Date.now(), rows }; try { sessionStorage.setItem('ikip_c_' + t, JSON.stringify(mem[t])); } catch (e) {} }
    return clone(rows);
  }
  const pick = (o, ks) => { const r = {}; ks.forEach(k => { if (k in o) r[k] = o[k]; }); return r; };
  const FK = { profiles: 'user_id', tugas: 'tugas_id' };

  class Q {
    constructor(t) { this.t = t; this.op = 'select'; this.f = []; this.o = null; this.l = null; this.sel = '*'; this.pay = null; this.one = false; }
    select(s) { this.sel = s || '*'; return this; }
    insert(o) { this.op = 'insert'; this.pay = o; return this; }
    update(o) { this.op = 'update'; this.pay = o; return this; }
    delete() { this.op = 'delete'; return this; }
    eq(c, v) { this.f.push([c, v]); return this; }
    order(c, o) { this.o = [c, !(o && o.ascending === false)]; return this; }
    limit(n) { this.l = n; return this; }
    maybeSingle() { this.one = true; return this; }
    then(a, b) { return Promise.resolve().then(() => this.run()).then(a, b); }
    async run() {
      try { return await this.exec(); }
      catch (e) { return { data: null, error: { message: e.message || String(e) } }; }
    }
    async exec() {
      const T = this.t, ok = { data: null, error: null };
      if (this.op === 'select') {
        const match = r => this.f.every(([c, v]) => r[c] === v || String(r[c]) === String(v));
        let rows = (await rowsOf(T)).filter(match);
        if (this.o) {
          const [c, asc] = this.o;
          rows = rows.slice().sort((a, b) => {
            const x = a[c], y = b[c];
            if (x == y) return 0; if (x == null) return 1; if (y == null) return -1;
            const d = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'id', { numeric: true });
            return asc ? d : -d;
          });
        }
        if (this.l != null) rows = rows.slice(0, this.l);
        const re = /(\w+)\(([^)]*)\)/g, emb = {};
        for (const m of this.sel.matchAll(re)) emb[m[1]] = await rowsOf(m[1]);
        const base = this.sel.replace(re, '').split(',').map(s => s.trim()).filter(Boolean);
        rows = rows.map(r => {
          const o = !base.length || base.includes('*') ? clone(r) : pick(r, base);
          for (const m of this.sel.matchAll(re)) { const x = (emb[m[1]] || []).find(y => y.id === r[FK[m[1]]]); o[m[1]] = x ? pick(x, m[2].split(',').map(s => s.trim())) : null; }
          return o;
        });
        return { data: this.one ? (rows[0] || null) : rows, error: null };
      }
      if (T === 'profiles' && this.op === 'update') { await call({ a: 'update_profil', patch: this.pay }); return ok; }
      if (this.op === 'insert') await call({ a: 'insert', t: T, row: this.pay });
      else if (this.op === 'update') await call({ a: 'update', t: T, where: this.f, patch: this.pay });
      else await call({ a: 'remove', t: T, where: this.f });
      drop(T);
      return ok;
    }
  }

  const wrap = async fn => { try { return { data: await fn(), error: null }; } catch (e) { return { data: null, error: { message: e.message } }; } };
  window.db = {
    from: t => new Q(t),
    auth: {
      async getSession() { const t = token(), e = t && t.split('|')[0]; return { data: { session: e ? { user: { id: e, email: e } } : null } }; },
      async signInWithPassword({ email, password }) {
        const r = await wrap(() => call({ a: 'login', email, password }));
        if (r.data) localStorage.setItem(TK, r.data.token);
        return r;
      },
      async signOut() { localStorage.removeItem(TK); dropAll(); return { error: null }; },
      updateUser: ({ password, oldPassword }) => wrap(() => call({ a: 'ganti_sandi', lama: oldPassword, baru: password }))
    },
    me: () => wrap(() => call({ a: 'me' })),
    rpc: (name, args) => name === 'submit_kuis' ? wrap(() => call({ a: 'submit_kuis', answers: (args && args.jwb) || {} })) : Promise.resolve({ data: null, error: { message: 'Fungsi tidak ada.' } }),
    // Khusus super admin: kelola akun (sandi di-hash di server)
    akun: {
      list: () => wrap(() => call({ a: 'akun_list' })),
      create: row => wrap(() => call({ a: 'akun_create', row })),
      update: (email, patch) => wrap(() => call({ a: 'akun_update', email, patch })),
      remove: email => wrap(() => call({ a: 'akun_remove', email }))
    },
    connected: /^https?:\/\//.test(URL_API),
    clearCache: dropAll
  };
})();
