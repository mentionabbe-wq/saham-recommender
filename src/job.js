// Orkestrasi: ambil data -> analisis -> (opsional) kirim ke Telegram.
import { fetchAll } from './data.js';
import { buildRecommendations } from './analyze.js';
import { formatMessage } from './format.js';
import { sendTelegram } from './telegram.js';
import { saveLastRun } from './settings.js';

/**
 * Jalankan satu siklus scan.
 * @param {object} settings
 * @param {object} opts - { send: boolean }
 * @returns {Promise<{recommendations, scanned, message, sentTo, ranAt}>}
 */
export async function runScan(settings, opts = {}) {
  const { watchlist, params, thresholds, telegram, schedule } = settings;
  const minBars = params.smaLong + 5;

  const stocks = await fetchAll(watchlist, {
    historyRange: params.historyRange,
    minBars,
  });

  const recommendations = buildRecommendations(stocks, params, thresholds);
  const message = formatMessage(
    recommendations,
    stocks.length,
    schedule.timezone
  );

  let sentTo = null;
  if (opts.send) {
    sentTo = await sendTelegram(message, telegram.botToken, telegram.chatId);
  }

  const result = {
    ranAt: new Date().toISOString(),
    scanned: stocks.length,
    total: watchlist.length,
    recommendations,
    message,
    sentTo,
  };

  saveLastRun(result);
  return result;
}
