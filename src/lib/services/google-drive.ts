import {
  DRIVE_CONFIG,
  SORT_ORDER_MAP,
  buildDriveDownloadUrl,
  buildDriveImageUrl,
  buildDrivePreviewUrl,
  resolveDriveCredentials,
} from '@/lib/config/drive-config';
import type {
  AlbumMetadata,
  AlbumPage,
  DriveFolder,
  DriveMediaItem,
  SortOption,
} from '@/lib/types/drive';

interface RawDriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  createdTime?: string;
  modifiedTime?: string;
  imageMediaMetadata?: {
    width?: number;
    height?: number;
  };
  videoMediaMetadata?: {
    width?: number;
    height?: number;
    durationMillis?: string | number;
  };
}

interface RawDriveListResponse {
  nextPageToken?: string;
  files?: RawDriveFile[];
  error?: {
    code?: number;
    message?: string;
  };
}

interface RawDriveFolderResponse {
  id?: string;
  name?: string;
  error?: {
    code?: number;
    message?: string;
  };
}

function escapeDriveQueryValue(value: string): string {
  return value.replaceAll('\\', '\\\\').replaceAll("'", "\\'");
}

function mapDriveFile(file: RawDriveFile, customApiKey?: string | null): DriveMediaItem {
  const parsedSize = file.size ? Number.parseInt(file.size, 10) : Number.NaN;
  const isVideo = file.mimeType.startsWith('video/');
  const rawDuration = file.videoMediaMetadata?.durationMillis;
  const parsedDuration =
    rawDuration !== undefined ? Number.parseInt(String(rawDuration), 10) : Number.NaN;

  const width = isVideo
    ? (file.videoMediaMetadata?.width ?? null)
    : (file.imageMediaMetadata?.width ?? null);
  const height = isVideo
    ? (file.videoMediaMetadata?.height ?? null)
    : (file.imageMediaMetadata?.height ?? null);

  return {
    id: file.id,
    name: file.name,
    mimeType: file.mimeType,
    kind: isVideo ? 'video' : 'image',
    width,
    height,
    durationMillis: Number.isFinite(parsedDuration) ? parsedDuration : null,
    sizeBytes: Number.isFinite(parsedSize) ? parsedSize : null,
    createdTime: file.createdTime ?? null,
    modifiedTime: file.modifiedTime ?? null,
    thumbnailUrl: buildDriveImageUrl(file.id, DRIVE_CONFIG.thumbnailWidth),
    previewUrl: isVideo
      ? buildDrivePreviewUrl(file.id, customApiKey)
      : buildDriveImageUrl(file.id, DRIVE_CONFIG.previewWidth),
    originalUrl: buildDrivePreviewUrl(file.id, customApiKey),
    downloadUrl: buildDriveDownloadUrl(file.id, customApiKey),
  };
}

export async function getAlbumMetadata(
  customFolderId?: string,
  customApiKey?: string
): Promise<AlbumMetadata> {
  const { apiKey, folderId } = resolveDriveCredentials({
    folderId: customFolderId,
    apiKey: customApiKey,
  });
  const params = new URLSearchParams({
    fields: 'id,name',
    key: apiKey,
  });

  const url = `${DRIVE_CONFIG.apiBaseUrl}/files/${encodeURIComponent(folderId)}?${params.toString()}`;

  try {
    const response = await fetch(url, {
      next: { revalidate: DRIVE_CONFIG.revalidateSeconds },
    });

    if (!response.ok) {
      return { id: folderId, title: 'Media Album' };
    }

    const data = (await response.json()) as RawDriveFolderResponse;
    return {
      id: data.id ?? folderId,
      title: data.name?.trim() || 'Media Album',
    };
  } catch {
    return { id: folderId, title: 'Media Album' };
  }
}

async function listSubfolders(
  folderId: string,
  apiKey: string,
  searchQuery?: string
): Promise<DriveFolder[]> {
  const queryParts = [
    `'${escapeDriveQueryValue(folderId)}' in parents`,
    "mimeType = 'application/vnd.google-apps.folder'",
    'trashed = false',
  ];

  const trimmedSearch = searchQuery?.trim();
  if (trimmedSearch) {
    queryParts.push(`name contains '${escapeDriveQueryValue(trimmedSearch)}'`);
  }

  const params = new URLSearchParams({
    q: queryParts.join(' and '),
    fields: 'files(id,name)',
    orderBy: 'name asc',
    pageSize: '100',
    key: apiKey,
  });

  const url = `${DRIVE_CONFIG.apiBaseUrl}/files?${params.toString()}`;

  try {
    const response = await fetch(url, {
      next: { revalidate: DRIVE_CONFIG.revalidateSeconds },
    });
    if (!response.ok) {
      return [];
    }
    const data = (await response.json()) as RawDriveListResponse;
    return (data.files ?? []).map((folder) => ({
      id: folder.id,
      name: folder.name,
    }));
  } catch {
    return [];
  }
}

export interface ListAlbumImagesOptions {
  folderId?: string;
  apiKey?: string;
  pageToken?: string | null;
  pageSize?: number;
  sort?: SortOption;
  query?: string;
}

export async function listAlbumImages(
  options: ListAlbumImagesOptions = {}
): Promise<AlbumPage> {
  const { apiKey, folderId } = resolveDriveCredentials({
    folderId: options.folderId,
    apiKey: options.apiKey,
  });
  const sort = options.sort && options.sort in SORT_ORDER_MAP ? options.sort : 'newest';
  const pageSize = Math.min(
    Math.max(options.pageSize ?? DRIVE_CONFIG.defaultPageSize, 1),
    DRIVE_CONFIG.maxPageSize
  );

  const queryParts = [
    `'${escapeDriveQueryValue(folderId)}' in parents`,
    "(mimeType contains 'image/' or mimeType contains 'video/')",
    'trashed = false',
  ];

  const trimmedSearch = options.query?.trim();
  if (trimmedSearch) {
    queryParts.push(`name contains '${escapeDriveQueryValue(trimmedSearch)}'`);
  }

  const params = new URLSearchParams({
    q: queryParts.join(' and '),
    fields:
      'nextPageToken,files(id,name,mimeType,size,createdTime,modifiedTime,imageMediaMetadata(width,height),videoMediaMetadata(width,height,durationMillis))',
    orderBy: SORT_ORDER_MAP[sort].apiOrderBy,
    pageSize: String(pageSize),
    key: apiKey,
  });

  if (options.pageToken) {
    params.set('pageToken', options.pageToken);
  }

  const listUrl = `${DRIVE_CONFIG.apiBaseUrl}/files?${params.toString()}`;

  const [folder, subfolders, response] = await Promise.all([
    getAlbumMetadata(folderId, options.apiKey),
    options.pageToken ? Promise.resolve([]) : listSubfolders(folderId, apiKey, trimmedSearch),
    fetch(listUrl, {
      next: { revalidate: DRIVE_CONFIG.revalidateSeconds },
    }),
  ]);

  const data = (await response.json()) as RawDriveListResponse;

  if (!response.ok || data.error) {
    const message =
      data.error?.message || `Google Drive API request failed with status ${response.status}.`;
    throw new Error(message);
  }

  return {
    folder,
    subfolders,
    items: (data.files ?? []).map((file) => mapDriveFile(file, options.apiKey)),
    nextPageToken: data.nextPageToken ?? null,
  };
}
