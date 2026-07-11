// Perhitungan indikator teknikal murni (tanpa dependency).

/** Simple Moving Average dari N data terakhir. */
export function sma(values, period) {
  if (values.length < period) return null;
  const slice = values.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / period;
}

/**
 * Relative Strength Index (RSI) metode Wilder.
 * @returns {number|null} nilai 0-100
 */
export function rsi(closes, period = 14) {
  if (closes.length < period + 1) return null;

  let gain = 0;
  let loss = 0;

  // Rata-rata awal dari `period` perubahan pertama
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gain += diff;
    else loss -= diff;
  }
  let avgGain = gain / period;
  let avgLoss = loss / period;

  // Smoothing Wilder untuk sisa data
  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const g = diff > 0 ? diff : 0;
    const l = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + g) / period;
    avgLoss = (avgLoss * (period - 1) + l) / period;
  }

  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

/** Deteksi golden cross: SMA pendek baru saja memotong ke atas SMA panjang. */
export function goldenCross(closes, shortP, longP) {
  const smaShortNow = sma(closes, shortP);
  const smaLongNow = sma(closes, longP);
  const prev = closes.slice(0, -1);
  const smaShortPrev = sma(prev, shortP);
  const smaLongPrev = sma(prev, longP);

  if (
    smaShortNow == null ||
    smaLongNow == null ||
    smaShortPrev == null ||
    smaLongPrev == null
  ) {
    return false;
  }
  // kemarin pendek <= panjang, hari ini pendek > panjang
  return smaShortPrev <= smaLongPrev && smaShortNow > smaLongNow;
}

/** Rasio volume hari terakhir terhadap rata-rata `period` hari. */
export function volumeRatio(volumes, period) {
  if (volumes.length < period + 1) return null;
  const today = volumes[volumes.length - 1];
  const avg =
    volumes.slice(-period - 1, -1).reduce((a, b) => a + b, 0) / period;
  if (avg === 0) return null;
  return today / avg;
}

/** Persentase perubahan harga hari terakhir. */
export function dailyChange(closes) {
  const n = closes.length;
  if (n < 2) return null;
  return ((closes[n - 1] - closes[n - 2]) / closes[n - 2]) * 100;
}
