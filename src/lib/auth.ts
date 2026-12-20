import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { cookies } from 'next/headers';

export const SESSION_COOKIE_NAME = 'portfolio_admin_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days
export const ADMIN_FILE_PATH = path.join(process.cwd(), 'src', 'data', 'admin.json');

interface AdminAccount {
  username: string;
  passwordSalt: string;
  passwordHash: string;
  sessionSecret: string;
  createdAt: string;
}

function hashPassword(password: string, salt: string): string {
  return scryptSync(password, salt, 64).toString('hex');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function signToken(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

export async function readAdminAccount(): Promise<AdminAccount | null> {
  try {
    const raw = await readFile(ADMIN_FILE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AdminAccount>;
    if (
      typeof parsed.username !== 'string' ||
      typeof parsed.passwordSalt !== 'string' ||
      typeof parsed.passwordHash !== 'string' ||
      typeof parsed.sessionSecret !== 'string'
    ) {
      return null;
    }
    return parsed as AdminAccount;
  } catch {
    return null;
  }
}

export async function isAdminConfigured(): Promise<boolean> {
  const account = await readAdminAccount();
  return account !== null;
}

export async function createAdminAccount(
  username: string,
  password: string
): Promise<AdminAccount> {
  const cleanUser = username.trim();
  if (cleanUser.length < 3) {
    throw new Error('Username minimal 3 karakter.');
  }
  if (password.length < 6) {
    throw new Error('Password minimal 6 karakter.');
  }

  const salt = randomBytes(16).toString('hex');
  const account: AdminAccount = {
    username: cleanUser,
    passwordSalt: salt,
    passwordHash: hashPassword(password, salt),
    sessionSecret: randomBytes(32).toString('hex'),
    createdAt: new Date().toISOString(),
  };

  await mkdir(path.dirname(ADMIN_FILE_PATH), { recursive: true });
  const tmpPath = `${ADMIN_FILE_PATH}.tmp`;
  await writeFile(tmpPath, `${JSON.stringify(account, null, 2)}\n`, 'utf8');
  await rename(tmpPath, ADMIN_FILE_PATH);
  return account;
}

export async function verifyAdminCredentials(
  username: string,
  password: string
): Promise<AdminAccount | null> {
  const account = await readAdminAccount();
  if (!account || !username || !password) return null;

  const userOk = safeEqual(username.trim(), account.username);
  const candidateHash = hashPassword(password, account.passwordSalt);
  const passOk = safeEqual(candidateHash, account.passwordHash);

  return userOk && passOk ? account : null;
}

export function createSessionCookieValue(account: AdminAccount): string {
  const expiresAt = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;
  const userB64 = Buffer.from(account.username, 'utf8').toString('base64url');
  const payload = `${userB64}.${expiresAt}`;
  const sig = signToken(payload, account.sessionSecret);
  return `${payload}.${sig}`;
}

export async function verifySessionCookieValue(value: string | undefined): Promise<boolean> {
  if (!value) return false;
  const account = await readAdminAccount();
  if (!account) return false;

  const parts = value.split('.');
  if (parts.length !== 3) return false;

  const [userB64, expRaw, sig] = parts;
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;

  const expectedUserB64 = Buffer.from(account.username, 'utf8').toString('base64url');
  if (!safeEqual(userB64, expectedUserB64)) return false;

  const expectedSig = signToken(`${userB64}.${expRaw}`, account.sessionSecret);
  return safeEqual(sig, expectedSig);
}

export async function isAuthenticatedRequest(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionCookieValue(token);
}

export function getSessionCookieOptions() {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}
