// Menu Admin (dosen): nilai tugas, skor game, rekap, ekspor CSV
(async () => {
  await App.need('admin', 'super_admin'); await App.shell;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = d => new Date(d).toLocaleString('id-ID');
  const [a, b, c, d] = await Promise.all([
    db.from('pengumpulan').select('*,profiles(nama,nim),tugas(judul)').order('waktu', { ascending: false }),
    db.from('skor_game').select('*,profiles(nama,nim)').order('skor', { ascending: false }),
    db.from('profiles').select('id,nama,nim').eq('role', 'mahasiswa').order('nama'),
    db.from('tugas').select('id,judul').order('id')
  ]);
  const PG = a.data || [], SK = b.data || [], MS = c.data || [], TG = d.data || [];
  let tab = 'tugas', tf = '', qs = '', exp = { h: [], r: [] };
  const csv = (h, r) => [h, ...r].map(x => x.map(v => { v = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }).join(',')).join('\n');
  const tbl = (h, rows) => '<table class="tbl wide"><thead><tr>' + h.map(x => '<th>' + x + '</th>').join('') + '</tr></thead><tbody>' + rows + '</tbody></table>';
  const link = u => /^https?:\/\//i.test(u) ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">Buka</a>' : '-';
  const nm = p => p ? p.nama : '-', ni = p => p ? p.nim : '-';

  function draw() {
    [...$('#tabs').children].forEach(x => x.classList.toggle('on', x.dataset.t === tab));
    $('#msg').textContent = '';
    let h;
    if (tab === 'tugas') {
      $('#tools').innerHTML = '<select id="tf" aria-label="Filter tugas"><option value="">Semua tugas</option>' + TG.map(t => '<option value="' + t.id + '"' + (String(t.id) === tf ? ' selected' : '') + '>' + esc(t.judul) + '</option>').join('') + '</select><input id="qs" type="search" placeholder="Cari nama atau NIM" value="' + esc(qs) + '"><button class="btn btn-line" id="ex" type="button">Ekspor CSV</button>';
      const r = PG.filter(x => (!tf || String(x.tugas_id) === tf) && (nm(x.profiles) + ' ' + ni(x.profiles)).toLowerCase().includes(qs.toLowerCase()));
      h = ['Nama', 'NIM', 'Tugas', 'Tautan', 'Waktu', 'Nilai', 'Komentar', ''];
      exp = { h: ['Nama', 'NIM', 'Tugas', 'Tautan', 'Waktu', 'Nilai', 'Komentar'], r: r.map(x => [nm(x.profiles), ni(x.profiles), x.tugas && x.tugas.judul, x.tautan, fmt(x.waktu), x.nilai, x.komentar]) };
      $('#out').innerHTML = r.length ? tbl(h, r.map(x => '<tr data-id="' + x.id + '"><td>' + esc(nm(x.profiles)) + '</td><td>' + esc(ni(x.profiles)) + '</td><td>' + esc(x.tugas && x.tugas.judul) + '</td><td>' + link(x.tautan) + '</td><td>' + esc(fmt(x.waktu)) + '</td><td><input class="nl" type="number" min="0" max="100" value="' + esc(x.nilai == null ? '' : x.nilai) + '" aria-label="Nilai"></td><td><input class="kk" value="' + esc(x.komentar || '') + '" aria-label="Komentar"></td><td><button class="btn btn-navy sv" type="button">Simpan</button></td></tr>').join('')) : '<p class="empty">Belum ada pengumpulan.</p>';
    } else if (tab === 'skor') {
      const n = SK.length, mx = n ? Math.max(...SK.map(x => x.skor)) : 0, av = n ? Math.round(SK.reduce((s, x) => s + x.skor, 0) / n) : 0;
      $('#tools').innerHTML = '<span>Percobaan: <b>' + n + '</b></span><span>Tertinggi: <b>' + mx + '</b></span><span>Rata-rata: <b>' + av + '</b></span><button class="btn btn-line" id="ex" type="button">Ekspor CSV</button>';
      h = ['Nama', 'NIM', 'Skor', 'Waktu'];
      exp = { h, r: SK.map(x => [nm(x.profiles), ni(x.profiles), x.skor, fmt(x.waktu)]) };
      $('#out').innerHTML = n ? tbl(h, SK.map(x => '<tr><td>' + esc(nm(x.profiles)) + '</td><td>' + esc(ni(x.profiles)) + '</td><td>' + x.skor + '</td><td>' + esc(fmt(x.waktu)) + '</td></tr>').join('')) : '<p class="empty">Belum ada skor.</p>';
    } else {
      $('#tools').innerHTML = '<button class="btn btn-line" id="ex" type="button">Ekspor CSV</button>';
      h = ['Nama', 'NIM', 'Tugas terkumpul', 'Rata-rata nilai tugas', 'Skor game tertinggi'];
      const rows = MS.map(m => {
        const p = PG.filter(x => x.user_id === m.id), nl = p.filter(x => x.nilai != null), s = SK.filter(x => x.user_id === m.id);
        return [m.nama, m.nim, new Set(p.map(x => x.tugas_id)).size + ' / ' + TG.length, nl.length ? Math.round(nl.reduce((t, x) => t + Number(x.nilai), 0) / nl.length) : '-', s.length ? Math.max(...s.map(x => x.skor)) : '-'];
      });
      exp = { h, r: rows };
      $('#out').innerHTML = rows.length ? tbl(h, rows.map(r => '<tr>' + r.map(v => '<td>' + esc(v) + '</td>').join('') + '</tr>').join('')) : '<p class="empty">Belum ada mahasiswa terdaftar.</p>';
    }
  }
  $('#tabs').addEventListener('click', e => { const x = e.target.closest('.chip'); if (x) { tab = x.dataset.t; draw(); } });
  $('#tools').addEventListener('input', e => { if (e.target.id === 'qs') { qs = e.target.value; const p = e.target.selectionStart; draw(); const i = $('#qs'); i.focus(); i.setSelectionRange(p, p); } });
  $('#tools').addEventListener('change', e => { if (e.target.id === 'tf') { tf = e.target.value; draw(); } });
  $('#tools').addEventListener('click', e => {
    if (!e.target.closest('#ex')) return;
    const u = URL.createObjectURL(new Blob(['\ufeff' + csv(exp.h, exp.r)], { type: 'text/csv;charset=utf-8' }));
    const l = document.createElement('a'); l.href = u; l.download = 'ikipreneur-' + tab + '.csv'; l.click(); URL.revokeObjectURL(u);
  });
  $('#out').addEventListener('click', async e => {
    const bt = e.target.closest('.sv'); if (!bt) return;
    const tr = bt.closest('tr'), v = tr.querySelector('.nl').value;
    if (v !== '' && (isNaN(v) || v < 0 || v > 100)) { $('#msg').textContent = 'Nilai harus 0 sampai 100.'; return; }
    const o = { nilai: v === '' ? null : Number(v), komentar: tr.querySelector('.kk').value.trim() || null };
    const { error } = await db.from('pengumpulan').update(o).eq('id', tr.dataset.id);
    $('#msg').textContent = error ? 'Gagal menyimpan: ' + error.message : 'Nilai tersimpan.';
    if (!error) Object.assign(PG.find(x => String(x.id) === tr.dataset.id), o);
  });
  draw();
})();
