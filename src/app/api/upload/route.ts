import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { isAuthenticatedRequest } from '@/lib/auth';

const ALLOWED_TYPES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(request: Request) {
  const authed = await isAuthenticatedRequest();
  if (!authed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Form upload tidak valid.' }, { status: 400 });
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'File tidak ditemukan.' }, { status: 400 });
  }

  const ext = ALLOWED_TYPES[file.type];
  if (!ext) {
    return NextResponse.json(
      { error: 'Format file harus PNG, JPG, WEBP, GIF, atau PDF.' },
      { status: 400 }
    );
  }

  const maxBytes = ext === 'pdf' ? MAX_PDF_BYTES : MAX_IMAGE_BYTES;
  if (file.size > maxBytes) {
    return NextResponse.json(
      { error: `Ukuran file maksimal ${ext === 'pdf' ? '10 MB' : '5 MB'}.` },
      { status: 400 }
    );
  }

  const filename = `${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
  const filePath = path.join(uploadsDir, filename);

  try {
    await mkdir(uploadsDir, { recursive: true });
    const bytes = Buffer.from(await file.arrayBuffer());
    await writeFile(filePath, bytes);
    return NextResponse.json({ url: `/uploads/${filename}` });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    if (code === 'EROFS' || code === 'EACCES' || code === 'EPERM') {
      return NextResponse.json(
        {
          error:
            'Filesystem bersifat read-only. Upload gambar lokal hanya tersedia saat dijalankan di komputer lokal.',
        },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: 'Gagal menyimpan gambar.' }, { status: 500 });
  }
}
