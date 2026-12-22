"use strict";
/* PT Prayoga — Portal Klien Chat AI
   Forum chat WhatsApp-style dengan Nadia (Project Manager),
   Bima (Data Analyst), Sinta (UI/UX Designer). SEMUA info klien
   dikumpulkan lewat tanya-jawab chat — tidak ada formulir klien.
   Bila dibuka lewat jalankan.py, proyek + transkrip tersimpan di
   server lokal (SQLite data.db) dan otak AI memakai API key yang
   sudah dipasang CEO di komputer itu (key tidak pernah ke browser).
   Bila dibuka sebagai file://, data hanya di localStorage perangkat
   ini dan agent memakai mode template. */

var AGENTS = {
  nadia: { nama: "Nadia Prameswari", peran: "Project Manager", inisial: "N", cls: "nadia" },
  bima:  { nama: "Bima Aditya Nugraha", peran: "Data Analyst", inisial: "B", cls: "bima" },
  sinta: { nama: "Sinta Maharani", peran: "UI/UX Designer", inisial: "S", cls: "sinta" },
  sistem:{ nama: "PT Prayoga", peran: "Sistem", inisial: "P", cls: "sistem" }
};

function T(label, must, should, could, items) {
  return { label: label, must: must, should: should, could: could, items: items };
}
var TIPE = {
  kasir: T("Aplikasi Kasir / Point of Sale",
    ["Katalog produk & harga", "Keranjang dan pembayaran tunai/non-tunai", "Hitung kembalian otomatis", "Riwayat transaksi & omzet harian"],
    ["Stok berkurang otomatis", "Cetak/kirim struk"], ["Laporan produk terlaris", "Diskon & promo"],
    [["Kopi Susu", 15000], ["Nasi Ayam", 20000], ["Es Teh", 8000], ["Roti Bakar", 12000]]),
  absensi: T("Aplikasi Absensi",
    ["Check-in & check-out", "Daftar hadir per hari", "Rekap kehadiran per orang", "Catatan izin/sakit"],
    ["Pengingat jam masuk", "Ekspor rekap bulanan"], ["Foto/selfie saat absen", "Lokasi GPS"],
    [["Check-in", 0], ["Check-out", 0], ["Izin", 0], ["Rekap Bulan Ini", 0]]),
  toko: T("Toko Online",
    ["Katalog produk dengan foto & harga", "Keranjang belanja", "Checkout & data pembeli", "Daftar pesanan masuk"],
    ["Ongkir & metode pembayaran", "Promo/kode diskon"], ["Ulasan pembeli", "Notifikasi pesanan baru"],
    [["Produk A", 50000], ["Produk B", 75000], ["Produk C", 99000], ["Produk D", 125000]]),
  booking: T("Aplikasi Booking / Reservasi",
    ["Pilih layanan & jadwal", "Cegah jadwal bentrok (satu jam satu pelanggan)", "Data pemesan", "Daftar booking hari ini"],
    ["Pengingat sebelum jadwal", "Batal/ubah jadwal"], ["Pembayaran uang muka", "Pilih petugas favorit"],
    [["09.00", 0], ["10.00", 0], ["11.00", 0], ["13.00", 0]]),
  inventaris: T("Aplikasi Inventaris / Stok",
    ["Daftar barang & stok", "Tambah/kurang stok", "Peringatan stok menipis", "Pencarian barang"],
    ["Kategori barang", "Riwayat keluar-masuk"], ["Barcode", "Laporan nilai stok"],
    [["Beras 5 kg", 68000], ["Minyak 1 L", 19000], ["Gula 1 kg", 16000], ["Kopi 200 g", 45000]]),
  keuangan: T("Aplikasi Keuangan / Pembukuan / Invoice",
    ["Catat pemasukan & pengeluaran", "Buat invoice", "Status lunas/belum", "Ringkasan arus kas"],
    ["Kategori transaksi", "Ekspor laporan"], ["Pengingat tagihan", "Grafik bulanan"],
    [["Pemasukan", 0], ["Pengeluaran", 0], ["Invoice Baru", 0], ["Laporan", 0]]),
  perpustakaan: T("Aplikasi Perpustakaan",
    ["Katalog buku", "Pinjam & kembali", "Status tersedia/dipinjam", "Data anggota"],
    ["Denda keterlambatan", "Pencarian judul"], ["Reservasi buku", "Rekomendasi bacaan"],
    [["Katalog", 0], ["Pinjam Buku", 0], ["Pengembalian", 0], ["Anggota", 0]]),
  bengkel: T("Aplikasi Bengkel / Servis Kendaraan",
    ["Antrean servis", "Data pelanggan & kendaraan", "Status pengerjaan", "Biaya & riwayat servis"],
    ["Pengingat servis berikutnya", "Stok sparepart"], ["Foto kondisi kendaraan", "Notifikasi selesai"],
    [["Antrean", 0], ["Servis Baru", 0], ["Sparepart", 0], ["Riwayat", 0]]),
  salon: T("Aplikasi Salon / Kecantikan",
    ["Daftar perawatan & harga", "Jadwal terapis/stylist", "Data pelanggan", "Riwayat kunjungan"],
    ["Promo paket perawatan", "Pengingat jadwal"], ["Poin loyalitas", "Galeri hasil"],
    [["Potong Rambut", 50000], ["Creambath", 90000], ["Facial", 150000], ["Manicure", 75000]]),
  chat: T("Website Chat & Forum",
    ["Ruang obrolan (Umum, Pengumuman, Bantuan)", "Login pengguna", "Kirim & terima pesan real-time (polling)", "Riwayat pesan tersimpan"],
    ["Nama tampil & avatar inisial", "Moderasi admin"], ["Reaksi emoji", "Lampiran gambar"],
    [["Ruang Umum", 0], ["Pengumuman", 0], ["Bantuan", 0], ["Kirim Pesan", 0]]),
  perusahaan: T("Website Profil Perusahaan / Landing Page",
    ["Beranda & profil usaha", "Layanan/produk unggulan", "Testimoni", "Kontak & tombol WhatsApp"],
    ["Galeri foto", "FAQ"], ["Blog artikel", "Formulir penawaran"],
    [["Layanan Kami", 0], ["Tentang Kami", 0], ["Testimoni", 0], ["Hubungi Kami", 0]]),
  portofolio: T("Website Portofolio",
    ["Profil & keahlian", "Galeri karya", "Pengalaman", "Kontak"],
    ["Unduh CV", "Testimoni klien"], ["Blog pribadi", "Harga jasa (setelah persetujuan pemilik)"],
    [["Karya 1", 0], ["Karya 2", 0], ["Keahlian", 0], ["Kontak", 0]]),
  blog: T("Website Blog / Berita",
    ["Daftar artikel", "Halaman baca artikel", "Kategori & pencarian", "Artikel populer"],
    ["Komentar pembaca", "Newsletter"], ["Jadwal terbit", "Multi-penulis"],
    [["Artikel Terbaru", 0], ["Kategori", 0], ["Populer", 0], ["Cari Artikel", 0]]),
  restoran: T("Website Restoran / Kafe",
    ["Menu makanan & minuman", "Foto & harga menu", "Jam buka & lokasi", "Reservasi/kontak"],
    ["Promo hari ini", "Testimoni"], ["Pesan antar", "Menu musiman"],
    [["Nasi Ayam", 20000], ["Mie Goreng", 18000], ["Kopi Susu", 15000], ["Es Teh", 8000]]),
  sekolah: T("Website Sekolah / Kursus",
    ["Profil sekolah/lembaga", "Program & kelas", "Jadwal & biaya info umum", "Pendaftaran/kontak"],
    ["Galeri kegiatan", "Berita sekolah"], ["Portal siswa", "Materi online"],
    [["Program", 0], ["Jadwal Kelas", 0], ["Galeri", 0], ["Daftar", 0]]),
  klinik: T("Website Klinik / Layanan Kesehatan",
    ["Layanan & poli", "Jadwal dokter", "Info pendaftaran", "Kontak & lokasi"],
    ["Artikel kesehatan", "FAQ pasien"], ["Antrean online", "Pengingat kontrol"],
    [["Poli Umum", 0], ["Poli Gigi", 0], ["Jadwal Dokter", 0], ["Daftar", 0]]),
  properti: T("Website Properti",
    ["Katalog properti", "Foto, harga & lokasi", "Filter tipe/area", "Kontak agen"],
    ["Peta lokasi", "Simulasi KPR"], ["Tur virtual", "Favorit"],
    [["Rumah Tipe 36", 0], ["Rumah Tipe 45", 0], ["Tanah Kavling", 0], ["Apartemen", 0]]),
  travel: T("Website Travel / Hotel / Wisata",
    ["Paket wisata/kamar", "Foto & fasilitas", "Harga & ketersediaan info", "Kontak pemesanan"],
    ["Galeri destinasi", "Testimoni tamu"], ["Booking online", "Promo musiman"],
    [["Paket Wisata", 0], ["Kamar", 0], ["Galeri", 0], ["Pesan", 0]]),
  acara: T("Website Acara / Undangan",
    ["Detail acara & jadwal", "Lokasi & peta", "RSVP/konfirmasi hadir", "Galeri"],
    ["Hitung mundur", "Daftar pengisi acara"], ["Buku tamu digital", "Live streaming info"],
    [["Jadwal", 0], ["Lokasi", 0], ["RSVP", 0], ["Galeri", 0]]),
  komunitas: T("Website Komunitas / Yayasan / Donasi",
    ["Profil komunitas/yayasan", "Program & kegiatan", "Info donasi resmi", "Berita & laporan"],
    ["Galeri kegiatan", "Relawan"], ["Donasi online", "Forum anggota"],
    [["Program", 0], ["Kegiatan", 0], ["Donasi", 0], ["Berita", 0]]),
  galeri: T("Website Galeri / Fotografi",
    ["Galeri foto per kategori", "Profil fotografer/studio", "Paket jasa", "Kontak booking"],
    ["Testimoni klien", "Blog foto"], ["Jual cetak foto", "Kalender ketersediaan"],
    [["Galeri", 0], ["Paket Foto", 0], ["Portofolio", 0], ["Booking", 0]]),
  karier: T("Website Lowongan / Karier",
    ["Daftar lowongan", "Detail syarat & tugas", "Kirim lamaran", "Profil perusahaan"],
    ["Filter divisi/lokasi", "Status lamaran"], ["Tes online", "Notifikasi lowongan baru"],
    [["Lowongan", 0], ["Divisi", 0], ["Lamar", 0], ["Tentang Kami", 0]]),
  dashboard: T("Dashboard / Analitik",
    ["Kartu ringkasan angka kunci", "Grafik tren", "Filter periode", "Tabel data"],
    ["Ekspor laporan", "Perbandingan periode"], ["Peringatan anomali", "Multi-sumber data"],
    [["Penjualan", 0], ["Pengunjung", 0], ["Tren", 0], ["Laporan", 0]]),
  formulir: T("Website Formulir / Pendaftaran / Survei",
    ["Pertanyaan formulir/survei", "Validasi isian", "Simpan jawaban", "Ringkasan hasil"],
    ["Ekspor spreadsheet", "Batas kuota responden"], ["Notifikasi jawaban baru", "Grafik hasil survei"],
    [["Isi Formulir", 0], ["Survei", 0], ["Hasil", 0], ["Ekspor", 0]]),
  crud: T("Aplikasi Data (CRUD)",
    ["Tambah, ubah, hapus data", "Pencarian & filter", "Daftar data rapi di HP dan komputer", "Data tersimpan aman"],
    ["Ekspor ke spreadsheet", "Kategori data"], ["Grafik ringkasan", "Multi-pengguna"],
    [["Tambah Data", 0], ["Cari Data", 0], ["Kategori", 0], ["Ekspor", 0]])
};

/* Pengenalan jenis web/aplikasi: sama dengan Kantor Virtual PT Prayoga
   (25 jenis). Kata niat eksplisit mengalahkan kata tempat, mis.
   "reservasi meja restoran" = booking, "website chat" = chat
   (bukan donasi), "donasi dengan fitur chat" tetap komunitas. */
function detectType(text) {
  var t = " " + String(text || "").toLowerCase() + " ";
  function has(words) { return words.some(function (w) { return t.indexOf(w) >= 0; }); }
  if (has(["nilai siswa", "raport", "rapor", "nilai ujian"])) return "crud";
  if (has(["pembayaran spp", "spp ", "tagihan spp"])) return "keuangan";
  if (has(["kasir", "pos ", "point of sale", "pembayaran kantin", "mesin kasir", "sistem pembayaran"])) return "kasir";
  if (has(["absensi", "absen", "daftar hadir", "kehadiran", "presensi"])) return "absensi";
  if (has(["properti", "real estate", "jual rumah", "jual beli rumah", "perumahan", "apartemen dijual", "tanah kavling"])) return "properti";
  if (has(["booking", "reservasi", "pemesanan", "janji temu", "antrean", "antrian", "jadwal potong", "rental", "sewa mobil", "sewa kendaraan", "laundry", "servis ac", "service ac"])) return "booking";
  if (has(["lowongan", "loker", "karier", "rekrutmen", "lamaran kerja", "buka lowongan"])) return "karier";
  if (has(["portofolio", "portfolio", "cv online", "profil pribadi", "personal branding"])) return "portofolio";
  if (has(["blog", "portal berita", "website berita", "artikel", "majalah online", "jurnal online"])) return "blog";
  if (has(["galeri", "fotografi", "fotografer", "album foto", "studio foto"])) return "galeri";
  if (has(["formulir", "survei", "kuesioner", "pendaftaran online", "registrasi online"])) return "formulir";
  if (has(["undangan", "website acara", "event", "seminar", "konferensi", "pernikahan", "wedding", "konser", "festival", "rsvp"])) return "acara";
  if (has(["donasi", "galang dana", "sumbangan", "yayasan", "komunitas", "organisasi"]) &&
      has(["fitur chat", "dengan chat", "plus chat", "tambah chat", "chat juga", "fitur forum", "dengan forum"])) return "komunitas";
  if (has(["website chat", "aplikasi chat", "chat online", "grup chat", "group chat", "forum diskusi", "ruang chat", "pesan instan", "chatting", "messenger", "seperti whatsapp", "mirip whatsapp", "live chat", "web chat", "chat room", "forum online", "website forum", "aplikasi forum", "chat komunitas", "chat grup"])) return "chat";
  if (has(["yayasan", "donasi", "galang dana", "komunitas", "organisasi", "masjid", "gereja", "panti asuhan", "relawan", "ormas", "sumbangan"])) return "komunitas";
  if (has(["perpustakaan", "peminjaman buku", "katalog buku"])) return "perpustakaan";
  if (has(["bengkel", "servis motor", "servis mobil", "service motor", "service mobil", "ganti oli"])) return "bengkel";
  if (has(["invoice", "pembukuan", "keuangan", "arus kas", "laporan keuangan", "catatan utang", "piutang"])) return "keuangan";
  if (has(["dashboard", "analitik", "monitoring", "statistik penjualan", "grafik penjualan"])) return "dashboard";
  if (has(["klinik", "rumah sakit", "apotek", "puskesmas", "website dokter", "layanan kesehatan", "poli gigi"])) return "klinik";
  if (has(["sekolah", "kursus", "e-learning", "elearning", "belajar online", "bimbel", "universitas", "kampus", "pelatihan", "kelas online", "madrasah", "pesantren", "bimbingan belajar"])) return "sekolah";
  if (has(["restoran", "kafe", "cafe", "kedai kopi", "rumah makan", "menu makanan", "kuliner", "warung makan", "menu restoran"])) return "restoran";
  if (has(["salon", "kecantikan", "spa ", "barbershop", "perawatan wajah"])) return "salon";
  if (has(["travel", "wisata", "tour ", "paket liburan", "destinasi", "website hotel", "penginapan", "villa", "homestay"])) return "travel";
  if (has(["inventaris", "stok", "gudang", "persediaan", "stock"])) return "inventaris";
  if (has(["toko online", "jualan online", "online store", "e-commerce", "ecommerce", "katalog produk", "penjualan", "jualan lewat internet", "jual beli online"])) return "toko";
  if (has(["company profile", "profil perusahaan", "landing page", "website perusahaan", "promosi produk", "website jasa", "situs perusahaan"])) return "perusahaan";
  if (has(["chat", "forum"])) return "chat";
  if (has(["toko", "warung", "jualan"])) return "kasir";
  if (has(["website", "situs web", "halaman web", "web untuk", "buatkan web", "buat web"])) return "perusahaan";
  return "crud";
}

