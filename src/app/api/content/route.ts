import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { isAuthenticatedRequest } from '@/lib/auth';
import {
  readPortfolioContent,
  validateAndNormalizeContent,
  writePortfolioContent,
} from '@/lib/content';

export const dynamic = 'force-dynamic';

export async function GET() {
  const content = await readPortfolioContent();
  return NextResponse.json(content);
}

export async function PUT(request: Request) {
  const authed = await isAuthenticatedRequest();
  if (!authed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  let normalized;
  try {
    normalized = validateAndNormalizeContent(body);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Validation failed.';
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    const storage = await writePortfolioContent(normalized);
    revalidatePath('/');
    return NextResponse.json({ ok: true, storage, content: normalized });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    if (code === 'EROFS' || code === 'EACCES' || code === 'EPERM') {
      return NextResponse.json(
        {
          error:
            'Filesystem bersifat read-only. Hubungkan Vercel Blob (BLOB_READ_WRITE_TOKEN) agar perubahan tersimpan di Vercel, atau gunakan Export JSON.',
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: 'Gagal menyimpan konten.' },
      { status: 500 }
    );
  }
}
