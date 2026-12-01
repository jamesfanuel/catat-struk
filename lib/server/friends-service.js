import fs from 'node:fs';
import path from 'node:path';
import {
  getSupabaseRestBase,
  buildSupabaseHeaders,
  getWibTimestamp,
  getUserByEmail,
  getUserByUsername,
  encryptField,
  decryptField,
} from './auth-service.js';

export const MAX_FRIENDS_LIMIT = 50;
export const GROUP_EDIT_WINDOW_MS = 24 * 60 * 60 * 1000; // 1x24 jam

function parseWibTimestampMs(ts) {
  const s = String(ts || '').trim();
  if (!s) return 0;
  // Format: YYYY-MM-DD HH:mm:ss (WIB = UTC+7)
  const iso = s.includes('T') ? s : `${s.replace(' ', 'T')}+07:00`;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

export function parseGroupNames(raw) {
  const parts = String(raw || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? Array.from(new Set(parts)) : ['Umum'];
}

export function getGroupLockStatus(createdAt, groupName = '') {
  if (String(groupName || '').trim() === 'Umum') {
    return { isLocked: false, hoursRemaining: null, isDefault: true };
  }
  const createdMs = parseWibTimestampMs(createdAt);
  if (!createdMs) return { isLocked: false, hoursRemaining: 24, isDefault: false };
  const elapsed = Date.now() - createdMs;
  if (elapsed >= GROUP_EDIT_WINDOW_MS) {
    return { isLocked: true, hoursRemaining: 0, isDefault: false };
  }
  const remHours = Math.max(1, Math.ceil((GROUP_EDIT_WINDOW_MS - elapsed) / (60 * 60 * 1000)));
  return { isLocked: false, hoursRemaining: remHours, isDefault: false };
}

function readLocalFriendsDb() {
  const p = path.join(process.cwd(), 'db', 'friends.json');
  if (!fs.existsSync(p)) return [];
  const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
  return Array.isArray(parsed) ? parsed : [];
}

function writeLocalFriendsDb(rows) {
  const p = path.join(process.cwd(), 'db', 'friends.json');
  fs.writeFileSync(p, JSON.stringify(rows, null, 2));
}

function readLocalGroupsDb() {
  const p = path.join(process.cwd(), 'db', 'friend_groups.json');
  if (!fs.existsSync(p)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalGroupsDb(rows) {
  const p = path.join(process.cwd(), 'db', 'friend_groups.json');
  fs.writeFileSync(p, JSON.stringify(rows, null, 2));
}

function readLocalRequestsDb() {
  const p = path.join(process.cwd(), 'db', 'friend_requests.json');
  if (!fs.existsSync(p)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalRequestsDb(rows) {
  const p = path.join(process.cwd(), 'db', 'friend_requests.json');
  fs.writeFileSync(p, JSON.stringify(rows, null, 2));
}

export async function listFriendRequests(username) {
  const cleanUser = String(username || '').trim();
  if (!cleanUser) return { incoming: [], outgoing: [] };

  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const url = `${getSupabaseRestBase()}/rest/v1/friend_requests?or=(to_username.eq.${encodeURIComponent(cleanUser)},from_username.eq.${encodeURIComponent(cleanUser)})&status=eq.pending&select=request_id,from_username,from_email,to_username,to_email,group_name,status,created_at&order=id.desc`;
      const res = await fetch(url, {
        headers: buildSupabaseHeaders(process.env.SUPABASE_SERVICE_ROLE_KEY),
      });
      if (res.ok) {
        const rows = await res.json();
        const mapped = (rows || []).map((r) => ({
          requestId: r.request_id,
          fromUsername: r.from_username,
          fromEmail: decryptField(r.from_email || ''),
          toUsername: r.to_username,
          toEmail: decryptField(r.to_email || ''),
          groupName: r.group_name || 'Umum',
          status: r.status || 'pending',
          createdAt: r.created_at || '',
        }));
        return {
          incoming: mapped.filter((r) => r.toUsername === cleanUser),
          outgoing: mapped.filter((r) => r.fromUsername === cleanUser),
        };
      }
    } catch { }
  }

  const all = readLocalRequestsDb().filter((r) => r.status === 'pending');
  return {
    incoming: all
      .filter((r) => r.to_username === cleanUser)
      .map((r) => ({
        requestId: r.request_id,
        fromUsername: r.from_username,
        fromEmail: decryptField(r.from_email || ''),
        toUsername: r.to_username,
        toEmail: decryptField(r.to_email || ''),
        groupName: r.group_name || 'Umum',
        status: r.status || 'pending',
        createdAt: r.created_at || '',
      })),
    outgoing: all
      .filter((r) => r.from_username === cleanUser)
      .map((r) => ({
        requestId: r.request_id,
        fromUsername: r.from_username,
        fromEmail: decryptField(r.from_email || ''),
        toUsername: r.to_username,
        toEmail: decryptField(r.to_email || ''),
        groupName: r.group_name || 'Umum',
        status: r.status || 'pending',
        createdAt: r.created_at || '',
      })),
  };
}

export async function listFriends(username) {
  const cleanUser = String(username || '').trim();

  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const url = `${getSupabaseRestBase()}/rest/v1/friends?username=eq.${encodeURIComponent(cleanUser)}&select=friend_username,friend_email,group_name,created_at&order=id.desc`;
    const res = await fetch(url, {
      headers: buildSupabaseHeaders(process.env.SUPABASE_SERVICE_ROLE_KEY),
    });
    if (!res.ok) throw new Error('DB_ERROR');
    const rows = await res.json();
    return (rows || []).map((r) => ({
      username: r.friend_username,
      email: decryptField(r.friend_email || ''),
      groupName: String(r.group_name || 'Umum').trim() || 'Umum',
      createdAt: r.created_at || '',
    }));
  }

  if (process.env.NEON_DATABASE_URL) {
    const u = new URL(process.env.NEON_DATABASE_URL);
    const res = await fetch(`https://${u.hostname}/sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Neon-Connection-String': process.env.NEON_DATABASE_URL,
      },
      body: JSON.stringify({
        query: 'SELECT friend_username, friend_email, group_name, created_at FROM friends WHERE username = $1 ORDER BY id DESC',
        params: [cleanUser],
      }),
    });
    if (!res.ok) throw new Error('DB_ERROR');
    const data = await res.json();
    return (data?.rows || []).map((r) => ({
      username: r.friend_username,
      email: decryptField(r.friend_email || ''),
      groupName: String(r.group_name || 'Umum').trim() || 'Umum',
      createdAt: r.created_at || '',
    }));
  }

  return readLocalFriendsDb()
    .filter((r) => r.username === cleanUser)
    .map((r) => ({
      username: r.friend_username,
      email: decryptField(r.friend_email || ''),
      groupName: String(r.group_name || 'Umum').trim() || 'Umum',
      createdAt: r.created_at || '',
    }));
}

export async function listGroups(username) {
  const cleanUser = String(username || '').trim();

  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const url = `${getSupabaseRestBase()}/rest/v1/friend_groups?username=eq.${encodeURIComponent(cleanUser)}&select=group_name,created_at&order=id.asc`;
      const res = await fetch(url, {
        headers: buildSupabaseHeaders(process.env.SUPABASE_SERVICE_ROLE_KEY),
      });
      if (res.ok) {
        const rows = await res.json();
        return (rows || [])
          .map((r) => {
            const name = String(r.group_name || '').trim();
            return {
              name,
              createdAt: String(r.created_at || ''),
              ...getGroupLockStatus(r.created_at, name),
            };
          })
          .filter((g) => g.name);
      }
    } catch { }
    return [];
  }

  if (process.env.NEON_DATABASE_URL) {
    try {
      const u = new URL(process.env.NEON_DATABASE_URL);
      const res = await fetch(`https://${u.hostname}/sql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Neon-Connection-String': process.env.NEON_DATABASE_URL,
        },
        body: JSON.stringify({
          query: 'SELECT group_name, created_at FROM friend_groups WHERE username = $1 ORDER BY id ASC',
          params: [cleanUser],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        return (data?.rows || [])
          .map((r) => {
            const name = String(r.group_name || '').trim();
            return {
              name,
              createdAt: String(r.created_at || ''),
              ...getGroupLockStatus(r.created_at, name),
            };
          })
          .filter((g) => g.name);
      }
    } catch { }
    return [];
  }

  return readLocalGroupsDb()
    .filter((r) => r.username === cleanUser)
    .map((r) => {
      const name = String(r.group_name || '').trim();
      return {
        name,
        createdAt: String(r.created_at || ''),
        ...getGroupLockStatus(r.created_at, name),
      };
    })
    .filter((g) => g.name);
}

export async function listFriendsAndGroups(username) {
  const [friends, savedGroups, reqs] = await Promise.all([
    listFriends(username),
    listGroups(username),
    listFriendRequests(username),
  ]);
  const metaMap = new Map();
  savedGroups.forEach((g) => metaMap.set(g.name, g));
  friends.forEach((f) => {
    parseGroupNames(f.groupName).forEach((gName) => {
      if (gName && !metaMap.has(gName)) {
        metaMap.set(gName, {
          name: gName,
          createdAt: f.createdAt || '',
          ...getGroupLockStatus(f.createdAt, gName),
        });
      }
    });
  });
  const groupsMeta = Array.from(metaMap.values());
  return {
    friends,
    groups: groupsMeta.map((g) => g.name),
    groupsMeta,
    incomingRequests: reqs.incoming || [],
    outgoingRequests: reqs.outgoing || [],
    maxFriends: MAX_FRIENDS_LIMIT,
  };
}

export async function createGroup(username, groupName) {
  const cleanUser = String(username || '').trim();
  const cleanGroup = String(groupName || '').trim().slice(0, 80);
  if (!cleanGroup) {
    return { ok: false, status: 400, error: 'Nama grup wajib diisi.' };
  }

  const nowWib = getWibTimestamp();
  const row = {
    username: cleanUser,
    group_name: cleanGroup,
    created_at: nowWib,
  };

  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const url = `${getSupabaseRestBase()}/rest/v1/friend_groups?on_conflict=username,group_name`;
    const res = await fetch(url, {
      method: 'POST',
      headers: buildSupabaseHeaders(process.env.SUPABASE_SERVICE_ROLE_KEY, {
        'Content-Type': 'application/json',
        Prefer: 'resolution=ignore-duplicates,return=representation',
      }),
      body: JSON.stringify([row]),
    });
    if (!res.ok) throw new Error('DB_ERROR');
  } else if (process.env.NEON_DATABASE_URL) {
    const u = new URL(process.env.NEON_DATABASE_URL);
    const res = await fetch(`https://${u.hostname}/sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Neon-Connection-String': process.env.NEON_DATABASE_URL,
      },
      body: JSON.stringify({
        query: 'INSERT INTO friend_groups (username, group_name, created_at) VALUES ($1, $2, $3) ON CONFLICT (username, group_name) DO NOTHING',
        params: [cleanUser, cleanGroup, nowWib],
      }),
    });
    if (!res.ok) throw new Error('DB_ERROR');
  } else {
    const rows = readLocalGroupsDb();
    if (!rows.some((r) => r.username === cleanUser && r.group_name.toLowerCase() === cleanGroup.toLowerCase())) {
      rows.push(row);
      writeLocalGroupsDb(rows);
    }
  }

  return { ok: true, groupName: cleanGroup };
}

export async function deleteGroup(username, groupName) {
  const cleanUser = String(username || '').trim();
  const cleanGroup = String(groupName || '').trim();
  if (!cleanGroup) return { ok: false, status: 400, error: 'Nama grup kosong.' };
  if (cleanGroup === 'Umum') return { ok: false, status: 400, error: 'Grup Umum tidak dapat dihapus.' };

  const groups = await listGroups(cleanUser);
  const existingGroup = groups.find((g) => g.name === cleanGroup);
  if (existingGroup?.isLocked) {
    return {
      ok: false,
      status: 403,
      error: 'Grup terkunci setelah 1x24 jam untuk menjaga integritas data Split Bill & Itinerary.',
    };
  }

  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    await fetch(
      `${getSupabaseRestBase()}/rest/v1/friend_groups?username=eq.${encodeURIComponent(cleanUser)}&group_name=eq.${encodeURIComponent(cleanGroup)}`,
      { method: 'DELETE', headers: buildSupabaseHeaders(process.env.SUPABASE_SERVICE_ROLE_KEY) }
    );
    await fetch(
      `${getSupabaseRestBase()}/rest/v1/friends?username=eq.${encodeURIComponent(cleanUser)}&group_name=eq.${encodeURIComponent(cleanGroup)}`,
      { method: 'DELETE', headers: buildSupabaseHeaders(process.env.SUPABASE_SERVICE_ROLE_KEY) }
    );
    return { ok: true };
  }

  if (process.env.NEON_DATABASE_URL) {
    const u = new URL(process.env.NEON_DATABASE_URL);
    const headers = {
      'Content-Type': 'application/json',
      'Neon-Connection-String': process.env.NEON_DATABASE_URL,
    };
    await fetch(`https://${u.hostname}/sql`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        query: 'DELETE FROM friend_groups WHERE username = $1 AND group_name = $2',
        params: [cleanUser, cleanGroup],
      }),
    });
    await fetch(`https://${u.hostname}/sql`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        query: 'DELETE FROM friends WHERE username = $1 AND group_name = $2',
        params: [cleanUser, cleanGroup],
      }),
    });
    return { ok: true };
  }

  writeLocalGroupsDb(readLocalGroupsDb().filter((r) => !(r.username === cleanUser && r.group_name === cleanGroup)));
  writeLocalFriendsDb(readLocalFriendsDb().filter((r) => !(r.username === cleanUser && (r.group_name || 'Umum') === cleanGroup)));
  return { ok: true };
}

