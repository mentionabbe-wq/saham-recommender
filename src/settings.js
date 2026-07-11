// Penyimpanan pengaturan ke file JSON (persisten lewat volume CasaOS).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DEFAULT_SETTINGS } from './defaults.js';

const DATA_DIR = process.env.DATA_DIR || './data';
const SETTINGS_FILE = join(DATA_DIR, 'settings.json');

function ensureDir(file) {
  const dir = dirname(file);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

// Gabung dalam (deep merge) supaya field baru dari default tetap terisi
function deepMerge(base, override) {
  const out = Array.isArray(base) ? [...base] : { ...base };
  for (const key of Object.keys(override || {})) {
    const val = override[key];
    if (
      val &&
      typeof val === 'object' &&
      !Array.isArray(val) &&
      typeof base[key] === 'object' &&
      !Array.isArray(base[key])
    ) {
      out[key] = deepMerge(base[key], val);
    } else {
      out[key] = val;
    }
  }
  return out;
}

export function loadSettings() {
  try {
    if (existsSync(SETTINGS_FILE)) {
      const raw = JSON.parse(readFileSync(SETTINGS_FILE, 'utf-8'));
      return deepMerge(DEFAULT_SETTINGS, raw);
    }
  } catch (err) {
    console.warn('Gagal baca settings, pakai default:', err.message);
  }
  return structuredClone(DEFAULT_SETTINGS);
}

export function saveSettings(next) {
  ensureDir(SETTINGS_FILE);
  // Gabung ke pengaturan yang sudah ada (bukan cuma default), supaya
  // penyimpanan sebagian (mis. token saja) tidak menghapus watchlist/jadwal.
  const current = loadSettings();
  const merged = deepMerge(current, next);
  writeFileSync(SETTINGS_FILE, JSON.stringify(merged, null, 2), 'utf-8');
  return merged;
}

// Simpan hasil scan terakhir untuk ditampilkan di dashboard
const LASTRUN_FILE = join(DATA_DIR, 'last-run.json');

export function saveLastRun(data) {
  ensureDir(LASTRUN_FILE);
  writeFileSync(LASTRUN_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

export function loadLastRun() {
  try {
    if (existsSync(LASTRUN_FILE)) {
      return JSON.parse(readFileSync(LASTRUN_FILE, 'utf-8'));
    }
  } catch {
    /* abaikan */
  }
  return null;
}
