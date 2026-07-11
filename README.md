# 📈 Saham Recommender — untuk CasaOS

Aplikasi **self-hosted** yang memindai saham IDX tiap pagi dengan **analisis teknikal** (Moving Average, RSI, volume) dan mengirim rekomendasi ke **Telegram**. Semua diatur lewat **tampilan web yang menarik** — token Telegram, watchlist, jam kirim, dan parameter sinyal. Scheduler sudah **built-in** (tidak butuh GitHub Actions / server lain).

> ⚠️ **Disclaimer:** Alat bantu edukasi, **bukan ajakan jual/beli**. Selalu riset sendiri (DYOR) dan kelola risiko.

![tabs](https://img.shields.io/badge/UI-Dashboard%20%2B%20Pengaturan-4f8cff) ![docker](https://img.shields.io/badge/Deploy-CasaOS%20%2F%20Docker-2ecc8f)

---

## ✨ Fitur

- 🖥️ **Dashboard web** — lihat rekomendasi terbaru dengan skor bintang, harga, %perubahan, dan alasan tiap saham.
- ⚙️ **Pengaturan lewat UI** — atur bot Telegram, Chat ID, watchlist, jam kirim, zona waktu, dan ambang sinyal. Tombol **"Kirim Pesan Tes"**.
- 🗓️ **Scheduler bawaan** — kirim otomatis tiap pagi (default 08:00 WIB, hari bursa).
- 🔍 **Scan manual** — tombol "Scan Sekarang" & "Scan & Kirim" kapan saja.
- 💾 **Persisten** — pengaturan tersimpan di volume Docker, aman saat container restart.

---

## 🚀 Install di CasaOS

Ada 2 cara. **Cara A** paling mudah (tanpa terminal).

### Cara A — Import lewat CasaOS UI (pakai image dari GHCR)

Image otomatis dibangun GitHub Actions dan dipublikasikan ke GHCR.

**Sekali saja:** pastikan package-nya publik agar CasaOS bisa menariknya —
buka <https://github.com/users/mentionabbe-wq/packages/container/saham-recommender/settings>
→ **Danger Zone → Change visibility → Public**.

Lalu di CasaOS:
1. **App Store → tombol ⊕ (Custom Install)**.
2. Klik **Import** (ikon dokumen) → tempel isi [`docker-compose.yml`](docker-compose.yml).
3. **Install**. Ikon aplikasi akan muncul di dashboard CasaOS.

Buka **`http://IP-CASAOS:3300`**.

### Cara B — Terminal (build langsung, tanpa registry)

Kalau tidak mau urus GHCR, build langsung di server:

```bash
git clone https://github.com/mentionabbe-wq/saham-recommender.git
cd saham-recommender
docker compose -f docker-compose.build.yml up -d --build
```

Selesai. Buka **`http://IP-CASAOS:3300`**. Container tetap muncul & bisa
di-Start/Stop dari dashboard CasaOS.

---

## 🔧 Konfigurasi (lewat tampilan web)

Buka aplikasi → tab **⚙️ Pengaturan**:

### 1. Telegram
1. Chat **[@BotFather](https://t.me/BotFather)** → `/newbot` → salin **token**.
2. Chat bot Anda sekali, lalu buka `https://api.telegram.org/bot<TOKEN>/getUpdates` → cari `"chat":{"id":...}` = **Chat ID**.
3. Tempel token & Chat ID, klik **📩 Kirim Pesan Tes** untuk memastikan berhasil.

### 2. Jadwal
Aktifkan pengiriman otomatis, atur jam & zona waktu. Centang "hanya hari bursa" agar tidak kirim di akhir pekan.

### 3. Watchlist & Parameter
Ubah daftar saham (default 45 saham LQ45) dan ambang sinyal (RSI oversold/overbought, lonjakan volume, dll).

Klik **💾 Simpan Pengaturan** — scheduler otomatis menyesuaikan tanpa perlu restart.

---

## 📊 Cara kerja sinyal

Tiap saham diberi skor dari kombinasi:

| Sinyal | Skor |
|---|---|
| Harga di atas MA20 & MA50 (tren naik) | +1 |
| Golden cross (MA20 potong ke atas MA50) | +2 |
| RSI oversold (< 35, potensi rebound) | +2 |
| RSI sehat (45–60) | +1 |
| Lonjakan volume (> 1.5x rata-rata) | +1 |
| RSI overbought (> 70) | −1 ⚠️ |

Saham dengan skor ≥ minimum diurutkan, dan sejumlah teratas dikirim.

Data harga diambil dari **Yahoo Finance** (gratis, tanpa API key).

---

## 🛠️ Teknis

- **Backend:** Node.js 20 (ESM), Express, node-cron.
- **Frontend:** HTML/CSS/JS vanilla (tanpa build step).
- **Port:** container `3000` → host `3300` (ubah di `docker-compose.yml`).
- **Data:** volume `saham_data` → `/app/data` (`settings.json`, `last-run.json`).

### Endpoint API
| Method | Path | Fungsi |
|---|---|---|
| GET | `/api/status` | status scheduler, telegram, hasil terakhir |
| GET/POST | `/api/settings` | baca/simpan pengaturan |
| POST | `/api/scan?send=1` | scan sekarang (opsional kirim) |
| POST | `/api/test-telegram` | kirim pesan tes |