export async function addFriendByEmail(username, email, groupName = 'Umum') {
  const cleanUser = String(username || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanGroup = String(groupName || 'Umum').trim().slice(0, 80) || 'Umum';
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { ok: false, status: 400, error: 'Masukkan alamat email yang valid.' };
  }

  const groups = await listGroups(cleanUser);
  const existingGroup = groups.find((g) => g.name === cleanGroup);
  if (existingGroup?.isLocked) {
    return {
      ok: false,
      status: 403,
      error: `Grup "${cleanGroup}" sudah melewati batas edit 1x24 jam.`,
    };
  }

  const existingFriends = await listFriends(cleanUser);
  const target = await getUserByEmail(cleanEmail);
  if (!target) {
    return {
      ok: false,
      status: 404,
      notFound: true,
      error: 'User belum terdaftar di CatatStruk.',
    };
  }

  if (target.username === cleanUser) {
    return { ok: false, status: 400, error: 'Tidak bisa menambahkan email Anda sendiri sebagai teman.' };
  }

  const alreadyExists = existingFriends.some((f) => f.username === target.username);
  if (!alreadyExists && existingFriends.length >= MAX_FRIENDS_LIMIT) {
    return {
      ok: false,
      status: 400,
      error: `Batas eksklusif maksimal ${MAX_FRIENDS_LIMIT} teman telah tercapai.`,
    };
  }

  // Pastikan grup tercatat
  await createGroup(cleanUser, cleanGroup);

  const nowWib = getWibTimestamp();
  const plainFriendEmail = target.email || cleanEmail;
  const senderRow = await getUserByUsername(cleanUser).catch(() => null);
  const senderEmail = senderRow?.email || '';

  if (alreadyExists) {
    return {
      ok: false,
      status: 400,
      error: `@${target.username} sudah ada di daftar teman Anda.`,
    };
  }

  const reqId = `freq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const reqRow = {
    request_id: reqId,
    from_username: cleanUser,
    from_email: encryptField(senderEmail),
    to_username: target.username,
    to_email: encryptField(plainFriendEmail),
    group_name: cleanGroup,
    status: 'pending',
    created_at: nowWib,
  };

  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const res = await fetch(`${getSupabaseRestBase()}/rest/v1/friend_requests`, {
      method: 'POST',
      headers: buildSupabaseHeaders(process.env.SUPABASE_SERVICE_ROLE_KEY),
      body: JSON.stringify([reqRow]),
    });
    if (!res.ok) throw new Error('DB_ERROR');
  } else {
    const existingReqs = readLocalRequestsDb().filter(
      (r) => !(r.from_username === cleanUser && r.to_username === target.username && r.status === 'pending')
    );
    existingReqs.unshift(reqRow);
    writeLocalRequestsDb(existingReqs);
  }

  return {
    ok: true,
    pending: true,
    request: {
      requestId: reqId,
      fromUsername: cleanUser,
      toUsername: target.username,
      toEmail: plainFriendEmail,
      groupName: cleanGroup,
      status: 'pending',
      createdAt: nowWib,
    },
  };
}

export async function respondFriendRequest(username, requestId, action) {
  const cleanUser = String(username || '').trim();
  const cleanReqId = String(requestId || '').trim();
  const isAccept = action === 'accept';
  if (!cleanUser || !cleanReqId) {
    return { ok: false, status: 400, error: 'Permintaan tidak valid.' };
  }

  let targetReq = null;
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const getUrl = `${getSupabaseRestBase()}/rest/v1/friend_requests?request_id=eq.${encodeURIComponent(cleanReqId)}&to_username=eq.${encodeURIComponent(cleanUser)}&status=eq.pending&limit=1`;
    const getRes = await fetch(getUrl, { headers: buildSupabaseHeaders(process.env.SUPABASE_SERVICE_ROLE_KEY) });
    const rows = getRes.ok ? await getRes.json() : [];
    targetReq = rows?.[0] || null;
    if (!targetReq) return { ok: false, status: 404, error: 'Permintaan pertemanan tidak ditemukan.' };

    await fetch(`${getSupabaseRestBase()}/rest/v1/friend_requests?request_id=eq.${encodeURIComponent(cleanReqId)}`, {
      method: 'PATCH',
      headers: buildSupabaseHeaders(process.env.SUPABASE_SERVICE_ROLE_KEY),
      body: JSON.stringify({ status: isAccept ? 'accepted' : 'rejected' }),
    });
  } else {
    const reqs = readLocalRequestsDb();
    const idx = reqs.findIndex((r) => r.request_id === cleanReqId && r.to_username === cleanUser && r.status === 'pending');
    if (idx === -1) return { ok: false, status: 404, error: 'Permintaan pertemanan tidak ditemukan.' };
    targetReq = reqs[idx];
    reqs[idx].status = isAccept ? 'accepted' : 'rejected';
    writeLocalRequestsDb(reqs);
  }

  if (!isAccept) {
    return { ok: true, rejected: true };
  }

  const nowWib = getWibTimestamp();
  const fromUser = targetReq.from_username;
  const toUser = targetReq.to_username;
  const grp = targetReq.group_name || 'Umum';
  await createGroup(fromUser, grp);
  await createGroup(toUser, 'Umum');

  const pairRows = [
    {
      username: fromUser,
      friend_username: toUser,
      friend_email: targetReq.to_email || '',
      group_name: grp,
      created_at: nowWib,
    },
    {
      username: toUser,
      friend_username: fromUser,
      friend_email: targetReq.from_email || '',
      group_name: 'Umum',
      created_at: nowWib,
    },
  ];

  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    await fetch(`${getSupabaseRestBase()}/rest/v1/friends?on_conflict=username,friend_username`, {
      method: 'POST',
      headers: buildSupabaseHeaders(process.env.SUPABASE_SERVICE_ROLE_KEY, {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=representation',
      }),
      body: JSON.stringify(pairRows),
    });
  } else {
    const existing = readLocalFriendsDb().filter(
      (r) =>
        !(r.username === fromUser && r.friend_username === toUser) &&
        !(r.username === toUser && r.friend_username === fromUser)
    );
    writeLocalFriendsDb([...pairRows, ...existing]);
  }

  return { ok: true, accepted: true, friendUsername: fromUser };
}

export async function assignFriendToGroups(username, friendUsername, groupNames) {
  const cleanUser = String(username || '').trim();
  const cleanFriend = String(friendUsername || '').trim();
  if (!cleanFriend) return { ok: false, status: 400, error: 'Username teman wajib diisi.' };

  const [friends, groups] = await Promise.all([listFriends(cleanUser), listGroups(cleanUser)]);
  const targetFriend = friends.find((f) => f.username === cleanFriend);
  if (!targetFriend) return { ok: false, status: 404, error: 'Teman tidak ditemukan.' };

  const currentGroups = parseGroupNames(targetFriend.groupName);
  const requested = Array.isArray(groupNames)
    ? groupNames.map((g) => String(g || '').trim().slice(0, 80)).filter(Boolean)
    : parseGroupNames(groupNames);

  // Any existing non-Umum group that is locked (>24h) must remain assigned
  const lockedExisting = currentGroups.filter((gName) => {
    if (gName === 'Umum') return false;
    const meta = groups.find((g) => g.name === gName);
    return Boolean(meta?.isLocked);
  });

  const mergedNamed = Array.from(new Set([...lockedExisting, ...requested.filter((g) => g !== 'Umum')]));
  const finalGroups = mergedNamed.length > 0 ? mergedNamed : ['Umum'];
  const finalGroupStr = finalGroups.join(', ');

  for (const gName of finalGroups) {
    await createGroup(cleanUser, gName);
  }

  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const url = `${getSupabaseRestBase()}/rest/v1/friends?username=eq.${encodeURIComponent(cleanUser)}&friend_username=eq.${encodeURIComponent(cleanFriend)}`;
    const res = await fetch(url, {
      method: 'PATCH',
      headers: buildSupabaseHeaders(process.env.SUPABASE_SERVICE_ROLE_KEY, {
        'Content-Type': 'application/json',
      }),
      body: JSON.stringify({ group_name: finalGroupStr }),
    });
    if (!res.ok) throw new Error('DB_ERROR');
    return { ok: true, groupName: finalGroupStr, groups: finalGroups };
  }

  if (process.env.NEON_DATABASE_URL) {
    const u = new URL(process.env.NEON_DATABASE_URL);
    const res = await fetch(`https://${u.hostname}/sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Neon-Connection-String': process.env.NEON_DATABASE_URL,
      },
      body: JSON.stringify({
        query: 'UPDATE friends SET group_name = $1 WHERE username = $2 AND friend_username = $3',
        params: [finalGroupStr, cleanUser, cleanFriend],
      }),
    });
    if (!res.ok) throw new Error('DB_ERROR');
    return { ok: true, groupName: finalGroupStr, groups: finalGroups };
  }

  const all = readLocalFriendsDb();
  const next = all.map((r) =>
    r.username === cleanUser && r.friend_username === cleanFriend
      ? { ...r, group_name: finalGroupStr }
      : r
  );
  writeLocalFriendsDb(next);
  return { ok: true, groupName: finalGroupStr, groups: finalGroups };
}

