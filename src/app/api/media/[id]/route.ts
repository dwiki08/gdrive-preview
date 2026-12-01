import { NextRequest, NextResponse } from 'next/server';
import { DRIVE_CONFIG, resolveDriveCredentials } from '@/lib/config/drive-config';
import { isValidDriveApiKey } from '@/lib/utils/drive-folder';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) {
    return NextResponse.json({ error: 'Invalid file ID.' }, { status: 400 });
  }

  const mode = request.nextUrl.searchParams.get('mode') ?? 'full';
  const rawApiKey =
    request.nextUrl.searchParams.get('apiKey') ||
    request.headers.get('x-drive-api-key');

  if (rawApiKey && rawApiKey.trim() && !isValidDriveApiKey(rawApiKey)) {
    return NextResponse.json({ error: 'Invalid API key format.' }, { status: 400 });
  }

  let apiKey: string;
  try {
    apiKey = resolveDriveCredentials({ apiKey: rawApiKey }).apiKey;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Missing Google Drive API key.';
    return NextResponse.json({ error: message }, { status: 500 });
  }

  const mediaUrl = `${DRIVE_CONFIG.apiBaseUrl}/files/${encodeURIComponent(id)}?alt=media&key=${encodeURIComponent(apiKey)}`;

  const upstreamHeaders: HeadersInit = {};
  const rangeHeader = request.headers.get('range');
  if (rangeHeader) {
    upstreamHeaders.Range = rangeHeader;
  }

  try {
    const upstream = await fetch(mediaUrl, {
      headers: upstreamHeaders,
      cache: rangeHeader ? 'no-store' : 'force-cache',
    });

    if ((!upstream.ok && upstream.status !== 206) || !upstream.body) {
      return NextResponse.json(
        { error: `Failed to fetch media (${upstream.status}).` },
        { status: upstream.status || 502 }
      );
    }

    const headers = new Headers();
    const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
    headers.set('Content-Type', contentType);
    headers.set('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
    headers.set('Accept-Ranges', upstream.headers.get('accept-ranges') || 'bytes');

    const contentLength = upstream.headers.get('content-length');
    if (contentLength) {
      headers.set('Content-Length', contentLength);
    }

    const contentRange = upstream.headers.get('content-range');
    if (contentRange) {
      headers.set('Content-Range', contentRange);
    }

    if (mode === 'download') {
      headers.set('Content-Disposition', `attachment; filename="${id}"`);
    } else {
      headers.set('Content-Disposition', 'inline');
    }

    return new NextResponse(upstream.body, {
      status: upstream.status === 206 ? 206 : 200,
      headers,
    });
  } catch {
    return NextResponse.json(
      { error: 'Unable to stream media from Google Drive.' },
      { status: 502 }
    );
  }
}
