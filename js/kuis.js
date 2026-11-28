// Kuis & Game: soal dari view soal_publik (tanpa kunci), skor dihitung server lewat submit_kuis
(async () => {
  const me = await App.ready; await App.shell;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const box = $('#quiz'), T0 = 20;
  const [{ data: soal }, { data: best }] = await Promise.all([
    db.from('soal_publik').select('*').order('id'),
    db.from('skor_game').select('skor').eq('user_id', me.id).order('skor', { ascending: false }).limit(1)
  ]);
  $('#best').textContent = best && best.length ? best[0].skor : '-';
  if (!soal || !soal.length) { box.innerHTML = '<p class="empty">Belum ada soal. Hubungi dosen.</p>'; return; }
  let i = 0, jw = {}, t, left;
  const start = () => {
    box.innerHTML = '<p>' + soal.length + ' soal, ' + T0 + ' detik per soal. Skor dihitung otomatis.</p><button class="btn btn-gold" id="go">Mulai</button>';
    $('#go').onclick = () => { i = 0; jw = {}; next(); };
  };
  function next() {
    clearInterval(t);
    if (i >= soal.length) return done();
    const q = soal[i]; left = T0;
    box.innerHTML = '<p class="empty">Soal ' + (i + 1) + ' dari ' + soal.length + '</p><div class="timer"><i id="tm"></i></div><h2 class="qt">' + esc(q.pertanyaan) + '</h2>' +
      ['a', 'b', 'c', 'd'].map(k => '<button class="opt" data-k="' + k + '">' + k.toUpperCase() + '. ' + esc(q[k]) + '</button>').join('');
    box.querySelectorAll('.opt').forEach(b => b.onclick = () => { jw[q.id] = b.dataset.k; i++; next(); });
    t = setInterval(() => { left -= .25; $('#tm').style.width = (left / T0 * 100) + '%'; if (left <= 0) { i++; next(); } }, 250);
  }
  async function done() {
    box.innerHTML = '<p>Menghitung skor...</p>';
    const { data, error } = await db.rpc('submit_kuis', { jwb: jw });
    if (error) { box.innerHTML = '<p class="msg err">Gagal menyimpan skor: ' + esc(error.message) + '</p>'; return; }
    box.innerHTML = '<h2 class="qt">Skor kamu: ' + data + '</h2><button class="btn btn-gold" id="again">Main lagi</button>';
    $('#best').textContent = Math.max(+$('#best').textContent || 0, data);
    $('#again').onclick = start;
  }
  start(); paint();
})();
