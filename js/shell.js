// Sidebar sederhana dan topbar dengan menu akun (Edit profil, Keluar)
(function () {
  const page = document.body.dataset.page;
  if (!page || !window.App) return;
  const esc = U.esc;
  const RL = { mahasiswa: 'Mahasiswa', admin: 'Dosen', super_admin: 'Super Admin' };
  App.shell = App.ready.then(async me => {
    const [m, st] = await Promise.all([
      db.from('menu_settings').select('*').eq('aktif', true).order('urutan'),
      Site.load()
    ]);
    App.site = st;
    App.menu = (m.data || []).filter(x => (x.roles || []).includes(me.role));
    document.getElementById('side').innerHTML =
      '<a class="brand" href="dashboard.html">' + Site.brand(false) + '</a>' +
      '<nav class="snav" aria-label="Menu utama">' + App.menu.map(x =>
        '<a' + (x.key === page ? ' class="on" aria-current="page"' : '') + ' href="' + esc(x.href) + '"><span data-i="' + esc(x.ikon) + '"></span>' + esc(x.label) + '</a>').join('') + '</nav>' +
      '<nav class="snav bottom"><a href="#" id="keluar"><span data-i="logout"></span>Keluar</a></nav>';
    document.getElementById('top').innerHTML =
      '<button class="icon-btn only-m" id="toggle" aria-label="Buka menu" data-i="menu"></button><div class="grow"></div>' +
      '<div class="acct"><button class="me" id="me" type="button" aria-haspopup="true" aria-expanded="false"><img id="av" alt=""><span class="who"><b>' + esc(me.nama || 'Pengguna') + '</b><small>' + RL[me.role] + '</small></span><span data-i="chev"></span></button>' +
      '<div class="dd" id="dd" hidden><a href="profil.html">Edit profil</a><button type="button" id="keluar2">Keluar</button></div></div>';
    document.getElementById('av').src = U.src(me.avatar) || 'img/avatar-mahasiswa.png';
    const btn = document.getElementById('me'), dd = document.getElementById('dd');
    const close = () => { dd.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.onclick = e => { e.stopPropagation(); dd.hidden = !dd.hidden; btn.setAttribute('aria-expanded', String(!dd.hidden)); };
    document.addEventListener('click', e => { if (!e.target.closest('.acct')) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    document.getElementById('keluar').onclick = e => { e.preventDefault(); App.logout(); };
    document.getElementById('keluar2').onclick = () => App.logout();
    Site.apply(st, me);
    paint();
    return me;
  });
})();
