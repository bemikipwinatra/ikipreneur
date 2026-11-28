// Pengaturan Web (super admin): identitas, halaman depan, dashboard, menu, konten, akun, dan info spreadsheet
(async () => {
  const me = await App.need('super_admin'); await App.shell;
  const $ = s => document.querySelector(s), esc = U.esc;
  const ICONS = ['home', 'play', 'book', 'doc', 'gamepad', 'store', 'video', 'folder', 'user', 'gear', 'calendar'];
  const ROLES = ['mahasiswa', 'admin', 'super_admin'];
  const G = t => ['@' + t];
  const HINT_IMG = ' (tautan gambar, atau nama file di folder img/)';
  // Format kolom: [nama_kolom, tipe, label, opsi]. Tipe: text, area, num, bool, sel, color, img, arr, email, pw
  const T = {
    site_id: { n: 'Identitas', tbl: 'site_settings', one: 1, pk: 'id', view: 'index.html', f: [
      G('Nama web'), ['nama_a', 'text', 'Nama bagian pertama (warna utama)'], ['nama_b', 'text', 'Nama bagian kedua (warna aksen)'],
      ['tagline', 'text', 'Tagline (di bawah nama)'], ['kampus', 'text', 'Nama kampus'],
      G('Logo dan warna'), ['logo', 'img', 'Logo' + HINT_IMG], ['warna', 'color', 'Warna utama'], ['warna2', 'color', 'Warna aksen'],
      G('Teks bawah halaman'), ['footer', 'text', 'Teks footer landing page (opsional)']] },
    site_depan: { n: 'Halaman Depan', tbl: 'site_settings', one: 1, pk: 'id', view: 'index.html', f: [
      G('Teks'), ['l_sub', 'text', 'Subjudul'], ['l_slogan', 'text', 'Slogan'], ['l_desc', 'area', 'Deskripsi'], ['l_btn', 'text', 'Teks tombol utama'],
      G('Gambar'), ['l_gambar', 'img', 'Gambar utama / mahasiswa' + HINT_IMG], ['l_latar', 'img', 'Gambar latar / gedung' + HINT_IMG],
      G('Tampilan'), ['l_fitur', 'bool', 'Tampilkan daftar fitur di bawah']] },
    site_dash: { n: 'Dashboard', tbl: 'site_settings', one: 1, pk: 'id', view: 'dashboard.html', f: [
      G('Sambutan'), ['d_sapa', 'text', 'Sapaan (gunakan {nama} untuk nama pengguna)'], ['hero', 'area', 'Deskripsi sambutan'], ['d_btn', 'text', 'Teks tombol'],
      ['d_kutipan', 'text', 'Kutipan'], ['d_penulis', 'text', 'Penulis kutipan'], ['d_gambar', 'img', 'Ilustrasi sambutan' + HINT_IMG],
      G('Bagian yang ditampilkan'), ['d_pengumuman', 'bool', 'Pengumuman'], ['d_video', 'bool', 'Video terbaru'], ['d_produk', 'bool', 'Produk mahasiswa']] },
    menu_settings: { n: 'Menu', add: 'Tambah menu', pk: 'key', ord: 'urutan', cols: ['label', 'href', 'urutan', 'aktif', 'roles'], f: [
      ['key', 'text', 'Kunci unik (huruf kecil, tanpa spasi)'], ['label', 'text', 'Nama menu'], ['deskripsi', 'text', 'Deskripsi singkat'], ['ikon', 'sel', 'Ikon', ICONS],
      ['href', 'text', 'Tautan halaman (mis. video-inspirasi.html)'], ['urutan', 'num', 'Urutan'], ['aktif', 'bool', 'Tampilkan menu'], ['roles', 'arr', 'Boleh dilihat oleh (pisahkan koma: mahasiswa,admin,super_admin)']] },
    videos: { n: 'Video', add: 'Tambah video', pk: 'id', ord: 'urutan', cols: ['yt_id', 'judul', 'urutan'], f: [['yt_id', 'text', 'ID video YouTube (kode setelah youtu.be/)'], ['judul', 'text', 'Judul (kosong = otomatis dari YouTube)'], ['urutan', 'num', 'Urutan']] },
    materi: { n: 'Materi', add: 'Tambah materi', pk: 'id', ord: 'urutan', cols: ['judul', 'file_url', 'urutan'], f: [['judul', 'text', 'Judul'], ['deskripsi', 'area', 'Deskripsi'], ['subtopik', 'area', 'Isi materi (satu baris satu poin)'], ['file_url', 'text', 'Tautan materi (Google Drive/https://... atau materi/modul-1.pdf)'], ['urutan', 'num', 'Urutan']] },
    produk: { n: 'Produk', add: 'Tambah produk', pk: 'id', cols: ['nama', 'tim', 'kategori'], f: [['nama', 'text', 'Nama produk'], ['tim', 'text', 'Nama tim'], ['kategori', 'text', 'Kategori'], ['gambar', 'img', 'Foto produk' + HINT_IMG]] },
    tugas: { n: 'Tugas', add: 'Tambah tugas', pk: 'id', cols: ['judul'], f: [['judul', 'text', 'Judul tugas'], ['deskripsi', 'area', 'Petunjuk tugas']] },
    soal_kuis: { n: 'Soal Kuis', add: 'Tambah soal', pk: 'id', cols: ['pertanyaan', 'jawaban'], f: [['pertanyaan', 'area', 'Pertanyaan'], ['a', 'text', 'Pilihan A'], ['b', 'text', 'Pilihan B'], ['c', 'text', 'Pilihan C'], ['d', 'text', 'Pilihan D'], ['jawaban', 'sel', 'Jawaban benar', ['a', 'b', 'c', 'd']]] },
    pengumuman: { n: 'Pengumuman', add: 'Tambah pengumuman', pk: 'id', cols: ['judul', 'tanggal'], f: [['judul', 'text', 'Judul'], ['tanggal', 'text', 'Tanggal (teks bebas)']] },
    akun: { n: 'Akun', add: 'Tambah akun', pk: 'email', akun: 1, cols: ['nama', 'email', 'nim', 'role', 'aktif'],
      f: [['nama', 'text', 'Nama'], ['nim', 'text', 'NIM / NIDN'], ['role', 'sel', 'Role', ROLES], ['aktif', 'bool', 'Akun aktif'], ['avatar', 'text', 'Tautan foto (opsional)'], ['password', 'pw', 'Sandi baru (kosongkan bila tidak diganti)']],
      fadd: [['email', 'email', 'Email'], ['password', 'pw', 'Sandi (min. 8 karakter)'], ['nama', 'text', 'Nama'], ['nim', 'text', 'NIM / NIDN'], ['role', 'sel', 'Role', ROLES], ['avatar', 'text', 'Tautan foto (opsional)']] },
    sheet: { n: 'Spreadsheet', special: 1 }
  };
  let cur = 'site_id', rows = [], ed = null, open = false;
  const tb = c => c.tbl || cur;
  const say = (t, bad) => { const m = $('#msg'); m.className = 'msg' + (bad ? ' err' : ''); m.textContent = t; };
  const fields = () => { const c = T[cur]; return !ed && c.fadd ? c.fadd : c.f; };

  async function load() {
    const c = T[cur];
    if (c.special) { rows = []; ed = null; open = false; return draw(); }
    say('');
    const { data, error } = c.akun ? await db.akun.list() : await db.from(tb(c)).select('*').order(c.ord || c.pk || 'id');
    if (error) say('Gagal memuat: ' + error.message, 1);
    rows = data || [];
    ed = c.one ? rows[0] || null : null; open = !!c.one;
    draw();
  }
  function field([k, t, l, o]) {
    if (k[0] === '@') return '<h4 class="grp">' + esc(k.slice(1)) + '</h4>';
    const c = T[cur], lb = esc(l || k), v = ed ? ed[k] : (t === 'bool' ? true : t === 'arr' ? ROLES : '');
    if (t === 'bool') return '<label class="ck"><input type="checkbox" name="' + k + '"' + (v ? ' checked' : '') + '> ' + lb + '</label>';
    if (t === 'sel') return '<label>' + lb + '<select name="' + k + '">' + o.map(x => '<option' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></label>';
    if (t === 'area') return '<label>' + lb + '<textarea name="' + k + '" rows="3">' + esc(v) + '</textarea></label>';
    if (t === 'color') return '<label>' + lb + '<input type="color" name="' + k + '" value="' + (/^#[0-9a-f]{6}$/i.test(v) ? v : '#000000') + '"></label>';
    const dis = ed && k === c.pk && c.pk !== 'id' ? ' disabled' : '';
    const val = Array.isArray(v) ? v.join(',') : v;
    const ty = t === 'num' ? 'number' : t === 'pw' ? 'password' : t === 'email' ? 'email' : 'text';
    const inp = '<input name="' + k + '" type="' + ty + '" value="' + (t === 'pw' ? '' : esc(val)) + '"' + dis + (t === 'pw' ? ' autocomplete="new-password"' : '') + (t === 'img' ? ' placeholder="https://... atau nama-file.png" data-prev="1"' : '') + '>';
    return '<label>' + lb + inp + '</label>' + (t === 'img' ? '<img class="pv" alt="" data-v="' + k + '">' : '');
  }
  const cell = v => esc(Array.isArray(v) ? v.join(', ') : v === true ? 'ya' : v === false ? 'tidak' : String(v == null ? '' : v).slice(0, 70));
  function draw() {
    const c = T[cur];
    $('#tabs').innerHTML = Object.keys(T).map(k => '<button type="button" class="chip' + (k === cur ? ' on' : '') + '" data-t="' + k + '">' + T[k].n + '</button>').join('');
    const f = $('#frm'), add = $('#add');
    if (c.special) {
      const C = window.IKIP_CONFIG || {};
      $('#tbl').innerHTML = '<div class="form" style="max-width:560px"><h3>Spreadsheet</h3><p class="empty">Seluruh data web, termasuk akun dan sandi ter-hash, tersimpan di Google Spreadsheet. Status: <b>' + (db.connected ? 'tersambung' : 'BELUM tersambung (isi SHEET_URL di js/config.js)') + '</b>. Data bisa juga diedit langsung di spreadsheet.</p><div class="tools">' +
        (C.SHEET_EDIT_URL && /^https:\/\//.test(C.SHEET_EDIT_URL) ? '<a class="btn btn-gold" href="' + esc(C.SHEET_EDIT_URL) + '" target="_blank" rel="noopener">Buka spreadsheet</a>' : '') +
        '<button class="btn btn-line" id="rf" type="button">Muat ulang data</button></div></div>';
      add.style.display = 'none'; f.style.display = 'none'; return;
    }
    $('#tbl').innerHTML = c.one ? '<p class="empty" style="margin-bottom:1rem">Perubahan berlaku di seluruh web. <a href="' + c.view + '" target="_blank" rel="noopener" style="color:var(--navy);font-weight:600">Buka halaman untuk melihat hasilnya</a></p>'
      : (rows.length ? '<table class="tbl wide"><thead><tr>' + c.cols.map(x => '<th>' + x + '</th>').join('') + '<th></th></tr></thead><tbody>' +
        rows.map(r => '<tr>' + c.cols.map(x => '<td>' + cell(r[x]) + '</td>').join('') + '<td class="act"><button class="btn btn-line ed" type="button" data-k="' + esc(r[c.pk]) + '">Ubah</button>' + (c.akun && r.email === me.email ? '' : ' <button class="btn btn-line dl" type="button" data-k="' + esc(r[c.pk]) + '">Hapus</button>') + '</td></tr>').join('') + '</tbody></table>' : '<p class="empty">Belum ada data.</p>');
    add.textContent = c.add || 'Tambah baru';
    add.style.display = c.one ? 'none' : '';
    f.style.display = open ? '' : 'none';
    f.innerHTML = open ? '<h3>' + (c.one ? c.n : (ed ? 'Ubah' : (c.add || 'Tambah'))) + '</h3>' + fields().map(field).join('') + '<div class="tools"><button class="btn btn-gold" type="submit">Simpan</button>' + (c.one ? '' : '<button class="btn btn-line" id="cancel" type="button">Batal</button>') + '</div>' : '';
    if (open) f.querySelectorAll('img[data-v]').forEach(im => { im.src = U.src(f.elements[im.dataset.v].value) || ''; });
    paint();
  }
  $('#tabs').addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) { cur = b.dataset.t; load(); } });
  $('#add').onclick = () => { ed = null; open = true; say(''); draw(); };
  $('#frm').addEventListener('click', e => { if (e.target.id === 'cancel') { open = false; draw(); } });
  $('#frm').addEventListener('input', e => {   // pratinjau gambar langsung saat tautan diketik
    if (!e.target.dataset.prev) return;
    $('#frm').querySelector('img[data-v="' + e.target.name + '"]').src = U.src(e.target.value.trim()) || '';
  });
  $('#tbl').addEventListener('click', async e => {
    const c = T[cur], b = e.target.closest('button'); if (!b) return;
    if (b.id === 'rf') { db.clearCache(); location.reload(); return; }
    const r = rows.find(x => String(x[c.pk]) === b.dataset.k); if (!r) return;
    if (b.classList.contains('ed')) { ed = r; open = true; say(''); draw(); $('#frm').scrollIntoView({ behavior: 'smooth' }); }
    if (b.classList.contains('dl') && confirm('Hapus data ini? Tindakan tidak bisa dibatalkan.')) {
      const { error } = c.akun ? await db.akun.remove(r.email) : await db.from(tb(c)).delete().eq(c.pk, r[c.pk]);
      say(error ? 'Gagal menghapus: ' + error.message : 'Data dihapus.', !!error); if (!error) load();
    }
  });
  $('#frm').addEventListener('submit', async e => {
    e.preventDefault();
    const c = T[cur], f = e.target, o = {}, btn = f.querySelector('button[type=submit]');
    fields().forEach(([k, t]) => {
      if (k[0] === '@') return;
      const el = f.elements[k]; if (!el || el.disabled) return;
      let v = t === 'bool' ? el.checked : (t === 'pw' ? el.value : el.value.trim());
      if (t === 'num') v = v === '' ? null : Number(v);
      if (t === 'arr') v = v.split(',').map(s => s.trim()).filter(Boolean);
      if (v === '') v = null;
      o[k] = v;
    });
    if (!ed) Object.keys(o).forEach(k => { if (o[k] === null || (Array.isArray(o[k]) && !o[k].length)) delete o[k]; }); // data baru: kolom kosong memakai nilai bawaan
    if (c.tbl && ['warna', 'warna2'].some(k => k in o && !/^#[0-9a-f]{6}$/i.test(o[k] || ''))) return say('Warna harus berformat #RRGGBB.', 1);
    if (cur === 'menu_settings' && !ed && !/^[a-z0-9_-]+$/.test(o.key || '')) return say('Kunci hanya boleh huruf kecil, angka, - dan _.', 1);
    btn.disabled = true; say('Menyimpan...');
    let error;
    if (c.akun) ({ error } = ed ? await db.akun.update(ed.email, o) : await db.akun.create(o));
    else ({ error } = ed ? await db.from(tb(c)).update(o).eq(c.pk, ed[c.pk]) : await db.from(tb(c)).insert(o));
    btn.disabled = false;
    if (error) return say('Gagal menyimpan: ' + error.message, 1);
    open = !!c.one; await load(); say('Tersimpan.');
  });
  load();
})();
