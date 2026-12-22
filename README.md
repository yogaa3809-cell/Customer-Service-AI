# csai

Portal Klien Agent AI untuk nita, dibuat oleh PT Prayoga (CEO: Adi Prayoga) melalui mesin AI Nusantara Forge.

## Cara menjalankan
1. Ekstrak ZIP ini terlebih dahulu (jangan jalankan dari dalam ZIP).
2. Cara termudah (Windows): klik dua kali `MULAI.bat` — aplikasi terbuka di browser.
3. Cara manual Python: jalankan `python jalankan.py` di folder hasil ekstrak
   (Python 3.9+, tanpa pip install, tanpa internet; port kosong 8000-8020 dipilih
   otomatis, tekan Ctrl+C untuk berhenti). Pilihan: `--port N`, `--no-browser`.
4. Tanpa Python: buka Chrome/Edge kosong, SERET `index.html` ke jendela
   browser (atau Ctrl+O). JANGAN klik dua kali `index.html` dari Explorer
   - Windows memblokirnya; Windows Security tidak perlu dimatikan.
   Cara berkas ini tanpa login/database (data hanya di browser).

## Login & database (backend SQLite)
- `jalankan.py` adalah backend lokal: login/daftar akun + database SQLite.
- Akun PERTAMA yang mendaftar otomatis menjadi admin; akun berikutnya
  pengguna biasa. Tidak ada kata sandi bawaan yang bisa ditebak.
- Data tersimpan di berkas `data.db` (dibuat otomatis saat pertama jalan)
  di folder aplikasi ini. Cadangan = salin `data.db`; hapus `data.db`
  untuk mereset semua akun dan data.
- Login/database hanya aktif lewat `MULAI.bat` / `python jalankan.py`.
- Portal klien agent AI: klien cukup ngobrol di chat (tanpa formulir);
  Nadia/Bima/Sinta menggali brief, memberi flowchart, rencana,
  statistik, dan mockup. Akun pertama yang daftar = admin CEO.
- Chat bebas AI memakai API key dari konfigurasi bersama PT Prayoga
  (%APPDATA%\PT Prayoga\ai-settings.json); tanpa key memakai template.
- Catatan jujur: backend lokal di satu komputer, belum hosting online
  multi-perangkat dan belum pembayaran asli.

## Struktur
- `index.html` halaman utama
- `css/style.css` tampilan
- `js/script.js` logika aplikasi
- `assets/logo.svg` logo
- `manifest.json` identitas aplikasi web
- `jalankan.py` backend Python + SQLite (login, database data.db, API)
- `MULAI.bat` peluncur klik dua kali Windows (tanpa Python: panduan seret index.html)
- `MULAI-DARI-SINI.txt` panduan mulai
- `laporan-proyek.md` laporan proyek

Hasil web ZIP, bukan APK.
