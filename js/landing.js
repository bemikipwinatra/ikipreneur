// Landing page (sebelum login): isi dari pengaturan, semua tombol menuju login
(async () => {
  const st = await Site.load();
  Site.apply(st);
  const { data: m } = await db.from('menu_settings').select('*').eq('aktif', true).order('urutan');
  const items = (m || []).filter(x => (x.roles || []).includes('mahasiswa') && !['beranda', 'admin', 'pengaturan'].includes(x.key));
  document.getElementById('strip').innerHTML = items.map(x =>
    '<a href="login.html"><span class="tile" data-i="' + U.esc(x.ikon) + '"></span><b>' + U.esc(x.label) + '</b><small>' + U.esc(x.deskripsi) + '</small></a>').join('');
  paint();
})();
