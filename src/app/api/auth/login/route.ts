import { NextResponse } from 'next/server';
import {
  createSessionCookieValue,
  getSessionCookieOptions,
  isAdminConfigured,
  verifyAdminCredentials,
} from '@/lib/auth';

export async function POST(request: Request) {
  if (!(await isAdminConfigured())) {
    return NextResponse.json(
      { error: 'Akun admin belum di-seed. Jalankan: npm run seed:admin' },
      { status: 400 }
    );
  }

  let body: { username?: unknown; password?: unknown } = {};
  try {
    body = (await request.json()) as { username?: unknown; password?: unknown };
  } catch {
    return NextResponse.json({ error: 'Payload tidak valid.' }, { status: 400 });
  }

  const username = typeof body.username === 'string' ? body.username : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const account = await verifyAdminCredentials(username, password);

  if (!account) {
    return NextResponse.json({ error: 'Username atau password salah.' }, { status: 401 });
  }

  const token = createSessionCookieValue(account);
  const response = NextResponse.json({ ok: true, username: account.username });
  response.cookies.set({
    ...getSessionCookieOptions(),
    value: token,
  });
  return response;
}
