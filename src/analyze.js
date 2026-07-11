// Logika penilaian (scoring) & pembentukan sinyal rekomendasi.
import { sma, rsi, goldenCross, volumeRatio, dailyChange } from './indicators.js';

/**
 * Analisis satu saham -> objek sinyal dengan skor & alasan.
 */
export function analyzeStock({ symbol, closes, volumes }, params, thresholds) {
  const price = closes[closes.length - 1];
  const smaShort = sma(closes, params.smaShort);
  const smaLong = sma(closes, params.smaLong);
  const rsiVal = rsi(closes, params.rsiPeriod);
  const volRatio = volumeRatio(volumes, params.volumeAvgPeriod);
  const change = dailyChange(closes);
  const cross = goldenCross(closes, params.smaShort, params.smaLong);

  let score = 0;
  const reasons = [];

  if (smaShort && smaLong && price > smaShort && price > smaLong) {
    score += 1;
    reasons.push('Harga di atas MA20 & MA50 (tren naik)');
  }

  if (cross) {
    score += 2;
    reasons.push('Golden cross (MA20 potong ke atas MA50)');
  } else if (smaShort && smaLong && smaShort > smaLong) {
    score += 1;
    reasons.push('MA20 di atas MA50 (momentum positif)');
  }

  if (rsiVal != null && rsiVal < thresholds.rsiOversold) {
    score += 2;
    reasons.push(`RSI ${rsiVal.toFixed(0)} (oversold, potensi rebound)`);
  } else if (rsiVal != null && rsiVal >= 45 && rsiVal <= 60) {
    score += 1;
    reasons.push(`RSI ${rsiVal.toFixed(0)} (sehat)`);
  }

  if (volRatio != null && volRatio >= thresholds.volumeSpike) {
    score += 1;
    reasons.push(`Volume ${volRatio.toFixed(1)}x rata-rata (minat naik)`);
  }

  let warning = null;
  if (rsiVal != null && rsiVal > thresholds.rsiOverbought) {
    score -= 1;
    warning = `RSI ${rsiVal.toFixed(0)} (overbought, hati-hati)`;
  }

  return {
    symbol,
    price,
    change,
    rsi: rsiVal,
    volRatio,
    smaShort,
    smaLong,
    score,
    reasons,
    warning,
  };
}

/**
 * Analisis seluruh watchlist -> daftar rekomendasi terurut.
 */
export function buildRecommendations(stocks, params, thresholds) {
  return stocks
    .map((s) => analyzeStock(s, params, thresholds))
    .filter((s) => s.score >= thresholds.minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, thresholds.maxPicks);
}
