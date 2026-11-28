// Ikon inline (stroke) untuk elemen [data-i="nama"]; panggil paint() setelah merender elemen baru
const P = {
  play: '<circle cx="12" cy="12" r="10"/><path d="M10 8l6 4-6 4z" fill="currentColor"/>',
  book: '<path d="M2 4h7a3 3 0 013 3v13a2 2 0 00-2-2H2zM22 4h-7a3 3 0 00-3 3v13a2 2 0 012-2h8z"/>',
  doc: '<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6M8 13h8M8 17h8"/>',
  gamepad: '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10v5M4.5 12.5h5M15.5 11h.01M18 14h.01"/>',
  store: '<path d="M3 9l2-5h14l2 5M3 9a3 3 0 006 0 3 3 0 006 0 3 3 0 006 0M5 12v8h14v-8M10 20v-5h4v5"/>',
  video: '<rect x="2" y="6" width="14" height="12" rx="2"/><path d="M16 10l6-3v10l-6-3"/>',
  folder: '<path d="M3 6a2 2 0 012-2h4l2 3h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
  home: '<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4"/>',
  bell: '<path d="M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  logout: '<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>'
};
function paint(root) {
  (root || document).querySelectorAll('[data-i]').forEach(el => {
    if (el.dataset.p) return;
    el.dataset.p = 1;
    el.insertAdjacentHTML('afterbegin', '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[el.dataset.i] || '') + '</svg>');
  });
}
paint();
// Gambar yang belum ada disembunyikan, placeholder warna tetap tampil
const hideImg = i => { i.style.visibility = 'hidden'; i.classList.add('imgerr'); };
document.addEventListener('error', e => { if (e.target.tagName === 'IMG') hideImg(e.target); }, true);
document.querySelectorAll('img').forEach(i => { if (i.complete && !i.naturalWidth) hideImg(i); });
// Sidebar (layar kecil)
document.addEventListener('click', e => {
  const s = document.getElementById('side'); if (!s) return;
  if (e.target.closest('#toggle')) s.classList.toggle('open');
  else if (e.target.closest('.main')) s.classList.remove('open');
});

// Tabel menjadi kartu di layar kecil: beri label tiap sel dari judul kolomnya
function labelTables() {
  document.querySelectorAll('table.tbl').forEach(t => {
    const h = [...t.querySelectorAll('thead th')].map(x => x.textContent.trim());
    t.querySelectorAll('tbody tr').forEach(tr => [...tr.children].forEach((td, i) => { if (td.dataset.label === undefined) td.dataset.label = h[i] || ''; }));
  });
}
new MutationObserver(labelTables).observe(document.body, { childList: true, subtree: true });
labelTables();
