// Penjaga halaman: wajib login. Sesi diperiksa dan profil diambil dari server (Spreadsheet).
const App = window.App = {};
const never = () => new Promise(() => {});
function pesan(html) {
  document.body.insertAdjacentHTML('afterbegin', '<div role="alert" style="padding:1rem;background:#FFE4E8;color:#C02640;font:700 14px Arial,sans-serif">' + html + '</div>');
}
App.ready = (async () => {
  if (typeof db === 'undefined') { pesan('Gagal memuat js/sheetdb.js. Pastikan folder js/ lengkap.'); return never(); }
  const { data: { session } } = await db.auth.getSession();
  if (!session) { location.replace('login.html'); return never(); }
  const { data: p, error } = await db.me();
  if (!p) {
    if (error && /Silakan login|Sesi|tidak aktif/i.test(error.message)) { await db.auth.signOut(); location.replace('login.html?e=sesi'); }
    else pesan('Tidak bisa memuat data: ' + U.esc(error ? error.message : 'tidak diketahui') + ' <button onclick="location.reload()" style="margin-left:.5rem">Coba lagi</button>');
    return never();
  }
  App.me = p;
  return p;
})();
App.need = (...roles) => App.ready.then(p => roles.includes(p.role) ? p : (location.replace('dashboard.html'), never()));
App.logout = async () => { await db.auth.signOut(); location.replace('index.html'); };
