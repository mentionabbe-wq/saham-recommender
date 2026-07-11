// Membentuk pesan Telegram (format HTML).

function idr(n) {
  return new Intl.NumberFormat('id-ID').format(Math.round(n));
}

function tanggalHariIni(timezone) {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: timezone || 'Asia/Jakarta',
  }).format(new Date());
}

function stars(score) {
  const n = Math.max(1, Math.min(5, Math.round(score)));
  return '⭐'.repeat(n);
}

export function formatMessage(recs, scanned, timezone) {
  const header = `📊 <b>Rekomendasi Saham Hari Ini</b>\n🗓️ ${tanggalHariIni(
    timezone
  )}\n🔍 ${scanned} saham dipindai\n`;

  if (recs.length === 0) {
    return (
      header +
      `\nℹ️ Tidak ada saham yang memenuhi kriteria teknikal hari ini. Pasar mungkin sedang lesu — lebih baik tunggu sinyal yang jelas.\n\n${disclaimer()}`
    );
  }

  const body = recs
    .map((r, i) => {
      const arah = r.change == null ? '' : r.change >= 0 ? '🟢' : '🔴';
      const chg =
        r.change == null
          ? ''
          : ` (${r.change >= 0 ? '+' : ''}${r.change.toFixed(2)}%)`;
      const lines = [
        `<b>${i + 1}. ${r.symbol}</b> ${stars(r.score)}`,
        `💰 Rp ${idr(r.price)} ${arah}${chg}`,
        ...r.reasons.map((x) => `   • ${x}`),
      ];
      if (r.warning) lines.push(`   ⚠️ ${r.warning}`);
      return lines.join('\n');
    })
    .join('\n\n');

  return `${header}\n${body}\n\n${disclaimer()}`;
}

function disclaimer() {
  return (
    '<i>⚠️ Bukan ajakan jual/beli. Rekomendasi dihasilkan otomatis dari ' +
    'analisis teknikal (MA, RSI, volume). Selalu lakukan riset sendiri (DYOR) ' +
    'dan kelola risiko.</i>'
  );
}
