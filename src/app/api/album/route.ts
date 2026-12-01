import { NextRequest, NextResponse } from 'next/server';
import { SORT_ORDER_MAP } from '@/lib/config/drive-config';
import { listAlbumImages } from '@/lib/services/google-drive';
import type { SortOption } from '@/lib/types/drive';
import { extractDriveFolderId, isValidDriveApiKey } from '@/lib/utils/drive-folder';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const pageToken = searchParams.get('pageToken');
  const query = searchParams.get('q') ?? undefined;
  const rawFolderId = searchParams.get('folderId');
  const rawApiKey = request.headers.get('x-drive-api-key');
  const rawSort = searchParams.get('sort');
  const sort: SortOption =
    rawSort && rawSort in SORT_ORDER_MAP ? (rawSort as SortOption) : 'newest';

  let folderId: string | undefined;
  if (rawFolderId && rawFolderId.trim()) {
    const parsed = extractDriveFolderId(rawFolderId);
    if (!parsed) {
      return NextResponse.json(
        { error: 'Invalid Google Drive folder ID or URL.' },
        { status: 400 }
      );
    }
    folderId = parsed;
  }

  let apiKey: string | undefined;
  if (rawApiKey && rawApiKey.trim()) {
    if (!isValidDriveApiKey(rawApiKey)) {
      return NextResponse.json(
        { error: 'Invalid Google Drive API key format.' },
        { status: 400 }
      );
    }
    apiKey = rawApiKey.trim();
  }

  const rawPageSize = searchParams.get('pageSize');
  const pageSize = rawPageSize ? Number.parseInt(rawPageSize, 10) : undefined;

  try {
    const albumPage = await listAlbumImages({
      folderId,
      apiKey,
      pageToken,
      query,
      sort,
      pageSize: Number.isFinite(pageSize) ? pageSize : undefined,
    });

    return NextResponse.json(albumPage, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to load media from Google Drive.';

    return NextResponse.json({ error: message }, { status: 502 });
  }
}
