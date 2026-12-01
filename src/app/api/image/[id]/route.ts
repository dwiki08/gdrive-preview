import { NextRequest, NextResponse } from 'next/server';
import { DRIVE_CONFIG, resolveDriveCredentials } from '@/lib/config/drive-config';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) {
    return NextResponse.json({ error: 'Invalid file ID.' }, { status: 400 });
  }

  const mode = request.nextUrl.searchParams.get('mode') ?? 'full';
  const { apiKey } = resolveDriveCredentials();

  const mediaUrl = `${DRIVE_CONFIG.apiBaseUrl}/files/${encodeURIComponent(id)}?alt=media&key=${encodeURIComponent(apiKey)}`;

  try {
    const upstream = await fetch(mediaUrl, {
      next: { revalidate: DRIVE_CONFIG.revalidateSeconds },
    });

    if (!upstream.ok || !upstream.body) {
      return NextResponse.json(
        { error: `Failed to fetch image (${upstream.status}).` },
        { status: upstream.status || 502 }
      );
    }

    const headers = new Headers();
    const contentType = upstream.headers.get('content-type') || 'image/jpeg';
    headers.set('Content-Type', contentType);
    headers.set('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');

    const contentLength = upstream.headers.get('content-length');
    if (contentLength) {
      headers.set('Content-Length', contentLength);
    }

    if (mode === 'download') {
      headers.set('Content-Disposition', `attachment; filename="${id}"`);
    } else {
      headers.set('Content-Disposition', 'inline');
    }

    return new NextResponse(upstream.body, {
      status: 200,
      headers,
    });
  } catch {
    return NextResponse.json(
      { error: 'Unable to stream image from Google Drive.' },
      { status: 502 }
    );
  }
}
