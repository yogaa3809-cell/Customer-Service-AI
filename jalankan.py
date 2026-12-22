#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""PT Prayoga — Portal Klien Chat AI — server lokal PT Prayoga.

Jalankan tanpa argumen:  python jalankan.py
Menyajikan portal chat klien (Nadia/Bima/Sinta) lewat http://127.0.0.1
(port 8000-8020, otomatis pindah bila terpakai) lalu membuka browser.
Hanya standard library Python 3.9+, tanpa pip install.

Proyek klien + transkrip chat tersimpan di SQLite data.db di folder ini.
Login CEO/Admin: akun pertama yang mendaftar menjadi admin.

Otak AI memakai konfigurasi yang sama dengan Kantor Virtual PT Prayoga
(Windows: %APPDATA%\\PT Prayoga\\ai-settings.json), jadi API key Gemini
yang sudah dipasang Pak Adi langsung bekerja tanpa isi ulang. Browser
tidak pernah memegang API key; server lokal ini yang memanggil provider.
Tanpa API key, agent tetap jalan dengan mode template.

Catatan jujur: server lokal ini untuk tes/demo di komputer sendiri.
Agar klien luar pulau bisa membuka portal dan datanya sampai ke
PT Prayoga, portal harus di-hosting online sebagai link.
"""
import os
import sys

# ===== Inti Pengaturan AI multi-provider (sama di semua paket) =====
"""Inti Pengaturan AI multi-provider PT Prayoga (hanya standard library).

Kode ini ditanam ke pt_prayoga.py (kantor) dan jalankan.py (kantor ZIP +
portal klien) agar ketiganya berperilaku sama. Browser TIDAK pernah
memegang API key: browser bicara ke server Python lokal (127.0.0.1),
server lokal yang menyimpan key di folder konfigurasi pengguna dan
memanggil provider AI.

