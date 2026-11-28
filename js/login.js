// Halaman login: sandi diperiksa di server (Spreadsheet), tidak ada akun di file ini.
(function () {
  const msg = document.getElementById('msg'), lf = document.getElementById('lf'), btn = lf.querySelector('button[type=submit]');
  const say = (t, bad) => { msg.className = 'msg' + (bad ? ' err' : ''); msg.textContent = t; };
  // Pasang penangan LEBIH DULU agar form tidak pernah terkirim sebagai permintaan biasa
  lf.addEventListener('submit', async e => {
    e.preventDefault();
    btn.disabled = true; say('Memproses... (pertama kali bisa beberapa detik)');
    const { error } = await db.auth.signInWithPassword({ email: lf.email.value.trim(), password: lf.password.value });
    if (error) { btn.disabled = false; return say(error.message, true); }
    location.replace('dashboard.html');
  });
  const e = new URLSearchParams(location.search).get('e');
  if (e === 'sesi') say('Sesi berakhir. Silakan login lagi.', true);
  if (!db.connected) say('Spreadsheet belum disambungkan. Isi SHEET_URL di js/config.js.', true);
  db.auth.getSession().then(({ data: { session } }) => { if (session && !e) location.replace('dashboard.html'); });
  Site.load().then(st => Site.apply(st));
})();
