// Pengambilan data harga saham dari Yahoo Finance (gratis, tanpa API key).

const BASE = 'https://query1.finance.yahoo.com/v8/finance/chart';

/**
 * Ambil data harga historis harian untuk satu ticker IDX.
 * @param {string} symbol - kode saham tanpa .JK (mis. "BBCA")
 * @param {object} opts - { historyRange, minBars }
 */
export async function fetchStock(symbol, opts = {}) {
  const range = opts.historyRange || '6mo';
  const minBars = opts.minBars || 55;
  const ticker = `${symbol}.JK`;
  const url = `${BASE}/${ticker}?range=${range}&interval=1d`;

  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });

    if (!res.ok) {
      console.warn(`[${symbol}] HTTP ${res.status}`);
      return null;
    }

    const json = await res.json();
    const result = json?.chart?.result?.[0];
    if (!result) return null;

    const quote = result.indicators?.quote?.[0] || {};
    const rawCloses = quote.close || [];
    const rawVolumes = quote.volume || [];

    const closes = [];
    const volumes = [];
    for (let i = 0; i < rawCloses.length; i++) {
      if (rawCloses[i] != null && rawVolumes[i] != null) {
        closes.push(rawCloses[i]);
        volumes.push(rawVolumes[i]);
      }
    }

    if (closes.length < minBars) {
      console.warn(`[${symbol}] data terlalu sedikit (${closes.length})`);
      return null;
    }

    return { symbol, closes, volumes, currency: result.meta?.currency || 'IDR' };
  } catch (err) {
    console.warn(`[${symbol}] gagal ambil data: ${err.message}`);
    return null;
  }
}

/**
 * Ambil banyak ticker dengan jeda kecil agar tidak kena rate limit.
 * @param {function} onProgress - callback(done, total) opsional
 */
export async function fetchAll(symbols, opts = {}, onProgress) {
  const results = [];
  for (let i = 0; i < symbols.length; i++) {
    const data = await fetchStock(symbols[i], opts);
    if (data) results.push(data);
    if (onProgress) onProgress(i + 1, symbols.length);
    await new Promise((r) => setTimeout(r, 200));
  }
  return results;
}
