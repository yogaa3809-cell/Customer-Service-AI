# Laporan Proyek — csai

- Klien: nita
- Jenis web/aplikasi: Portal Klien Agent AI
- Prioritas: Normal
- Penanggung jawab: Nadia Prameswari
- Status: Final (Disetujui CEO)
- Brief CEO: Buatkan portal klien agent AI seperti PT Prayoga: website agent AI project manager, data analis, dan UI/UX designer untuk klien luar pulau, sesi tanya jawab forum chat tanpa formulir, setelah informasi pelanggan lengkap berikan flowchart webnya.

## Tim yang mengerjakan
- Nadia Prameswari — Project Manager & Koordinator Operasional
- Bima Aditya Nugraha — Business Analyst & Client Relations
- Sinta Maharani — UI/UX Designer
- Rizky Ramadhan Putra — Frontend Developer
- Dewi Anggraini — Backend & Database Developer
- Fajar Hidayat — QA & Security Specialist
- Laras Ayu Wulandari — Digital Marketing & Content Specialist
- Andika Pratama — Finance, Administration & Operations

## Catatan jujur
Web/aplikasi jenis Portal Klien Agent AI ini dihasilkan generator template Nusantara Forge di dalam kantor virtual PT Prayoga.
Hasil berupa aplikasi web (HTML/CSS/JS terpisah) dalam ZIP, bukan APK.
ZIP hasil berisi 10 berkas, termasuk jalankan.py + MULAI.bat agar aplikasi
bisa dijalankan manual dengan Python: ekstrak ZIP, lalu klik dua kali
MULAI.bat atau jalankan `python jalankan.py` (tanpa pip, tanpa internet).
jalankan.py adalah backend lokal Python + SQLite: ada login/daftar akun
(akun PERTAMA yang mendaftar otomatis menjadi admin, tidak ada kata sandi
bawaan) dan data tersimpan di berkas data.db di folder aplikasi.
Cadangan data = salin data.db; menghapus data.db mereset akun dan data.
Login/database hanya aktif lewat MULAI.bat / python jalankan.py; dibuka
sebagai berkas biasa, aplikasi tetap jalan dengan penyimpanan browser.
Catatan jujur: backend ini lokal di satu komputer, belum hosting online
multi-perangkat dan belum pembayaran asli.



Khusus portal klien agent AI: forum chat WhatsApp-style dengan Nadia
(Project Manager), Bima (Data Analyst), Sinta (UI/UX) terlatih; tanpa
formulir klien, brief tanya-jawab, flowchart dari info klien, kartu
rencana, statistik data, mockup, kode tracking, laporan unduhan.
Backend SQLite menyimpan proyek+transkrip; akun pertama = admin CEO.
Chat bebas AI memakai API key CEO dari konfigurasi bersama
%APPDATA%\PT Prayoga\ai-settings.json (Gemini) + fallback template;
key tidak masuk ZIP/browser. Untuk klien luar pulau sungguhan,
portal ini perlu di-hosting online sebagai link.
