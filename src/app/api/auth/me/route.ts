import { NextResponse } from 'next/server';
import { isAdminConfigured, isAuthenticatedRequest, readAdminAccount } from '@/lib/auth';

export async function GET() {
  const configured = await isAdminConfigured();
  const authenticated = configured ? await isAuthenticatedRequest() : false;
  const account = authenticated ? await readAdminAccount() : null;
  return NextResponse.json({
    configured,
    authenticated,
    username: account?.username ?? null,
  });
}
