// Pengiriman pesan ke Telegram via Bot API.

/**
 * Kirim pesan ke satu atau beberapa chat.
 * @param {string} text - isi pesan (HTML)
 * @param {string} botToken
 * @param {string} chatIdRaw - boleh beberapa id dipisah koma
 */
export async function sendTelegram(text, botToken, chatIdRaw) {
  if (!botToken) throw new Error('Bot token Telegram belum diisi');
  const chatIds = (chatIdRaw || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (chatIds.length === 0) throw new Error('Chat ID Telegram belum diisi');

  const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
  const sent = [];

  for (const chatId of chatIds) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      throw new Error(`Telegram gagal (${res.status}): ${detail}`);
    }
    sent.push(chatId);
  }
  return sent;
}
