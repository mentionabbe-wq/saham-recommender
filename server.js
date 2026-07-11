// Web server + scheduler bawaan untuk aplikasi rekomendasi saham.
import express from 'express';
import cron from 'node-cron';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadSettings, saveSettings, loadLastRun } from './src/settings.js';
import { runScan } from './src/job.js';
import { sendTelegram } from './src/telegram.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '256kb' }));
app.use(express.static(join(__dirname, 'public')));

// ---- State scheduler ----
let cronTask = null;
let isScanning = false;
let nextRunInfo = null;

/** Bentuk ekspresi cron dari pengaturan jadwal. */
function toCron(schedule) {
  const [h, m] = (schedule.time || '08:00').split(':').map((x) => parseInt(x, 10));
  const dow = schedule.weekdaysOnly ? '1-5' : '*';
  return `${m || 0} ${h || 0} * * ${dow}`;
}

/** Pasang ulang jadwal berdasarkan pengaturan terbaru. */
function rescheduleJob() {
  if (cronTask) {
    cronTask.stop();
    cronTask = null;
  }
  nextRunInfo = null;

  const settings = loadSettings();
  if (!settings.schedule.enabled) {
    console.log('⏸️  Scheduler nonaktif.');
    return;
  }

  const expr = toCron(settings.schedule);
  const tz = settings.schedule.timezone || 'Asia/Jakarta';

  if (!cron.validate(expr)) {
    console.warn('Ekspresi cron tidak valid:', expr);
    return;
  }

  cronTask = cron.schedule(
    expr,
    async () => {
      console.log('⏰ Jadwal terpicu, menjalankan scan...');
      try {
        const s = loadSettings();
        const result = await runScan(s, { send: true });
        console.log(
          `✅ Terkirim: ${result.recommendations.length} rekomendasi ke ${
            result.sentTo?.length || 0
          } chat.`
        );
      } catch (err) {
        console.error('❌ Jadwal gagal:', err.message);
      }
    },
    { timezone: tz }
  );

  nextRunInfo = { expr, timezone: tz, time: settings.schedule.time };
  console.log(`🗓️  Terjadwal: ${expr} (${tz})`);
}

// ---- API ----

app.get('/api/settings', (req, res) => {
  res.json(loadSettings());
});

app.post('/api/settings', (req, res) => {
  try {
    const saved = saveSettings(req.body || {});
    rescheduleJob();
    res.json({ ok: true, settings: saved });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.get('/api/status', (req, res) => {
  const settings = loadSettings();
  res.json({
    scanning: isScanning,
    schedule: {
      enabled: settings.schedule.enabled,
      time: settings.schedule.time,
      weekdaysOnly: settings.schedule.weekdaysOnly,
      timezone: settings.schedule.timezone,
      cron: nextRunInfo?.expr || null,
    },
    telegramConfigured: Boolean(
      settings.telegram.botToken && settings.telegram.chatId
    ),
    watchlistCount: settings.watchlist.length,
    lastRun: loadLastRun(),
  });
});

app.get('/api/recommendations', (req, res) => {
  res.json(loadLastRun() || { recommendations: [], ranAt: null });
});

// Scan sekarang; ?send=1 untuk sekaligus kirim ke Telegram
app.post('/api/scan', async (req, res) => {
  if (isScanning) {
    return res.status(409).json({ ok: false, error: 'Scan sedang berjalan' });
  }
  isScanning = true;
  try {
    const settings = loadSettings();
    const send = req.query.send === '1';
    const result = await runScan(settings, { send });
    res.json({ ok: true, result });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  } finally {
    isScanning = false;
  }
});

// Kirim pesan tes ke Telegram
app.post('/api/test-telegram', async (req, res) => {
  try {
    const { telegram } = loadSettings();
    const to = await sendTelegram(
      '✅ <b>Tes berhasil!</b>\nBot rekomendasi saham sudah terhubung. 🎉',
      telegram.botToken,
      telegram.chatId
    );
    res.json({ ok: true, sentTo: to });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

// Fallback ke index.html
app.get('*', (req, res) => {
  res.sendFile(join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 Server jalan di http://localhost:${PORT}`);
  rescheduleJob();
});