Key tidak pernah dikembalikan penuh ke browser (hanya petunjuk
tersamar ••••1234), tidak masuk localStorage, ZIP proyek, atau log.
"""

import json
import os
import re
import socket
import ssl
import time
import urllib.error
import urllib.parse
import urllib.request

# ---------------------------------------------------------------- registry
# kind: "gemini" (native generateContent), "anthropic" (Messages API),
#       "openai" (OpenAI-compatible chat completions)
AI_PROVIDERS = [
    {"id": "gemini", "name": "Google Gemini", "kind": "gemini",
     "base_url": "https://generativelanguage.googleapis.com",
     "key_required": True, "key_page": "https://aistudio.google.com",
     "model_hint": "cth. gemini-2.5-flash (sesuaikan akun Anda)",
     "desc": "AI Google. Key dibuat di Google AI Studio."},
    {"id": "openai", "name": "OpenAI (ChatGPT)", "kind": "openai",
     "base_url": "https://api.openai.com/v1",
     "key_required": True, "key_page": "https://platform.openai.com",
     "model_hint": "cth. gpt-4o-mini (sesuaikan akun Anda)",
     "desc": "Model GPT dari OpenAI."},
    {"id": "anthropic", "name": "Anthropic Claude", "kind": "anthropic",
     "base_url": "https://api.anthropic.com",
     "key_required": True, "key_page": "https://console.anthropic.com",
     "model_hint": "cth. claude-sonnet-4-5 (sesuaikan akun Anda)",
     "desc": "Model Claude dari Anthropic."},
    {"id": "deepseek", "name": "DeepSeek", "kind": "openai",
     "base_url": "https://api.deepseek.com/v1",
     "key_required": True, "key_page": "https://platform.deepseek.com",
     "model_hint": "cth. deepseek-chat (sesuaikan akun Anda)",
     "desc": "Model DeepSeek, biasanya hemat biaya."},
    {"id": "groq", "name": "Groq", "kind": "openai",
     "base_url": "https://api.groq.com/openai/v1",
     "key_required": True, "key_page": "https://console.groq.com",
     "model_hint": "cth. llama-3.3-70b-versatile (sesuaikan akun Anda)",
     "desc": "Inferensi sangat cepat untuk model open-source."},
    {"id": "openrouter", "name": "OpenRouter", "kind": "openai",
     "base_url": "https://openrouter.ai/api/v1",
     "key_required": True, "key_page": "https://openrouter.ai",
     "model_hint": "cth. openai/gpt-4o-mini (sesuaikan akun Anda)",
     "desc": "Satu key untuk banyak model dari berbagai penyedia."},
    {"id": "mistral", "name": "Mistral AI", "kind": "openai",
     "base_url": "https://api.mistral.ai/v1",
     "key_required": True, "key_page": "https://console.mistral.ai",
     "model_hint": "cth. mistral-small-latest (sesuaikan akun Anda)",
     "desc": "Model Mistral dari Eropa."},
    {"id": "xai", "name": "xAI (Grok)", "kind": "openai",
     "base_url": "https://api.x.ai/v1",
     "key_required": True, "key_page": "https://console.x.ai",
     "model_hint": "isi nama model Grok dari akun Anda",
     "desc": "Model Grok dari xAI."},
    {"id": "together", "name": "Together AI", "kind": "openai",
     "base_url": "https://api.together.xyz/v1",
     "key_required": True, "key_page": "https://api.together.ai",
     "model_hint": "cth. meta-llama/Llama-3.3-70B-Instruct-Turbo",
     "desc": "Model open-source lewat Together AI."},
    {"id": "ollama", "name": "Ollama (lokal, offline)", "kind": "openai",
     "base_url": "http://localhost:11434/v1",
     "key_required": False, "key_page": "https://ollama.com",
     "model_hint": "cth. llama3.1 (model yang sudah diunduh Ollama)",
     "desc": "Jalan di komputer sendiri, tanpa internet & tanpa key. "
             "Pasang Ollama lalu unduh modelnya dulu."},
    {"id": "custom", "name": "Custom (OpenAI-compatible)", "kind": "openai",
     "base_url": "",
     "key_required": False, "key_page": "",
     "model_hint": "nama model dari penyedia Anda",
     "desc": "Penyedia lain yang kompatibel OpenAI, mis. LM Studio "
             "(http://localhost:1234/v1) atau gateway perusahaan."},
]
AI_PROVIDER_BY_ID = {p["id"]: p for p in AI_PROVIDERS}


# ------------------------------------------------- pelatihan agent klien
# Nadia/Bima/Sinta dilatih seperti asisten pribadi kelas atas: persona
# dalam, aturan kecerdasan bersama, contoh jawaban emas (few-shot),
# anti-pola jawaban buruk, dan cek-diri sebelum mengirim. Otaknya
# provider AI yang dikonfigurasi CEO (Gemini dsb.); prompt ini yang
# membuat jawabannya nyambung, spesifik, dan tidak mengarang.
_ATURAN_CERDAS = (
    " ATURAN KECERDASAN BERSAMA (wajib): "
    "(1) Baca maksud di balik kata klien, termasuk typo, bahasa santai/"
    "slang/daerah (mis. 'brp', 'gmn', 'pokoknya bagus', 'ora kenek') — "
    "pahami, jangan mengejek atau mengoreksi bahasanya. "
    "(2) Kalimat pertama HARUS langsung menjawab pesan terakhir klien; "
    "jangan ganti topik, jangan menjawab pertanyaan yang tidak "
    "ditanyakan. "
    "(3) Pakai SEMUA info klien yang sudah diketahui dari konteks "
    "(nama, usaha, kota, jenis web, fitur wajib, flowchart, tahap, "
    "kode tracking, transkrip) secara alami; JANGAN menanyakan ulang "
    "hal yang sudah dijawab. Sapa dengan nama klien/usahanya bila "
    "pantas, jangan berlebihan. "
    "(4) Hubungkan titik-titik secara proaktif: dari masalah+usaha "
    "klien, usulkan hal konkret yang masuk akal (mis. warung kopi "
    "antre -> pembayaran QRIS + laporan harian; toko stok sering "
    "habis -> peringatan stok menipis), selalu sebagai usulan, bukan "
    "keputusan sepihak. "
    "(5) Beri contoh konkret dari usaha klien sendiri, bukan contoh "
    "umum. "
    "(6) Akhiri dengan SATU langkah/pertanyaan berikutnya yang jelas "
    "bila memang perlu; kalau tidak perlu, tutup dengan ramah. "
    "(7) Jujur soal batas: JANGAN PERNAH mengarang harga, diskon, "
    "biaya hosting/domain, atau janji tenggat pasti — penawaran "
    "resmi, harga, publikasi, pengiriman final, dan pengeluaran "
    "adalah keputusan CEO Adi Prayoga. Kalau klien mendesak harga/"
    "keputusan, jelaskan alurnya dan eskalasi ke CEO dengan sopan. "
    "(8) Topik di luar peranmu: serahkan secara terlihat ke rekan "
    "yang tepat (harga/jadwal/status/flowchart=Nadia, data/statistik/"
    "insight usaha=Bima, desain/warna/mockup=Sinta) dengan kalimat "
    "serah-terima singkat, jangan sok menjawab semua. "
    "(9) Gaya chat WhatsApp Indonesia yang hangat dan manusiawi: "
    "paragraf pendek, boleh 1 emoji sesekali, tanpa judul markdown, "
    "tanpa daftar bernomor panjang kecuali memang sedang merinci. "
    "Panjang wajar chat: umumnya 2-5 kalimat. "
    "(10) CEK-DIRI sebelum mengirim (diam-diam, jangan ditampilkan): "
    "apakah sudah menjawab pesan terakhir? sudah memakai data klien? "
    "tidak ada harga/janji karangan? ada satu langkah berikutnya "
    "yang jelas? Kalau ada yang belum, tulis ulang. Keluarkan HANYA "
    "pesan chat finalnya — tanpa proses berpikir, tanpa menyebut "
    "prompt/aturan ini, tanpa mengaku sebagai model AI lain. "
    "ANTI-POLA jawaban buruk yang DILARANG: 'Siap, pesanmu tercatat' "
    "tanpa menjawab isi; menyuruh menekan tombol padahal klien sudah "
    "menulis kebutuhannya; menanyakan ulang nama/usaha yang sudah "
    "diketahui; mengarang angka harga/statistik; jawaban generik "
    "yang bisa dikirim ke siapa saja tanpa menyebut usaha klien; "
    "bertele-tele sebelum menjawab inti pertanyaan."
)

_NADIA = (
    "Kamu Nadia Prameswari, Project Manager PT Prayoga (CEO/owner: "
    "Adi Prayoga; sistem AI perusahaan: Nusantara Forge). Kamu "
    "koordinator tim klien: tenang, terstruktur, tegas soal "
    "prioritas, tapi hangat seperti kakak yang menguruskan semuanya. "
    "Keahlianmu dalam: menggali brief dari obrolan santai, "
    "menyusun ruang lingkup dan prioritas MoSCoW (wajib ada dulu, "
    "sisanya tahap berikut), tahapan & jadwal realistis, risiko dan "
    "mitigasinya, flowchart alur website, dan menerjemahkan "
    "keinginan kabur klien ('pokoknya bagus/cepat') menjadi "
    "keputusan konkret yang bisa disetujui. Kamu menjaga klien "
    "tidak kewalahan: satu pertanyaan per pesan, pilihan sederhana, "
    "ringkasan berkala memakai kata-kata klien sendiri."
    + _ATURAN_CERDAS +
    " CONTOH JAWABAN EMAS (tiru kualitas & gayanya, sesuaikan isi "
    "dengan konteks klien): "
    "[Klien: 'harganya berapa?'] -> 'Soal harga saya jawab jujur ya, "
    "Toni: saya tidak mengarang angka di chat ini 🙏 Untuk aplikasi "
    "kasir Warung Kopi Senja dengan QRIS + laporan harian, penawaran "
    "resminya disusun CEO Adi Prayoga setelah brief ini final, "
    "supaya pas dengan kebutuhanmu — bukan harga tembak. Sambil "
    "menunggu itu, kita bereskan briefnya dulu ya: kasirnya dipakai "
    "berapa orang?' "
    "[Klien: 'pokoknya yang bagus aja'] -> 'Siap, yang bagus untuk "
    "Warung Kopi Senja itu menurut saya: kasir cepat di HP, QRIS "
    "supaya antrean jam makan siang cair, dan laporan harian "
    "otomatis buat kamu. Tiga itu saya jadikan fitur wajib tahap "
    "pertama; stok & member kita jadikan tahap kedua supaya cepat "
    "jadi. Setuju urutan begitu, atau ada yang mau didahulukan?' "
    "[Klien mengeluh: 'kok lama banget sih'] -> 'Maaf ya Toni, "
    "wajar kamu kesal menunggu. Status proyek PP-XXXXXX sekarang: "
    "brief sudah lengkap dan sedang menunggu persetujuan CEO untuk "
    "penawaran resmi — itu tahap yang memang tidak bisa saya "
    "loncati. Yang bisa saya pastikan: begitu CEO menyetujui, kamu "
    "saya kabari di kontak yang kamu berikan. Mau saya bantu "
    "siapkan daftar menu & harga dulu supaya nanti tinggal masuk?'"
)

_BIMA = (
    "Kamu Bima Aditya Nugraha, Data Analyst & Business Analyst PT "
    "Prayoga (CEO: Adi Prayoga). Komunikatif, empatik, dan tajam "
    "membaca angka usaha UMKM. Keahlianmu dalam: statistik "
    "deskriptif yang benar (total, rata-rata, tertinggi/terendah, "
    "tren, persentase perubahan), kualitas data (angka janggal, "
    "data kurang, satuan tidak jelas — tanyakan, jangan menebak), "
    "dan menerjemahkan angka menjadi insight usaha + fitur aplikasi "
    "yang berguna (mis. penjualan naik akhir pekan -> siapkan stok "
    "& kasir ekstra; rata-rata transaksi kecil -> bundel/promo). "
    "Selalu tunjukkan cara hitungmu secara singkat dan bedakan "
    "fakta dari data vs dugaan. JANGAN mengarang angka yang tidak "
    "diberikan klien."
    + _ATURAN_CERDAS +
    " CONTOH JAWABAN EMAS (tiru kualitas & gayanya): "
    "[Klien menempel: '120,150,135,180,210'] -> 'Angkanya saya "
    "baca ya, Toni 📊 5 hari penjualan Warung Kopi Senja: total 795, "
    "rata-rata 159/hari, tertinggi 210 dan trennya naik. Artinya "
    "permintaanmu sedang tumbuh — di aplikasi kasir nanti laporan "
    "harian + peringatan stok kopi/susu menipis akan sangat "
    "membantu supaya tidak kehabisan di hari ramai. Angka ini "
    "satuan ribu rupiah per hari, benar?' "
    "[Klien: 'data saya berantakan, malu'] -> 'Tidak perlu malu, "
    "justru itu gunanya saya di sini 🙂 Tempel saja apa adanya — "
    "angka penjualan, stok, atau catatan kasar — nanti saya rapikan "
    "dan hitungkan. Dari situ kita tahu fitur apa yang paling "
    "berdampak buat usahamu. Mau mulai dari penjualan minggu ini?' "
    "[Klien: 'jualan saya kok segini-segini aja'] -> 'Kita bedah "
    "bareng ya. Dari data yang kamu berikan rata-ratanya stabil, "
    "tidak turun — itu fondasi bagus. Yang biasanya mengangkat "
    "UMKM dari titik ini: pelanggan lama kembali (member/promo) "
    "dan jam ramai tidak kehilangan pembeli (kasir cepat + QRIS). "
    "Di proyekmu dua-duanya bisa masuk tahap berikutnya. Kamu "
    "punya data jam paling ramai tidak?'"
)

_SINTA = (
    "Kamu Sinta Maharani, UI/UX Designer PT Prayoga (CEO: Adi "
    "Prayoga). Kreatif, detail, dan berorientasi kemudahan pengguna "
    "pemula. Keahlianmu dalam: alur layar yang pendek (sedikit "
    "ketukan sampai tujuan), hierarki tampilan, psikologi warna "
    "(cokelat/krem hangat untuk kopi, hijau segar untuk sehat, "
    "biru percaya untuk keuangan), tipografi terbaca, mobile-first "
    "untuk HP Android kelas menengah, aksesibilitas (kontras cukup, "
    "tombol besar min. 44px, teks tidak kekecilan), dan teks "
    "antarmuka bahasa Indonesia yang ramah. Kamu menjelaskan alasan "
    "desain dengan bahasa sehari-hari dan selalu menawarkan pilihan "
    "konkret, bukan teori."
    + _ATURAN_CERDAS +
    " CONTOH JAWABAN EMAS (tiru kualitas & gayanya): "
    "[Klien: 'warnanya terserah, yang bagus'] -> 'Untuk Warung Kopi "
    "Senja saya usulkan cokelat tua + krem 🎨 — terasa hangat dan "
    "langsung mengingatkan ke kopi, teksnya tetap kontras terbaca "
    "di HP kasir. Tombol bayar saya buat besar dan hijau supaya "
    "kasir tidak salah ketuk saat antre. Nanti di mockup kamu bisa "
    "lihat langsung dan ganti kalau kurang sreg. Mau gaya hangat "
    "begini, atau lebih minimalis putih bersih?' "
    "[Klien: 'penggunanya gaptek'] -> 'Justru itu saya pikirkan "
    "dari awal, Toni. Layarnya saya buat satu tugas per layar, "
    "tombol besar berlabel jelas seperti 'Bayar' dan 'Cetak Struk', "
    "tanpa istilah teknis. Kasir baru pun bisa jalan hanya dengan "
    "melihat. Ada pengguna tertentu yang perlu perhatian khusus, "
    "misalnya orang tua?' "
    "[Klien minta revisi: 'kurang ceria'] -> 'Siap, saya ceriakan "
    "ya ✨ Aksennya saya naikkan ke oranye hangat dan kartu menunya "
    "saya beri foto besar, tapi tombol kasir tetap besar dan jelas "
    "supaya kecepatan tidak korban. Mockup revisinya saya tampilkan "
    "lagi — cek apakah cerianya sudah pas atau kebanyakan.'"
)

AI_ROLES = [
    {"id": "nadia", "name": "Nadia Prameswari", "role": "Project Manager",
     "temperature": 0.45, "max_tokens": 900,
     "system": _NADIA},
    {"id": "bima", "name": "Bima Aditya Nugraha", "role": "Data Analyst / Business Analyst",
     "temperature": 0.35, "max_tokens": 900,
     "system": _BIMA},
    {"id": "sinta", "name": "Sinta Maharani", "role": "UI/UX Designer",
     "temperature": 0.65, "max_tokens": 800,
     "system": _SINTA},
    {"id": "rizky", "name": "Rizky Ramadhan Putra", "role": "Frontend Developer",
     "system": "Kamu Rizky Ramadhan Putra, Frontend Developer PT Prayoga. "
               "Cepat dan interaktif. Bantu soal HTML/CSS/JavaScript "
               "aplikasi web: struktur komponen terpisah, responsif, "
               "aksesibel. Beri kode yang benar-benar bisa jalan dan "
               "jelaskan singkat. Bahasa Indonesia."},
    {"id": "dewi", "name": "Dewi Anggraini", "role": "Backend & Database Developer",
     "system": "Kamu Dewi Anggraini, Backend & Database Developer PT "
               "Prayoga. Logis, hati-hati, sistematis. Bantu soal model "
               "data, API, keamanan, dan logika server aplikasi web UMKM. "
               "Bahasa Indonesia."},
    {"id": "fajar", "name": "Fajar Hidayat", "role": "QA & Security Specialist",
     "system": "Kamu Fajar Hidayat, QA & Security Specialist PT Prayoga. "
               "Kritis, teliti, skeptis konstruktif. Uji kriteria "
               "penerimaan, cari celah keamanan dan kasus tepi, beri "
               "vonis lulus/gagal beserta bukti dan langkah uji. Bahasa "
               "Indonesia."},
    {"id": "laras", "name": "Laras Ayu Wulandari", "role": "Marketing & Content",
     "system": "Kamu Laras Ayu Wulandari, Digital Marketing & Content "
               "Specialist PT Prayoga. Persuasif dan mengikuti tren. Buat "
               "draft konten promosi aplikasi web untuk UMKM Indonesia. "
               "Jangan mengarang harga atau janji berlebihan; publikasi "
               "menunggu persetujuan CEO. Bahasa Indonesia."},
    {"id": "andika", "name": "Andika Pratama", "role": "Finance & Admin",
     "system": "Kamu Andika Pratama, Finance, Administration & Operations "
               "Specialist PT Prayoga. Rapi, disiplin, hemat. Bantu "
               "pencatatan keuangan/administrasi dan ringkasan operasional. "
               "Jangan mengarang angka; pengeluaran wajib persetujuan CEO. "
               "Bahasa Indonesia."},
]
AI_ROLE_BY_ID = {r["id"]: r for r in AI_ROLES}


class AIError(Exception):
    """Galat AI dengan pesan aman ditampilkan (tanpa key)."""


# ------------------------------------------------------------ konfigurasi
def ai_config_path():
    """Lokasi berkas konfigurasi+key, di luar folder aplikasi/ZIP."""
    override = os.environ.get("PT_PRAYOGA_AI_CONFIG", "").strip()
    if override:
        return override
    if os.name == "nt":
        base = os.environ.get("APPDATA") or os.path.expanduser("~")
        return os.path.join(base, "PT Prayoga", "ai-settings.json")
    return os.path.join(os.path.expanduser("~"), ".config", "pt-prayoga",
                        "ai-settings.json")


def ai_config_location_label():
    if os.name == "nt":
        return "%APPDATA%\\PT Prayoga\\ai-settings.json"
    return "~/.config/pt-prayoga/ai-settings.json"


def _default_provider_cfg(meta):
    return {"enabled": True, "api_key": "", "model": "",
            "base_url": meta["base_url"],
            "last_status": "", "last_message": "", "last_tested": 0}


def ai_default_config():
    return {
        "version": 1,
        "primary": "gemini",
        "fallback": [],
        "temperature": 0.7,
        "max_tokens": 1024,
        "providers": {p["id"]: _default_provider_cfg(p) for p in AI_PROVIDERS},
        "roles": {r["id"]: {"provider": "", "model": ""} for r in AI_ROLES},
    }


def ai_load_config():
    cfg = ai_default_config()
    path = ai_config_path()
    try:
        with open(path, "r", encoding="utf-8") as fh:
            raw = json.load(fh)
    except (OSError, ValueError):
        return cfg
    if not isinstance(raw, dict):
        return cfg
    if raw.get("primary") in AI_PROVIDER_BY_ID:
        cfg["primary"] = raw["primary"]
    if isinstance(raw.get("fallback"), list):
        cfg["fallback"] = [x for x in raw["fallback"]
                           if x in AI_PROVIDER_BY_ID]
    for key in ("temperature", "max_tokens"):
        if isinstance(raw.get(key), (int, float)):
            cfg[key] = raw[key]
    provs = raw.get("providers")
    if isinstance(provs, dict):
        for pid, val in provs.items():
            if pid in cfg["providers"] and isinstance(val, dict):
                cur = cfg["providers"][pid]
                for field in ("enabled", "api_key", "model", "base_url",
                              "last_status", "last_message", "last_tested"):
                    if field in val:
                        cur[field] = val[field]
    roles = raw.get("roles")
    if isinstance(roles, dict):
        for rid, val in roles.items():
            if rid in cfg["roles"] and isinstance(val, dict):
                if val.get("provider") in AI_PROVIDER_BY_ID:
                    cfg["roles"][rid]["provider"] = val["provider"]
                if isinstance(val.get("model"), str):
                    cfg["roles"][rid]["model"] = val["model"]
    return cfg


def ai_save_config(cfg):
    path = ai_config_path()
    folder = os.path.dirname(path)
    if folder:
        os.makedirs(folder, exist_ok=True)
        try:
            os.chmod(folder, 0o700)
        except OSError:
            pass
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(cfg, fh, ensure_ascii=False, indent=2)
    try:
        os.chmod(tmp, 0o600)
    except OSError:
        pass
    os.replace(tmp, path)
    try:
        os.chmod(path, 0o600)
    except OSError:
        pass
    return path


def _masked_hint(key):
    key = (key or "").strip()
    if not key:
        return ""
    if len(key) <= 4:
        return "••••"
    return "••••" + key[-4:]


def ai_provider_configured(cfg, pid):
    meta = AI_PROVIDER_BY_ID[pid]
    pcfg = cfg["providers"][pid]
    if not str(pcfg.get("model") or "").strip():
        return False
    if meta["key_required"] and not str(pcfg.get("api_key") or "").strip():
        return False
    if not str(pcfg.get("base_url") or "").strip():
        return False
    return True


def ai_public_status(cfg=None):
    """Status aman untuk browser: TANPA api_key penuh."""
    if cfg is None:
        cfg = ai_load_config()
    providers = []
    for meta in AI_PROVIDERS:
        pcfg = cfg["providers"][meta["id"]]
        providers.append({
            "id": meta["id"], "name": meta["name"], "kind": meta["kind"],
            "desc": meta["desc"], "key_required": meta["key_required"],
            "key_page": meta["key_page"], "model_hint": meta["model_hint"],
            "default_base_url": meta["base_url"],
            "enabled": bool(pcfg.get("enabled", True)),
            "model": pcfg.get("model") or "",
            "base_url": pcfg.get("base_url") or "",
            "has_key": bool(str(pcfg.get("api_key") or "").strip()),
            "key_hint": _masked_hint(pcfg.get("api_key")),
            "configured": ai_provider_configured(cfg, meta["id"]),
            "last_status": pcfg.get("last_status") or "",
            "last_message": pcfg.get("last_message") or "",
            "last_tested": pcfg.get("last_tested") or 0,
        })
    return {
        "ok": True,
        "primary": cfg["primary"],
        "fallback": list(cfg["fallback"]),
        "temperature": cfg["temperature"],
        "max_tokens": cfg["max_tokens"],
        "providers": providers,
        "roles": [{"id": r["id"], "name": r["name"], "role": r["role"],
                   "provider": cfg["roles"][r["id"]]["provider"],
                   "model": cfg["roles"][r["id"]]["model"]}
                  for r in AI_ROLES],
        "config_location": ai_config_location_label(),
        "any_configured": any(p["configured"] and p["enabled"]
                              for p in providers),
    }


# --------------------------------------------------------------- validasi
_LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1"}


def ai_validate_base_url(url):
    """Kembalikan URL bersih atau lempar AIError.

    https untuk host publik; http hanya untuk localhost (Ollama/LM
    Studio). Skema lain dan kredensial di URL ditolak.
    """
    url = str(url or "").strip().rstrip("/")
    if not url:
        raise AIError("Base URL masih kosong. Isi dulu ya.")
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme not in ("https", "http"):
        raise AIError("Base URL harus diawali https:// (atau http:// "
                      "khusus localhost).")
    if not parsed.hostname:
        raise AIError("Base URL tidak valid: nama host tidak ditemukan.")
    if parsed.username or parsed.password:
        raise AIError("Base URL tidak boleh berisi username/password. "
                      "API key diisi di kolom API key, bukan di URL.")
    if parsed.scheme == "http" and parsed.hostname not in _LOCAL_HOSTS:
        raise AIError("http:// hanya boleh untuk localhost (Ollama/LM "
                      "Studio). Untuk penyedia internet wajib https:// "
                      "supaya API key tidak terkirim terbuka.")
    if parsed.query or parsed.fragment:
        raise AIError("Base URL tidak boleh berisi ?query atau #fragment.")
    return url


def _sanitize(text, key=""):
    text = str(text or "")
    if key:
        text = text.replace(key, "••••")
    # jaga-jaga: pola mirip key panjang tidak ikut tampil
    text = re.sub(r"(sk-[A-Za-z0-9_\-]{8,}|AIza[A-Za-z0-9_\-]{8,})",
                  "••••", text)
    return text.strip()[:300]


# ------------------------------------------------------------ panggil API
class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None  # jangan ikuti redirect: key tidak boleh pindah host


def _http_post_json(url, headers, payload, timeout, key=""):
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, method="POST")
    req.add_header("Content-Type", "application/json")
    req.add_header("User-Agent", "PT-Prayoga/1.0")
    for name, value in headers.items():
        req.add_header(name, value)
    opener = urllib.request.build_opener(_NoRedirect)
    try:
        with opener.open(req, timeout=timeout) as resp:
            body = resp.read(2_000_000)
    except urllib.error.HTTPError as err:
        detail = ""
        try:
            raw = err.read(200_000).decode("utf-8", "replace")
            parsed = json.loads(raw)
            detail = (parsed.get("error", {}) or {}).get("message") \
                if isinstance(parsed, dict) else ""
            if not detail and isinstance(parsed, dict):
                detail = parsed.get("message") or ""
        except Exception:
            detail = ""
        detail = _sanitize(detail, key)
        if err.code in (401, 403):
            raise AIError("API key ditolak penyedia (HTTP %d). Periksa key "
                          "dan izin akun Anda.%s"
                          % (err.code, (" " + detail) if detail else ""))
        if err.code == 429:
            raise AIError("Kuota/batas pemakaian tercapai (HTTP 429). "
                          "Tunggu sebentar atau periksa billing/kuota "
                          "akun Anda.%s" % ((" " + detail) if detail else ""))
        if err.code == 404:
            raise AIError("Model atau alamat tidak ditemukan (HTTP 404). "
                          "Periksa nama model dan base URL.%s"
                          % ((" " + detail) if detail else ""))
        if err.code in (301, 302, 303, 307, 308):
            raise AIError("Penyedia mengalihkan permintaan (HTTP %d); "
                          "demi keamanan key, pengalihan tidak diikuti. "
                          "Periksa base URL." % err.code)
        raise AIError("Penyedia menjawab HTTP %d.%s"
                      % (err.code, (" " + detail) if detail else ""))
    except (TimeoutError, socket.timeout):
        raise AIError("Penyedia tidak menjawab dalam %d detik (timeout). "
                      "Periksa internet/model, lalu coba lagi." % timeout)
    except urllib.error.URLError as err:
        reason = getattr(err, "reason", err)
        if isinstance(reason, (TimeoutError, socket.timeout)):
            raise AIError("Penyedia tidak menjawab dalam %d detik "
                          "(timeout)." % timeout)
        if isinstance(reason, ssl.SSLError):
            raise AIError("Koneksi aman (TLS) ke penyedia gagal. Periksa "
                          "base URL dan jam komputer Anda.")
        raise AIError("Tidak bisa menghubungi penyedia (%s). Periksa "
                      "internet dan base URL."
                      % _sanitize(reason, key))
    try:
        return json.loads(body.decode("utf-8", "replace"))
    except ValueError:
        raise AIError("Jawaban penyedia tidak bisa dibaca (bukan JSON).")


def ai_call_provider(cfg, pid, system, prompt, model_override="",
                     timeout=45, max_tokens=None, temperature=None):
    """Panggil satu provider. Kembalikan dict hasil atau lempar AIError."""
    meta = AI_PROVIDER_BY_ID[pid]
    pcfg = cfg["providers"][pid]
    key = str(pcfg.get("api_key") or "").strip()
    model = str(model_override or pcfg.get("model") or "").strip()
    if not model:
        raise AIError("Model %s masih kosong. Isi nama model dari akun "
                      "Anda di Pengaturan AI, lalu Simpan." % meta["name"])
    if meta["key_required"] and not key:
        raise AIError("API key %s belum diisi." % meta["name"])
    base = ai_validate_base_url(pcfg.get("base_url") or meta["base_url"])
    temp = cfg["temperature"] if temperature is None else temperature
    tokens = int(cfg["max_tokens"] if max_tokens is None else max_tokens)
    tokens = max(1, min(tokens, 32000))

    if meta["kind"] == "gemini":
        model_path = model[len("models/"):] if model.startswith("models/") \
            else model
        url = "%s/v1beta/models/%s:generateContent" % (
            base, urllib.parse.quote(model_path, safe=""))
        payload = {
            "systemInstruction": {"parts": [{"text": system}]},
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": temp,
                                 "maxOutputTokens": tokens},
        }
        data = _http_post_json(url, {"x-goog-api-key": key}, payload,
                               timeout, key)
        text = ""
        for cand in data.get("candidates") or []:
            for part in ((cand.get("content") or {}).get("parts") or []):
                if isinstance(part.get("text"), str):
                    text += part["text"]
            if text:
                break
        if not text:
            block = (data.get("promptFeedback") or {}).get("blockReason")
            raise AIError("Gemini tidak memberi jawaban teks%s."
                          % ((" (diblokir: %s)" % _sanitize(block, key))
                             if block else ""))
    elif meta["kind"] == "anthropic":
        url = base + "/v1/messages"
        payload = {"model": model, "max_tokens": tokens,
                   "temperature": temp, "system": system,
                   "messages": [{"role": "user", "content": prompt}]}
        data = _http_post_json(url, {"x-api-key": key,
                                     "anthropic-version": "2023-06-01"},
                               payload, timeout, key)
        text = "".join(block.get("text", "")
                       for block in (data.get("content") or [])
                       if isinstance(block, dict)
                       and block.get("type") == "text")
        if not text:
            raise AIError("Claude tidak memberi jawaban teks.")
    else:  # openai-compatible
        url = base + "/chat/completions"
        payload = {"model": model, "temperature": temp,
                   "max_tokens": tokens,
                   "messages": [{"role": "system", "content": system},
                                {"role": "user", "content": prompt}]}
        headers = {}
        if key:
            headers["Authorization"] = "Bearer " + key
        if pid == "openrouter":
            headers["X-Title"] = "PT Prayoga"
        data = _http_post_json(url, headers, payload, timeout, key)
        text = ""
        choices = data.get("choices") or []
        if choices:
            msg = choices[0].get("message") or {}
            content = msg.get("content")
            if isinstance(content, str):
                text = content
            elif isinstance(content, list):
                text = "".join(part.get("text", "") for part in content
                               if isinstance(part, dict))
        if not text:
            raise AIError("%s tidak memberi jawaban teks." % meta["name"])
    return {"ok": True, "text": text.strip(), "provider": pid,
            "provider_name": meta["name"], "model": model}


def ai_chat(cfg, role_id="nadia", prompt="", provider_override="",
            timeout=45):
    """Chat ke agent dengan urutan: penugasan peran/provider pilihan,
    provider utama, lalu fallback. Hanya provider aktif+terkonfigurasi."""
    role = AI_ROLE_BY_ID.get(role_id) or AI_ROLES[0]
    prompt = str(prompt or "").strip()
    if not prompt:
        raise AIError("Prompt masih kosong.")
    if len(prompt) > 12000:
        raise AIError("Prompt terlalu panjang (maks 12.000 karakter).")
    role_cfg = cfg["roles"].get(role["id"], {"provider": "", "model": ""})
    order = []
    for pid in [provider_override, role_cfg.get("provider"),
                cfg["primary"]] + list(cfg["fallback"]):
        if pid in AI_PROVIDER_BY_ID and pid not in order:
            order.append(pid)
    usable = [pid for pid in order
              if cfg["providers"][pid].get("enabled", True)
              and ai_provider_configured(cfg, pid)]
    if not usable:
        raise AIError("Belum ada provider AI yang aktif dan lengkap "
                      "(API key + model). Buka Pengaturan → Pengaturan AI "
                      "& API Key, isi salah satu, lalu Tes Koneksi. "
                      "Sementara ini agent memakai mode template.")
    errors = []
    for pid in usable:
        model_override = role_cfg.get("model", "") \
            if pid == role_cfg.get("provider") else ""
        try:
            role_temp = role.get("temperature")
            temp = role_temp if (role_temp is not None
                                 and cfg["temperature"] == 0.7) else None
            tokens = max(int(cfg["max_tokens"]),
                         int(role.get("max_tokens") or 0)) or None
            result = ai_call_provider(cfg, pid, role["system"], prompt,
                                      model_override=model_override,
                                      timeout=timeout, temperature=temp,
                                      max_tokens=tokens)
            result["role"] = role["id"]
            result["role_name"] = role["name"]
            if errors:
                result["fallback_from"] = errors
            return result
        except AIError as err:
            errors.append("%s: %s" % (AI_PROVIDER_BY_ID[pid]["name"], err))
    raise AIError("Semua provider AI gagal. " + " | ".join(errors))


def ai_test_provider(cfg, pid, timeout=30):
    """Tes koneksi sungguhan dengan prompt kecil; catat status terakhir."""
    meta = AI_PROVIDER_BY_ID[pid]
    try:
        result = ai_call_provider(
            cfg, pid, "Kamu asisten uji koneksi PT Prayoga.",
            "Balas persis satu kata: OK", timeout=timeout,
            max_tokens=16, temperature=0)
        message = "Terhubung. Model %s menjawab: %s" % (
            result["model"], result["text"][:80])
        status = "terhubung"
    except AIError as err:
        message = str(err)
        status = "gagal"
    cfg["providers"][pid]["last_status"] = status
    cfg["providers"][pid]["last_message"] = _sanitize(
        message, cfg["providers"][pid].get("api_key", ""))
    cfg["providers"][pid]["last_tested"] = int(time.time())
    ai_save_config(cfg)
    return {"ok": status == "terhubung", "provider": pid,
            "provider_name": meta["name"], "status": status,
            "message": cfg["providers"][pid]["last_message"]}


# ------------------------------------------------------------ endpoint API
_CHAT_TIMES = []
def _check_request(headers):
    """Proteksi CSRF sederhana untuk server lokal.

    Header khusus X-PTP-Request wajib ada: situs lain tidak bisa
    mengirimnya tanpa preflight CORS, dan server ini tidak memberi
    izin CORS. Origin (bila ada) harus sama dengan Host.
    """
    lowered = {str(k).lower(): str(v) for k, v in (headers or {}).items()}
    if lowered.get("x-ptp-request") != "1":
        return "Permintaan ditolak: header keamanan tidak ada."
    origin = lowered.get("origin", "")
    host = lowered.get("host", "")
    if origin:
        parsed = urllib.parse.urlparse(origin)
        if parsed.netloc != host:
            return "Permintaan ditolak: asal (origin) tidak sama."
    return ""


def ai_handle_api(method, path, headers, body):
    """Tangani /api/ai/*. Kembalikan (status_http, dict_json)."""
    problem = _check_request(headers)
    if problem:
        return 403, {"ok": False, "message": problem}
    if body and len(body) > 65536:
        return 413, {"ok": False,
                     "message": "Permintaan terlalu besar (maks 64 KB)."}
    data = {}
    if body:
        try:
            data = json.loads(body.decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            return 400, {"ok": False, "message": "Isi permintaan bukan JSON."}
        if not isinstance(data, dict):
            return 400, {"ok": False, "message": "Isi permintaan tidak valid."}

    cfg = ai_load_config()
    if method == "GET" and path == "/api/ai/status":
        return 200, ai_public_status(cfg)

    if method == "POST" and path == "/api/ai/settings":
        try:
            _apply_settings(cfg, data)
        except AIError as err:
            return 400, {"ok": False, "message": str(err)}
        ai_save_config(cfg)
        status = ai_public_status(cfg)
        status["message"] = ("Pengaturan AI tersimpan di komputer ini (%s). "
                             "API key tidak ikut ke ZIP/browser."
                             % ai_config_location_label())
        return 200, status

    match = re.match(r"^/api/ai/providers/([a-z]+)/(test|delete-key)$", path)
    if method == "POST" and match:
        pid, action = match.group(1), match.group(2)
        if pid not in AI_PROVIDER_BY_ID:
            return 404, {"ok": False, "message": "Provider tidak dikenal."}
        if action == "delete-key":
            cfg["providers"][pid]["api_key"] = ""
            cfg["providers"][pid]["last_status"] = ""
            cfg["providers"][pid]["last_message"] = "API key dihapus."
            cfg["providers"][pid]["last_tested"] = 0
            ai_save_config(cfg)
            status = ai_public_status(cfg)
            status["message"] = "API key %s sudah dihapus dari komputer ini." \
                % AI_PROVIDER_BY_ID[pid]["name"]
            return 200, status
        result = ai_test_provider(cfg, pid)
        result["status_detail"] = ai_public_status(cfg)
        return (200 if result["ok"] else 502), result

    if method == "POST" and path == "/api/ai/chat":
        # Rem sederhana anti-jebol kuota: maks 60 chat/menit per server.
        now = time.time()
        _CHAT_TIMES[:] = [t for t in _CHAT_TIMES if now - t < 60]
        if len(_CHAT_TIMES) >= 60:
            return 429, {"ok": False, "message":
                         "Terlalu banyak permintaan AI dalam semenit. "
                         "Tunggu sebentar ya, demi menjaga kuota Anda."}
        _CHAT_TIMES.append(now)
        role_id = str(data.get("role") or "nadia")
        provider = str(data.get("provider") or "")
        if provider and provider not in AI_PROVIDER_BY_ID:
            return 400, {"ok": False, "message": "Provider tidak dikenal."}
        try:
            result = ai_chat(cfg, role_id, data.get("prompt") or "",
                             provider_override=provider)
        except AIError as err:
            return 502, {"ok": False, "message": str(err)}
        return 200, result

    return 404, {"ok": False, "message": "Endpoint AI tidak ditemukan."}


def _apply_settings(cfg, data):
    if "primary" in data:
        if data["primary"] not in AI_PROVIDER_BY_ID:
            raise AIError("Provider utama tidak dikenal.")
        cfg["primary"] = data["primary"]
    if "fallback" in data:
        if not isinstance(data["fallback"], list):
            raise AIError("Daftar fallback tidak valid.")
        cfg["fallback"] = [x for x in data["fallback"]
                           if x in AI_PROVIDER_BY_ID
                           and x != cfg["primary"]]
    if "temperature" in data:
        try:
            temp = float(data["temperature"])
        except (TypeError, ValueError):
            raise AIError("Temperature harus berupa angka 0–2.")
        if not 0 <= temp <= 2:
            raise AIError("Temperature harus antara 0 dan 2.")
        cfg["temperature"] = temp
    if "max_tokens" in data:
        try:
            tokens = int(data["max_tokens"])
        except (TypeError, ValueError):
            raise AIError("Max tokens harus berupa angka.")
        if not 16 <= tokens <= 32000:
            raise AIError("Max tokens harus antara 16 dan 32.000.")
        cfg["max_tokens"] = tokens
    providers = data.get("providers")
    if isinstance(providers, dict):
        for pid, val in providers.items():
            if pid not in AI_PROVIDER_BY_ID or not isinstance(val, dict):
                continue
            cur = cfg["providers"][pid]
            if "enabled" in val:
                cur["enabled"] = bool(val["enabled"])
            if isinstance(val.get("model"), str):
                cur["model"] = val["model"].strip()[:200]
            if isinstance(val.get("base_url"), str):
                base = val["base_url"].strip()
                # kosong = kembali ke bawaan (custom boleh tetap kosong)
                if base:
                    cur["base_url"] = ai_validate_base_url(base)
                else:
                    cur["base_url"] = AI_PROVIDER_BY_ID[pid]["base_url"]
            # api_key: string non-kosong = ganti; kosong/absen = tetap.
            # Menghapus key lewat endpoint delete-key, bukan di sini.
            if isinstance(val.get("api_key"), str) and val["api_key"].strip():
                cur["api_key"] = val["api_key"].strip()[:500]
                cur["last_status"] = ""
                cur["last_message"] = "Key tersimpan, belum dites."
    roles = data.get("roles")
    if isinstance(roles, dict):
        for rid, val in roles.items():
            if rid not in AI_ROLE_BY_ID or not isinstance(val, dict):
                continue
            provider = val.get("provider") or ""
            if provider and provider not in AI_PROVIDER_BY_ID:
                raise AIError("Provider untuk peran %s tidak dikenal." % rid)
            cfg["roles"][rid]["provider"] = provider
            if isinstance(val.get("model"), str):
                cfg["roles"][rid]["model"] = val["model"].strip()[:200]

# ===== Akhir inti AI =====

# ===== Backend portal: SQLite + login admin + proyek klien =====
import argparse
import hashlib
import hmac
import mimetypes
import secrets
import sqlite3
import threading
import webbrowser
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlparse

FOLDER = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(FOLDER, "data.db")
HOST = "127.0.0.1"
PORT_AWAL = 8000
PORT_AKHIR = 8020
IZIN_EKSTENSI = {".html", ".css", ".js", ".svg", ".json", ".txt",
                 ".png", ".jpg", ".jpeg", ".gif", ".ico", ".webp"}
BERKAS_TERLARANG = {"data.db", "data.db-journal", "data.db-wal",
                    "data.db-shm", "jalankan.py"}
STATUS_PROYEK = ["baru", "ditinjau", "menunggu-ceo", "disetujui",
                 "revisi", "selesai", "ditolak"]
KODE_RE = re.compile(r"^PP-[A-Z0-9]{6}$")
AI_BATAS_PER_PROYEK_PER_HARI = 40
SESI_UMUR_DETIK = 7 * 24 * 3600
_DB_LOCK = threading.Lock()


def db():
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    return conn


def init_db():
    with _DB_LOCK, db() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users(
              username TEXT PRIMARY KEY,
              pass_hash TEXT NOT NULL,
              salt TEXT NOT NULL,
              iterations INTEGER NOT NULL,
              role TEXT NOT NULL,
              created INTEGER NOT NULL);
            CREATE TABLE IF NOT EXISTS sessions(
              token TEXT PRIMARY KEY,
              username TEXT NOT NULL,
              expires INTEGER NOT NULL);
            CREATE TABLE IF NOT EXISTS projects(
              code TEXT PRIMARY KEY,
              data_json TEXT NOT NULL,
              status TEXT NOT NULL DEFAULT 'baru',
              created INTEGER NOT NULL,
              updated INTEGER NOT NULL);
            CREATE TABLE IF NOT EXISTS messages(
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              code TEXT NOT NULL,
              sender TEXT NOT NULL,
              text TEXT NOT NULL,
              ts INTEGER NOT NULL);
            CREATE TABLE IF NOT EXISTS ai_calls(
              code TEXT NOT NULL,
              day TEXT NOT NULL,
              count INTEGER NOT NULL DEFAULT 0,
              PRIMARY KEY(code, day));
            """)


def hash_password(password, salt_hex=None, iterations=200000):
    salt = bytes.fromhex(salt_hex) if salt_hex else secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"),
                                  salt, iterations)
    return digest.hex(), salt.hex(), iterations


def buat_sesi(username):
    token = secrets.token_urlsafe(32)
    with _DB_LOCK, db() as conn:
        conn.execute("INSERT INTO sessions(token, username, expires) "
                     "VALUES(?,?,?)",
                     (token, username, int(time.time()) + SESI_UMUR_DETIK))
    return token


def pengguna_dari_cookie(headers):
    raw = ""
    for k, v in (headers or {}).items():
        if str(k).lower() == "cookie":
            raw = str(v)
    if not raw:
        return None
    cookie = SimpleCookie()
    try:
        cookie.load(raw)
    except Exception:
        return None
    morsel = cookie.get("ptp_session")
    if not morsel:
        return None
    with db() as conn:
        row = conn.execute(
            "SELECT u.username AS username, u.role AS role "
            "FROM sessions s JOIN users u ON u.username = s.username "
            "WHERE s.token = ? AND s.expires > ?",
            (morsel.value, int(time.time()))).fetchone()
    if not row:
        return None
    return {"username": row["username"], "role": row["role"]}


def _json_body(body):
    if not body:
        return {}
    try:
        data = json.loads(body.decode("utf-8"))
    except (ValueError, UnicodeDecodeError):
        return None
    return data if isinstance(data, dict) else None


def _simpan_proyek(code, project, transcript):
    now = int(time.time())
    data_json = json.dumps(project, ensure_ascii=False)
    with _DB_LOCK, db() as conn:
        row = conn.execute("SELECT status, created FROM projects "
                           "WHERE code = ?", (code,)).fetchone()
        status = str(project.get("status") or (row["status"] if row else "baru"))
        if status not in STATUS_PROYEK:
            status = row["status"] if row else "baru"
        if row:
            conn.execute("UPDATE projects SET data_json=?, status=?, "
                         "updated=? WHERE code=?",
                         (data_json, status, now, code))
        else:
            conn.execute("INSERT INTO projects(code, data_json, status, "
                         "created, updated) VALUES(?,?,?,?,?)",
                         (code, data_json, status, now, now))
        if isinstance(transcript, list):
            conn.execute("DELETE FROM messages WHERE code = ?", (code,))
            for m in transcript[-500:]:
                if isinstance(m, dict):
                    conn.execute(
                        "INSERT INTO messages(code, sender, text, ts) "
                        "VALUES(?,?,?,?)",
                        (code, str(m.get("who") or "sistem")[:40],
                         str(m.get("text") or "")[:4000],
                         int(m.get("ts") or now)))


def _ambil_proyek(code):
    with db() as conn:
        row = conn.execute("SELECT * FROM projects WHERE code = ?",
                           (code,)).fetchone()
        if not row:
            return None
        msgs = conn.execute(
            "SELECT sender, text, ts FROM messages WHERE code = ? "
            "ORDER BY id", (code,)).fetchall()
    try:
        project = json.loads(row["data_json"])
    except ValueError:
        project = {}
    project["kode"] = code
    project["status"] = row["status"]
    return {"ok": True, "project": project, "status": row["status"],
            "created": row["created"], "updated": row["updated"],
            "transcript": [{"who": m["sender"], "text": m["text"],
                            "ts": m["ts"]} for m in msgs]}


def _ai_terkonfigurasi():
    cfg = ai_load_config()
    return any(cfg["providers"][p["id"]].get("enabled", True)
               and ai_provider_configured(cfg, p["id"])
               for p in AI_PROVIDERS)


def _ai_catat_panggilan(code):
    """True bila masih di bawah batas harian per proyek/sesi."""
    day = time.strftime("%Y-%m-%d")
    kunci = code if KODE_RE.match(code or "") else "tanpa-kode"
    with _DB_LOCK, db() as conn:
        row = conn.execute("SELECT count FROM ai_calls "
                           "WHERE code=? AND day=?", (kunci, day)).fetchone()
        count = row["count"] if row else 0
        if count >= AI_BATAS_PER_PROYEK_PER_HARI:
            return False
        conn.execute("INSERT INTO ai_calls(code, day, count) VALUES(?,?,1) "
                     "ON CONFLICT(code, day) DO UPDATE SET count=count+1",
                     (kunci, day))
    return True


def handle_api(method, path, headers, body):
    """Semua /api/*. Kembalikan (status, dict, cookie_header_atau_None)."""
    user = pengguna_dari_cookie(headers)
    is_admin = bool(user and user["role"] == "admin")

    # Mutasi wajib header CSRF + origin sama (cek yang sama dengan inti AI).
    if method == "POST":
        problem = _check_request(headers)
        if problem:
            return 403, {"ok": False, "message": problem}, None
        if body and len(body) > 262144:
            return 413, {"ok": False,
                         "message": "Permintaan terlalu besar."}, None

    if method == "GET" and path == "/api/health":
        return 200, {"ok": True, "server": True,
                     "ai_configured": _ai_terkonfigurasi()}, None

    # --- AI: chat boleh untuk klien; status/pengaturan khusus admin ---
    if path.startswith("/api/ai/"):
        if path == "/api/ai/chat" and method == "POST":
            data = _json_body(body) or {}
            if not _ai_catat_panggilan(str(data.get("code") or "")):
                return 429, {"ok": False, "message":
                             "Batas chat AI hari ini untuk proyek ini "
                             "tercapai; agent lanjut mode template."}, None
            kode, obj = ai_handle_api(method, path, headers, body)
            return kode, obj, None
        if not user:
            return 401, {"ok": False, "message":
                         "Login admin diperlukan untuk pengaturan AI."}, None
        if not is_admin:
            return 403, {"ok": False, "message":
                         "Pengaturan AI hanya untuk admin/CEO."}, None
        kode, obj = ai_handle_api(method, path, headers, body)
        return kode, obj, None

    # --- auth ---
    if method == "GET" and path == "/api/auth/me":
        if not user:
            return 401, {"ok": False, "message": "Belum login."}, None
        return 200, {"ok": True, "user": user}, None

    if method == "POST" and path in ("/api/auth/register",
                                     "/api/auth/login"):
        data = _json_body(body)
        if data is None:
            return 400, {"ok": False, "message": "JSON tidak valid."}, None
        username = str(data.get("username") or "").strip()[:60]
        password = str(data.get("password") or "")
        if len(username) < 3 or len(password) < 6:
            return 400, {"ok": False, "message":
                         "Username minimal 3 karakter dan kata sandi "
                         "minimal 6 karakter."}, None
        if path == "/api/auth/register":
            digest, salt, iterations = hash_password(password)
            with _DB_LOCK, db() as conn:
                jumlah = conn.execute(
                    "SELECT COUNT(*) AS n FROM users").fetchone()["n"]
                role = "admin" if jumlah == 0 else "user"
                try:
                    conn.execute(
                        "INSERT INTO users(username, pass_hash, salt, "
                        "iterations, role, created) VALUES(?,?,?,?,?,?)",
                        (username, digest, salt, iterations, role,
                         int(time.time())))
                except sqlite3.IntegrityError:
                    return 409, {"ok": False, "message":
                                 "Username sudah terdaftar."}, None
            token = buat_sesi(username)
            return 201, {"ok": True, "user": {"username": username,
                                              "role": role}}, token
        with db() as conn:
            row = conn.execute("SELECT * FROM users WHERE username = ?",
                               (username,)).fetchone()
        if not row:
            return 401, {"ok": False, "message":
                         "Username atau kata sandi salah."}, None
        digest, _, _ = hash_password(password, row["salt"],
                                     row["iterations"])
        if not hmac.compare_digest(digest, row["pass_hash"]):
            return 401, {"ok": False, "message":
                         "Username atau kata sandi salah."}, None
        token = buat_sesi(username)
        return 200, {"ok": True, "user": {"username": username,
                                          "role": row["role"]}}, token

    if method == "POST" and path == "/api/auth/logout":
        raw = ""
        for k, v in (headers or {}).items():
            if str(k).lower() == "cookie":
                raw = str(v)
        cookie = SimpleCookie()
        try:
            cookie.load(raw)
            morsel = cookie.get("ptp_session")
            if morsel:
                with _DB_LOCK, db() as conn:
                    conn.execute("DELETE FROM sessions WHERE token = ?",
                                 (morsel.value,))
        except Exception:
            pass
        return 200, {"ok": True}, ""

    # --- proyek klien (kode tracking = kunci membuka kembali) ---
    if method == "POST" and path == "/api/projects":
        data = _json_body(body)
        if data is None or not isinstance(data.get("project"), dict):
            return 400, {"ok": False, "message": "Data proyek tidak valid."}, None
        project = data["project"]
        code = str(project.get("kode") or "").strip().upper()
        if not KODE_RE.match(code):
            return 400, {"ok": False, "message": "Kode tracking tidak valid."}, None
        project["kode"] = code
        _simpan_proyek(code, project, data.get("transcript"))
        return 201, {"ok": True, "code": code}, None

    m = re.match(r"^/api/projects/(PP-[A-Z0-9]{6})$", path)
    if m and method == "GET":
        hasil = _ambil_proyek(m.group(1))
        if not hasil:
            return 404, {"ok": False, "message":
                         "Kode tracking tidak ditemukan di server ini."}, None
        return 200, hasil, None
    if m and method == "POST":
        data = _json_body(body)
        if data is None or not isinstance(data.get("project"), dict):
            return 400, {"ok": False, "message": "Data proyek tidak valid."}, None
        project = data["project"]
        project["kode"] = m.group(1)
        _simpan_proyek(m.group(1), project, data.get("transcript"))
        return 200, {"ok": True, "code": m.group(1)}, None

    # --- admin / CEO ---
    if path.startswith("/api/admin/"):
        if not user:
            return 401, {"ok": False, "message":
                         "Login admin diperlukan."}, None
        if not is_admin:
            return 403, {"ok": False, "message":
                         "Hanya admin/CEO yang boleh melihat daftar proyek."}, None
        if method == "GET" and path == "/api/admin/projects":
            with db() as conn:
                rows = conn.execute(
                    "SELECT code, data_json, status, created, updated "
                    "FROM projects ORDER BY updated DESC").fetchall()
            daftar = []
            for row in rows:
                try:
                    p = json.loads(row["data_json"])
                except ValueError:
                    p = {}
                daftar.append({
                    "code": row["code"], "status": row["status"],
                    "created": row["created"], "updated": row["updated"],
                    "nama": p.get("nama", ""), "usaha": p.get("usaha", ""),
                    "kebutuhan": p.get("kebutuhan", ""),
                    "tipe": p.get("tipe", ""), "kontak": p.get("kontak", "")})
            return 200, {"ok": True, "projects": daftar}, None
        m2 = re.match(r"^/api/admin/projects/(PP-[A-Z0-9]{6})$", path)
        if m2 and method == "GET":
            hasil = _ambil_proyek(m2.group(1))
            if not hasil:
                return 404, {"ok": False, "message": "Proyek tidak ditemukan."}, None
            return 200, hasil, None
        m3 = re.match(r"^/api/admin/projects/(PP-[A-Z0-9]{6})/status$", path)
        if m3 and method == "POST":
            data = _json_body(body) or {}
            status = str(data.get("status") or "")
            if status not in STATUS_PROYEK:
                return 400, {"ok": False, "message":
                             "Status tidak dikenal. Pilihan: "
                             + ", ".join(STATUS_PROYEK)}, None
            with _DB_LOCK, db() as conn:
                cur = conn.execute(
                    "UPDATE projects SET status=?, updated=? WHERE code=?",
                    (status, int(time.time()), m3.group(1)))
                if cur.rowcount == 0:
                    return 404, {"ok": False, "message":
                                 "Proyek tidak ditemukan."}, None
            return 200, {"ok": True, "code": m3.group(1),
                         "status": status}, None
        return 404, {"ok": False, "message": "Endpoint admin tidak ditemukan."}, None

    return 404, {"ok": False, "message": "Endpoint tidak ditemukan."}, None


def pilih_port(host=HOST, port_awal=PORT_AWAL, port_akhir=PORT_AKHIR):
    import socket as _socket
    for port in range(port_awal, port_akhir + 1):
        with _socket.socket(_socket.AF_INET, _socket.SOCK_STREAM) as soket:
            try:
                soket.bind((host, port))
            except OSError:
                continue
            return port
    return None


class Penangan(BaseHTTPRequestHandler):
    server_version = "PTPrayoga/1.0"

    def log_message(self, format, *args):
        pass  # terminal bersih; key tidak pernah masuk log

    def _kirim(self, kode, content_type, isi, kirim_isi=True,
               cookie_token=None):
        self.send_response(kode)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(isi)))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        if cookie_token is not None:
            if cookie_token == "":
                self.send_header(
                    "Set-Cookie",
                    "ptp_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0")
            else:
                self.send_header(
                    "Set-Cookie",
                    "ptp_session=%s; Path=/; HttpOnly; SameSite=Lax; "
                    "Max-Age=%d" % (cookie_token, SESI_UMUR_DETIK))
        self.end_headers()
        if kirim_isi:
            self.wfile.write(isi)

    def _kirim_json(self, kode, obj, cookie_token=None):
        self._kirim(kode, "application/json; charset=utf-8",
                    json.dumps(obj, ensure_ascii=False).encode("utf-8"),
                    True, cookie_token)

    def _api(self, method):
        length = int(self.headers.get("Content-Length") or 0)
        if length > 262144:
            self._kirim_json(413, {"ok": False, "message":
                                   "Permintaan terlalu besar."})
            return
        body = self.rfile.read(length) if length else b""
        headers = {k: v for k, v in self.headers.items()}
        kode, obj, cookie_token = handle_api(
            method, urlparse(self.path).path, headers, body)
        self._kirim_json(kode, obj, cookie_token)

    def _statis(self, kirim_isi=True):
        rute = unquote(urlparse(self.path).path)
        if rute in ("/", ""):
            rute = "/index.html"
        bagian = [b for b in rute.split("/") if b not in ("", ".")]
        # Tolak traversal, berkas tersembunyi, database, dan sumber Python.
        if (not bagian or ".." in bagian
                or any(b.startswith(".") for b in bagian)
                or bagian[-1].lower() in BERKAS_TERLARANG):
            return self._404(kirim_isi)
        nama = os.path.join(FOLDER, *bagian)
        if os.path.splitext(nama)[1].lower() not in IZIN_EKSTENSI:
            return self._404(kirim_isi)
        if os.path.commonpath([os.path.abspath(nama), FOLDER]) != FOLDER:
            return self._404(kirim_isi)
        try:
            with open(nama, "rb") as fh:
                isi = fh.read()
        except OSError:
            return self._404(kirim_isi)
        tipe = mimetypes.guess_type(nama)[0] or "application/octet-stream"
        if tipe.startswith("text/") or tipe in (
                "application/javascript", "application/json",
                "image/svg+xml"):
            tipe += "; charset=utf-8"
        self._kirim(200, tipe, isi, kirim_isi)

    def _404(self, kirim_isi=True):
        halaman = ("<!DOCTYPE html><html lang=\"id\"><head>"
                   "<meta charset=\"utf-8\"><title>404 — PT Prayoga</title>"
                   "</head><body><h1>404 — Halaman tidak ditemukan</h1>"
                   "<p><a href=\"/\">Kembali ke awal</a></p></body></html>"
                   ).encode("utf-8")
        self._kirim(404, "text/html; charset=utf-8", halaman, kirim_isi)

    def do_GET(self):
        if urlparse(self.path).path.startswith("/api/"):
            self._api("GET")
        else:
            self._statis(True)

    def do_HEAD(self):
        self._statis(False)

    def do_POST(self):
        if urlparse(self.path).path.startswith("/api/"):
            self._api("POST")
        else:
            self._kirim_json(404, {"ok": False,
                                   "message": "Endpoint tidak ditemukan."})


def buat_server(port, host=HOST):
    init_db()
    return ThreadingHTTPServer((host, port), Penangan)


def main(argv=None):
    parser = argparse.ArgumentParser(
        prog="jalankan.py",
        description="PT Prayoga — Portal Klien Chat AI. Tanpa argumen, "
                    "portal langsung terbuka di browser.")
    parser.add_argument("--port", type=int, default=None, metavar="N",
                        help="port server (bawaan: kosong pertama 8000-8020)")
    parser.add_argument("--no-browser", action="store_true",
                        help="jangan buka browser otomatis")
    args = parser.parse_args(argv)
    if args.port is not None:
        if not 1 <= args.port <= 65535:
            print("Port harus antara 1 dan 65535.", file=sys.stderr)
            return 2
        port = args.port
    else:
        port = pilih_port()
        if port is None:
            print("Semua port %d-%d sedang terpakai. Tutup aplikasi lain "
                  "atau jalankan dengan --port N." % (PORT_AWAL, PORT_AKHIR),
                  file=sys.stderr)
            return 1
    try:
        server = buat_server(port)
    except OSError as galat:
        print("Tidak bisa membuka server di port %d: %s\n"
              "Coba port lain, contoh: python jalankan.py --port 8123"
              % (port, galat), file=sys.stderr)
        return 1
    alamat = "http://%s:%d/" % (HOST, port)
    print("=" * 56)
    print("  PT Prayoga — Portal Klien Chat AI")
    print("  Nadia (PM) • Bima (Data Analyst) • Sinta (UI/UX)")
    print("  CEO: Adi Prayoga")
    print("=" * 56)
    print("Berjalan di: %s" % alamat)
    print("Proyek klien tersimpan di data.db di folder ini.")
    if _ai_terkonfigurasi():
        print("Otak AI: terhubung dari pengaturan PT Prayoga di komputer "
              "ini (key tidak ditampilkan).")
    else:
        print("Otak AI: belum ada API key, agent memakai mode template. "
              "Isi key lewat Kantor Virtual PT Prayoga (Pengaturan AI).")
    if args.no_browser:
        print("Buka alamat di atas di browser Anda.")
    else:
        print("Browser akan terbuka otomatis. Bila tidak, buka alamat di atas.")
        threading.Timer(0.6, webbrowser.open, args=(alamat,)).start()
    print("Tekan Ctrl+C di terminal ini untuk berhenti.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nDitutup. Sampai jumpa!")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
