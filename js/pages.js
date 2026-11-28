// Render konten halaman dari database (beranda, video, materi, galeri, tugas)
(function () {
  if (!window.App) return;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const yt = id => 'https://img.youtube.com/vi/' + encodeURIComponent(id) + '/hqdefault.jpg';
  const img = g => U.src(g);
  const fmt = d => new Date(d).toLocaleString('id-ID');
  const list = async (t, o) => { const { data, error } = await db.from(t).select('*').order(o || 'id'); if (error) console.error(t, error.message); return data || []; };
  const M = {};
  const meta = (id, cb) => {
    if (M[id]) return cb(M[id]);
    fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id))
      .then(r => r.json()).then(d => { M[id] = d; cb(d); }).catch(() => {});
  };

  async function beranda(me) {
    const [vs, ps, an] = await Promise.all([list('videos', 'urutan'), list('produk'), list('pengumuman')]);
    $('#feats').innerHTML = App.menu.filter(m => !['beranda', 'admin', 'pengaturan'].includes(m.key)).map((m, i) =>
      '<a class="f" href="' + esc(m.href) + '"><span class="tile" data-i="' + esc(m.ikon) + '"></span><b>' + esc(m.label) + '</b><small>' + esc(m.deskripsi) + '</small></a>').join('');
    $('#dash-vids').innerHTML = vs.slice(0, 3).map((v, i) =>
      '<a href="video-inspirasi.html?v=' + i + '"><div class="th"><img src="' + yt(v.yt_id) + '" alt=""><span class="pl" data-i="play"></span></div><p>' + esc(v.judul || 'Video Inspirasi ' + (i + 1)) + '</p></a>').join('');
    [...$('#dash-vids').children].forEach((a, i) => { if (!vs[i].judul) meta(vs[i].yt_id, d => { a.querySelector('p').textContent = d.title; }); });
    $('#dash-prod').innerHTML = ps.slice(0, 4).map(p =>
      '<a href="galeri-produk.html"><div class="th"><img src="' + esc(img(p.gambar)) + '" alt=""></div><p>' + esc(p.nama) + '</p><small>oleh ' + esc(p.tim) + '</small></a>').join('');
    $('#ann').innerHTML = an.slice(-3).reverse().map(a =>
      '<li><span class="ai" data-i="calendar"></span><div><b>' + esc(a.judul) + '</b><small>' + esc(a.tanggal) + '</small></div></li>').join('') || '<li class="empty">Belum ada pengumuman.</li>';
  }

  async function video() {
    const vs = await list('videos', 'urutan');
    const vl = $('#vlist');
    if (!vs.length) { vl.innerHTML = '<p class="empty">Belum ada video.</p>'; return; }
    vl.innerHTML = vs.map((v, i) =>
      '<a href="#" class="vi" data-n="' + i + '"><div class="th"><img src="' + yt(v.yt_id) + '" alt=""><span class="pl" data-i="play"></span></div><div><p>' + esc(v.judul || 'Video Inspirasi ' + (i + 1)) + '</p><small>YouTube</small></div></a>').join('');
    const items = [...vl.children]; let cur = 0;
    const show = i => {
      cur = i;
      items.forEach((a, j) => a.classList.toggle('on', j === i));
      $('#player').src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(vs[i].yt_id) + '?rel=0';
      $('#ptitle').textContent = items[i].querySelector('p').textContent;
      $('#pby').textContent = items[i].querySelector('small').textContent;
      $('#pyt').href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(vs[i].yt_id);
    };
    vl.addEventListener('click', e => { const a = e.target.closest('.vi'); if (a) { e.preventDefault(); show(+a.dataset.n); } });
    vs.forEach((v, i) => meta(v.yt_id, d => {
      if (!v.judul) items[i].querySelector('p').textContent = d.title;
      items[i].querySelector('small').textContent = d.author_name;
      if (cur === i) show(i);
    }));
    const n = +new URLSearchParams(location.search).get('v');
    show(n >= 0 && n < vs.length ? n : 0);
  }

  async function materi() {
    const ms = await list('materi', 'urutan');
    $('#mlist').innerHTML = ms.map((m, i) =>
      '<article class="mc"><span class="mn">' + (i + 1) + '</span><div class="mt"><h3>' + esc(m.judul) + '</h3><p>' + esc(m.deskripsi) + '</p>' +
      (m.subtopik ? '<details><summary>Isi materi</summary><ul>' + String(m.subtopik).split('\n').filter(Boolean).map(s => '<li>' + esc(s) + '</li>').join('') + '</ul></details>' : '') + '</div>' +
      (/^(https?:\/\/|materi\/)/i.test(m.file_url || '')
        ? '<a class="btn btn-navy" href="' + esc(m.file_url) + '" target="_blank" rel="noopener">Buka</a>'
        : '<span class="st">Segera hadir</span>') + '</article>').join('') || '<p class="empty">Belum ada materi.</p>';
  }

  async function galeri() {
    const ps = await list('produk');
    const cats = ['Semua', ...new Set(ps.map(p => p.kategori || 'Lainnya'))];
    let cat = 'Semua', q = '';
    $('#chips').innerHTML = cats.map((c, i) => '<button type="button" class="chip' + (i ? '' : ' on') + '">' + esc(c) + '</button>').join('');
    const draw = () => {
      const r = ps.filter(p => (cat === 'Semua' || (p.kategori || 'Lainnya') === cat) && (p.nama + ' ' + (p.tim || '')).toLowerCase().includes(q));
      $('#pgrid').innerHTML = r.length ? r.map(p =>
        '<article class="pc"><div class="th"><img src="' + esc(img(p.gambar)) + '" alt="' + esc(p.nama) + '"></div><h3>' + esc(p.nama) + '</h3><small>oleh ' + esc(p.tim) + '</small><br><span class="tag2">' + esc(p.kategori) + '</span></article>').join('')
        : '<p class="empty">Produk tidak ditemukan.</p>';
    };
    $('#chips').addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b) return;
      cat = b.textContent; [...$('#chips').children].forEach(c => c.classList.toggle('on', c === b)); draw();
    });
    $('#q').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); draw(); });
    draw();
  }

  async function tugas(me) {
    const tg = await list('tugas');
    let H = [];
    const load = async () => {
      const { data } = await db.from('pengumpulan').select('*,tugas(judul)').eq('user_id', me.id).order('waktu', { ascending: false });
      H = data || [];
      $('#tlist').innerHTML = tg.map(t => {
        const h = H.filter(x => x.tugas_id === t.id), ok = h.length, nl = h.find(x => x.nilai != null);
        return '<div class="tl"><span>' + esc(t.judul) + '</span><span class="st' + (ok ? ' ok' : '') + '">' + (nl ? 'Nilai ' + nl.nilai : ok ? 'Sudah dikumpulkan' : 'Belum dikumpulkan') + '</span></div>';
      }).join('') || '<p class="empty">Belum ada tugas.</p>';
      $('#riwayat').innerHTML = H.length
        ? '<div class="scroll"><table class="tbl"><thead><tr><th>Tugas</th><th>Tautan</th><th>Waktu</th><th>Nilai</th><th>Komentar</th></tr></thead><tbody>' +
          H.map(h => '<tr><td>' + esc(h.tugas && h.tugas.judul) + '</td><td><a href="' + esc(h.tautan) + '" target="_blank" rel="noopener">Buka</a></td><td>' + esc(fmt(h.waktu)) + '</td><td>' + esc(h.nilai == null ? '-' : h.nilai) + '</td><td>' + esc(h.komentar || '') + '</td></tr>').join('') + '</tbody></table></div>'
        : '<p class="empty">Belum ada tugas yang dikumpulkan.</p>';
    };
    $('#fTugas').innerHTML = '<option value="">Pilih tugas</option>' + tg.map(t => '<option value="' + t.id + '">' + esc(t.judul) + '</option>').join('');
    await load();
    $('#form').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, msg = $('#msg'), u = f.tautan.value.trim();
      if (!f.tugas.value) { msg.textContent = 'Pilih tugas terlebih dahulu.'; return; }
      if (!/^https?:\/\//i.test(u)) { msg.textContent = 'Tautan harus diawali http:// atau https://'; return; }
      const { error } = await db.from('pengumpulan').insert({ tugas_id: +f.tugas.value, tautan: u, catatan: f.catatan.value.trim() || null });
      if (error) { msg.textContent = 'Gagal mengirim: ' + error.message; return; }
      f.reset(); msg.textContent = 'Tugas berhasil dikirim.'; load();
    });
  }

  App.ready.then(async me => {
    await App.shell;
    const k = document.body.dataset.page;
    const fn = { beranda, video, materi, galeri, tugas }[k];
    if (fn) await fn(me);
    paint();
  });
})();
