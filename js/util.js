// Utilitas bersama: escape HTML dan penanganan sumber gambar (tautan, bukan unggahan)
window.U = {
  esc: s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
  // Izinkan hanya tautan http(s), jalur img/..., atau nama file di folder img/
  safe: v => /^(https?:\/\/\S+|img\/[\w.\-\/]+|[\w.\-]+)$/i.test(v || '') ? v : '',
  // Ubah tautan "bagikan" Google Drive menjadi tautan gambar langsung; nama file otomatis ke folder img/
  src(v) {
    v = this.safe(v); if (!v) return '';
    const m = /^https:\/\/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]+)/.exec(v);
    if (m) return 'https://lh3.googleusercontent.com/d/' + m[1];
    return /^[\w.\-]+$/.test(v) ? 'img/' + v : v;
  }
};