/* ---------- statistik Bima ---------- */
function parseNumbers(teks) {
  var hasil = [];
  var bersihTeks = String(teks || "");
  /* "120,150,180" (CSV tanpa spasi) adalah tiga angka, bukan desimal.
     Satu koma tunggal seperti "1,5" tetap dibaca desimal. */
  bersihTeks = bersihTeks.replace(/\d+(?:,\d+){2,}/g, function (m) {
    var bagian = m.split(",");
    var semuaBulat = bagian.every(function (b) { return b.length >= 2; });
    return semuaBulat ? bagian.join(" ") : m;
  });
  var cocok = bersihTeks.match(/-?\d[\d.,]*/g) || [];
  cocok.forEach(function (s) {
    var bersih = s.replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
    var n = parseFloat(bersih);
    if (isFinite(n)) hasil.push(n);
  });
  return hasil;
}
function computeStats(angka) {
  if (!angka.length) return null;
  var total = angka.reduce(function (a, b) { return a + b; }, 0);
  var maks = Math.max.apply(null, angka), min = Math.min.apply(null, angka);
  var tengah = Math.floor(angka.length / 2) || 1;
  var awal = angka.slice(0, tengah), akhir = angka.slice(angka.length - tengah);
  var rataAwal = awal.reduce(function (a, b) { return a + b; }, 0) / awal.length;
  var rataAkhir = akhir.reduce(function (a, b) { return a + b; }, 0) / akhir.length;
  var tren = rataAwal === 0 ? 0 : ((rataAkhir - rataAwal) / Math.abs(rataAwal)) * 100;
  return { jumlah: angka.length, total: total, rataRata: total / angka.length,
           maks: maks, min: min, trenPersen: tren,
           arah: tren > 2 ? "naik" : (tren < -2 ? "turun" : "stabil") };
}
function fmt(n) {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
function makeCode() {
  var huruf = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", kode = "PP-";
  for (var i = 0; i < 6; i++) kode += huruf[Math.floor(Math.random() * huruf.length)];
  return kode;
}


/* ---------- flowchart web klien ----------
   Setelah informasi pelanggan lengkap, Nadia menampilkan flowchart
   cara website/aplikasi mereka akan bekerja, disusun dari jawaban
   mereka sendiri: nama usaha, jenis terdeteksi, pengguna, dan fitur
   wajib yang mereka sebutkan. Node fitur dari klien disisipkan ke
   alur standar jenis webnya; yang tidak disebut klien adalah usulan
   standar PT Prayoga. */
var FLOW_TEMPLATES = {
  kasir: [["Mulai","sistem","start"],["Login kasir","pengguna"],["Login valid?","sistem","decision"],["Dashboard kasir","pengguna"],["Pilih produk","pengguna"],["Masukkan ke keranjang","pengguna"],["Stok cukup?","sistem","decision"],["Pembayaran (tunai/non-tunai)","pengguna"],["Pembayaran berhasil?","sistem","decision"],["Cetak/kirim struk","sistem"],["Laporan omzet","admin"],["Selesai","sistem","end"]],
  absensi: [["Mulai","sistem","start"],["Login karyawan","pengguna"],["Login valid?","sistem","decision"],["Check-in / check-out","pengguna"],["Di area & jam kerja?","sistem","decision"],["Kehadiran tercatat","sistem"],["Rekap & izin/sakit","admin"],["Selesai","sistem","end"]],
  toko: [["Mulai","sistem","start"],["Pengunjung membuka toko","pengguna"],["Lihat katalog produk","pengguna"],["Masukkan ke keranjang","pengguna"],["Checkout & isi data pembeli","pengguna"],["Pembayaran berhasil?","sistem","decision"],["Pesanan masuk","admin"],["Admin proses & kirim","admin"],["Selesai","sistem","end"]],
  booking: [["Mulai","sistem","start"],["Pelanggan memilih layanan","pengguna"],["Pilih jadwal","pengguna"],["Jadwal tersedia?","sistem","decision"],["Isi data pemesan","pengguna"],["Konfirmasi booking","sistem"],["Pengingat sebelum jadwal","sistem"],["Admin kelola daftar booking","admin"],["Selesai","sistem","end"]],
  inventaris: [["Mulai","sistem","start"],["Login petugas","pengguna"],["Lihat daftar barang & stok","pengguna"],["Barang masuk / keluar","pengguna"],["Stok diperbarui","sistem"],["Stok menipis?","sistem","decision"],["Peringatan stok ke admin","admin"],["Laporan nilai stok","admin"],["Selesai","sistem","end"]],
  keuangan: [["Mulai","sistem","start"],["Login pengguna","pengguna"],["Catat pemasukan / pengeluaran","pengguna"],["Buat invoice","pengguna"],["Sudah lunas?","sistem","decision"],["Pengingat tagihan","sistem"],["Ringkasan arus kas","admin"],["Selesai","sistem","end"]],
  perpustakaan: [["Mulai","sistem","start"],["Anggota mencari buku","pengguna"],["Buku tersedia?","sistem","decision"],["Pinjam buku","pengguna"],["Catat tanggal kembali","sistem"],["Pengembalian & denda bila telat","admin"],["Selesai","sistem","end"]],
  bengkel: [["Mulai","sistem","start"],["Pelanggan datang / booking servis","pengguna"],["Catat kendaraan & keluhan","admin"],["Antrean & pengerjaan","admin"],["Servis selesai?","sistem","decision"],["Hitung biaya & bayar","pengguna"],["Riwayat servis tersimpan","sistem"],["Selesai","sistem","end"]],
  salon: [["Mulai","sistem","start"],["Pelanggan memilih perawatan","pengguna"],["Pilih jadwal & terapis","pengguna"],["Jadwal tersedia?","sistem","decision"],["Perawatan dilakukan","admin"],["Bayar & riwayat kunjungan","pengguna"],["Selesai","sistem","end"]],
  chat: [["Mulai","sistem","start"],["Daftar / login pengguna","pengguna"],["Login valid?","sistem","decision"],["Pilih ruang obrolan","pengguna"],["Kirim pesan","pengguna"],["Pesan tersimpan di server","sistem"],["Anggota lain menerima pesan","pengguna"],["Admin moderasi bila perlu","admin"],["Selesai","sistem","end"]],
  perusahaan: [["Mulai","sistem","start"],["Pengunjung membuka website","pengguna"],["Lihat profil & layanan","pengguna"],["Tertarik?","pengguna","decision"],["Klik kontak / WhatsApp","pengguna"],["Admin menindaklanjuti","admin"],["Selesai","sistem","end"]],
  portofolio: [["Mulai","sistem","start"],["Pengunjung membuka portofolio","pengguna"],["Lihat karya & keahlian","pengguna"],["Tertarik memakai jasa?","pengguna","decision"],["Hubungi lewat kontak","pengguna"],["Pemilik membalas","admin"],["Selesai","sistem","end"]],
  blog: [["Mulai","sistem","start"],["Pembaca membuka blog","pengguna"],["Pilih kategori / artikel","pengguna"],["Artikel ditemukan?","sistem","decision"],["Baca artikel","pengguna"],["Komentar / bagikan","pengguna"],["Penulis menerbitkan artikel baru","admin"],["Selesai","sistem","end"]],
  restoran: [["Mulai","sistem","start"],["Pengunjung membuka website","pengguna"],["Lihat menu & harga","pengguna"],["Mau reservasi / pesan?","pengguna","decision"],["Reservasi meja / pesan","pengguna"],["Konfirmasi dari admin","admin"],["Datang & dilayani","pengguna"],["Admin kelola menu & promo","admin"],["Selesai","sistem","end"]],
  sekolah: [["Mulai","sistem","start"],["Calon siswa membuka website","pengguna"],["Lihat program & jadwal","pengguna"],["Minat mendaftar?","pengguna","decision"],["Isi pendaftaran / kontak","pengguna"],["Admin verifikasi & hubungi","admin"],["Selesai","sistem","end"]],
  klinik: [["Mulai","sistem","start"],["Pasien membuka website","pengguna"],["Lihat layanan & jadwal dokter","pengguna"],["Mau daftar berobat?","pengguna","decision"],["Daftar / hubungi klinik","pengguna"],["Admin konfirmasi antrean","admin"],["Pasien datang berobat","pengguna"],["Selesai","sistem","end"]],
  properti: [["Mulai","sistem","start"],["Pencari membuka katalog","pengguna"],["Filter tipe & area","pengguna"],["Lihat detail properti","pengguna"],["Minat survei?","pengguna","decision"],["Hubungi agen","pengguna"],["Agen jadwalkan survei","admin"],["Selesai","sistem","end"]],
  travel: [["Mulai","sistem","start"],["Tamu membuka website","pengguna"],["Lihat paket / kamar","pengguna"],["Pilih tanggal & jumlah tamu","pengguna"],["Tersedia?","sistem","decision"],["Pesan & konfirmasi","admin"],["Tamu datang / berangkat","pengguna"],["Selesai","sistem","end"]],
  acara: [["Mulai","sistem","start"],["Tamu membuka undangan","pengguna"],["Lihat jadwal & lokasi","pengguna"],["Bisa hadir?","pengguna","decision"],["Konfirmasi hadir (RSVP)","pengguna"],["Data tamu tercatat","sistem"],["Panitia lihat daftar tamu","admin"],["Selesai","sistem","end"]],
  komunitas: [["Mulai","sistem","start"],["Pengunjung membuka website","pengguna"],["Lihat program & kegiatan","pengguna"],["Mau donasi / bergabung?","pengguna","decision"],["Donasi / daftar relawan","pengguna"],["Admin verifikasi & laporan","admin"],["Selesai","sistem","end"]],
  galeri: [["Mulai","sistem","start"],["Pengunjung membuka galeri","pengguna"],["Lihat foto per kategori","pengguna"],["Minat booking jasa?","pengguna","decision"],["Hubungi studio","pengguna"],["Admin konfirmasi jadwal","admin"],["Selesai","sistem","end"]],
  karier: [["Mulai","sistem","start"],["Pelamar membuka lowongan","pengguna"],["Pilih posisi","pengguna"],["Kirim lamaran","pengguna"],["Lamaran tersimpan","sistem"],["HRD menyeleksi","admin"],["Lolos seleksi awal?","admin","decision"],["Kabar ke pelamar","admin"],["Selesai","sistem","end"]],
  dashboard: [["Mulai","sistem","start"],["Login pengguna","pengguna"],["Data masuk / diperbarui","sistem"],["Kartu angka kunci & grafik","pengguna"],["Filter periode","pengguna"],["Ada anomali data?","sistem","decision"],["Ekspor laporan","admin"],["Selesai","sistem","end"]],
  formulir: [["Mulai","sistem","start"],["Responden membuka formulir","pengguna"],["Isi pertanyaan","pengguna"],["Isian valid?","sistem","decision"],["Jawaban tersimpan","sistem"],["Admin lihat ringkasan hasil","admin"],["Selesai","sistem","end"]],
  crud: [["Mulai","sistem","start"],["Login pengguna","pengguna"],["Login valid?","sistem","decision"],["Lihat daftar data","pengguna"],["Tambah / ubah / hapus data","pengguna"],["Data tersimpan","sistem"],["Cari & filter data","pengguna"],["Ekspor laporan","admin"],["Selesai","sistem","end"]]
};
function flowTitleCase(s) {
  return String(s || "").trim().replace(/\s+/g, " ").split(" ").map(function (w) {
    return w ? w.charAt(0).toUpperCase() + w.slice(1) : w;
  }).join(" ");
}
function parseFiturList(fitur) {
  return String(fitur || "").split(/[,;\n]+|\s+dan\s+/i).map(function (s) {
    return s.trim().replace(/^(fitur|ada|pakai|menggunakan)\s+/i, "");
  }).filter(function (s) { return s.length >= 3; }).slice(0, 6);
}
function flowActorLabels(p) {
  var pengguna = "Pengguna";
  if (p && p.pengguna) {
    var pertama = String(p.pengguna).split(/[,;&/]|\s+dan\s+/i)[0].trim();
    if (pertama && pertama.length <= 28) pengguna = flowTitleCase(pertama);
  }
  return { pengguna: pengguna, admin: "Admin/Pemilik", sistem: "Sistem" };
}
function flowEdges(nodes) {
  var edges = [];
  for (var i = 0; i < nodes.length - 1; i++) {
    edges.push({ from: nodes[i].id, to: nodes[i + 1].id,
                 label: nodes[i].kind === "decision" ? "Ya" : "" });
    if (nodes[i].kind === "decision" && i > 0) {
      edges.push({ from: nodes[i].id, to: nodes[i - 1].id, label: "Tidak" });
    }
  }
  return edges;
}
function flowInsertIndex(nodes, label) {
  var t = label.toLowerCase();
  function after(kata) {
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].label.toLowerCase().indexOf(kata) >= 0) return i + 1;
    }
    return -1;
  }
  function before(kata) {
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].label.toLowerCase().indexOf(kata) >= 0) return i;
    }
    return -1;
  }
  var idx = -1;
  if (/(qris|transfer|e-?wallet|pembayaran|bayar|kembalian)/.test(t)) idx = after("pembayaran");
  if (idx < 0 && /(struk|nota|invoice)/.test(t)) idx = after("pembayaran");
  if (idx < 0 && /(login|daftar|registrasi)/.test(t)) idx = 1;
  if (idx < 0 && /(notifikasi|pengingat|reminder)/.test(t)) idx = before("selesai");
  if (idx < 0 && /(laporan|rekap|ekspor|export)/.test(t)) idx = before("selesai");
  if (idx < 0) idx = Math.max(1, nodes.length - 2);
  return Math.min(Math.max(idx, 1), nodes.length - 1);
}
function buildFlowchart(p) {
  p = p || {};
  var tipe = FLOW_TEMPLATES[p.tipe] ? p.tipe : "crud";
  var labels = flowActorLabels(p);
  var nodes = FLOW_TEMPLATES[tipe].map(function (n, i) {
    return { id: "n" + (i + 1), label: n[0], actor: n[1],
             actorLabel: labels[n[1]] || n[1], kind: n[2] || "process",
             sumber: "usulan" };
  });
  /* Fitur yang disebut pelanggan sendiri disisipkan sebagai node. */
  parseFiturList(p.fitur).forEach(function (fitur) {
    var label = flowTitleCase(fitur);
    var rendah = label.toLowerCase();
    var sudahAda = nodes.some(function (n) {
      return n.label.toLowerCase().indexOf(rendah) >= 0;
    });
    if (sudahAda) return;
    var actor = /(laporan|rekap|ekspor|export|kelola|admin|moderasi)/.test(rendah)
      ? "admin" : (/(otomatis|sistem|notifikasi|pengingat)/.test(rendah) ? "sistem" : "pengguna");
    nodes.splice(flowInsertIndex(nodes, label), 0,
      { id: "", label: label, actor: actor, actorLabel: labels[actor],
        kind: "process", sumber: "pelanggan" });
  });
  nodes.forEach(function (n, i) { n.id = "n" + (i + 1); });
  return {
    judul: "Flowchart " + (p.usaha || "Website") + " — " +
           (TIPE[tipe] ? TIPE[tipe].label : tipe),
    usaha: p.usaha || "", tipe: tipe,
    pengguna: p.pengguna || "", fitur: p.fitur || "",
    masalah: p.masalah || "", kebutuhan: p.kebutuhan || "",
    actors: labels, nodes: nodes, edges: flowEdges(nodes)
  };
}
function flowFindNode(nodes, kata) {
  var t = String(kata || "").toLowerCase().trim();
  if (!t) return -1;
  for (var i = 0; i < nodes.length; i++) {
    if (nodes[i].label.toLowerCase().indexOf(t) >= 0) return i;
  }
  var kataKunci = t.split(/\s+/).filter(function (w) { return w.length >= 4; });
  var terbaik = -1, skorTerbaik = 0;
  nodes.forEach(function (n, i) {
    var skor = kataKunci.filter(function (w) {
      return n.label.toLowerCase().indexOf(w) >= 0;
    }).length;
    if (skor > skorTerbaik) { skorTerbaik = skor; terbaik = i; }
  });
  return skorTerbaik > 0 ? terbaik : -1;
}
/* Revisi flowchart lewat chat: tambah / hapus / ganti langkah. */
function applyFlowchartRevision(flow, teks) {
  if (!flow || !flow.nodes) return null;
  var t = String(teks || "").trim();
  var nodes = flow.nodes.map(function (n) {
    return { id: n.id, label: n.label, actor: n.actor,
             actorLabel: n.actorLabel, kind: n.kind, sumber: n.sumber };
  });
  var m = t.match(/(?:tambah(?:kan)?|masukkan|sisipkan)\s+(?:langkah|tahap|fitur|node)?\s*(.+)/i);
  if (m) {
    var labelBaru = flowTitleCase(m[1].replace(/[.!]+$/, ""));
    if (flowFindNode(nodes, labelBaru) >= 0) {
      return { ok: false, pesan: "Langkah \"" + labelBaru + "\" sudah ada di flowchart." };
    }
    var rendah = labelBaru.toLowerCase();
    var actor = /(laporan|rekap|ekspor|kelola|admin|moderasi)/.test(rendah) ? "admin"
      : (/(otomatis|sistem|notifikasi|pengingat)/.test(rendah) ? "sistem" : "pengguna");
    nodes.splice(flowInsertIndex(nodes, labelBaru), 0,
      { id: "", label: labelBaru, actor: actor,
        actorLabel: (flow.actors || {})[actor] || actor,
        kind: "process", sumber: "pelanggan" });
    nodes.forEach(function (n, i) { n.id = "n" + (i + 1); });
    flow.nodes = nodes; flow.edges = flowEdges(nodes);
    return { ok: true, aksi: "tambah", label: labelBaru };
  }
  m = t.match(/(?:hapus|hilangkan|buang|hilangkan|tidak usah(?: ada)?|nggak usah(?: ada)?)\s+(?:langkah|tahap|fitur|node)?\s*(.+)/i);
  if (m) {
    var idx = flowFindNode(nodes, m[1].replace(/[.!]+$/, ""));
    if (idx < 0) return { ok: false, pesan: "Langkah \"" + m[1].trim() + "\" tidak saya temukan di flowchart. Sebutkan nama langkahnya persis seperti di kartu ya." };
    if (nodes[idx].kind === "start" || nodes[idx].kind === "end") {
      return { ok: false, pesan: "Langkah \"" + nodes[idx].label + "\" adalah awal/akhir alur, tidak bisa dihapus." };
    }
    var terhapus = nodes[idx].label;
    nodes.splice(idx, 1);
    nodes.forEach(function (n, i) { n.id = "n" + (i + 1); });
    flow.nodes = nodes; flow.edges = flowEdges(nodes);
    return { ok: true, aksi: "hapus", label: terhapus };
  }
  m = t.match(/(?:ganti|ubah)\s+(?:langkah|tahap)?\s*(.+?)\s+(?:jadi|menjadi|ke)\s+(.+)/i);
  if (m) {
    var idx2 = flowFindNode(nodes, m[1]);
    if (idx2 < 0) return { ok: false, pesan: "Langkah \"" + m[1].trim() + "\" tidak saya temukan di flowchart." };
    var lama = nodes[idx2].label;
    nodes[idx2].label = flowTitleCase(m[2].replace(/[.!]+$/, ""));
    nodes[idx2].sumber = "pelanggan";
    flow.nodes = nodes; flow.edges = flowEdges(nodes);
    return { ok: true, aksi: "ganti", label: nodes[idx2].label, lama: lama };
  }
  return null;
}
function flowchartMermaid(flow) {
  if (!flow || !flow.nodes) return "";
  function aman(s) { return String(s).replace(/"/g, "'"); }
  var baris = ["flowchart TD"];
  flow.nodes.forEach(function (n) {
    var label = aman(n.label) + " (" + aman(n.actorLabel || n.actor) + ")";
    if (n.kind === "start" || n.kind === "end") baris.push("  " + n.id + "([\"" + label + "\"])");
    else if (n.kind === "decision") baris.push("  " + n.id + "{\"" + label + "\"}");
    else baris.push("  " + n.id + "[\"" + label + "\"]");
  });
  (flow.edges || flowEdges(flow.nodes)).forEach(function (e) {
    baris.push("  " + e.from + " -->" + (e.label ? "|" + e.label + "|" : "") + " " + e.to);
  });
  return baris.join("\n");
}
function flowchartStepsText(flow) {
  if (!flow || !flow.nodes) return "";
  return flow.nodes.map(function (n, i) {
    return (i + 1) + ". " + n.label + " — " + (n.actorLabel || n.actor) +
      (n.kind === "decision" ? " (keputusan: Ya lanjut, Tidak kembali ke langkah sebelumnya)" : "") +
      (n.sumber === "pelanggan" ? " [dari permintaan pelanggan]" : "");
  }).join("\n");
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { detectType: detectType, parseNumbers: parseNumbers,
                     computeStats: computeStats, makeCode: makeCode, TIPE: TIPE,
                     buildFlowchart: buildFlowchart,
                     applyFlowchartRevision: applyFlowchartRevision,
                     flowchartMermaid: flowchartMermaid,
                     flowchartStepsText: flowchartStepsText };
}

/* ================= UI (hanya di browser) ================= */
if (typeof document !== "undefined") {
(function () {
  var chat = document.getElementById("chat");
  var chipsEl = document.getElementById("chips");
  var form = document.getElementById("composer");
  var input = document.getElementById("input");
  var bar = document.getElementById("progress-bar");
  var barLabel = document.getElementById("progress-label");
  var presence = document.getElementById("presence");
  var aiStatusEl = document.getElementById("ai-status");
  var footerNote = document.getElementById("footer-note");
  var LS_KEY = "ptprayoga-portal-chat-proyek";
  var CEPAT = (typeof window !== "undefined" && window.PTP_CEPAT) ||
              /[?&]cepat=1/.test(location.search || "");

  var serverMode = false;      // true bila dibuka lewat jalankan.py
  var aiConfigured = false;    // server bilang ada API key terpasang
  var state = null;
  function freshState() {
    return { step: "mulai", proyek: null, setuju: {}, revisiUntuk: null,
             demo: false, transcript: [], koreksiField: null };
  }
  state = freshState();

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function now() {
    var d = new Date();
    return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
  }
  function scrollDown() { chat.scrollTop = chat.scrollHeight; }
  function delay(ms) {
    return new Promise(function (r) { setTimeout(r, CEPAT ? 0 : ms); });
  }

  /* ---------- penyimpanan: server (SQLite) + localStorage cadangan --- */
  function loadLocal() {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || "{}"); } catch (e) { return {}; }
  }
  var saveTimer = null;
  function saveProject() {
    if (!state.proyek || state.demo || !state.proyek.kode) return;
    state.proyek.setuju = state.setuju;
    var semua = loadLocal();
    semua[state.proyek.kode] = { proyek: state.proyek, transcript: state.transcript };
    try { localStorage.setItem(LS_KEY, JSON.stringify(semua)); } catch (e) {}
    if (!serverMode) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      api("/api/projects", "POST",
          { project: state.proyek, transcript: state.transcript })
        .catch(function () { /* cadangan localStorage tetap ada */ });
    }, CEPAT ? 0 : 400);
  }
  function api(path, method, body) {
    var opts = { method: method || "GET",
                 headers: { "X-PTP-Request": "1" },
                 credentials: "same-origin" };
    if (body !== undefined) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    return fetch(path, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        j._status = r.status;
        return j;
      });
    });
  }
  function setAiStatus() {
    if (!serverMode) {
      aiStatusEl.textContent = "Mode file lokal: agent template, proyek hanya tersimpan di perangkat ini.";
      footerNote.innerHTML = "Mode file lokal (tanpa server): proyek hanya tersimpan di browser perangkat ini dan " +
        "belum terkirim ke PT Prayoga. Untuk klien sungguhan, portal harus dibuka dari link online resmi PT Prayoga. " +
        "Harga tidak dikarang di sini; penawaran resmi menunggu persetujuan CEO.";
    } else if (aiConfigured) {
      aiStatusEl.textContent = "● Otak AI terhubung — Nadia, Bima & Sinta dibantu AI sungguhan; kartu rencana/data/mockup tetap terstruktur.";
      footerNote.innerHTML = "Proyek tersimpan di server portal ini. Agar klien luar pulau bisa mengakses dan datanya sampai ke PT Prayoga, " +
        "portal ini harus di-hosting online sebagai link. Harga tidak dikarang di sini; penawaran resmi &amp; pengiriman final menunggu persetujuan CEO.";
    } else {
      aiStatusEl.textContent = "○ Mode template (belum ada API key AI di server ini) — alur & kartu tetap lengkap.";
      footerNote.innerHTML = "Proyek tersimpan di server portal ini. Agar klien luar pulau bisa mengakses dan datanya sampai ke PT Prayoga, " +
        "portal ini harus di-hosting online sebagai link. Harga tidak dikarang di sini; penawaran resmi &amp; pengiriman final menunggu persetujuan CEO.";
    }
  }
  function detectServer() {
    if (!/^https?:$/.test(location.protocol)) { setAiStatus(); return Promise.resolve(); }
    return api("/api/health").then(function (j) {
      if (j && j.ok) { serverMode = true; aiConfigured = !!j.ai_configured; }
      setAiStatus();
    }).catch(function () { setAiStatus(); });
  }

  /* ---------- otak AI (lewat proxy server; key tidak ke browser) ----- */
  function aiAsk(role, prompt) {
    if (!serverMode || !aiConfigured) return Promise.resolve(null);
    var kode = state.proyek && state.proyek.kode ? state.proyek.kode : "";
    return api("/api/ai/chat", "POST", { role: role, prompt: prompt, code: kode })
      .then(function (j) {
        if (j && j.ok && j.text) return j.text;
        if (j && j._status === 429) {
          aiStatusEl.textContent = "○ Batas chat AI tercapai — agent lanjut mode template.";
        }
        return null;
      }).catch(function () { return null; });
  }
  /* Profil klien terstruktur untuk otak AI: semua yang sudah
     diketahui agent, supaya jawaban nyambung dan tidak menanya ulang. */
  function konteksProyek() {
    var p = state.proyek || {};
    var setuju = ["nadia", "bima", "sinta"].filter(function (k) { return state.setuju[k]; });
    var baris = [
      "PROFIL KLIEN (dari tanya-jawab chat; pakai ini, jangan ditanyakan ulang):",
      "- Nama klien: " + (p.nama || "(belum diketahui)"),
      "- Usaha: " + (p.usaha || "(belum diketahui)") + (p.kota ? " di " + p.kota : ""),
      "- Masalah yang dirasakan: " + (p.masalah || "(belum diceritakan)"),
      "- Kebutuhan yang diminta: " + (p.kebutuhan || "(belum jelas)"),
      "- Jenis web terdeteksi: " + (TIPE[p.tipe] ? TIPE[p.tipe].label : "(belum)"),
      "- Fitur wajib menurut klien: " + (p.fitur || "(belum disebut)"),
      "- Pengguna: " + (p.pengguna || "(belum disebut)"),
      "- Target waktu: " + (p.target || "(belum disebut)"),
      "- Kontak: " + (p.kontak ? "sudah diberikan" : "belum diberikan"),
      "- Kode tracking: " + (p.kode || "belum terbit") + " | status proyek: " + (p.status || "baru"),
      "- Tahap chat sekarang: " + state.step + " | tahap disetujui klien: " +
        (setuju.length ? setuju.join(", ") : "belum ada"),
      "- Warna pilihan: " + (p.warnaNama || "(belum)") + " | gaya: " + (p.gaya || "(belum)")
    ];
    if (p.flowchart && p.flowchart.nodes) {
      baris.push("- Flowchart web klien (sudah ditampilkan): " +
        p.flowchart.nodes.map(function (n) { return n.label; }).join(" -> "));
    }
    if (p.statistik) {
      baris.push("- Statistik data klien (sudah dihitung Bima): " + p.statistik.jumlah +
        " angka, total " + fmt(p.statistik.total) + ", rata-rata " +
        fmt(p.statistik.rataRata) + ", tren " + p.statistik.arah);
    }
    return baris.join("\n");
  }
  function transkripRingkas(n) {
    var p = state.proyek || {};
    return state.transcript.slice(-(n || 20)).map(function (m) {
      var nama = m.who === "me" ? ("Klien" + (p.nama ? " (" + p.nama + ")" : ""))
        : (AGENTS[m.who] ? AGENTS[m.who].nama : m.who);
      var teks = String(m.text || "");
      if (teks.length > 300) teks = teks.slice(0, 300) + "…";
      return nama + ": " + teks;
    }).join("\n");
  }
  /* Prompt AI: profil klien + transkrip + pesan terakhir sebagai pusat
     jawaban. Pelatihan persona/contoh emas ada di system prompt server. */
  function buildPrompt(who, pesanKlien, instruksi) {
    var kepala = "Kamu " + AGENTS[who].nama + " (" + AGENTS[who].peran +
      ") di grup chat PT Prayoga bersama Nadia (PM), Bima (Data Analyst), " +
      "dan Sinta (UI/UX).\n" + konteksProyek() +
      "\n\nTRANSKRIP CHAT TERAKHIR:\n";
    var ekor = "\n\nPESAN TERAKHIR KLIEN (ini yang WAJIB kamu jawab): \"" +
      pesanKlien + "\"\n" + (instruksi ? instruksi + "\n" : "") +
      "Ingat pelatihanmu: kalimat pertama langsung menjawab pesan terakhir itu " +
      "(pahami juga typo/slang-nya); pakai profil klien di atas secara alami dan " +
      "jangan menanyakan ulang yang sudah diketahui; hubungkan masalah+usaha klien " +
      "menjadi usulan konkret dengan contoh dari usahanya sendiri; jangan mengarang " +
      "harga/janji (keputusan CEO Adi Prayoga); topik di luar peranmu serahkan ke " +
      "rekan yang tepat; akhiri dengan satu langkah/pertanyaan berikutnya yang jelas " +
      "bila perlu; gaya WhatsApp Indonesia hangat, 2-5 kalimat, tanpa judul markdown.";
    var transkrip = transkripRingkas(20);
    var prompt = kepala + transkrip + ekor;
    if (prompt.length > 11000) { /* jaga batas server, pesan terakhir utuh */
      transkrip = transkrip.slice(-Math.max(0, 11000 - kepala.length - ekor.length));
      prompt = kepala + transkrip + ekor;
    }
    return prompt;
  }

  /* ---------- gelembung chat + reaksi emoji ---------- */
  function record(who, text) {
    state.transcript.push({ who: who, text: String(text || ""), ts: Math.floor(Date.now() / 1000) });
    if (state.transcript.length > 500) state.transcript = state.transcript.slice(-500);
  }
  function bubble(who, html, plainText) {
    var row = document.createElement("div");
    row.className = "row" + (who === "me" ? " me" : "");
    if (who !== "me") {
      var a = AGENTS[who];
      row.innerHTML = '<div class="avatar av-' + a.cls + '">' + a.inisial + "</div>" +
        '<div class="bubble"><div class="sender sender-' + a.cls + '">' + esc(a.nama) +
        " • " + esc(a.peran) + "</div>" + html +
        '<div class="reactions">' +
        ["👍", "❤️", "😂", "🙏"].map(function (e) {
          return '<button type="button" class="react-btn" data-emoji="' + e +
                 '" title="Beri reaksi ' + e + '">' + e + "</button>";
        }).join("") + "</div>" +
        '<div class="time">' + now() + "</div></div>";
      row.querySelectorAll(".react-btn").forEach(function (b) {
        b.onclick = function () {
          var aktif = b.classList.contains("active");
          row.querySelectorAll(".react-btn").forEach(function (x) { x.classList.remove("active"); });
          if (!aktif) b.classList.add("active");
        };
      });
    } else {
      row.innerHTML = '<div class="bubble">' + html + '<div class="time">' + now() + " ✓✓</div></div>";
    }
    chat.appendChild(row);
    scrollDown();
    if (plainText !== undefined && plainText !== null) record(who, plainText);
    return row;
  }
  function say(who, teks) { return bubble(who, esc(teks), teks); }
  function meSay(teks) { return bubble("me", esc(teks), teks); }

  function typing(who, ms) {
    presence.textContent = AGENTS[who].nama.split(" ")[0] + " sedang mengetik…";
    var row = bubble(who, '<span class="typing"><span></span><span></span><span></span></span>', null);
    return delay(ms || 900).then(function () {
      row.remove();
      presence.textContent = "Nadia, Bima, Sinta • online";
    });
  }
  function agentSay(who, teks, ms) {
    return typing(who, ms).then(function () { say(who, teks); saveProject(); });
  }
  /* Jawaban bebas: AI sungguhan bila terhubung, template bila tidak. */
  function agentFreeSay(who, prompt, templateText) {
    return typing(who, 1000).then(function () {
      return aiAsk(who, prompt);
    }).then(function (aiText) {
      say(who, aiText || templateText);
      saveProject();
    });
  }

  function setChips(list) {
    chipsEl.innerHTML = "";
    (list || []).forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.textContent = c.label;
      b.onclick = function () { handleUser(c.value || c.label, c.label); };
      chipsEl.appendChild(b);
    });
  }
  function setProgress(persen, label) {
    bar.style.width = persen + "%";
    barLabel.textContent = label;
  }
  function progressFromApprovals() {
    var n = ["nadia", "bima", "sinta"].filter(function (k) { return state.setuju[k]; }).length;
    if (!state.proyek || !state.proyek.kode) { setProgress(10, "Mengisi brief lewat chat…"); return; }
    setProgress(25 + n * 25, "Proyek " + state.proyek.kode + " • " + n + "/3 tahap disetujui");
  }

  /* ---------- kartu agent + gerbang Setuju / Minta revisi ---------- */
  function cardActions(who, cardEl, lanjut, opts) {
    opts = opts || {};
    var agent = opts.agent || who;
    var approvalKey = opts.approvalKey || who;
    var wrap = document.createElement("div");
    wrap.className = "card-actions";
    var ok = document.createElement("button");
    ok.className = "btn-approve"; ok.textContent = "✓ Setuju";
    var rev = document.createElement("button");
    rev.className = "btn-revise"; rev.textContent = "Minta revisi";
    var tag = document.createElement("span");
    wrap.appendChild(ok); wrap.appendChild(rev); wrap.appendChild(tag);
    cardEl.appendChild(wrap);
    if (state.setuju[approvalKey]) {
      tag.className = "status-tag tag-ok"; tag.textContent = "Disetujui";
      ok.disabled = true; rev.disabled = true;
      return;
    }
    ok.onclick = function () {
      state.setuju[approvalKey] = true;
      tag.className = "status-tag tag-ok"; tag.textContent = "Disetujui ❤️";
      ok.disabled = true; rev.disabled = true;
      progressFromApprovals(); saveProject();
      meSay("Setuju ✓");
      agentSay(agent, opts.approveText || "Siap, terima kasih! Tahap saya tercatat disetujui. 🙏", 700)
        .then(function () { if (lanjut) lanjut(); maybeSummary(); });
    };
    rev.onclick = function () {
      state.revisiUntuk = agent;
      state.revisiTarget = opts.revisiTarget || null;
      state.lanjutSetelahRevisi = lanjut || null;
      tag.className = "status-tag tag-rev"; tag.textContent = "Revisi diminta";
      meSay("Minta revisi");
      agentSay(agent, opts.reviseText || "Baik, bagian mana yang perlu diubah? Tulis saja di pesan berikutnya, nanti saya catat dan sesuaikan.", 700);
      input.focus();
    };
  }

  function nadiaCard(p, lanjut) {
    var t = TIPE[p.tipe];
    var html = '<div class="card"><h3>📋 Rencana Proyek — ' + esc(t.label) + "</h3>" +
      "<p><b>Client:</b> " + esc(p.nama) + " • <b>Usaha:</b> " + esc(p.usaha) + "</p>" +
      (p.masalah ? "<p><b>Masalah sekarang:</b> " + esc(p.masalah) + "</p>" : "") +
      "<p><b>Kebutuhan:</b> " + esc(p.kebutuhan) + "</p>" +
      (p.pengguna ? "<p><b>Pengguna:</b> " + esc(p.pengguna) + "</p>" : "") +
      (p.fitur ? "<p><b>Fitur utama diminta:</b> " + esc(p.fitur) + "</p>" : "") +
      "<h4>Must have (wajib)</h4><ul>" + t.must.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
      "<h4>Should have (penting)</h4><ul>" + t.should.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
      "<h4>Could have (nanti)</h4><ul>" + t.could.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
      "<h4>Timeline milestone</h4><ul>" +
      "<li>Hari 1–2: finalisasi brief & desain tampilan</li>" +
      "<li>Hari 3–5: pembangunan fitur wajib</li>" +
      "<li>Hari 6: pengujian bersama client</li>" +
      "<li>Hari 7: perbaikan & serah terima</li></ul>" +
      (p.target ? "<p><b>Target client:</b> " + esc(p.target) + "</p>" : "") +
      "<h4>Checklist persiapan</h4><ul class=\"checklist\">" +
      "<li>Brief disetujui client di chat ini</li>" +
      "<li>Data contoh usaha dari client (tahap Bima)</li>" +
      "<li>Warna & gaya tampilan dipilih (tahap Sinta)</li>" +
      "<li>Persetujuan CEO sebelum penawaran resmi & pengerjaan</li></ul>" +
      "<h4>Risiko & pertanyaan terbuka</h4><ul>" +
      "<li>Fitur di luar Must have masuk tahap berikutnya agar jadwal aman.</li>" +
      "<li>Data awal (produk/harga/jadwal) perlu disiapkan client.</li>" +
      "<li>Apakah perlu dipakai banyak perangkat sekaligus? Konfirmasi di chat bebas nanti.</li></ul>" +
      '<div class="code-box"><span>Kode tracking:</span><code>' + esc(p.kode) + "</code>" +
      '<button class="mini-btn" type="button" data-copy="1">Salin</button></div>' +
      "<p style='margin-top:8px'>Simpan kode ini untuk membuka kembali proyekmu di portal ini. Harga tidak kami karang di sini — penawaran resmi menyusul setelah brief final dan persetujuan CEO PT Prayoga.</p></div>";
    var row = bubble("nadia", html, "[Kartu rencana proyek " + t.label + ", kode " + p.kode + "]");
    var card = row.querySelector(".card");
    card.querySelector("[data-copy]").onclick = function (e) {
      if (navigator.clipboard) navigator.clipboard.writeText(p.kode);
      e.target.textContent = "Tersalin ✓";
    };
    cardActions("nadia", card, lanjut);
  }

  /* ---------- kartu flowchart web klien (SVG, tanpa library) ---------- */
  var FLOW_WARNA = { pengguna: "#dcf8c6", admin: "#e8daef", sistem: "#d6eaf8" };
  var FLOW_GARIS = { pengguna: "#128c7e", admin: "#8e44ad", sistem: "#2471a3" };
  function flowWrapLabel(label, maks) {
    var kata = String(label).split(" "), baris = [], kini = "";
    kata.forEach(function (w) {
      if ((kini + " " + w).trim().length > maks && kini) { baris.push(kini); kini = w; }
      else kini = (kini + " " + w).trim();
    });
    if (kini) baris.push(kini);
    return baris.slice(0, 3);
  }
  function flowchartSvg(flow) {
    var W = 330, CX = 185, NW = 215, GAP = 30;
    var pos = [], y = 8;
    flow.nodes.forEach(function (n) {
      var baris = flowWrapLabel(n.label, n.kind === "decision" ? 20 : 27);
      var h = n.kind === "decision" ? Math.max(56, baris.length * 15 + 26)
                                     : Math.max(40, baris.length * 15 + 22);
      pos.push({ n: n, y: y, h: h, baris: baris });
      y += h + GAP;
    });
    var H = y - GAP + 8;
    var out = ['<svg class="flow-svg" viewBox="0 0 ' + W + " " + H +
      '" role="img" aria-label="' + esc(flow.judul) + '">',
      '<defs><marker id="flow-arrow" viewBox="0 0 10 10" refX="8" refY="5" ' +
      'markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
      '<path d="M0,0 L10,5 L0,10 z" fill="#667781"/></marker></defs>'];
    /* panah antar node + cabang Tidak kembali ke langkah sebelumnya */
    pos.forEach(function (it, i) {
      if (i < pos.length - 1) {
        var y1 = it.y + it.h, y2 = pos[i + 1].y;
        out.push('<line x1="' + CX + '" y1="' + y1 + '" x2="' + CX + '" y2="' + (y2 - 3) +
          '" stroke="#667781" stroke-width="1.6" marker-end="url(#flow-arrow)"/>');
        if (it.n.kind === "decision") {
          out.push('<text x="' + (CX + 8) + '" y="' + ((y1 + y2) / 2 + 4) +
            '" class="flow-edge-label">Ya</text>');
          var prev = pos[i - 1];
          if (prev) {
            var yPrev = prev.y + prev.h / 2, yDec = it.y + it.h / 2;
            out.push('<path d="M' + (CX - NW / 2 - 6) + "," + yDec +
              " H34 V" + yPrev + " H" + (CX - NW / 2 - 3) +
              '" fill="none" stroke="#b03a2e" stroke-width="1.4" stroke-dasharray="4 3" marker-end="url(#flow-arrow)"/>');
            out.push('<text x="6" y="' + ((yDec + yPrev) / 2) +
              '" class="flow-edge-label flow-no">Tidak</text>');
          }
        }
      }
    });
    pos.forEach(function (it) {
      var n = it.n, x = CX - NW / 2;
      var fill = n.kind === "decision" ? "#fef9e7" : (FLOW_WARNA[n.actor] || "#fff");
      var garis = n.kind === "decision" ? "#b7950b" : (FLOW_GARIS[n.actor] || "#667781");
      if (n.kind === "decision") {
        out.push('<polygon points="' + CX + "," + it.y + " " + (CX + NW / 2 + 18) + "," +
          (it.y + it.h / 2) + " " + CX + "," + (it.y + it.h) + " " + (CX - NW / 2 - 18) + "," +
          (it.y + it.h / 2) + '" fill="' + fill + '" stroke="' + garis + '" stroke-width="1.8"/>');
      } else {
        out.push('<rect x="' + x + '" y="' + it.y + '" width="' + NW + '" height="' + it.h +
          '" rx="' + (n.kind === "process" ? 9 : it.h / 2) + '" fill="' + fill +
          '" stroke="' + garis + '" stroke-width="1.8"/>');
      }
      var ty = it.y + it.h / 2 - (it.baris.length - 1) * 7.5 - 4;
      it.baris.forEach(function (b, bi) {
        out.push('<text x="' + CX + '" y="' + (ty + bi * 15) +
          '" text-anchor="middle" class="flow-node-label">' + esc(b) + "</text>");
      });
      out.push('<text x="' + CX + '" y="' + (it.y + it.h - 6) +
        '" text-anchor="middle" class="flow-actor-label">' +
        esc(n.actorLabel || n.actor) +
        (n.sumber === "pelanggan" ? " • permintaanmu" : "") + "</text>");
    });
    out.push("</svg>");
    return out.join("");
  }
  function flowchartCard(p, lanjut, readOnly) {
    if (!p.flowchart) p.flowchart = buildFlowchart(p);
    var flow = p.flowchart;
    var dariKlien = flow.nodes.filter(function (n) { return n.sumber === "pelanggan"; })
      .map(function (n) { return n.label; });
    var html = '<div class="card flow-card"><h3>🔀 Flowchart Web — ' + esc(flow.usaha || p.usaha || "") + "</h3>" +
      "<p>" + esc(TIPE[flow.tipe] ? TIPE[flow.tipe].label : flow.tipe) +
      " untuk <b>" + esc(flow.usaha || p.usaha || "-") + "</b>, disusun dari jawabanmu" +
      (flow.pengguna ? ": penggunanya " + esc(flow.pengguna) : "") +
      (dariKlien.length ? "; langkah dari permintaanmu: <b>" + esc(dariKlien.join(", ")) + "</b>" : "") +
      ". Langkah lain adalah usulan standar kami — boleh diubah lewat chat.</p>" +
      '<div class="flow-legend">' +
      '<span><i style="background:' + FLOW_WARNA.pengguna + ";border-color:" + FLOW_GARIS.pengguna + '"></i>' + esc(flow.actors.pengguna) + "</span>" +
      '<span><i style="background:' + FLOW_WARNA.admin + ";border-color:" + FLOW_GARIS.admin + '"></i>' + esc(flow.actors.admin) + "</span>" +
      '<span><i style="background:' + FLOW_WARNA.sistem + ";border-color:" + FLOW_GARIS.sistem + '"></i>' + esc(flow.actors.sistem) + "</span>" +
      '<span><i class="flow-legend-decision"></i>Keputusan (Ya/Tidak)</span></div>' +
      flowchartSvg(flow) +
      '<ol class="flow-steps">' + flow.nodes.map(function (n) {
        return "<li><b>" + esc(n.label) + "</b> — " + esc(n.actorLabel || n.actor) +
          (n.sumber === "pelanggan" ? ' <span class="status-tag tag-ok">permintaanmu</span>' : "") + "</li>";
      }).join("") + "</ol>" +
      "<p>Alurnya sudah sesuai? Tekan <b>✓ Setuju</b> untuk lanjut ke rencana proyek, atau <b>Minta revisi</b> " +
      "lalu tulis ubahannya, mis. \"tambah langkah pembayaran QRIS\" atau \"hapus langkah struk\".</p></div>";
    var row = bubble("nadia", html, "[Kartu flowchart " + flow.judul + ": " +
      flow.nodes.map(function (n) { return n.label; }).join(" -> ") + "]");
    if (!readOnly) {
      cardActions("nadia", row.querySelector(".card"), lanjut, {
        approvalKey: "flowchart", revisiTarget: "flowchart",
        approveText: "Siap, flowchart-nya disetujui. Sekarang saya susun rencana proyeknya ya 📋",
        reviseText: "Baik, flowchart-nya mau diubah bagaimana? Tulis saja, mis. \"tambah langkah pembayaran QRIS\", \"hapus langkah struk\", atau \"ganti langkah X jadi Y\"."
      });
    }
    return row;
  }
  function showPlan() {
    var p = state.proyek;
    state.step = "rencana"; setChips([]);
    agentSay("nadia", "Nah, berdasarkan flowchart tadi, ini rencana proyek " + (p.usaha || "") + " 👇", 900)
      .then(function () {
        nadiaCard(p, handoffBima);
        saveProject();
        aiAsk("nadia", buildPrompt("nadia", p.kebutuhan,
          "Beri catatan singkat untuk klien tentang prioritas tahap pertama proyek ini, sebut nama/usaha klien dan kebutuhan persisnya.")).then(function (txt) {
          if (txt) { say("nadia", txt); saveProject(); }
        });
        setChips([{ label: "👍 Lanjut ke Bima (data)", value: "__ke-bima" }]);
      });
  }

  function bimaCard(p, lanjut) {
    var s = p.statistik, angka = p.angka;
    var maksBar = Math.max.apply(null, angka);
    var bars = angka.slice(0, 24).map(function (n) {
      var h = maksBar > 0 ? Math.max(4, Math.round((n / maksBar) * 100)) : 4;
      return '<div class="bar" style="height:' + h + '%"><i>' + fmt(n) + "</i></div>";
    }).join("");
    var insight = s.arah === "naik"
      ? "Datanya cenderung naik " + Math.abs(s.trenPersen).toFixed(1) + "% dari paruh awal ke paruh akhir — momentum bagus, fitur laporan harian akan sangat membantu memantau kelanjutannya."
      : s.arah === "turun"
      ? "Datanya cenderung turun " + Math.abs(s.trenPersen).toFixed(1) + "% dari paruh awal ke paruh akhir — kami sarankan fitur pengingat/promo dan laporan penyebab penurunan ikut diprioritaskan."
      : "Datanya relatif stabil — fokus terbaik adalah membuat pencatatan makin rapi supaya perubahan kecil cepat terlihat.";
    var html = '<div class="card"><h3>📊 Analisis Data Usaha</h3>' +
      '<table class="stats">' +
      "<tr><td>Jumlah data</td><td>" + s.jumlah + "</td></tr>" +
      "<tr><td>Total</td><td>" + fmt(s.total) + "</td></tr>" +
      "<tr><td>Rata-rata</td><td>" + fmt(s.rataRata) + "</td></tr>" +
      "<tr><td>Tertinggi</td><td>" + fmt(s.maks) + "</td></tr>" +
      "<tr><td>Terendah</td><td>" + fmt(s.min) + "</td></tr>" +
      "<tr><td>Tren</td><td>" + s.arah + " (" + (s.trenPersen >= 0 ? "+" : "") + s.trenPersen.toFixed(1) + "%)</td></tr></table>" +
      '<div class="chart">' + bars + "</div>" +
      "<h4>Insight Bima</h4><p>" + esc(insight) + "</p>" +
      "<p>Rekomendasi fitur berbasis data: dashboard ringkasan, grafik tren, dan ekspor laporan.</p></div>";
    var row = bubble("bima", html, "[Kartu analisis data: " + s.jumlah + " angka, total " + fmt(s.total) + ", tren " + s.arah + "]");
    cardActions("bima", row.querySelector(".card"), lanjut);
  }

  var WARNA = [
    { nama: "Hijau PT Prayoga", hex: "#128c7e" },
    { nama: "Biru", hex: "#2471a3" },
    { nama: "Ungu", hex: "#8e44ad" },
    { nama: "Oranye", hex: "#ca6f1e" },
    { nama: "Merah bata", hex: "#b03a2e" }
  ];
  function sintaCard(p, lanjut) {
    var t = TIPE[p.tipe];
    var warna = p.warna || WARNA[0].hex;
    var gaya = p.gaya || "Profesional";
    var sw = WARNA.map(function (w) {
      return '<button type="button" class="swatch' + (w.hex === warna ? " active" : "") +
        '" style="background:' + w.hex + '" data-warna="' + w.hex + '" title="' + esc(w.nama) + '"></button>';
    }).join("");
    var items = t.items.map(function (it) {
      return '<button type="button" class="mock-item" data-nama="' + esc(it[0]) + '" data-harga="' + it[1] + '">' +
        esc(it[0]) + (it[1] ? "<br><b>Rp" + fmt(it[1]) + "</b>" : "") + "</button>";
    }).join("");
    var tengah;
    if (p.tipe === "chat") {
      tengah = '<div class="mock-rooms"><span>💬 Umum</span><span>📣 Pengumuman</span><span>🆘 Bantuan</span></div>' +
        '<div class="mock-chat">' +
        '<div class="mock-msg">Halo semuanya, selamat datang! 👋</div>' +
        '<div class="mock-msg me">Halo! Senang bisa ngobrol di sini 😊</div>' +
        '<div class="mock-msg">Tulis pesanmu, semua anggota ruang bisa membacanya.</div></div>';
    } else {
      tengah = '<div class="mock-nav"><span>Beranda</span><span>' + esc(t.items[0][0]) +
        "</span><span>" + esc(t.items[1][0]) + "</span><span>Kontak</span></div>" +
        '<div class="mock-hero" style="background:' + warna + '"><b>' + esc(p.usaha || "Usaha Anda") +
        "</b><span>" + esc(t.label) + " — gaya " + esc(gaya.toLowerCase()) + ", mudah dipakai pemula.</span></div>";
    }
    var html = '<div class="card"><h3>🎨 Mockup Tampilan — ' + esc(t.label) + "</h3>" +
      "<p>Warna pilihanmu: <b>" + esc(p.warnaNama || "Hijau PT Prayoga") + "</b> • Gaya: <b>" + esc(gaya) +
      "</b>. Boleh ganti warna lewat lingkaran di bawah, lalu coba klik isi mockupnya. Ini pratinjau interaktif, bukan aplikasi final.</p>" +
      '<div class="swatches">' + sw + "</div>" +
      '<div class="mockup style-' + esc(gaya.toLowerCase()) + '"><div class="mock-head" style="background:' + warna + '">' +
      esc(p.usaha || "Usaha Anda") + "</div>" + tengah +
      '<div class="mock-body"><div class="mock-grid">' + items + "</div>" +
      '<p class="mock-total">Total: Rp0</p><p class="mock-log"></p></div></div>' +
      "<h4>Alur pengguna</h4><ul><li>Buka aplikasi → layar utama</li><li>" +
      esc(t.must[0]) + "</li><li>" + esc(t.must[1] || "Selesai") + "</li></ul></div>";
    var row = bubble("sinta", html, "[Kartu mockup " + t.label + ", warna " + (p.warnaNama || "-") + ", gaya " + gaya + "]");
    var card = row.querySelector(".card");
    var head = card.querySelector(".mock-head");
    var hero = card.querySelector(".mock-hero");
    card.querySelectorAll(".swatch").forEach(function (b) {
      b.onclick = function () {
        card.querySelectorAll(".swatch").forEach(function (x) { x.classList.remove("active"); });
        b.classList.add("active");
        head.style.background = b.dataset.warna;
        if (hero) hero.style.background = b.dataset.warna;
        p.warna = b.dataset.warna;
        WARNA.forEach(function (w) { if (w.hex === p.warna) p.warnaNama = w.nama; });
        saveProject();
      };
    });
    var total = 0, terpilih = {};
    var totalEl = card.querySelector(".mock-total"), logEl = card.querySelector(".mock-log");
    card.querySelectorAll(".mock-item").forEach(function (b) {
      b.onclick = function () {
        var nama = b.dataset.nama, harga = parseInt(b.dataset.harga, 10) || 0;
        if (p.tipe === "booking" && terpilih[nama]) {
          logEl.textContent = "⚠ Jam " + nama + " sudah terbooking — tidak bisa dobel.";
          return;
        }
        terpilih[nama] = (terpilih[nama] || 0) + 1;
        total += harga;
        totalEl.textContent = "Total: Rp" + fmt(total);
        logEl.textContent = "✓ " + nama + (terpilih[nama] > 1 ? " ×" + terpilih[nama] : "") + " dipilih.";
      };
    });
    cardActions("sinta", card, lanjut);
  }

  function summaryCard(p) {
    var t = TIPE[p.tipe];
    var html = '<div class="card"><h3>🧾 Ringkasan Gabungan PT Prayoga</h3>' +
      "<p><b>" + esc(p.nama) + "</b> — " + esc(p.usaha) + "</p>" +
      "<p>Jenis website/aplikasi: <b>" + esc(t.label) + "</b></p>" +
      "<p>Kode tracking: <b>" + esc(p.kode) + "</b> • Status: <b>" + esc(p.status || "baru") + "</b></p>" +
      (p.flowchart ? "<p>Flowchart web: <b>" + p.flowchart.nodes.length + " langkah</b> (" +
        esc(p.flowchart.nodes.map(function (n) { return n.label; }).join(" → ")) + ").</p>" : "") +
      (p.kontak ? "<p>Kontak client: " + esc(p.kontak) + "</p>" : "") +
      (p.statistik ? "<p>Data dianalisis Bima: " + p.statistik.jumlah + " angka, total " +
        fmt(p.statistik.total) + ", tren " + p.statistik.arah + ".</p>" : "<p>Analisis data: dilewati client.</p>") +
      "<p>Tampilan pilihan Sinta: " + esc(p.warnaNama || "Hijau PT Prayoga") + ", gaya " + esc(p.gaya || "Profesional") + ".</p>" +
      "<p>Langkah berikutnya: brief ini menunggu persetujuan CEO PT Prayoga sebelum penawaran resmi dan pengerjaan dimulai. " +
      "Simpan kode tracking dan/atau unduh laporan ini, lalu kirim ke PT Prayoga bila portal ini belum online.</p>" +
      '<div class="card-actions"><button class="btn-approve" type="button" data-report="1">⬇ Unduh laporan (.md)</button></div></div>';
    var row = bubble("sistem", html, "[Ringkasan gabungan proyek " + p.kode + "]");
    row.querySelector("[data-report]").onclick = function () { downloadReport(p); };
  }
  function maybeSummary() {
    var n = ["nadia", "bima", "sinta"].filter(function (k) { return state.setuju[k]; }).length;
    if (n === 3 && state.proyek && state.step === "bebas" && !state.summaryShown) {
      state.summaryShown = true;
      agentSay("nadia", "Semua tahap sudah disetujui 🎉 Ini ringkasan gabungannya. Brief kamu berikutnya menunggu persetujuan CEO PT Prayoga sebelum penawaran resmi dikirim.", 900)
        .then(function () { summaryCard(state.proyek); setFreeChips(); saveProject(); });
    }
  }
  function downloadReport(p) {
    var t = TIPE[p.tipe];
    var md = "# Laporan Brief Proyek — PT Prayoga\n\n" +
      "- Kode tracking: " + p.kode + "\n- Nama client: " + p.nama + "\n- Usaha: " + p.usaha +
      (p.masalah ? "\n- Masalah sekarang: " + p.masalah : "") +
      "\n- Kebutuhan: " + p.kebutuhan + "\n- Jenis website/aplikasi: " + t.label +
      (p.pengguna ? "\n- Pengguna: " + p.pengguna : "") +
      (p.fitur ? "\n- Fitur utama: " + p.fitur : "") +
      (p.target ? "\n- Target: " + p.target : "") +
      (p.kontak ? "\n- Kontak: " + p.kontak : "") +
      "\n- Warna pilihan: " + (p.warnaNama || "-") + "\n- Gaya tampilan: " + (p.gaya || "-") +
      "\n\n## Ruang lingkup (MoSCoW)\n\n### Must have\n" +
      t.must.map(function (x) { return "- " + x; }).join("\n") +
      "\n\n### Should have\n" + t.should.map(function (x) { return "- " + x; }).join("\n") +
      "\n\n### Could have\n" + t.could.map(function (x) { return "- " + x; }).join("\n") +
      "\n\n## Timeline\n\n- Hari 1-2: finalisasi brief & desain\n- Hari 3-5: pembangunan fitur wajib\n- Hari 6: pengujian bersama client\n- Hari 7: perbaikan & serah terima\n" +
      (p.flowchart ? "\n## Flowchart Web — " + (p.usaha || "") + "\n\n" +
        "Disusun dari informasi pelanggan: usaha " + (p.usaha || "-") +
        ", pengguna " + (p.pengguna || "-") + ", fitur wajib " + (p.fitur || "-") + ".\n\n" +
        flowchartStepsText(p.flowchart) + "\n\n```mermaid\n" +
        flowchartMermaid(p.flowchart) + "\n```\n" : "") +
      (p.statistik ? "\n## Analisis data (Bima)\n\n- Jumlah data: " + p.statistik.jumlah +
        "\n- Total: " + fmt(p.statistik.total) + "\n- Rata-rata: " + fmt(p.statistik.rataRata) +
        "\n- Tertinggi: " + fmt(p.statistik.maks) + "\n- Terendah: " + fmt(p.statistik.min) +
        "\n- Tren: " + p.statistik.arah + " (" + p.statistik.trenPersen.toFixed(1) + "%)\n" : "") +
      ((p.revisi && p.revisi.length) ? "\n## Catatan revisi client\n\n" +
        p.revisi.map(function (r) { return "- Untuk " + r.untuk + ": " + r.catatan; }).join("\n") + "\n" : "") +
      "\n## Transkrip chat\n\n" +
      state.transcript.map(function (m) {
        var nama = m.who === "me" ? (p.nama || "Client") : (AGENTS[m.who] ? AGENTS[m.who].nama : m.who);
        return "- **" + nama + ":** " + m.text;
      }).join("\n") +
      "\n\n## Catatan jujur\n\nHarga tidak dicantumkan di sini; penawaran resmi menyusul setelah persetujuan CEO PT Prayoga. " +
      "Agar brief ini sampai ke PT Prayoga dari jauh, portal harus di-hosting online sebagai link, " +
      "atau client mengirim kode tracking/laporan ini ke PT Prayoga.\n";
    var blob = new Blob([md], { type: "text/markdown" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "laporan-proyek-" + p.kode + ".md";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  /* ---------- niat/pertanyaan di luar skrip ----------
     Klien boleh bertanya apa saja di tengah tanya-jawab. Pesan seperti
     itu TIDAK boleh ditelan sebagai jawaban kolom yang sedang ditanya
     (itu penyebab jawaban bergeser semua). Agent menjawab pertanyaan
     itu dulu, lalu mengulang pertanyaan yang tertunda. */
  var INTENT_RULES = [
    ["harga", "nadia", /(harga|biaya|tarif|budget|anggaran|berapa.*(bayar|ongkos)|mahal|murah|diskon|promo)/],
    ["pembayaran", "nadia", /(pembayaran|cara bayar|transfer|dp\b|uang muka|dp dulu|cicilan|qris|e-?wallet|rekening)/],
    ["lama", "nadia", /(berapa lama|lama pengerjaan|kapan selesai|kapan jadi|durasi|deadline|butuh waktu|pengerjaan.*(hari|minggu|bulan))/],
    ["status", "nadia", /(status|progres|progress|sudah sampai mana|gimana kabar proyek|kabar proyek|sudah jadi|kapan mulai)/],
    ["manusia", "nadia", /(bicara.*(manusia|orang|admin|ceo|owner|pemilik)|hubungi.*(manusia|admin|ceo)|orang asli|cs\b|customer service|nomor (wa|whatsapp|telepon) (pt|admin|kalian))/],
    ["hosting", "nadia", /(hosting|domain|server|online|diakses dari|link|alamat website)/],
    ["flowchart", "nadia", /(flowchart|flow chart|diagram alir|alur web|alur website|alur aplikasi|alur sistem|gambaran alur|alur kerja web)/],
    ["proses", "nadia", /(cara kerja|prosesnya|alur(nya)?|langkah|setelah ini|tahap berikutnya|gimana caranya|bagaimana caranya)/],
    ["contoh", "sinta", /(contoh|portofolio|portfolio|hasil kerja|pernah buat|demo|sampel)/],
    ["desain", "sinta", /(desain|tampilan|warna|logo|font|mockup|layout|gaya|tema|bagus.*(mana|yang mana))/],
    ["data", "bima", /(data|statistik|angka|omzet|penjualan|laporan|grafik|analisis)/],
    ["fitur", "nadia", /(fitur apa|bisa.*(fitur|tambah)|ada fitur|fiturnya apa|bisa dibuat|bisa nggak|bisa tidak|mungkin nggak)/],
    ["garansi", "nadia", /(garansi|revisi|perbaikan|maintenance|perawatan|support|bantuan setelah)/],
    ["bingung", "nadia", /(bingung|nggak paham|tidak paham|gak paham|maksudnya|artinya apa|gimana maksud)/],
    ["terimakasih", "nadia", /^(terima kasih|makasih|thanks|thank you|oke terima kasih|siap terima kasih)/],
    ["sapaan", "nadia", /^(halo|hai|hei|hello|assalamualaikum|selamat (pagi|siang|sore|malam)|permisi|pagi|siang|sore|malam)[\s!.,]*$/]
  ];
  function detectIntent(teks) {
    var t = String(teks || "").toLowerCase().trim();
    for (var i = 0; i < INTENT_RULES.length; i++) {
      if (INTENT_RULES[i][2].test(t)) return { jenis: INTENT_RULES[i][0], agent: INTENT_RULES[i][1] };
    }
    return null;
  }
  function isQuestion(teks) {
    var t = String(teks || "").toLowerCase().trim();
    if (t.indexOf("?") >= 0) return true;
    return /^(apa|apakah|bagaimana|gimana|berapa|kapan|kenapa|mengapa|bisakah|bisa|adakah|ada|dimana|di mana|siapa|bolehkah|boleh|mau tanya|izin bertanya|nanya|tanya)\b/.test(t);
  }
  /* Koreksi jawaban sebelumnya: "ralat nama saya Budi",
     "ganti usaha jadi Warung Sari", "eh kontak saya 0812..." */
  var FIELD_ALIAS = { nama: "nama", usaha: "usaha", organisasi: "usaha",
    masalah: "masalah", kebutuhan: "kebutuhan", website: "kebutuhan",
    aplikasi: "kebutuhan", pengguna: "pengguna", fitur: "fitur",
    target: "target", kontak: "kontak", whatsapp: "kontak", email: "kontak" };
  function parseKoreksi(teks) {
    var t = String(teks || "").trim();
    var m = t.match(/^(?:eh[,\s]*)?(?:ralat|koreksi|ganti|ubah|betulkan|sebenarnya|maksud saya)\s+(?:data\s+)?(nama|usaha|organisasi|masalah|kebutuhan|website|aplikasi|pengguna|fitur|target|kontak|whatsapp|email)(?:\s+saya)?\s*(?:jadi|menjadi|ke|:|=)?\s+(.+)$/i);
    if (m) return { field: FIELD_ALIAS[m[1].toLowerCase()], value: m[2].trim() };
    m = t.match(/^eh[,\s]+(nama|usaha|kontak|target|fitur|kebutuhan|pengguna|masalah)\s+saya\s+(.+?)(?:\s+bukan\s+.+)?$/i);
    if (m) return { field: FIELD_ALIAS[m[1].toLowerCase()], value: m[2].trim() };
    return null;
  }
  function namaPanggilan() {
    var n = state.proyek && state.proyek.nama;
    return n ? n.split(" ")[0] : "";
  }
  /* Jawaban template yang nyambung dengan pertanyaan + data proyek
     klien sendiri. Dipakai saat AI tidak terhubung; saat AI terhubung
     prompt buildPrompt() yang menjaga relevansi. */
  function intentReply(intent, teks) {
    var p = state.proyek || {};
    var tipeLabel = TIPE[p.tipe] ? TIPE[p.tipe].label : "website/aplikasi";
    var sapa = namaPanggilan() ? ", " + namaPanggilan() : "";
    switch (intent.jenis) {
      case "harga":
        return "Soal harga saya jawab jujur ya" + sapa + ": kami tidak mengarang angka di chat ini 🙏 " +
          "Penawaran resmi untuk " + tipeLabel.toLowerCase() + (p.usaha ? " " + p.usaha : "") +
          " disusun setelah brief final dan disetujui CEO PT Prayoga, supaya pas dengan kebutuhanmu" +
          (p.fitur ? " (fitur wajib: " + p.fitur + ")" : "") + ". " +
          (p.kode ? "Kode trackingmu " + p.kode + ". Sambil menunggu penawaran itu, ada fitur yang mau kamu pastikan masuk?" : "Setelah brief selesai kamu dapat kode tracking untuk penawaran resminya.");
      case "pembayaran":
        return "Pembayaran dibahas setelah penawaran resmi disetujui CEO ya" + sapa + " — jadi tidak ada transfer apa pun sebelum ada kesepakatan tertulis. " +
          "Di chat ini kami menyusun brief, flowchart, rencana, dan contoh tampilan dulu — semua tanpa kewajiban apa pun. Mau lanjut ke tahap berikutnya?"
      case "lama":
        return "Untuk " + tipeLabel.toLowerCase() + ", rencana awal kami 7 hari kerja bertahap: hari 1–2 finalisasi brief & desain, " +
          "hari 3–5 pembangunan fitur wajib, hari 6 pengujian bersamamu, hari 7 perbaikan & serah terima." +
          (p.target ? " Targetmu tercatat: " + p.target + " — kami sesuaikan urutannya dengan itu." : "") +
          " Jadwal resmi dikonfirmasi setelah brief final.";
      case "status":
        return p.kode
          ? "Status proyek " + p.kode + " (" + tipeLabel + ") saat ini: " + (p.status || "baru") +
            ". Brief menunggu persetujuan CEO sebelum penawaran resmi & pengerjaan dimulai. Simpan kode " + p.kode + " untuk membuka kembali proyek ini kapan pun."
          : "Proyekmu belum punya kode tracking karena brief-nya belum selesai. Begitu tanya-jawab brief beres, kamu langsung dapat kodenya untuk memantau status.";
      case "manusia":
        return "Bisa kok" + sapa + " 🙂 Chat ini memang dijaga agent AI PT Prayoga supaya klien jauh tetap terlayani, " +
          "tapi keputusan akhir (harga, pengerjaan, pengiriman) selalu di tangan CEO Adi Prayoga. " +
          (p.kontak ? "Kontakmu sudah tercatat (" + p.kontak + "), tim akan menghubungimu dari sana untuk hal yang perlu manusia."
                    : "Tinggalkan nomor WhatsApp/email saat saya tanyakan nanti, supaya tim manusia bisa menghubungimu.");
      case "hosting":
        return "Supaya bisa diakses klien/pelanggan dari mana saja, website hasil pengerjaan perlu di-hosting online jadi link HTTPS" + sapa + ". " +
          "Portal chat ini pun begitu: versi lokal untuk pengujian, versi online yang dilempar ke klien. " +
          "Soal domain & hosting dibahas di penawaran resmi setelah brief final — tidak kami karang biayanya di sini.";
      case "flowchart":
        if (p.flowchart && p.flowchart.nodes) {
          return "Ini flowchart web " + (p.usaha || "kamu") + sapa + " 🔀 Alurnya: " +
            p.flowchart.nodes.map(function (n) { return n.label; }).join(" → ") +
            ". Kartu flowchart lengkapnya saya tampilkan lagi di bawah ya. Kalau ada langkah yang mau ditambah/dihapus, tulis saja mis. \"tambah langkah pembayaran QRIS\".";
        }
        return "Flowchart web kamu saya susun begitu informasi brief-nya lengkap" + sapa + " 🔀 " +
          "Nanti saya tampilkan sebagai kartu diagram di chat ini — langkah-langkahnya mengikuti jawabanmu: usaha, pengguna, dan fitur wajib yang kamu sebutkan. Kita selesaikan tanya-jawabnya dulu ya.";
      case "proses":
        return "Alurnya begini" + sapa + ": (1) tanya-jawab brief di chat ini bersama saya, (2) saya tampilkan flowchart web kamu dari jawabanmu, (3) Bima menganalisis data usahamu, " +
          "(4) Sinta menyiapkan mockup tampilan, (5) kamu Setuju/Minta revisi tiap tahap, (6) brief menunggu persetujuan CEO, " +
          "baru penawaran resmi & pengerjaan. Kamu cukup menjawab pertanyaan kami satu per satu di sini.";
      case "contoh":
        return "Saya Sinta 🎨 Contoh paling cepat: tekan tombol contoh di atas, atau lanjutkan brief ini — nanti saya tampilkan mockup interaktif " +
          tipeLabel.toLowerCase() + (p.usaha ? " untuk " + p.usaha : "") + " yang bisa kamu klik dan ganti warnanya sebelum memutuskan.";
      case "desain":
        return "Saya Sinta, soal tampilan biar saya yang jawab 🎨 Untuk " + tipeLabel.toLowerCase() +
          (p.usaha ? " " + p.usaha : "") + ", kami buat tampilannya rapi di HP, tombol besar, dan mudah untuk pemula." +
          (p.warnaNama ? " Warna pilihanmu sekarang " + p.warnaNama + (p.gaya ? ", gaya " + p.gaya : "") + " — boleh diganti kapan pun, sebut saja warna/gaya yang kamu mau."
                       : " Nanti di tahap saya, kamu pilih warna & gaya lewat chat lalu lihat mockupnya langsung.");
      case "data":
        if (p.statistik) {
          return "Saya Bima 📊 Data yang sudah kamu berikan: " + p.statistik.jumlah + " angka, total " + fmt(p.statistik.total) +
            ", rata-rata " + fmt(p.statistik.rataRata) + ", tren " + p.statistik.arah + ". " +
            "Kalau ada data baru, tempel saja angkanya di sini, saya hitungkan lagi.";
        }
        return "Saya Bima 📊 Kalau kamu punya data usaha (mis. penjualan beberapa hari terakhir), tempel saja angkanya sebagai pesan di sini — " +
          "saya hitungkan total, rata-rata, tertinggi/terendah, dan trennya, lalu saya kaitkan ke fitur " + tipeLabel.toLowerCase() + " yang berguna.";
      case "fitur":
        return "Untuk " + tipeLabel.toLowerCase() + ", fitur wajib yang kami siapkan: " +
          (TIPE[p.tipe] ? TIPE[p.tipe].must.join(", ") : "-") + "." +
          (p.fitur ? " Fitur yang kamu minta sendiri juga tercatat: " + p.fitur + "." : "") +
          " Fitur tambahan di luar itu bisa masuk tahap berikutnya supaya jadwal aman — sebutkan saja fitur yang kamu maksud, saya catat.";
      case "garansi":
        return "Di tiap tahap (rencana, data, mockup) ada tombol Minta revisi, jadi kamu bisa minta ubah sebelum lanjut" + sapa + ". " +
          "Ketentuan revisi & perawatan setelah serah terima ditulis di penawaran resmi, bukan dikarang di chat ini.";
      case "bingung":
        return "Tidak apa-apa, santai saja" + sapa + " 🙂 Intinya: kami bertiga membantu menyusun kebutuhan website/aplikasimu lewat chat ini, " +
          "satu pertanyaan sederhana per pesan, tanpa formulir. Jawab sebisamu saja, boleh juga tekan Lewati. Bagian mana yang masih membingungkan?";
      case "terimakasih":
        return "Sama-sama" + sapa + "! Senang bisa membantu 😊";
      case "sapaan":
        return "Halo juga" + sapa + "! 👋 Senang kamu mampir ke PT Prayoga.";
      default:
        return null;
    }
  }
  var PERTANYAAN_STEP = {
    nama: ["nadia", "Siapa nama kamu?"],
    usaha: ["nadia", "Nama usaha atau organisasimu apa?"],
    masalah: ["nadia", "Masalah apa yang sekarang paling terasa di usahamu? Boleh tekan Lewati."],
    kebutuhan: ["nadia", "Website atau aplikasi seperti apa yang kamu inginkan?"],
    pengguna: ["bima", "Siapa yang akan memakai website/aplikasi ini? Boleh tekan Lewati."],
    fitur: ["nadia", "Fitur apa yang paling penting dan wajib ada? Boleh tekan Lewati."],
    target: ["nadia", "Targetnya dipakai kapan?"],
    kontak: ["nadia", "Nomor WhatsApp atau email yang bisa kami hubungi apa? Boleh tekan Lewati."],
    warna: ["sinta", "Warna utama apa yang kamu suka untuk tampilannya?"],
    gaya: ["sinta", "Gayanya mau Ceria, Minimalis, atau Profesional?"],
    data: ["bima", "Tempel angka data usahamu di sini, atau tekan Lewati analisis data."],
    konfirmasi: ["nadia", "Ringkasan tadi sudah benar semua, atau ada yang dikoreksi?"],
    kode: ["nadia", "Ketik kode tracking proyekmu (contoh: PP-ABC123)."],
    flowchart: ["nadia", "Flowchart web kamu ada di kartu di atas ya. Tekan ✓ Setuju kalau alurnya sudah sesuai, atau Minta revisi lalu tulis ubahannya."],
    rencana: ["nadia", "Tekan ✓ Setuju atau Minta revisi di kartu rencana di atas ya."],
    mockup: ["sinta", "Tekan ✓ Setuju atau Minta revisi di kartu mockup di atas ya."]
  };
  function chipsUntukStep(step) {
    if (step === "masalah" || step === "pengguna" || step === "fitur" || step === "kontak") return LEWATI;
    if (step === "target") return [
      { label: "Secepatnya", value: "secepatnya" },
      { label: "1–2 minggu", value: "1-2 minggu" },
      { label: "Santai, yang penting rapi", value: "santai, yang penting rapi" },
      { label: "Lewati ⏭", value: "__lewati" }];
    if (step === "kebutuhan") return [
      { label: "🧾 Aplikasi kasir", value: "aplikasi kasir" },
      { label: "🛒 Toko online", value: "toko online" },
      { label: "📅 Booking jadwal", value: "booking jadwal" },
      { label: "💬 Website chat", value: "website chat komunitas" },
      { label: "🏢 Company profile", value: "company profile" },
      { label: "🍽 Website restoran", value: "website restoran" }];
    if (step === "warna") return WARNA.map(function (w) {
      return { label: "🎨 " + w.nama, value: "__warna:" + w.hex + ":" + w.nama }; });
    if (step === "gaya") return [
      { label: "🎉 Ceria", value: "__gaya:Ceria" },
      { label: "✨ Minimalis", value: "__gaya:Minimalis" },
      { label: "💼 Profesional", value: "__gaya:Profesional" }];
    if (step === "data") return [
      { label: "Contoh data: 120, 150, 135, 180, 210, 195, 240", value: "120, 150, 135, 180, 210, 195, 240" },
      { label: "Lewati analisis data ⏭", value: "__lewati-data" }];
    if (step === "konfirmasi") return [
      { label: "✅ Benar semua", value: "__benar" },
      { label: "✏️ Ada yang dikoreksi", value: "__koreksi" }];
    if (step === "flowchart") return [
      { label: "✓ Setuju, lanjut rencana", value: "__flowchart-setuju" },
      { label: "✏️ Minta revisi flowchart", value: "__flowchart-revisi" }];
    if (step === "rencana") return [{ label: "👍 Lanjut ke Bima (data)", value: "__ke-bima" }];
    if (step === "mockup") return [{ label: "🧾 Selesai, lihat ringkasan", value: "__ke-ringkasan" }];
    return [];
  }
  /* Jawab pertanyaan sampingan, lalu kembali ke pertanyaan tertunda. */
  function jawabSampingan(intent, teks, opts) {
    opts = opts || {};
    var who = intent ? intent.agent : "nadia";
    var template = intent ? intentReply(intent, teks) : null;
    if (!template) {
      template = "Pertanyaan bagus" + (namaPanggilan() ? ", " + namaPanggilan() : "") +
        " — supaya tidak salah jawab, maksudmu yang mana? Soal harga, lama pengerjaan, status proyek, data, atau tampilan? " +
        "Sebutkan salah satunya, nanti agent yang tepat yang menjawab.";
    }
    var stepTertunda = opts.reaskStep || state.step;
    return agentFreeSay(who, buildPrompt(who, teks,
      "Klien menyela dengan pertanyaan di tengah tanya-jawab brief. Jawab pertanyaan itu saja secara relevan dan singkat."),
      template).then(function () {
      if (opts.tanpaReask) return;
      var q = PERTANYAAN_STEP[stepTertunda];
      if (!q) return;
      return agentSay(q[0], "Balik ke pertanyaan tadi ya: " + q[1], 600)
        .then(function () { setChips(chipsUntukStep(stepTertunda)); });
    });
  }

  /* ---------- memahami pesan pertama / pesan bebas ----------
     Klien tidak wajib menekan tombol. "nama saya toni", "halo",
     "saya mau buat website restoran", "usaha saya warung kopi di
     Surabaya mau dibuatkan kasir", "berapa harga buat website?" —
     semuanya harus dipahami, infonya diekstrak ke brief, dan
     percakapan mengalir ke tanya-jawab tanpa mengulang pertanyaan. */
  var NAMA_STOP = ["mau", "ingin", "pengen", "punya", "dari", "di", "buat",
    "bikin", "butuh", "tanya", "nanya", "bingung", "lagi", "sudah", "belum"];
  function titleCase(s) {
    return String(s || "").trim().replace(/\s+/g, " ").split(" ").map(function (w) {
      return w ? w.charAt(0).toUpperCase() + w.slice(1) : w;
    }).join(" ");
  }
  function extractNama(teks) {
    var t = String(teks || "").trim();
    var m = t.match(/(?:nama saya|namaku|perkenalkan(?:,)?\s*(?:saya|aku)?|saya bernama|aku bernama)\s+([A-Za-z][A-Za-z'.-]*(?:\s+[A-Za-z][A-Za-z'.-]*){0,2})/i);
    if (!m) m = t.match(/^(?:halo|hai|hei|permisi|assalamualaikum|selamat\s+\w+)?[,\s]*(?:saya|aku)\s+([A-Za-z][A-Za-z'.-]*(?:\s+[A-Za-z][A-Za-z'.-]*){0,1})(?:\s+dari\b|\s+di\b|,|$)/i);
    if (!m) return "";
    var nama = m[1].trim().replace(/\s+(dari|di|mau|ingin)$/i, "");
    if (NAMA_STOP.indexOf(nama.split(" ")[0].toLowerCase()) >= 0) return "";
    return titleCase(nama);
  }
  function extractUsaha(teks) {
    var t = String(teks || "").trim();
    var m = t.match(/usaha\s+(?:saya|kami|ku)\s+(?:adalah\s+)?([^,.]+?)(?:\s+mau\b|\s+ingin\b|\s+pengen\b|\s+butuh\b|,|$)/i);
    if (m) return m[1].trim();
    m = t.match(/\b(warung|toko|kedai|restoran|kafe|cafe|klinik|salon|bengkel|kantin|laundry|apotek|sekolah|kursus)\s+([A-Za-z]+(?:\s+[A-Za-z]+)?)(?:\s+di\b|\s+mau\b|\s+ingin\b|,|$)/i);
    if (m && !/^(online|chat)$/i.test(m[2])) return (m[1] + " " + m[2]).trim();
    return "";
  }
  function extractKota(teks) {
    var m = String(teks || "").match(/\bdi\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\b/);
    return m ? m[1] : "";
  }
  function extractKebutuhan(teks) {
    var t = String(teks || "").trim();
    var rendah = t.toLowerCase();
    var mauBuat = /(mau|ingin|pengen|butuh|tolong|bisa)?\s*(buat|bikin|buatkan|dibuatkan|dibikin|pesan|order)\b/.test(rendah) ||
                  /^(website|aplikasi|sistem|toko online|company profile)\b/.test(rendah);
    if (!mauBuat) return "";
    var m = t.match(/(?:buat|bikin|buatkan|dibuatkan|dibikin|pesan|order)\s+(?:kan\s+)?([^,.]+)/i);
    var frasa = m ? m[1].trim() : t;
    frasa = frasa.replace(/^(saya|aku)\s+/i, "").trim();
    if (/^(kasir|absensi|booking|toko|chat|restoran)$/i.test(frasa)) {
      frasa = (frasa.toLowerCase() === "restoran" || frasa.toLowerCase() === "chat" ? "website " : "aplikasi ") + frasa;
    }
    if (frasa.length < 3) return "";
    return frasa;
  }
  function proyekBaru() {
    return { nama: "", usaha: "", masalah: "", kebutuhan: "", pengguna: "",
             fitur: "", target: "", kontak: "", kota: "", tipe: "crud",
             kode: "", status: "baru" };
  }
  /* Lanjut ke pertanyaan pertama yang jawabannya belum diketahui. */
  function lanjutBrief() {
    var p = state.proyek;
    if (!p.nama) { askNama(); return; }
    if (!p.usaha) { askUsaha(); return; }
    if (!p.masalah && !p.kebutuhan) { askMasalah(); return; }
    if (!p.kebutuhan) { askKebutuhan(); return; }
    askPengguna();
  }
  function mulaiDariPesan(teks) {
    var intent = detectIntent(teks);
    var nama = extractNama(teks);
    var usaha = extractUsaha(teks);
    var kota = extractKota(teks);
    var kebutuhan = extractKebutuhan(teks);
    var sapaan = intent && intent.jenis === "sapaan";
    if (!nama && !usaha && !kebutuhan && !sapaan && !intent && !isQuestion(teks)) {
      /* Benar-benar tidak jelas: klarifikasi dengan pilihan. */
      agentSay("nadia", "Halo! Saya Nadia dari PT Prayoga 👋 Supaya saya bisa membantu dengan tepat, kamu mau yang mana: " +
        "mulai buat website/aplikasi baru, membuka proyek lama dengan kode tracking, atau tanya-tanya dulu (harga, lama pengerjaan, contoh)? " +
        "Tulis saja dengan bahasamu, misalnya \"nama saya Toni, mau buat website restoran\".", 800)
        .then(function () {
          setChips([{ label: "🚀 Mulai proyek baru", value: "__baru" },
                    { label: "🔑 Punya kode tracking", value: "__kode" },
                    { label: "💰 Tanya harga dulu", value: "Berapa harga buat website?" },
                    { label: "👀 Lihat contoh dulu", value: "__demo" }]);
        });
      return;
    }
    state = freshState();
    state.proyek = proyekBaru();
    if (nama) state.proyek.nama = nama;
    if (usaha) state.proyek.usaha = titleCase(usaha);
    if (kota) state.proyek.kota = kota;
    if (kebutuhan) state.proyek.kebutuhan = kebutuhan;
    var p = state.proyek;
    var pembuka = [];
    if (nama) pembuka.push("Halo " + nama.split(" ")[0] + ", senang berkenalan! 👋 Saya Nadia, Project Manager PT Prayoga.");
    else pembuka.push("Halo! 👋 Saya Nadia, Project Manager PT Prayoga. Di sini ada Bima (Data Analyst) dan Sinta (UI/UX Designer) juga.");
    if (usaha) pembuka.push("Usahamu " + p.usaha + (kota ? " di " + kota : "") + " ya, saya catat.");
    if (kebutuhan) {
      pembuka.push("Kebutuhanmu saya tangkap: " + kebutuhan + " — itu terdengar seperti " +
        TIPE[detectType(kebutuhan)].label + ". Nanti Bima dan Sinta ikut membantu di tahap data dan tampilan.");
    }
    var janji = agentSay("nadia", pembuka.join(" "), 900);
    if (intent && intent.jenis !== "sapaan") {
      /* Pertanyaan pertama (mis. harga) dijawab dulu, baru lanjut. */
      janji = janji.then(function () {
        return jawabSampingan(intent, teks, { tanpaReask: true });
      });
    }
    janji.then(function () {
      if (!p.nama) {
        ask("nama", "nadia", "Supaya enak ngobrolnya, siapa nama kamu?");
      } else if (!p.usaha) {
        ask("usaha", "nadia", "Nama usaha atau organisasimu apa, " + p.nama.split(" ")[0] + "?");
      } else if (!p.kebutuhan) {
        askMasalah();
      } else {
        askPengguna();
      }
    });
  }

  /* ---------- alur tanya-jawab (satu pertanyaan per pesan) ---------- */
  var FIELD_LABEL = { nama: "Nama", usaha: "Usaha/organisasi", masalah: "Masalah sekarang",
    kebutuhan: "Website/aplikasi yang diinginkan", pengguna: "Pengguna",
    fitur: "Fitur wajib", target: "Target waktu", kontak: "Kontak" };

  function greet() {
    setProgress(0, "Belum mulai");
    agentSay("nadia", "Halo, selamat datang di PT Prayoga! 👋 Saya Nadia, Project Manager. Di grup ini juga ada Bima (Data Analyst) dan Sinta (UI/UX Designer). Kami bertiga yang akan melayani kebutuhan website/aplikasimu dari jauh — tanpa perlu bertemu langsung.", 800)
      .then(function () { return agentSay("bima", "Halo juga! Saya Bima 📊 Nanti saya bantu membaca data usahamu.", 600); })
      .then(function () { return agentSay("sinta", "Hai, saya Sinta 🎨 Saya yang menyiapkan contoh tampilannya. Santai saja, ngobrol seperti di WhatsApp!", 600); })
      .then(function () {
        return agentSay("nadia", "Semua info proyek kami tanyakan lewat chat ini, satu per satu — tidak ada formulir yang membosankan. Mau mulai proyek baru, atau membuka proyek lama dengan kode tracking?", 700);
      })
      .then(function () {
        state.step = "mulai";
        setChips([
          { label: "🚀 Mulai proyek baru", value: "__baru" },
          { label: "🔑 Punya kode tracking", value: "__kode" },
          { label: "👀 Lihat contoh dulu", value: "__demo" }
        ]);
      });
  }
  function ask(step, who, teks, chips) {
    state.step = step; setChips([]);
    progressFromApprovals();
    return agentSay(who, teks, 700).then(function () { if (chips) setChips(chips); });
  }
  var LEWATI = [{ label: "Lewati ⏭", value: "__lewati" }];
  function askNama() { ask("nama", "nadia", "Siap! Pertama, siapa nama kamu?"); }
  function askUsaha() { ask("usaha", "nadia", "Senang berkenalan, " + state.proyek.nama + "! Nama usaha atau organisasimu apa?"); }
  function askMasalah() {
    ask("masalah", "nadia", "Baik, " + state.proyek.usaha + " ya — dicatat. Masalah apa yang sekarang paling terasa di " + state.proyek.usaha + "? Contoh: pencatatan masih manual, antrean kacau, promosi belum ada. Boleh dilewati kalau belum kepikiran.", LEWATI);
  }
  function askKebutuhan() {
    ask("kebutuhan", "nadia", "Website atau aplikasi seperti apa yang kamu inginkan? Ceritakan dengan bahasamu sendiri, contoh: \"sistem pembayaran kantin\", \"website chat komunitas\", atau \"company profile usaha saya\".", [
      { label: "🧾 Aplikasi kasir", value: "aplikasi kasir" },
      { label: "🛒 Toko online", value: "toko online" },
      { label: "📅 Booking jadwal", value: "booking jadwal" },
      { label: "💬 Website chat", value: "website chat komunitas" },
      { label: "🏢 Company profile", value: "company profile" },
      { label: "🍽 Website restoran", value: "website restoran" }
    ]);
  }
  function askPengguna() {
    var p = state.proyek;
    ask("pengguna", "bima", "Saya Bima, ikut nimbrung sebentar 📊 Jadi " + (p.usaha || "usaha kamu") +
      " butuh " + (p.kebutuhan || "website/aplikasi") + " ya. Siapa yang akan memakainya? Contoh: kasir & pemilik, pelanggan, karyawan, siswa.", LEWATI);
  }
  function askFitur() {
    var p = state.proyek;
    ask("fitur", "nadia", (p.pengguna ? "Oke, penggunanya " + p.pengguna + ". " : "Oke. ") +
      "Fitur apa yang paling penting dan wajib ada di " + TIPE[detectType(p.kebutuhan || "")].label.toLowerCase() +
      " ini? Boleh lebih dari satu, pisahkan koma.", LEWATI);
  }
  function askTarget() {
    var p = state.proyek;
    ask("target", "nadia", (p.fitur ? "Dicatat, fitur wajibnya: " + p.fitur + ". " : "") +
      "Targetnya website/aplikasi ini dipakai kapan?", [
      { label: "Secepatnya", value: "secepatnya" },
      { label: "1–2 minggu", value: "1-2 minggu" },
      { label: "Santai, yang penting rapi", value: "santai, yang penting rapi" },
      { label: "Lewati ⏭", value: "__lewati" }
    ]);
  }
  function askKontak() {
    var p = state.proyek;
    ask("kontak", "nadia", (p.target ? "Siap, targetnya " + p.target + ". " : "") +
      "Terakhir dari saya: nomor WhatsApp atau email yang bisa kami hubungi untuk kabar proyek " +
      (p.usaha || "ini") + "? Boleh dilewati, tapi supaya kami bisa mengabari dari jauh, kontak sangat membantu.", LEWATI);
  }
  function ringkasanBrief(p) {
    var baris = ["Ini ringkasan jawabanmu, tolong dicek ya:"];
    ["nama", "usaha", "masalah", "kebutuhan", "pengguna", "fitur", "target", "kontak"].forEach(function (f) {
      baris.push("• " + FIELD_LABEL[f] + ": " + (p[f] ? p[f] : "(dilewati)"));
    });
    baris.push("Sudah benar semua, atau ada yang mau dikoreksi?");
    return baris.join("\n");
  }
  function askKonfirmasi() {
    state.step = "konfirmasi"; setChips([]);
    agentSay("nadia", ringkasanBrief(state.proyek), 900).then(function () {
      setChips([
        { label: "✅ Benar semua", value: "__benar" },
        { label: "✏️ Ada yang dikoreksi", value: "__koreksi" }
      ]);
    });
  }
  function finishBrief() {
    var p = state.proyek;
    /* Kebutuhan utama pelanggan menang atas kata fitur: "website
       restoran" + fitur "reservasi meja" tetap restoran, bukan booking. */
    var tipeKebutuhan = detectType(p.kebutuhan || "");
    p.tipe = (tipeKebutuhan !== "crud" && tipeKebutuhan !== "perusahaan")
      ? tipeKebutuhan
      : detectType(p.kebutuhan + " " + (p.fitur || "") + " " + (p.masalah || ""));
    if (!p.kode) p.kode = makeCode();
    p.status = p.status || "baru";
    p.flowchart = buildFlowchart(p);
    state.step = "flowchart";
    saveProject(); progressFromApprovals();
    agentSay("nadia", "Terima kasih, informasi dari kamu sudah lengkap" +
      (namaPanggilan() ? ", " + namaPanggilan() : "") + "! Brief kamu saya baca sebagai: " +
      TIPE[p.tipe].label + " untuk " + (p.usaha || "usaha kamu") +
      ". Kode tracking proyekmu " + p.kode + " — simpan ya. " +
      "Sebelum rencana proyek, ini flowchart cara web kamu nanti bekerja, disusun dari jawabanmu sendiri 👇", 1000)
      .then(function () {
        flowchartCard(p, showPlan);
        saveProject();
        setChips([{ label: "✓ Setuju, lanjut rencana", value: "__flowchart-setuju" },
                  { label: "✏️ Minta revisi flowchart", value: "__flowchart-revisi" }]);
      });
  }
  function handoffBima() {
    if (state.step !== "rencana") return;
    state.step = "data"; setChips([]);
    agentSay("nadia", "Bagian rencana beres dari saya. Sekarang saya serahkan ke Bima untuk membaca data usahamu. Bima, silakan! 🤝", 700)
      .then(function () {
        return agentSay("bima", "Siap, terima kasih Nadia! 📊 Kalau kamu punya data usaha (mis. penjualan 7 hari terakhir), tempel saja angkanya sebagai pesan di sini — saya hitungkan statistiknya. Atau tekan Lewati.", 900);
      })
      .then(function () {
        setChips([
          { label: "Contoh data: 120, 150, 135, 180, 210, 195, 240", value: "120, 150, 135, 180, 210, 195, 240" },
          { label: "Lewati analisis data ⏭", value: "__lewati-data" }
        ]);
      });
  }
  function handoffSinta() {
    if (state.step !== "data") return;
    state.step = "warna"; setChips([]);
    agentSay("bima", "Bagian data beres. Sekarang giliran Sinta menyiapkan tampilan. Sinta, silakan! 🤝", 700)
      .then(function () {
        return agentSay("sinta", "Hai, giliran saya! 🎨 Warna utama apa yang kamu suka untuk tampilan " + TIPE[state.proyek.tipe].label.toLowerCase() + " kamu? Ketik sendiri juga boleh.", 900);
      })
      .then(function () {
        setChips(WARNA.map(function (w) {
          return { label: "🎨 " + w.nama, value: "__warna:" + w.hex + ":" + w.nama };
        }));
      });
  }
  function askGaya() {
    state.step = "gaya"; setChips([]);
    agentSay("sinta", "Pilihan warna yang bagus! Gayanya mau yang mana?", 700).then(function () {
      setChips([
        { label: "🎉 Ceria", value: "__gaya:Ceria" },
        { label: "✨ Minimalis", value: "__gaya:Minimalis" },
        { label: "💼 Profesional", value: "__gaya:Profesional" }
      ]);
    });
  }
  function showMockup() {
    state.step = "mockup"; setChips([]);
    agentSay("sinta", "Siap! Ini mockup tampilan awalnya — coba klik isinya ya 👇", 900)
      .then(function () {
        sintaCard(state.proyek, finishAll);
        saveProject();
        setChips([{ label: "🧾 Selesai, lihat ringkasan", value: "__ke-ringkasan" }]);
      });
  }
  function finishAll() {
    if (state.step !== "mockup") return;
    state.step = "bebas"; setChips([]);
    saveProject(); progressFromApprovals();
    agentSay("nadia", "Terima kasih sudah ngobrol dengan kami bertiga! 🎉 Brief kamu tercatat dengan kode " + state.proyek.kode + " dan menunggu persetujuan CEO PT Prayoga sebelum penawaran resmi dikirim. Di bawah ini ringkasan gabungannya.", 900)
      .then(function () {
        state.summaryShown = true;
        summaryCard(state.proyek);
        saveProject();
        return agentSay("nadia", "Masih ada yang mau ditanyakan? Tulis saja di sini, kami jawab. Atau pakai tombol cepat di bawah.", 700);
      })
      .then(setFreeChips);
  }
  function setFreeChips() {
    setChips([
      { label: "🔀 Flowchart web saya", value: "Tampilkan flowchart web saya" },
      { label: "🧾 Ringkasan & laporan", value: "__ringkasan" },
      { label: "📦 Status proyek saya", value: "__status" },
      { label: "💰 Soal harga?", value: "Berapa harganya?" },
      { label: "🔁 Mulai proyek lain", value: "__baru" }
    ]);
  }

  function tampilkanProyek(p, transcript) {
    state.proyek = p; state.setuju = p.setuju || {};
    if (transcript && transcript.length) {
      state.transcript = transcript.slice();
      transcript.forEach(function (m) {
        if (m.who === "me") bubble("me", esc(m.text), null);
        else if (AGENTS[m.who]) bubble(m.who, esc(m.text), null);
      });
    }
    progressFromApprovals();
    if (!p.flowchart) p.flowchart = buildFlowchart(p);
    flowchartCard(p, null, true);
    nadiaCard(p, null);
    if (p.statistik && p.angka) bimaCard(p, null);
    sintaCard(p, null);
    state.step = "bebas";
    agentSay("nadia", "Itu proyek " + p.kode + " atas nama " + p.nama + " (" + p.usaha + ") — " + TIPE[p.tipe].label + ", status: " + (p.status || "baru") + ". Mau tanya apa lagi? Tulis saja di sini 😊", 800)
      .then(setFreeChips);
  }
  function openByCode(kodeMentah) {
    var kode = String(kodeMentah).trim().toUpperCase();
    function tidakKetemu() {
      agentSay("nadia", "Maaf, kode \"" + kode + "\" tidak ditemukan" +
        (serverMode ? " di server portal ini." : " di perangkat ini. Ingat ya: mode file lokal menyimpan data hanya di browser perangkat ini, jadi kode dari perangkat lain tidak terbaca di sini.") +
        " Coba periksa lagi kodenya, atau mulai proyek baru.", 900)
        .then(function () {
          setChips([{ label: "🚀 Mulai proyek baru", value: "__baru" },
                    { label: "🔑 Coba kode lain", value: "__kode" }]);
          state.step = "mulai";
        });
    }
    if (serverMode) {
      api("/api/projects/" + encodeURIComponent(kode)).then(function (j) {
        if (j && j.ok && j.project) tampilkanProyek(j.project, j.transcript);
        else tidakKetemu();
      }).catch(tidakKetemu);
    } else {
      var simpan = loadLocal()[kode];
      if (simpan && simpan.proyek) tampilkanProyek(simpan.proyek, simpan.transcript);
      else tidakKetemu();
    }
  }
  function runDemo() {
    state.demo = true;
    var p = { nama: "Bu Rina (CONTOH)", usaha: "Kantin Sehat (CONTOH)",
              masalah: "Antrean kasir lama (CONTOH)",
              kebutuhan: "sistem pembayaran kantin", pengguna: "Kasir & pemilik (CONTOH)",
              fitur: "hitung kembalian, omzet harian", target: "1-2 minggu",
              kontak: "0812-CONTOH", tipe: "kasir", kode: "PP-CONTOH",
              warna: "#128c7e", warnaNama: "Hijau PT Prayoga", gaya: "Ceria",
              angka: [120, 150, 135, 180, 210, 195, 240], status: "baru" };
    p.statistik = computeStats(p.angka);
    p.flowchart = buildFlowchart(p);
    state.proyek = p; state.setuju = {};
    setProgress(25, "Mode contoh (CONTOH) — data demo, bukan proyek sungguhan");
    bubble("sistem", '<span class="status-tag tag-demo">CONTOH</span> Percakapan demo berikut memakai data contoh berlabel CONTOH.', "[Mode contoh]");
    agentSay("nadia", "Halo Bu Rina (CONTOH)! Brief \"sistem pembayaran kantin\" saya baca sebagai aplikasi kasir. Ini rencananya 👇", 800)
      .then(function () { flowchartCard(p, null, true); return agentSay("nadia", "Itu flowchart kasirnya dari jawaban contoh. Ini rencana proyeknya 👇", 800); })
      .then(function () { nadiaCard(p, null); return agentSay("bima", "Data penjualan contohnya saya hitung ya 📊", 800); })
      .then(function () { bimaCard(p, null); return agentSay("sinta", "Dan ini mockup kasirnya, silakan dicoba klik 🎨", 800); })
      .then(function () {
        sintaCard(p, null);
        state.step = "bebas";
        setChips([{ label: "🚀 Mulai proyek saya sendiri", value: "__baru" }]);
      });
  }

  function agentUntukTeks(teks) {
    var intent = detectIntent(teks);
    return intent ? intent.agent : "nadia";
  }
  function templateBebas(who, teks) {
    var intent = detectIntent(teks);
    if (intent) {
      var jawab = intentReply(intent, teks);
      if (jawab) return jawab;
    }
    var p = state.proyek || {};
    /* Angka ditempel di chat bebas = minta dianalisis Bima. */
    var angka = parseNumbers(teks);
    if (angka.length >= 2 && !isQuestion(teks)) {
      var s = computeStats(angka);
      return "Saya Bima, angkanya saya hitung ya 📊 " + s.jumlah + " angka: total " + fmt(s.total) +
        ", rata-rata " + fmt(s.rataRata) + ", tertinggi " + fmt(s.maks) + ", terendah " + fmt(s.min) +
        ", tren " + s.arah + " (" + (s.trenPersen >= 0 ? "+" : "") + s.trenPersen.toFixed(1) + "%). " +
        "Mau data ini saya jadikan dasar fitur laporan di " + (TIPE[p.tipe] ? TIPE[p.tipe].label.toLowerCase() : "proyekmu") + "?";
    }
    if (isQuestion(teks)) {
      return "Pertanyaan bagus" + (namaPanggilan() ? ", " + namaPanggilan() : "") +
        " — supaya jawabannya tepat dan tidak asal, maksudmu soal yang mana: harga, lama pengerjaan, status proyek" +
        (p.kode ? " " + p.kode : "") + ", data usaha, atau tampilan/desain? Tekan salah satu tombol di bawah atau jelaskan sedikit lagi ya.";
    }
    return "Siap" + (namaPanggilan() ? ", " + namaPanggilan() : "") + ", pesanmu saya catat untuk proyek " +
      (p.kode || "") + (p.usaha ? " " + p.usaha : "") + ": \"" + teks + "\". " +
      "Kalau itu perubahan brief, sebutkan bagian yang berubah (mis. \"ralat fitur jadi tambah laporan harian\") supaya langsung saya perbarui. " +
      "Kalau pertanyaan, tanyakan saja — harga, jadwal, status, data, atau desain, agent yang tepat akan menjawab.";
  }
  function freeChat(teks) {
    var intent = detectIntent(teks);
    var angka = parseNumbers(teks);
    var who = intent ? intent.agent
      : (angka.length >= 2 && !isQuestion(teks) ? "bima" : "nadia");
    var handoff = who !== "nadia"
      ? agentSay("nadia", "Soal itu biar " + AGENTS[who].nama.split(" ")[0] + " yang jawab ya, itu bidangnya 🤝", 500)
      : Promise.resolve();
    handoff.then(function () {
      return agentFreeSay(who, buildPrompt(who, teks,
        "Ini chat bebas setelah brief. Jawab pesan klien itu secara spesifik memakai konteks proyeknya."),
        templateBebas(who, teks));
    }).then(function () {
      if (intent && intent.jenis === "flowchart" && state.proyek && state.proyek.flowchart) {
        flowchartCard(state.proyek, null, true);
        saveProject();
      }
    }).then(function () {
      if (!intent && isQuestion(teks) && angka.length < 2) {
        setChips([
          { label: "💰 Soal harga", value: "Berapa harganya?" },
          { label: "⏱ Lama pengerjaan", value: "Berapa lama pengerjaannya?" },
          { label: "📦 Status proyek", value: "Status proyek saya bagaimana?" },
          { label: "🎨 Tampilan/desain", value: "Tampilannya bagaimana?" },
          { label: "📊 Data usaha", value: "Soal data usaha saya bagaimana?" }
        ]);
      } else {
        setFreeChips();
      }
    });
  }

  var WARNA_KATA = [
    ["hijau", "#128c7e", "Hijau PT Prayoga"], ["tosca", "#128c7e", "Hijau PT Prayoga"],
    ["teal", "#128c7e", "Hijau PT Prayoga"], ["biru", "#2471a3", "Biru"],
    ["ungu", "#8e44ad", "Ungu"], ["oranye", "#ca6f1e", "Oranye"],
    ["orange", "#ca6f1e", "Oranye"], ["merah bata", "#b03a2e", "Merah bata"],
    ["merah", "#b03a2e", "Merah bata"], ["pink", "#d6336c", "Merah muda"],
    ["merah muda", "#d6336c", "Merah muda"], ["kuning", "#b7950b", "Kuning"],
    ["hitam", "#2c3e50", "Hitam elegan"], ["cokelat", "#7e5109", "Cokelat"],
    ["coklat", "#7e5109", "Cokelat"]
  ];
  function parseWarna(teks) {
    var t = String(teks || "").toLowerCase();
    for (var i = 0; i < WARNA_KATA.length; i++) {
      if (t.indexOf(WARNA_KATA[i][0]) >= 0) {
        return { hex: WARNA_KATA[i][1], nama: WARNA_KATA[i][2] };
      }
    }
    return null;
  }
  function parseGaya(teks) {
    var t = String(teks || "").toLowerCase();
    if (/(ceria|warna-warni|rame|seru|fun)/.test(t)) return "Ceria";
    if (/(minimalis|minimal|sederhana|bersih|simple|simpel)/.test(t)) return "Minimalis";
    if (/(profesional|formal|resmi|elegan|modern|mewah|serius)/.test(t)) return "Profesional";
    if (/(santai|kasual|casual)/.test(t)) return "Ceria";
    return null;
  }
  function kontakValid(teks) {
    var t = String(teks || "").trim();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t)) return true;
    var digit = t.replace(/\D/g, "");
    return digit.length >= 9 && digit.length <= 15 && /^\+?[\d\s.-]+$/.test(t);
  }
  function targetValid(teks) {
    var t = String(teks || "").toLowerCase();
    return /(secepat|cepat|minggu|bulan|hari|tanggal|besok|lusa|santai|kapan|akhir|awal|tahun|deadline|\d)/.test(t);
  }
  /* Tanggapan revisi yang menyebut perubahan spesifiknya, dan
     menerapkan yang bisa diterapkan langsung (warna, fitur). */
  function revisiTemplate(who, teks) {
    var p = state.proyek || {};
    if (state.revisiTarget === "flowchart" && p.flowchart) {
      var hasil = applyFlowchartRevision(p.flowchart, teks);
      if (hasil && hasil.ok) {
        saveProject();
        return "Siap, flowchart web " + (p.usaha || "kamu") + " sudah saya ubah: langkah \"" +
          hasil.label + "\" " +
          (hasil.aksi === "tambah" ? "saya tambahkan" :
           hasil.aksi === "hapus" ? "saya hapus" :
           "saya ganti dari \"" + hasil.lama + "\"") +
          " 🔀 Ini flowchart terbarunya di bawah. Kalau sudah sesuai, tekan Lanjut tahap berikutnya.";
      }
      if (hasil && !hasil.ok) return hasil.pesan;
      return "Untuk mengubah flowchart, tulis perintahnya ya, mis. \"tambah langkah pembayaran QRIS\", " +
        "\"hapus langkah struk\", atau \"ganti langkah laporan jadi laporan harian\".";
    }
    var t = teks.toLowerCase();
    var warna = parseWarna(teks);
    if (who === "sinta" && warna) {
      p.warna = warna.hex; p.warnaNama = warna.nama; saveProject();
      return "Siap, warna utamanya saya ganti jadi " + warna.nama + " 🎨 " +
        "Mockup berikutnya dan ringkasan akan memakai warna itu. Ada lagi yang mau diubah dari tampilannya?";
    }
    var gaya = parseGaya(teks);
    if (who === "sinta" && gaya) {
      p.gaya = gaya; saveProject();
      return "Siap, gayanya saya ubah jadi " + gaya + " 🎨 Tampilan mockup dan ringkasan saya sesuaikan. Ada lagi?";
    }
    var tambah = teks.match(/(?:tambah(?:kan)?|masukkan|perlu|butuh)\s+(?:fitur\s+)?([^,.]+)/i);
    if (tambah && who === "nadia") {
      var fiturBaru = tambah[1].trim();
      p.fitur = p.fitur ? p.fitur + ", " + fiturBaru : fiturBaru;
      saveProject();
      return "Dicatat dan saya masukkan ke brief: fitur \"" + fiturBaru + "\" untuk " +
        (TIPE[p.tipe] ? TIPE[p.tipe].label.toLowerCase() : "proyek ini") +
        ". Fitur wajibmu sekarang: " + p.fitur + ". Nanti saya pastikan lagi di rencana final sebelum penawaran resmi.";
    }
    if (who === "bima") {
      return "Dicatat untuk analisis datanya: \"" + teks + "\" 📊 " +
        (p.statistik ? "Saya kaitkan dengan data yang sudah masuk (" + p.statistik.jumlah + " angka, tren " + p.statistik.arah + ") dan saya perbarui insight-nya di ringkasan."
                     : "Kalau ada angka pendukungnya, tempel saja di sini, langsung saya hitungkan.");
    }
    if (who === "sinta") {
      return "Dicatat untuk tampilannya: \"" + teks + "\" 🎨 Saya sesuaikan mockup " +
        (TIPE[p.tipe] ? TIPE[p.tipe].label.toLowerCase() : "") +
        (p.warnaNama ? " (warna " + p.warnaNama + ", gaya " + (p.gaya || "Profesional") + ")" : "") +
        " mengikuti catatan itu. Ada lagi yang mau diubah?";
    }
    return "Dicatat revisinya: \"" + teks + "\". Saya perbarui rencana " +
      (TIPE[p.tipe] ? TIPE[p.tipe].label.toLowerCase() : "proyek") +
      (p.usaha ? " " + p.usaha : "") + " mengikuti catatan itu, dan saya sebutkan lagi di ringkasan final. " +
      "Kalau revisinya mengubah ruang lingkup besar, jadwal & penawaran resmi dikonfirmasi ulang setelah persetujuan CEO.";
  }

  function handleUser(value, labelTampil) {
    var teks = String(value == null ? "" : value).trim();
    if (!teks) return;
    meSay(labelTampil || teks);
    setChips([]);

    if (state.revisiUntuk && teks.indexOf("__") !== 0) {
      var whoR = state.revisiUntuk;
      var intentR = detectIntent(teks);
      if (isQuestion(teks) || (intentR && ["sapaan", "terimakasih", "bingung", "manusia"].indexOf(intentR.jenis) >= 0)) {
        /* Pertanyaan di tengah revisi dijawab dulu, revisi tetap ditunggu. */
        jawabSampingan(intentR, teks, { tanpaReask: true }).then(function () {
          return agentSay(whoR, "Balik ke revisinya ya: bagian mana yang mau diubah? Tulis saja catatannya.", 600);
        });
        return;
      }
      state.revisiUntuk = null;
      var lanjut = state.lanjutSetelahRevisi; state.lanjutSetelahRevisi = null;
      if (state.proyek) {
        state.proyek.revisi = state.proyek.revisi || [];
        state.proyek.revisi.push({ untuk: whoR, catatan: teks });
        saveProject();
      }
      var templateRevisi = revisiTemplate(whoR, teks);
      agentFreeSay(whoR, buildPrompt(whoR, teks,
        "Klien meminta revisi pada tahapmu. Tanggapi revisi SPESIFIK itu: sebutkan persis apa yang akan kamu ubah mengikuti permintaannya, jangan jawaban umum."),
        templateRevisi)
        .then(function () {
          if (state.revisiTarget === "flowchart" && state.proyek && state.proyek.flowchart) {
            flowchartCard(state.proyek, null, true);
            saveProject();
          }
          state.revisiTarget = null;
          setChips([
            { label: "👍 Lanjut tahap berikutnya", value: "__lanjut-revisi" },
            { label: "✏️ Minta revisi lagi", value: "__revisi-lagi:" + whoR }
          ]);
          state.lanjutSetelahRevisi = lanjut;
        });
      return;
    }
    if (teks === "__lanjut-revisi") {
      var l = state.lanjutSetelahRevisi; state.lanjutSetelahRevisi = null;
      if (l) l(); else if (state.step === "bebas") setFreeChips();
      return;
    }
    if (teks.indexOf("__revisi-lagi:") === 0) {
      state.revisiUntuk = teks.split(":")[1];
      agentSay(state.revisiUntuk, "Boleh, revisi tambahan apa lagi?", 600);
      return;
    }
    if (teks === "__baru") {
      var demoLama = state.demo;
      state = freshState();
      state.proyek = proyekBaru();
      if (demoLama) chat.innerHTML = "";
      askNama(); return;
    }
    if (teks === "__kode") {
      state.step = "kode";
      agentSay("nadia", "Boleh, ketik kode tracking proyekmu (contoh: PP-ABC123).", 700);
      return;
    }
    if (teks === "__demo") { runDemo(); return; }
    if (teks === "__ringkasan") {
      if (state.proyek && state.proyek.kode) summaryCard(state.proyek);
      setFreeChips(); return;
    }
    if (teks === "__status") {
      var p0 = state.proyek;
      if (p0 && p0.kode && serverMode && !state.demo) {
        api("/api/projects/" + encodeURIComponent(p0.kode)).then(function (j) {
          var st = j && j.ok ? j.status : (p0.status || "baru");
          p0.status = st;
          agentSay("nadia", "Status proyek " + p0.kode + " saat ini: " + st + ". Brief menunggu persetujuan CEO sebelum penawaran resmi & pengerjaan dimulai.", 700)
            .then(setFreeChips);
        });
      } else {
        agentSay("nadia", "Status proyekmu: " + ((p0 && p0.status) || "baru") + " (menunggu persetujuan CEO PT Prayoga).", 700)
          .then(setFreeChips);
      }
      return;
    }
    if (teks === "__flowchart-setuju" && state.step === "flowchart") {
      state.setuju.flowchart = true; saveProject(); showPlan(); return;
    }
    if (teks === "__flowchart-revisi" && state.step === "flowchart") {
      state.revisiUntuk = "nadia"; state.revisiTarget = "flowchart";
      state.lanjutSetelahRevisi = showPlan;
      agentSay("nadia", "Baik, flowchart-nya mau diubah bagaimana? Tulis saja, mis. \"tambah langkah pembayaran QRIS\" atau \"hapus langkah struk\".", 600);
      input.focus(); return;
    }
    if (teks === "__ke-bima") { handoffBima(); return; }
    if (teks === "__ke-ringkasan") { finishAll(); return; }
    if (teks === "__benar" && state.step === "konfirmasi") { finishBrief(); return; }
    if (teks === "__koreksi" && state.step === "konfirmasi") {
      state.step = "pilih-koreksi";
      agentSay("nadia", "Siap, bagian mana yang mau dikoreksi?", 600).then(function () {
        setChips(Object.keys(FIELD_LABEL).map(function (f) {
          return { label: FIELD_LABEL[f], value: "__koreksi-field:" + f };
        }));
      });
      return;
    }
    if (teks.indexOf("__koreksi-field:") === 0) {
      state.koreksiField = teks.split(":")[1];
      state.step = "koreksi";
      agentSay("nadia", "Baik, " + FIELD_LABEL[state.koreksiField].toLowerCase() + " yang benar apa? Ketik jawaban barunya.", 600);
      return;
    }
    if (teks.indexOf("__warna:") === 0 && state.step === "warna") {
      var bagian = teks.split(":");
      state.proyek.warna = bagian[1];
      state.proyek.warnaNama = bagian.slice(2).join(":");
      saveProject(); askGaya(); return;
    }
    if (teks.indexOf("__gaya:") === 0 && state.step === "gaya") {
      state.proyek.gaya = teks.split(":")[1];
      saveProject(); showMockup(); return;
    }
    if (teks === "__fitur-standar" && state.step === "fitur") {
      var tipeStd = detectType(state.proyek.kebutuhan || "");
      state.proyek.fitur = TIPE[tipeStd].must.join(", ");
      saveProject();
      agentSay("nadia", "Siap, saya pakai fitur standar " + TIPE[tipeStd].label.toLowerCase() +
        ": " + state.proyek.fitur + ". Nanti masih bisa ditambah lewat revisi.", 700).then(askTarget);
      return;
    }

    /* Koreksi jawaban sebelumnya, di tahap mana pun. */
    var koreksi = parseKoreksi(teks);
    if (koreksi && state.proyek && state.step !== "koreksi") {
      var lama = state.proyek[koreksi.field];
      state.proyek[koreksi.field] =
        koreksi.field === "nama" ? titleCase(koreksi.value) : koreksi.value;
      if (koreksi.field === "kebutuhan") {
        state.proyek.tipe = detectType(koreksi.value);
      }
      saveProject();
      agentSay("nadia", "Siap, sudah saya betulkan" + (namaPanggilan() ? ", " + namaPanggilan() : "") +
        ": " + FIELD_LABEL[koreksi.field] + " sekarang \"" + state.proyek[koreksi.field] + "\"" +
        (lama ? " (sebelumnya \"" + lama + "\")" : "") + ". Terima kasih sudah mengoreksi 🙏", 700)
        .then(function () {
          if (state.step === "konfirmasi") askKonfirmasi();
          else if (state.step === "bebas") setFreeChips();
          else {
            var q = PERTANYAAN_STEP[state.step];
            if (q) {
              return agentSay(q[0], "Lanjut ya: " + q[1], 500)
                .then(function () { setChips(chipsUntukStep(state.step)); });
            }
          }
        });
      return;
    }

    /* Belum mulai: pahami pesan pertama, jangan paksa tekan tombol. */
    if (state.step === "mulai" || state.step === "pilih-koreksi") {
      if (state.step === "mulai") { mulaiDariPesan(teks); return; }
    }

    /* Pertanyaan/sapaan di tengah tanya-jawab: jawab dulu, jangan
       ditelan sebagai jawaban kolom yang sedang ditanya. */
    var STEP_TANYA = ["nama", "usaha", "masalah", "kebutuhan", "pengguna",
      "fitur", "target", "kontak", "warna", "gaya", "data", "konfirmasi",
      "kode", "flowchart", "rencana", "mockup"];
    if (STEP_TANYA.indexOf(state.step) >= 0 && teks.indexOf("__") !== 0) {
      var intentS = detectIntent(teks);
      var selaan = isQuestion(teks) ||
        (intentS && ["sapaan", "terimakasih", "bingung", "manusia"].indexOf(intentS.jenis) >= 0);
      /* Di tahap data, angka adalah jawaban — bukan selaan. */
      if (state.step === "data" && parseNumbers(teks).length >= 2) selaan = false;
      /* Di tahap warna/gaya, menyebut warna/gaya adalah jawaban. */
      if (state.step === "warna" && parseWarna(teks)) selaan = false;
      if (state.step === "gaya" && parseGaya(teks)) selaan = false;
      /* Kode tracking yang valid adalah jawaban. */
      if (state.step === "kode" && /^PP-[A-Z0-9]{4,}$/i.test(teks)) selaan = false;
      /* Perintah ubah flowchart adalah jawaban tahap flowchart. */
      if (state.step === "flowchart" &&
          /^(tambah|tambahkan|masukkan|sisipkan|hapus|hilangkan|buang|ganti|ubah|setuju|oke|ok|lanjut|benar|sudah sesuai)/i.test(teks)) selaan = false;
      if (selaan) { jawabSampingan(intentS, teks); return; }
    }

    switch (state.step) {
      case "kode": openByCode(teks); break;
      case "koreksi":
        state.proyek[state.koreksiField] = teks === "__lewati" ? "" : teks;
        state.koreksiField = null;
        askKonfirmasi(); break;
      case "nama": {
        var namaBaru = extractNama(teks) || titleCase(teks.replace(/^(nama saya|namaku|saya|aku)\s+/i, ""));
        if (namaBaru.length < 2 || /\d/.test(namaBaru) || namaBaru.split(" ").length > 4) {
          agentSay("nadia", "Maaf, namanya belum terbaca jelas 😊 Tulis nama kamu saja ya, contoh: \"Toni\" atau \"nama saya Toni\".", 600);
          break;
        }
        state.proyek.nama = namaBaru;
        /* Info lain yang ikut disebut di pesan yang sama ikut dicatat. */
        if (!state.proyek.usaha && extractUsaha(teks)) state.proyek.usaha = titleCase(extractUsaha(teks));
        if (!state.proyek.kebutuhan && extractKebutuhan(teks)) state.proyek.kebutuhan = extractKebutuhan(teks);
        lanjutBrief(); break;
      }
      case "usaha": {
        var usahaBaru = extractUsaha(teks) || teks.replace(/^usaha\s+(saya|kami)\s+/i, "");
        if (usahaBaru.length < 2) { agentSay("nadia", "Nama usahanya apa ya? Kalau belum ada nama usaha, tulis bidangnya saja, mis. \"warung makan\".", 600); break; }
        state.proyek.usaha = titleCase(usahaBaru);
        if (!state.proyek.kota && extractKota(teks)) state.proyek.kota = extractKota(teks);
        if (!state.proyek.kebutuhan && extractKebutuhan(teks)) state.proyek.kebutuhan = extractKebutuhan(teks);
        lanjutBrief(); break;
      }
      case "masalah":
        state.proyek.masalah = (teks === "__lewati" || /^(tidak tahu|nggak tahu|belum tahu|belum kepikiran)/i.test(teks)) ? "" : teks;
        if (state.proyek.masalah) {
          agentSay("nadia", "Saya paham, masalahnya: " + state.proyek.masalah + ". Itu yang akan kita bereskan lewat " +
            (state.proyek.kebutuhan || "website/aplikasi ini") + ".", 700).then(function () {
              if (state.proyek.kebutuhan) askPengguna(); else askKebutuhan();
            });
        } else if (state.proyek.kebutuhan) askPengguna();
        else askKebutuhan();
        break;
      case "kebutuhan":
        if (teks.length < 3 || /^(website|aplikasi|web|app|sistem)$/i.test(teks)) {
          agentSay("nadia", "Biar tepat, website/aplikasi untuk apa ya? Contoh: kasir warung, website restoran, booking jadwal, website chat, company profile. Tekan salah satu tombol atau ceritakan kebutuhanmu.", 700)
            .then(function () { setChips(chipsUntukStep("kebutuhan")); });
          break;
        }
        state.proyek.kebutuhan = extractKebutuhan(teks) || teks;
        agentSay("nadia", "Oke " + namaPanggilan() + ", \"" + state.proyek.kebutuhan + "\" itu terdengar seperti " +
          TIPE[detectType(state.proyek.kebutuhan)].label + " untuk " + (state.proyek.usaha || "usaha kamu") +
          ". Nanti saya pastikan lagi di rencana proyek.", 700)
          .then(askPengguna);
        break;
      case "pengguna":
        state.proyek.pengguna = (teks === "__lewati" || /^(tidak tahu|nggak tahu|belum tahu)/i.test(teks)) ? "" : teks;
        askFitur(); break;
      case "fitur":
        if (/^(tidak tahu|nggak tahu|gak tahu|belum tahu|bingung|terserah)/i.test(teks)) {
          var tipeFitur = detectType(state.proyek.kebutuhan || "");
          agentSay("nadia", "Tidak apa-apa, saya bantu pilihkan 🙂 Untuk " + TIPE[tipeFitur].label.toLowerCase() +
            ", fitur standarnya: " + TIPE[tipeFitur].must.join(", ") + ". Mau pakai itu dulu?", 800)
            .then(function () {
              setChips([{ label: "👍 Pakai fitur standar", value: "__fitur-standar" },
                        { label: "Lewati ⏭", value: "__lewati" }]);
            });
          break;
        }
        state.proyek.fitur = teks === "__lewati" ? "" : teks; askTarget(); break;
      case "target":
        if (teks !== "__lewati" && !targetValid(teks)) {
          agentSay("nadia", "Target waktunya belum terbaca jelas 😊 Maksudmu secepatnya, 1–2 minggu, bulan depan, atau santai saja? Tekan tombolnya atau tulis perkiraannya.", 700)
            .then(function () { setChips(chipsUntukStep("target")); });
          break;
        }
        state.proyek.target = teks === "__lewati" ? "" : teks; askKontak(); break;
      case "kontak":
        if (teks !== "__lewati" && !kontakValid(teks)) {
          agentSay("nadia", "Kontaknya belum terbaca sebagai nomor WhatsApp/email yang valid 😊 Contoh: 081234567890 atau nama@email.com. " +
            "Kalau belum mau memberi kontak, tekan Lewati saja.", 800)
            .then(function () { setChips(LEWATI); });
          break;
        }
        state.proyek.kontak = teks === "__lewati" ? "" : teks;
        if (state.proyek.kontak) {
          agentSay("nadia", "Siap, kontak " + state.proyek.kontak + " saya catat untuk kabar proyek ini.", 600)
            .then(askKonfirmasi);
        } else askKonfirmasi();
        break;
      case "konfirmasi":
        if (/^(benar|sudah benar|betul|oke|ok|setuju|lanjut|ya|iya|sip)$/i.test(teks)) { finishBrief(); break; }
        agentSay("nadia", "Supaya tidak salah catat: ringkasan tadi sudah benar semua? Jawab \"benar\" untuk lanjut, " +
          "atau sebutkan koreksinya langsung, mis. \"ralat usaha jadi Warung Sari\".", 700)
          .then(function () { setChips(chipsUntukStep("konfirmasi")); });
        break;
      case "warna": {
        var warnaPilih = parseWarna(teks);
        if (!warnaPilih) {
          agentSay("sinta", "Warna \"" + teks + "\" belum ada di palet contoh saya 🎨 Pilih salah satu tombol di bawah, " +
            "atau sebut warna umum: hijau, biru, ungu, oranye, merah, pink, kuning, hitam, cokelat.", 800)
            .then(function () { setChips(chipsUntukStep("warna")); });
          break;
        }
        state.proyek.warna = warnaPilih.hex;
        state.proyek.warnaNama = warnaPilih.nama;
        saveProject();
        agentSay("sinta", "Warna " + warnaPilih.nama + ", pilihan bagus! 🎨", 600).then(askGaya);
        break;
      }
      case "gaya": {
        var gayaPilih = parseGaya(teks);
        if (!gayaPilih) {
          agentSay("sinta", "Gayanya mau yang mana ya: Ceria, Minimalis, atau Profesional? Tekan tombolnya atau tulis salah satunya.", 700)
            .then(function () { setChips(chipsUntukStep("gaya")); });
          break;
        }
        state.proyek.gaya = gayaPilih; saveProject(); showMockup(); break;
      }
      case "data":
        if (teks === "__lewati-data") {
          state.setuju.bima = true; /* dilewati = tahap selesai */
          agentSay("bima", "Siap, analisis data dilewati. Nanti kalau datanya sudah ada, tinggal tempel di sini saja.", 700)
            .then(function () { state.step = "data"; handoffSinta(); });
        } else {
          var angka = parseNumbers(teks);
          if (angka.length < 2) {
            agentSay("bima", "Hmm, saya baru menemukan " + angka.length + " angka. Tempel minimal 2 angka ya, contoh: 120, 150, 135, 180. Atau tekan Lewati.", 800)
              .then(function () {
                setChips([{ label: "Lewati analisis data ⏭", value: "__lewati-data" }]);
              });
          } else {
            state.proyek.angka = angka;
            state.proyek.statistik = computeStats(angka);
            saveProject();
            agentSay("bima", "Dapat " + angka.length + " angka. Ini hasil hitungan saya 👇", 900)
              .then(function () {
                bimaCard(state.proyek, handoffSinta);
                saveProject();
                aiAsk("bima", buildPrompt("bima", teks,
                  "Data klien: " + angka.join(", ") +
                  ". Statistik terhitung: total " + fmt(state.proyek.statistik.total) +
                  ", rata-rata " + fmt(state.proyek.statistik.rataRata) +
                  ", tren " + state.proyek.statistik.arah + " " +
                  state.proyek.statistik.trenPersen.toFixed(1) +
                  "%. Beri insight singkat 2 kalimat tentang data itu tanpa mengarang angka baru."))
                  .then(function (txt) { if (txt) { say("bima", txt); saveProject(); } });
                setChips([{ label: "🎨 Lanjut ke Sinta (tampilan)", value: "__ke-sinta" }]);
              });
          }
        }
        break;
      case "flowchart": {
        if (/^(setuju|oke|ok|lanjut|benar|sudah sesuai|sesuai)/i.test(teks)) {
          state.setuju.flowchart = true; saveProject(); showPlan(); break;
        }
        var hasilFlow = applyFlowchartRevision(state.proyek.flowchart, teks);
        if (hasilFlow && hasilFlow.ok) {
          saveProject();
          agentSay("nadia", "Siap, flowchart web " + (state.proyek.usaha || "kamu") +
            " sudah saya ubah: langkah \"" + hasilFlow.label + "\" " +
            (hasilFlow.aksi === "tambah" ? "saya tambahkan" :
             hasilFlow.aksi === "hapus" ? "saya hapus" :
             "saya ganti dari \"" + hasilFlow.lama + "\"") + " 🔀 Ini versi terbarunya 👇", 700)
            .then(function () {
              flowchartCard(state.proyek, showPlan);
              saveProject();
              setChips(chipsUntukStep("flowchart"));
            });
        } else {
          agentSay("nadia", (hasilFlow && hasilFlow.pesan) ||
            "Flowchart-nya ada di kartu di atas ya. Kalau alurnya sudah sesuai tekan ✓ Setuju; kalau mau diubah tulis mis. \"tambah langkah pembayaran QRIS\" atau \"hapus langkah struk\".", 700)
            .then(function () { setChips(chipsUntukStep("flowchart")); });
        }
        break;
      }
      case "rencana":
        agentSay("nadia", "Rencana proyeknya ada di kartu di atas ya. Tekan ✓ Setuju atau Minta revisi di kartu itu, atau tombol lanjut ke Bima.", 700)
          .then(function () { setChips([{ label: "👍 Lanjut ke Bima (data)", value: "__ke-bima" }]); });
        break;
      case "mockup":
        agentSay("sinta", "Mockupnya ada di kartu di atas ya — coba klik isinya, lalu tekan ✓ Setuju atau Minta revisi di kartu itu.", 700)
          .then(function () { setChips([{ label: "🧾 Selesai, lihat ringkasan", value: "__ke-ringkasan" }]); });
        break;
      case "bebas":
        freeChat(teks); break;
      default:
        mulaiDariPesan(teks);
    }
    if (teks === "__ke-sinta") { /* ditangani di bawah */ }
  }
  /* tombol lanjut ke Sinta dari tahap data */
  var _handleUserAsli = handleUser;
  handleUser = function (value, label) {
    if (String(value).trim() === "__ke-sinta") {
      meSay(label || "Lanjut ke Sinta");
      setChips([]);
      handoffSinta();
      return;
    }
    _handleUserAsli(value, label);
  };

  function kirimDariComposer() {
    var v = input.value;
    input.value = ""; input.style.height = "auto";
    handleUser(v);
  }
  document.getElementById("btn-send").onclick = kirimDariComposer;
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); kirimDariComposer(); }
  });
  input.addEventListener("input", function () {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 120) + "px";
  });
  document.getElementById("btn-reset").onclick = function () {
    chat.innerHTML = ""; state = freshState(); greet();
  };
  document.getElementById("btn-demo").onclick = function () {
    chat.innerHTML = ""; state = freshState(); runDemo();
  };

  /* ---------- panel CEO/Admin (terpisah dari chat klien) ---------- */
  var adminPanel = document.getElementById("admin-panel");
  var adminAuth = document.getElementById("admin-auth");
  var adminMain = document.getElementById("admin-main");
  var adminMsg = document.getElementById("admin-auth-msg");
  document.getElementById("btn-admin").onclick = function () {
    adminPanel.hidden = !adminPanel.hidden;
    if (!adminPanel.hidden) refreshAdmin();
  };
  document.getElementById("btn-admin-close").onclick = function () { adminPanel.hidden = true; };
  function adminCreds() {
    return { username: document.getElementById("admin-username").value.trim(),
             password: document.getElementById("admin-password").value };
  }
  function adminAuthAction(path) {
    if (!serverMode) { adminMsg.textContent = "Mode file lokal: login admin hanya bekerja lewat jalankan.py (server)."; return; }
    api(path, "POST", adminCreds()).then(function (j) {
      if (j && j.ok) { adminMsg.textContent = ""; refreshAdmin(); }
      else adminMsg.textContent = (j && j.message) || "Gagal. Coba lagi.";
    }).catch(function () { adminMsg.textContent = "Server tidak menjawab."; });
  }
  document.getElementById("btn-admin-login").onclick = function () { adminAuthAction("/api/auth/login"); };
  document.getElementById("btn-admin-register").onclick = function () { adminAuthAction("/api/auth/register"); };
  document.getElementById("btn-admin-logout").onclick = function () {
    api("/api/auth/logout", "POST", {}).then(refreshAdmin);
  };
  document.getElementById("btn-admin-refresh").onclick = refreshAdmin;
  function refreshAdmin() {
    if (!serverMode) {
      adminMsg.textContent = "Mode file lokal: panel admin butuh server jalankan.py.";
      return;
    }
    api("/api/auth/me").then(function (j) {
      if (!j || !j.ok) { adminAuth.hidden = false; adminMain.hidden = true; return; }
      if (j.user.role !== "admin") {
        adminAuth.hidden = false; adminMain.hidden = true;
        adminMsg.textContent = "Akun ini bukan admin. Daftar proyek hanya untuk CEO/admin.";
        return;
      }
      adminAuth.hidden = true; adminMain.hidden = false;
      document.getElementById("admin-who").textContent = "Login sebagai " + j.user.username + " (admin)";
      api("/api/ai/status").then(function (s) {
        var el = document.getElementById("admin-ai");
        if (s && s.ok) {
          var aktif = (s.providers || []).filter(function (p) { return p.configured && p.enabled; });
          el.textContent = aktif.length
            ? "Otak AI: " + aktif.map(function (p) {
                return p.name + " • model " + (p.model || "-") + " • key " + (p.key_hint || "(tanpa key)");
              }).join("; ") + ". Key tersimpan di " + s.config_location + " (tidak ditampilkan penuh)."
            : "Otak AI: belum ada provider terkonfigurasi — agent mode template. Isi API key lewat Kantor Virtual PT Prayoga → Pengaturan AI (file konfigurasi yang sama: " + s.config_location + ").";
        } else {
          el.textContent = "Status AI tidak bisa dibaca.";
        }
      });
      api("/api/admin/projects").then(function (r) {
        var wrap = document.getElementById("admin-projects");
        wrap.innerHTML = "";
        if (!r || !r.ok || !r.projects.length) {
          wrap.innerHTML = "<p class='admin-note'>Belum ada proyek masuk.</p>";
          return;
        }
        r.projects.forEach(function (p) {
          var b = document.createElement("button");
          b.type = "button"; b.className = "admin-project";
          b.innerHTML = "<b>" + esc(p.code) + " — " + esc(p.nama || "-") + " (" + esc(p.usaha || "-") + ")</b>" +
            esc(p.kebutuhan || "") + "<br>Status: <b>" + esc(p.status) + "</b>" +
            (p.kontak ? " • Kontak: " + esc(p.kontak) : "");
          b.onclick = function () { adminDetail(p.code); };
          wrap.appendChild(b);
        });
      });
    });
  }
  function adminDetail(code) {
    api("/api/admin/projects/" + encodeURIComponent(code)).then(function (j) {
      var el = document.getElementById("admin-detail");
      if (!j || !j.ok) { el.textContent = "Detail tidak bisa dimuat."; return; }
      var p = j.project;
      var statusOpts = ["baru", "ditinjau", "menunggu-ceo", "disetujui", "revisi", "selesai", "ditolak"]
        .map(function (s) {
          return '<option value="' + s + '"' + (s === j.status ? " selected" : "") + ">" + s + "</option>";
        }).join("");
      el.innerHTML = "<h3>Detail " + esc(code) + "</h3>" +
        "<p><b>" + esc(p.nama || "-") + "</b> — " + esc(p.usaha || "-") + "<br>" +
        "Kebutuhan: " + esc(p.kebutuhan || "-") + "<br>" +
        "Jenis: " + esc(TIPE[p.tipe] ? TIPE[p.tipe].label : (p.tipe || "-")) + "<br>" +
        (p.kontak ? "Kontak: " + esc(p.kontak) + "<br>" : "") +
        (p.fitur ? "Fitur: " + esc(p.fitur) + "<br>" : "") + "</p>" +
        (p.flowchart ? "<h4>Flowchart web pelanggan</h4><ol>" +
          p.flowchart.nodes.map(function (n) {
            return "<li>" + esc(n.label) + " — " + esc(n.actorLabel || n.actor) +
              (n.sumber === "pelanggan" ? " [permintaan pelanggan]" : "") + "</li>";
          }).join("") + "</ol>" : "") +
        "<label>Ubah status<select id='admin-status-select'>" + statusOpts + "</select></label>" +
        "<div class='admin-row'><button class='mini-btn' type='button' id='btn-admin-status'>Simpan status</button>" +
        "<span id='admin-status-msg'></span></div>" +
        "<h4>Transkrip chat</h4><pre>" +
        esc((j.transcript || []).map(function (m) {
          return (m.who === "me" ? (p.nama || "Client") : (AGENTS[m.who] ? AGENTS[m.who].nama : m.who)) + ": " + m.text;
        }).join("\n")) + "</pre>";
      document.getElementById("btn-admin-status").onclick = function () {
        var status = document.getElementById("admin-status-select").value;
        api("/api/admin/projects/" + encodeURIComponent(code) + "/status", "POST", { status: status })
          .then(function (r) {
            document.getElementById("admin-status-msg").textContent =
              r && r.ok ? "Status tersimpan: " + r.status : ((r && r.message) || "Gagal menyimpan status.");
            refreshAdmin();
          });
      };
    });
  }

  /* kait uji (tidak mengubah perilaku pengguna) */
  if (typeof window !== "undefined") {
    window.PTPortal = { handleUser: function (v, l) { handleUser(v, l); },
                        getState: function () { return state; },
                        isServerMode: function () { return serverMode; } };
  }

  detectServer().then(greet);
})();
}
