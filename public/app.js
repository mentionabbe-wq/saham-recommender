// Frontend logika dashboard & pengaturan.
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function toast(msg, type = '') {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'toast show ' + type;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.className = 'toast'), 3200);
}

// ---- Tabs ----
$$('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    $$('.tab').forEach((t) => t.classList.remove('active'));
    $$('.panel').forEach((p) => p.classList.remove('active'));
    tab.classList.add('active');
    $('#tab-' + tab.dataset.tab).classList.add('active');
  });
});

// ---- Helpers ----
const idr = (n) => new Intl.NumberFormat('id-ID').format(Math.round(n));
const stars = (s) => '⭐'.repeat(Math.max(1, Math.min(5, Math.round(s))));

function timeAgo(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return d.toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

// ---- Render dashboard ----
function renderStatus(st) {
  const pills = [];
  pills.push(
    st.telegramConfigured
      ? `<span class="pill on">✓ Telegram siap</span>`
      : `<span class="pill off">✕ Telegram belum diisi</span>`
  );
  pills.push(
    st.schedule.enabled
      ? `<span class="pill on">🗓️ ${st.schedule.time} ${st.schedule.timezone.split('/')[1]}</span>`
      : `<span class="pill off">⏸️ Jadwal off</span>`
  );
  pills.push(`<span class="pill">📋 ${st.watchlistCount} saham</span>`);
  $('#statusPills').innerHTML = pills.join('');
}

function renderRecommendations(data) {
  const grid = $('#recoGrid');
  const empty = $('#emptyState');
  const recs = data?.recommendations || [];

  if (!data || !data.ranAt) {
    grid.innerHTML = '';
    empty.classList.remove('hidden');
    $('#metaRow').innerHTML = '';
    return;
  }
  empty.classList.add('hidden');

  $('#metaRow').innerHTML = `
    <div class="meta-chip"><b>${recs.length}</b><span>Rekomendasi</span></div>
    <div class="meta-chip"><b>${data.scanned}/${data.total || '-'}</b><span>Saham dipindai</span></div>
    <div class="meta-chip"><b>${data.sentTo ? '✅ Ya' : '—'}</b><span>Terkirim</span></div>
    <div class="meta-chip"><b>${timeAgo(data.ranAt)}</b><span>Scan terakhir</span></div>
  `;

  if (recs.length === 0) {
    grid.innerHTML = `<div class="empty"><span>😴</span><p>Tidak ada saham yang lolos kriteria pada scan terakhir.</p></div>`;
    return;
  }

  grid.innerHTML = recs
    .map((r, i) => {
      const up = r.change >= 0;
      const chg =
        r.change == null
          ? ''
          : `<span class="${up ? 'chg-up' : 'chg-down'}">${up ? '▲' : '▼'} ${
              up ? '+' : ''
            }${r.change.toFixed(2)}%</span>`;
      return `
      <div class="reco">
        <div class="reco-head">
          <div>
            <div class="reco-sym">${r.symbol}</div>
            <div class="reco-rank">Peringkat #${i + 1} · skor ${r.score}</div>
          </div>
          <div class="reco-stars">${stars(r.score)}</div>
        </div>
        <div class="reco-price">Rp ${idr(r.price)} &nbsp; ${chg}</div>
        <ul class="reco-reasons">
          ${r.reasons.map((x) => `<li>${x}</li>`).join('')}
        </ul>
        ${r.warning ? `<div class="reco-warn">⚠️ ${r.warning}</div>` : ''}
      </div>`;
    })
    .join('');
}

async function refreshStatus() {
  try {
    const st = await (await fetch('/api/status')).json();
    renderStatus(st);
    renderRecommendations(st.lastRun);
  } catch (e) {
    console.error(e);
  }
}

// ---- Scan actions ----
async function doScan(send) {
  const btns = [$('#btnScan'), $('#btnScanSend')];
  btns.forEach((b) => (b.disabled = true));
  $('#scanHint').textContent = send
    ? '⏳ Memindai & mengirim...'
    : '⏳ Memindai pasar...';
  try {
    const res = await fetch('/api/scan' + (send ? '?send=1' : ''), {
      method: 'POST',
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error);
    renderRecommendations(json.result);
    toast(
      send
        ? `Terkirim ke Telegram (${json.result.recommendations.length} saham)`
        : `Scan selesai: ${json.result.recommendations.length} rekomendasi`,
      'ok'
    );
    refreshStatus();
  } catch (e) {
    toast('Gagal: ' + e.message, 'err');
  } finally {
    btns.forEach((b) => (b.disabled = false));
    $('#scanHint').textContent = '';
  }
}
$('#btnScan').addEventListener('click', () => doScan(false));
$('#btnScanSend').addEventListener('click', () => doScan(true));

// ---- Settings ----
function fillForm(s) {
  const f = $('#settingsForm');
  f.botToken.value = s.telegram.botToken || '';
  f.chatId.value = s.telegram.chatId || '';
  f.scheduleEnabled.checked = !!s.schedule.enabled;
  f.scheduleTime.value = s.schedule.time || '08:00';
  f.timezone.value = s.schedule.timezone || 'Asia/Jakarta';
  f.weekdaysOnly.checked = !!s.schedule.weekdaysOnly;
  f.watchlist.value = (s.watchlist || []).join(', ');
  f.rsiOversold.value = s.thresholds.rsiOversold;
  f.rsiOverbought.value = s.thresholds.rsiOverbought;
  f.volumeSpike.value = s.thresholds.volumeSpike;
  f.minScore.value = s.thresholds.minScore;
  f.maxPicks.value = s.thresholds.maxPicks;
  updateWatchCount();
}

function parseWatchlist(text) {
  return [
    ...new Set(
      text
        .split(/[\s,;\n]+/)
        .map((x) => x.trim().toUpperCase())
        .filter(Boolean)
    ),
  ];
}

function updateWatchCount() {
  const n = parseWatchlist($('#settingsForm').watchlist.value).length;
  $('#watchCount').textContent = `${n} saham`;
}
$('#settingsForm').watchlist.addEventListener('input', updateWatchCount);

async function loadSettings() {
  const s = await (await fetch('/api/settings')).json();
  fillForm(s);
  return s;
}

$('#settingsForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  const payload = {
    telegram: {
      botToken: f.botToken.value.trim(),
      chatId: f.chatId.value.trim(),
    },
    schedule: {
      enabled: f.scheduleEnabled.checked,
      time: f.scheduleTime.value,
      weekdaysOnly: f.weekdaysOnly.checked,
      timezone: f.timezone.value,
    },
    watchlist: parseWatchlist(f.watchlist.value),
    thresholds: {
      rsiOversold: +f.rsiOversold.value,
      rsiOverbought: +f.rsiOverbought.value,
      volumeSpike: +f.volumeSpike.value,
      minScore: +f.minScore.value,
      maxPicks: +f.maxPicks.value,
    },
  };
  try {
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error);
    toast('Pengaturan tersimpan ✓', 'ok');
    refreshStatus();
  } catch (err) {
    toast('Gagal simpan: ' + err.message, 'err');
  }
});

$('#btnTest').addEventListener('click', async (e) => {
  e.target.disabled = true;
  try {
    // simpan dulu isi form supaya token terbaru dipakai
    const f = $('#settingsForm');
    await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        telegram: {
          botToken: f.botToken.value.trim(),
          chatId: f.chatId.value.trim(),
        },
      }),
    });
    const res = await fetch('/api/test-telegram', { method: 'POST' });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error);
    toast('Pesan tes terkirim ke Telegram ✓', 'ok');
  } catch (err) {
    toast('Gagal: ' + err.message, 'err');
  } finally {
    e.target.disabled = false;
  }
});

// ---- Init ----
loadSettings();
refreshStatus();
setInterval(refreshStatus, 30000);
