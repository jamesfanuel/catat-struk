export const DEMO_USER = {
  username: 'demo_guest',
  email: 'demo@catatstruk.id',
  isDemo: true,
};

export const DEMO_TRANSACTIONS = [
  {
    id: 'demo-tx-1',
    date: '2026-12-02',
    merchant: 'Grand Lucky Superstore',
    category: 'Daily Needs',
    paymentMethod: 'Debit',
    notes: 'Belanja harian Desember',
    items: [
      { name: 'Kopi Bubuk Arabica 250g', qty: 1, price: 95000 },
      { name: 'Yogurt Greek Plain', qty: 2, price: 76000 },
      { name: 'Roti Gandum Whole Wheat', qty: 1, price: 32000 },
    ],
    total: 203000,
    status: 'expense',
    synced: true,
  },
  {
    id: 'demo-tx-2',
    date: '2026-12-01',
    merchant: 'Kopi Kenangan',
    category: 'Food n Beverages',
    paymentMethod: 'QRIS',
    notes: 'Ngopi pagi sebelum meeting',
    items: [
      { name: 'Kopi Susu Gula Aren', qty: 2, price: 44000 },
      { name: 'Banana Bread Slice', qty: 1, price: 22000 },
    ],
    total: 66000,
    status: 'expense',
    synced: true,
  },
  {
    id: 'demo-tx-3',
    date: '2026-12-02',
    merchant: 'Blue Bird Taxi',
    category: 'Utility',
    paymentMethod: 'QRIS',
    notes: 'Transportasi kunjungan klien',
    items: [{ name: 'Taksi Bandara - Kantor', qty: 1, price: 125000 }],
    total: 125000,
    status: 'expense',
    reimburse: true,
    reimburseStatus: 'pending',
    synced: true,
  },
  {
    id: 'demo-tx-4',
    date: '2026-12-02',
    merchant: 'Sate Khas Senayan',
    category: 'Food n Beverages',
    paymentMethod: 'QRIS',
    notes: 'Patungan makan siang bareng @dera',
    items: [{ name: 'Porsi Patungan Sate Ayam', qty: 1, price: 72500, owner: 'dera' }],
    total: 72500,
    status: 'outstanding',
    sharedBy: 'dera',
    synced: true,
  },
  {
    id: 'demo-tx-5',
    date: '2026-11-24',
    merchant: 'Uniqlo Gandaria City',
    category: 'Self Reward',
    paymentMethod: 'Credit Card',
    notes: 'Kaos kerja',
    items: [{ name: 'AIRism Cotton Oversized T-Shirt', qty: 2, price: 398000 }],
    total: 398000,
    status: 'expense',
    synced: true,
  },
  {
    id: 'demo-tx-6',
    date: '2026-10-18',
    merchant: 'Sushi Tei',
    category: 'Food n Beverages',
    paymentMethod: 'Credit Card',
    notes: 'Dinner tim proyek',
    items: [{ name: 'Salmon Mentai Roll', qty: 2, price: 156000 }],
    total: 248000,
    status: 'expense',
    synced: true,
  },
  {
    id: 'demo-tx-7',
    date: '2026-09-10',
    merchant: 'Kopi Kenangan',
    category: 'Food n Beverages',
    paymentMethod: 'QRIS',
    notes: 'Ngopi sore',
    items: [{ name: 'Caramel Macchiato', qty: 1, price: 34000 }],
    total: 66000,
    status: 'expense',
    synced: true,
  },
  {
    id: 'demo-tx-8',
    date: '2026-08-25',
    merchant: 'Apple Authorised Store',
    category: 'Self Reward',
    paymentMethod: 'Credit Card',
    notes: 'Monitor kerja (over budget)',
    items: [{ name: 'USB-C Monitor 27"', qty: 1, price: 3250000 }],
    total: 3250000,
    status: 'expense',
    synced: true,
  },
  {
    id: 'demo-tx-9',
    date: '2026-07-15',
    merchant: 'Apotek Guardian',
    category: 'Emergency',
    paymentMethod: 'QRIS',
    notes: 'Vitamin & P3K',
    items: [{ name: 'Vitamin C 1000mg', qty: 2, price: 96000 }],
    total: 121000,
    status: 'expense',
    synced: true,
  },
];

export const DEMO_ITINERARIES = [
  {
    id: 'demo-itin-bali',
    title: 'Trip Bali 2027 (Offsite)',
    limit: 6500000,
    groupName: 'Kantor',
    currency: 'IDR',
    items: [
      { id: 'db-1', day: 1, time: '07:30', activity: 'Tiket Pesawat CGK – DPS', cost: 1850000, payMode: 'personal', currency: 'IDR', confirmed: 'match', actualCost: 1850000 },
      { id: 'db-2', day: 1, time: '14:00', activity: 'Villa Seminyak (Split Bill)', cost: 0, payMode: 'split', currency: 'IDR' },
    ],
  },
  {
    id: 'demo-itin-japan',
    title: 'Trip Jepang 2027 (Sakura)',
    limit: 280000,
    groupName: 'Date',
    currency: 'JPY',
    items: [
      { id: 'dj-1', day: 1, time: '08:00', activity: 'Tiket Pesawat CGK – HND', cost: 115000, payMode: 'personal', currency: 'JPY' },
      { id: 'dj-2', day: 1, time: '18:30', activity: 'Shibuya Sky & Dinner', cost: 16500, payMode: 'split', currency: 'JPY' },
    ],
  },
];

export function isDemoSession() {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname || '';
  if (path === '/demo' || path.startsWith('/demo/')) return true;
  try {
    return new URLSearchParams(window.location.search).get('demo') === '1';
  } catch {
    return false;
  }
}

export function startVisitorImpressionTracker({ isDemo = false, path = '', visitorLabel = '' } = {}) {
  if (typeof window === 'undefined') return () => {};
  try {
    if (window.__catatstrukVisitorTimer) return () => {};
    let sid = sessionStorage.getItem('catatstruk_visitor_sid');
    if (!sid) {
      sid = `vis_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem('catatstruk_visitor_sid', sid);
    }
    const startMs = Date.now();
    const visitPath = path || window.location.pathname || '/';
    const referrer = document.referrer || 'Direct';
    const utmSource = new URLSearchParams(window.location.search).get('utm_source') || '';
    const label = visitorLabel || (isDemo ? 'Demo Guest' : 'Public Visitor');

    const sendPayload = (useBeacon = false) => {
      const durationSec = Math.max(0, Math.round((Date.now() - startMs) / 1000));
      const payload = JSON.stringify({
        sessionId: sid,
        visitorLabel: label,
        isDemo: Boolean(isDemo),
        path: visitPath,
        referrer,
        utmSource,
        durationSec,
      });
      if (useBeacon && navigator.sendBeacon) {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon('/api/visitor-log', blob);
        return;
      }
      fetch('/api/visitor-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    };

    sendPayload(false);
    window.__catatstrukVisitorTimer = setInterval(() => sendPayload(false), 15000);
    const onHide = () => {
      if (document.visibilityState === 'hidden') sendPayload(true);
    };
    const onUnload = () => sendPayload(true);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onUnload);

    return () => {
      clearInterval(window.__catatstrukVisitorTimer);
      window.__catatstrukVisitorTimer = null;
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onUnload);
    };
  } catch {
    return () => {};
  }
}
