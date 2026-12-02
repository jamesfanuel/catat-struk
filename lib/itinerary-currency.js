export const ITINERARY_CURRENCIES = [
  { code: 'IDR', symbol: 'Rp', locale: 'id-ID', label: 'IDR (Rp) — Indonesia' },
  { code: 'JPY', symbol: '¥', locale: 'ja-JP', label: 'JPY (¥) — Jepang' },
  { code: 'USD', symbol: '$', locale: 'en-US', label: 'USD ($) — Amerika' },
  { code: 'SGD', symbol: 'S$', locale: 'en-SG', label: 'SGD (S$) — Singapura' },
  { code: 'MYR', symbol: 'RM ', locale: 'ms-MY', label: 'MYR (RM) — Malaysia' },
  { code: 'THB', symbol: '฿', locale: 'th-TH', label: 'THB (฿) — Thailand' },
  { code: 'KRW', symbol: '₩', locale: 'ko-KR', label: 'KRW (₩) — Korea Selatan' },
  { code: 'EUR', symbol: '€', locale: 'de-DE', label: 'EUR (€) — Eropa' },
  { code: 'AUD', symbol: 'A$', locale: 'en-AU', label: 'AUD (A$) — Australia' },
];

export function getCurrencyMeta(code = 'IDR') {
  const clean = String(code || 'IDR').toUpperCase();
  return ITINERARY_CURRENCIES.find((c) => c.code === clean) || ITINERARY_CURRENCIES[0];
}

export function resolvePlanCurrency(plan) {
  if (plan?.currency) return String(plan.currency).toUpperCase();
  const itemWithCur = Array.isArray(plan?.items) ? plan.items.find((it) => it?.currency) : null;
  if (itemWithCur?.currency) return String(itemWithCur.currency).toUpperCase();
  const title = String(plan?.title || '');
  if (/jepang|japan|tokyo|kyoto|osaka/i.test(title)) return 'JPY';
  if (/korea|seoul|busan/i.test(title)) return 'KRW';
  if (/singap/i.test(title)) return 'SGD';
  if (/thailand|bangkok|phuket/i.test(title)) return 'THB';
  if (/malaysia|kuala lumpur/i.test(title)) return 'MYR';
  return 'IDR';
}

export function formatItineraryMoney(amount, currencyCode = 'IDR') {
  const meta = getCurrencyMeta(currencyCode);
  const val = Math.max(0, Math.round(Number(amount) || 0));
  const sep = meta.code === 'IDR' ? ' ' : '';
  return `${meta.symbol}${sep}${val.toLocaleString(meta.locale)}`;
}

export function computeConfirmedAgendaActual(items) {
  return (Array.isArray(items) ? items : []).reduce((sum, it) => {
    if (it?.confirmed === 'match') return sum + Math.max(0, Number(it.cost) || 0);
    if (it?.confirmed === 'edited') return sum + Math.max(0, Number(it.actualCost) || 0);
    return sum;
  }, 0);
}
