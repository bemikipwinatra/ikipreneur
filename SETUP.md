# IKIPRENEUR - Panduan

Database satu-satunya adalah **Google Spreadsheet**. Login, hash sandi, dan hak akses dijalankan oleh Apps Script
(`apps-script/Code.gs`), bukan oleh file di web. Tidak ada akun atau sandi di file JS.

## A. Memasang (sekitar 10 menit)
1. Buat Google Sheets baru yang kosong. Nama bebas.
2. Menu Extensions > Apps Script. Hapus kode bawaan, tempel seluruh isi `apps-script/Code.gs`, lalu Save (Ctrl+S).
3. Di dropdown fungsi (atas editor) pilih **setup**, klik **Run**, lalu izinkan akses. Fungsi ini membuat semua tab
   dan mengisi data awal (menu, video, materi, produk, tugas, soal contoh).
4. Buka tab **akun**. Klik sel **A2** lalu tempel baris akun awal (kolom A sampai G: email, nama, nim, role, aktif, avatar, sandi).
   Kolom sandi berisi hash, bukan sandi asli.
5. Klik Deploy > New deployment > jenis **Web app**. Execute as: **Me**. Who has access: **Anyone**. Klik Deploy dan salin URL (berakhiran `/exec`).
6. Buka `js/config.js`, isi `SHEET_URL` dengan URL tadi. `SHEET_EDIT_URL` (tautan spreadsheet) opsional.
7. Jalankan web lewat Live Server atau hosting, lalu login.
Bila `Code.gs` diubah: Deploy > Manage deployments > ikon pensil > Version: New version > Deploy.

## B. Mengelola akun
- Login sebagai Super Admin, buka **Pengaturan Web > Akun**: tambah akun, ubah nama/NIM/role, nonaktifkan, reset sandi, atau hapus.
  Sandi yang diketik di sana di-hash oleh server dan tidak pernah disimpan sebagai teks asli.
- Setiap pengguna bisa mengganti sandi sendiri di **Edit profil** (klik nama di pojok kanan atas).
- Lupa sandi Super Admin: di editor Apps Script, isi `PASSWORD` di fungsi **resetSuperAdmin**, lalu Run.
- Menambah akun langsung di sheet: isi `PASSWORD` di fungsi **cetakHash**, Run, lihat hasilnya di Execution log,
  lalu tempel ke kolom `sandi`.
- Role: `mahasiswa`, `admin` (dosen), `super_admin`.

## C. Data tersimpan di mana
| Data | Tab di spreadsheet |
|---|---|
| Akun, role, hash sandi, foto profil (tautan) | akun |
| Pengaturan tampilan | site_settings |
| Menu | menu_settings |
| Video, materi, produk, tugas, pengumuman, soal kuis | videos, materi, produk, tugas, pengumuman, soal_kuis |
| Pengumpulan tugas dan nilai | pengumpulan |
| Skor kuis | skor_game |
Tidak ada Google Drive dari sisi web. Mahasiswa mengumpulkan tugas dengan **menempel tautan Google Drive** miliknya sendiri
(akses "Anyone with the link"). Gambar (logo, foto produk, foto profil) diisi dengan tautan gambar atau nama file di folder `img/`.
Tautan "bagikan" Google Drive otomatis diubah menjadi tautan gambar langsung.

## D. Keamanan dan batasan
- Sandi: SHA-256 dengan salt acak dan 300 putaran. Login memberi token yang ditandatangani server, berlaku 12 jam.
- Salah sandi 5 kali: akun dikunci 15 menit. Role dan hak akses diperiksa di server pada setiap permintaan.
- **Jangan bagikan akses edit atau lihat spreadsheet ke mahasiswa.** Tab akun berisi hash sandi.
- Pengumpulan tugas dan skor: mahasiswa hanya bisa membaca miliknya sendiri; hanya dosen dan super admin yang bisa menilai.
- Tiap permintaan ke Apps Script bisa 1 sampai 3 detik, jadi login pertama terasa agak lama. Data menu dan konten disimpan
  sementara di browser 2 menit. Tombol "Muat ulang data" di Pengaturan Web > Spreadsheet memaksa ambil ulang.
- Apps Script punya batas pemakaian harian dari Google. Untuk kelas kecil sampai menengah biasanya cukup.
- Video YouTube hanya tampil lewat Live Server atau hosting, bukan klik dua kali file HTML.
