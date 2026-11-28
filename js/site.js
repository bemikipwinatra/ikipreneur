// Pengaturan situs (nama, logo, warna, teks, gambar) dari tabel site_settings. Dipakai semua halaman.
window.Site = {
  async load() {
    const { data } = await db.from('site_settings').select('*').eq('id', 1).maybeSingle();
    return data || {};
  },
  brand(small) {
    return '<img class="brand-logo" data-img="logo" src="img/logo.png" alt=""><span><b class="wm"><span data-set="nama_a">IKIP</span><i data-set="nama_b">RENEUR</i></b>' +
      (small ? '<small><span data-set="tagline">LABORATORIUM KEWIRAUSAHAAN DIGITAL</span><br><span data-set="kampus">IKIP PGRI BOJONEGORO</span></small>' : '') + '</span>';
  },
  // Terapkan ke elemen: [data-set]=teks, [data-img]=gambar, [data-show]=tampil/sembunyi
  apply(st, me) {
    st = st || {};
    const r = document.documentElement.style, hex = /^#[0-9a-f]{6}$/i;
    const light = h => '#' + [1, 3, 5].map(i => { const c = parseInt(h.substr(i, 2), 16); return Math.round(c + (255 - c) * .45).toString(16).padStart(2, '0'); }).join('');
    if (hex.test(st.warna || '')) r.setProperty('--navy', st.warna);
    if (hex.test(st.warna2 || '')) { r.setProperty('--gold', st.warna2); r.setProperty('--goldg', 'linear-gradient(135deg,' + light(st.warna2) + ',' + st.warna2 + ')'); }
    document.title = document.title.replace('IKIPRENEUR', (st.nama_a || 'IKIP') + (st.nama_b || 'RENEUR'));
    document.querySelectorAll('[data-set]').forEach(e => {
      let v = st[e.dataset.set]; if (v == null || v === '') return;
      v = String(v); if (me) v = v.replace('{nama}', me.nama || ''); e.textContent = v;
    });
    document.querySelectorAll('[data-img]').forEach(e => { const v = U.src(st[e.dataset.img]); if (v) e.src = v; });
    document.querySelectorAll('[data-show]').forEach(e => { if (st[e.dataset.show] === false) e.hidden = true; });
  }
};
