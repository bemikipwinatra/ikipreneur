// Edit profil: nama, NIM, foto (tautan), dan kata sandi. Tersimpan di Spreadsheet.
(async () => {
  const me = await App.ready; await App.shell;
  const $ = s => document.querySelector(s), f = $('#pf');
  const say = (id, t, bad) => { const m = $(id); m.className = 'msg' + (bad ? ' err' : ''); m.textContent = t; };
  $('#pem').value = me.email || '';
  f.nama.value = me.nama || ''; f.nim.value = me.nim || ''; f.avatar.value = me.avatar || '';
  const show = () => { $('#pav').src = U.src(f.avatar.value.trim()) || 'img/avatar-mahasiswa.png'; };
  show();
  f.avatar.addEventListener('input', show);
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const { error } = await db.from('profiles').update({ nama: f.nama.value.trim(), nim: f.nim.value.trim() || null, avatar: f.avatar.value.trim() || null }).eq('id', me.id);
    if (error) return say('#msg1', 'Gagal menyimpan: ' + error.message, 1);
    say('#msg1', 'Profil tersimpan.'); setTimeout(() => location.reload(), 500);
  });
  $('#pw').addEventListener('submit', async e => {
    e.preventDefault();
    const w = e.target;
    if (w.baru.value !== w.ulang.value) return say('#msg2', 'Kata sandi baru tidak sama.', 1);
    const { error } = await db.auth.updateUser({ password: w.baru.value, oldPassword: w.lama.value });
    if (error) return say('#msg2', error.message, 1);
    w.reset(); say('#msg2', 'Kata sandi berhasil diganti.');
  });
})();
