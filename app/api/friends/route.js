import { NextResponse } from 'next/server';
import {
  listFriendsAndGroups,
  createGroup,
  deleteGroup,
  addFriendByEmail,
  respondFriendRequest,
  assignFriendToGroups,
  removeFriend,
} from '@/lib/server/friends-service';
import { writeAuditLog } from '@/lib/server/audit-service';

export async function GET(request) {
  try {
    const username = request.headers.get('x-auth-user');
    const data = await listFriendsAndGroups(username);
    return NextResponse.json({ ok: true, ...data });
  } catch (err) {
    console.error('[friends GET] Error:', err);
    return NextResponse.json({ ok: false, error: 'Gagal memuat daftar grup & teman.' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const username = request.headers.get('x-auth-user');
    const body = await request.json().catch(() => ({}));

    if (body.action === 'create_group') {
      const res = await createGroup(username, body.groupName);
      if (!res.ok) {
        return NextResponse.json({ ok: false, error: res.error }, { status: res.status || 400 });
      }
      await writeAuditLog({ actor: username, action: 'GROUP_CREATE', target: res.groupName, status: 'success', request });
      return NextResponse.json({ ok: true, groupName: res.groupName });
    }

    if (body.action === 'accept_request' || body.action === 'reject_request') {
      const res = await respondFriendRequest(
        username,
        body.requestId,
        body.action === 'accept_request' ? 'accept' : 'reject'
      );
      if (!res.ok) {
        return NextResponse.json({ ok: false, error: res.error }, { status: res.status || 400 });
      }
      await writeAuditLog({ actor: username, action: body.action.toUpperCase(), target: String(body.requestId || ''), status: 'success', request });
      return NextResponse.json({ ok: true, ...res });
    }

    if (body.action === 'assign_groups') {
      const res = await assignFriendToGroups(username, body.friendUsername, body.groupNames);
      if (!res.ok) {
        return NextResponse.json({ ok: false, error: res.error }, { status: res.status || 400 });
      }
      await writeAuditLog({ actor: username, action: 'FRIEND_ASSIGN_GROUPS', target: `${body.friendUsername} -> ${res.groupName}`, status: 'success', request });
      return NextResponse.json({ ok: true, ...res });
    }

    const result = await addFriendByEmail(username, body.email, body.groupName);
    if (!result.ok) {
      return NextResponse.json(
        { ok: false, notFound: Boolean(result.notFound), error: result.error },
        { status: result.status || 400 }
      );
    }
    await writeAuditLog({ actor: username, action: 'FRIEND_REQUEST_SEND', target: `${result.request?.toUsername || body.email} (${result.request?.groupName || 'Umum'})`, status: 'success', request });
    return NextResponse.json({ ok: true, pending: Boolean(result.pending), request: result.request, friend: result.friend });
  } catch (err) {
    console.error('[friends POST] Error:', err);
    return NextResponse.json({ ok: false, error: 'Gagal memproses permintaan grup.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const username = request.headers.get('x-auth-user');
    const body = await request.json().catch(() => ({}));

    if (body.action === 'delete_group') {
      const res = await deleteGroup(username, body.groupName);
      if (!res?.ok) {
        return NextResponse.json({ ok: false, error: res?.error || 'Gagal menghapus grup.' }, { status: res?.status || 400 });
      }
      await writeAuditLog({ actor: username, action: 'GROUP_DELETE', target: String(body.groupName || ''), status: 'success', request });
      return NextResponse.json({ ok: true });
    }

    const res = await removeFriend(username, body.friendUsername);
    if (!res?.ok) {
      return NextResponse.json({ ok: false, error: res?.error || 'Gagal menghapus anggota.' }, { status: res?.status || 400 });
    }
    await writeAuditLog({ actor: username, action: 'FRIEND_REMOVE', target: String(body.friendUsername || ''), status: 'success', request });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[friends DELETE] Error:', err);
    return NextResponse.json({ ok: false, error: 'Gagal menghapus anggota/grup.' }, { status: 500 });
  }
}
