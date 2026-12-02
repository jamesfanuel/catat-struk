import fs from 'node:fs';
import path from 'node:path';
import {
  getSupabaseRestBase,
  buildSupabaseHeaders,
  getWibTimestamp,
} from './auth-service.js';

const LOCAL_PATH = path.join(process.cwd(), 'db', 'visitor_logs.json');

function readLocalVisitorLogs() {
  if (!fs.existsSync(LOCAL_PATH)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(LOCAL_PATH, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalVisitorLogs(rows) {
  fs.mkdirSync(path.dirname(LOCAL_PATH), { recursive: true });
  fs.writeFileSync(LOCAL_PATH, JSON.stringify(rows.slice(0, 1500), null, 2));
}

function maskIp(rawIp) {
  const ip = String(rawIp || '').trim();
  if (!ip) return '-';
  if (ip.includes('.')) {
    const parts = ip.split('.');
    if (parts.length === 4) return `${parts[0]}.${parts[1]}.*.*`;
  }
  if (ip.includes(':')) {
    return `${ip.split(':').slice(0, 3).join(':')}::*`;
  }
  return ip.slice(0, 24);
}

function detectDevice(ua) {
  const s = String(ua || '');
  if (/CatatStrukApp/i.test(s)) return 'Android APK';
  if (/iPhone|iPad|iPod/i.test(s)) return 'iOS Mobile';
  if (/Android/i.test(s)) return 'Android Web';
  if (/Mobile/i.test(s)) return 'Mobile Web';
  return 'Desktop Web';
}

export function extractVisitorMeta(request) {
  if (!request?.headers) {
    return { ipMasked: '-', geoOrigin: 'Unknown', userAgent: '', deviceType: 'Unknown', headerReferer: '' };
  }
  const forwarded = request.headers.get('x-forwarded-for') || '';
  const realIp = request.headers.get('x-real-ip') || '';
  const rawIp = (forwarded.split(',')[0] || realIp || '').trim();
  const city = decodeURIComponent(request.headers.get('x-vercel-ip-city') || '').trim();
  const country = (request.headers.get('x-vercel-ip-country') || request.headers.get('cf-ipcountry') || '').trim();
  const geoOrigin = [city, country].filter(Boolean).join(', ') || 'Local / Direct';
  const userAgent = (request.headers.get('user-agent') || '').trim().slice(0, 255);
  const headerReferer = (request.headers.get('referer') || '').trim().slice(0, 255);
  return {
    ipMasked: maskIp(rawIp),
    geoOrigin: geoOrigin.slice(0, 96),
    userAgent,
    deviceType: detectDevice(userAgent),
    headerReferer,
  };
}

export async function recordVisitorImpression({
  sessionId,
  visitorLabel = 'Public Visitor',
  isDemo = false,
  path: visitPath = '/',
  referrer = '',
  utmSource = '',
  durationSec = 0,
  request = null,
}) {
  const cleanSession = String(sessionId || '').trim().slice(0, 80);
  if (!cleanSession) return null;

  const meta = extractVisitorMeta(request);
  const now = getWibTimestamp();
  const cleanDuration = Math.max(0, Math.min(86400, Math.round(Number(durationSec) || 0)));
  const cleanReferrer = String(referrer || meta.headerReferer || 'Direct').trim().slice(0, 255) || 'Direct';
  const cleanUtm = String(utmSource || '').trim().slice(0, 64);
  const cleanPath = String(visitPath || '/').trim().slice(0, 128);
  const cleanLabel = String(visitorLabel || (isDemo ? 'Demo Guest' : 'Public Visitor')).trim().slice(0, 64);

  const row = {
    session_id: cleanSession,
    visitor_label: cleanLabel,
    is_demo: Boolean(isDemo),
    path: cleanPath,
    referrer: cleanReferrer,
    utm_source: cleanUtm,
    geo_origin: meta.geoOrigin,
    ip_masked: meta.ipMasked,
    device_type: meta.deviceType,
    user_agent: meta.userAgent,
    duration_sec: cleanDuration,
    entered_at: now,
    last_seen_at: now,
  };

  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const base = getSupabaseRestBase();
      const checkRes = await fetch(
        `${base}/rest/v1/visitor_logs?session_id=eq.${encodeURIComponent(cleanSession)}&select=id,duration_sec,entered_at&limit=1`,
        { headers: buildSupabaseHeaders(process.env.SUPABASE_SERVICE_ROLE_KEY) }
      );
      if (checkRes.ok) {
        const existing = await checkRes.json();
        if (Array.isArray(existing) && existing.length > 0) {
          const prevDur = Number(existing[0].duration_sec) || 0;
          await fetch(`${base}/rest/v1/visitor_logs?session_id=eq.${encodeURIComponent(cleanSession)}`, {
            method: 'PATCH',
            headers: buildSupabaseHeaders(process.env.SUPABASE_SERVICE_ROLE_KEY, {
              'Content-Type': 'application/json',
              Prefer: 'return=minimal',
            }),
            body: JSON.stringify({
              duration_sec: Math.max(prevDur, cleanDuration),
              last_seen_at: now,
              path: cleanPath,
              is_demo: Boolean(isDemo),
            }),
          });
          return { ok: true, storage: 'supabase' };
        }
        const insRes = await fetch(`${base}/rest/v1/visitor_logs`, {
          method: 'POST',
          headers: buildSupabaseHeaders(process.env.SUPABASE_SERVICE_ROLE_KEY, {
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
          }),
          body: JSON.stringify(row),
        });
        if (insRes.ok) return { ok: true, storage: 'supabase' };
      }
    } catch {
      // Fallback ke file lokal jika tabel visitor_logs belum dibuat di Supabase
    }
  }

  const logs = readLocalVisitorLogs();
  const idx = logs.findIndex((r) => r.session_id === cleanSession);
  if (idx >= 0) {
    logs[idx] = {
      ...logs[idx],
      duration_sec: Math.max(Number(logs[idx].duration_sec) || 0, cleanDuration),
      last_seen_at: now,
      path: cleanPath,
      is_demo: Boolean(isDemo),
    };
  } else {
    const nextId = logs.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0) + 1;
    logs.unshift({ id: nextId, ...row });
  }
  writeLocalVisitorLogs(logs);
  return { ok: true, storage: 'local' };
}

export async function listVisitorImpressions({ limit = 150, demoOnly = false } = {}) {
  const safeLimit = Math.min(500, Math.max(1, Number(limit) || 150));

  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const base = getSupabaseRestBase();
      const filter = demoOnly ? '&is_demo=eq.true' : '';
      const res = await fetch(
        `${base}/rest/v1/visitor_logs?select=id,session_id,visitor_label,is_demo,path,referrer,utm_source,geo_origin,ip_masked,device_type,duration_sec,entered_at,last_seen_at&order=id.desc&limit=${safeLimit}${filter}`,
        { headers: buildSupabaseHeaders(process.env.SUPABASE_SERVICE_ROLE_KEY) }
      );
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows)) return rows;
      }
    } catch {
      // Fallback ke data lokal
    }
  }

  const all = readLocalVisitorLogs();
  return (demoOnly ? all.filter((r) => r.is_demo) : all).slice(0, safeLimit);
}