export async function removeFriend(username, friendUsername) {
  const cleanUser = String(username || '').trim();
  const cleanFriend = String(friendUsername || '').trim();

  const [friends, groups] = await Promise.all([listFriends(cleanUser), listGroups(cleanUser)]);
  const targetFriend = friends.find((f) => f.username === cleanFriend);
  if (targetFriend) {
    const friendGroups = parseGroupNames(targetFriend.groupName);
    const lockedGrp = friendGroups
      .filter((gName) => gName !== 'Umum')
      .map((gName) => groups.find((g) => g.name === gName))
      .find((g) => g?.isLocked);
    if (lockedGrp) {
      return {
        ok: false,
        status: 403,
        error: `Anggota grup "${lockedGrp.name}" tidak dapat dihapus setelah 1x24 jam.`,
      };
    }
  }

  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const url = `${getSupabaseRestBase()}/rest/v1/friends?username=eq.${encodeURIComponent(cleanUser)}&friend_username=eq.${encodeURIComponent(cleanFriend)}`;
    const res = await fetch(url, {
      method: 'DELETE',
      headers: buildSupabaseHeaders(process.env.SUPABASE_SERVICE_ROLE_KEY),
    });
    if (!res.ok) throw new Error('DB_ERROR');
    return { ok: true };
  }

  if (process.env.NEON_DATABASE_URL) {
    const u = new URL(process.env.NEON_DATABASE_URL);
    const res = await fetch(`https://${u.hostname}/sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Neon-Connection-String': process.env.NEON_DATABASE_URL,
      },
      body: JSON.stringify({
        query: 'DELETE FROM friends WHERE username = $1 AND friend_username = $2',
        params: [cleanUser, cleanFriend],
      }),
    });
    if (!res.ok) throw new Error('DB_ERROR');
    return { ok: true };
  }

  const rows = readLocalFriendsDb().filter(
    (r) => !(r.username === cleanUser && r.friend_username === cleanFriend)
  );
  writeLocalFriendsDb(rows);
  return { ok: true };
}
