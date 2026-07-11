// Pengaturan default aplikasi. Dipakai saat pertama kali jalan
// (belum ada file settings tersimpan).

export const DEFAULT_WATCHLIST = [
  'BBCA', 'BBRI', 'BMRI', 'BBNI', 'TLKM', 'ASII', 'UNVR', 'ICBP', 'INDF',
  'GGRM', 'HMSP', 'KLBF', 'ANTM', 'ADRO', 'PTBA', 'ITMG', 'PGAS', 'SMGR',
  'INTP', 'CPIN', 'JPFA', 'AKRA', 'UNTR', 'MDKA', 'INKP', 'TKIM', 'EXCL',
  'ISAT', 'BRPT', 'TPIA', 'ARTO', 'BUKA', 'GOTO', 'EMTK', 'ACES', 'MAPI',
  'ERAA', 'BFIN', 'TOWR', 'MIKA', 'AMRT', 'INCO', 'MEDC', 'ELSA', 'WIKA',
];

export const DEFAULT_SETTINGS = {
  telegram: {
    botToken: '',
    chatId: '', // boleh beberapa, pisah koma
  },
  schedule: {
    enabled: true,
    time: '08:00', // jam kirim (format 24 jam)
    weekdaysOnly: true, // hanya hari bursa (Senin-Jumat)
    timezone: 'Asia/Jakarta',
  },
  watchlist: DEFAULT_WATCHLIST,
  params: {
    smaShort: 20,
    smaLong: 50,
    rsiPeriod: 14,
    volumeAvgPeriod: 20,
    historyRange: '6mo',
  },
  thresholds: {
    rsiOversold: 35,
    rsiOverbought: 70,
    volumeSpike: 1.5,
    minScore: 2,
    maxPicks: 8,
  },
};
