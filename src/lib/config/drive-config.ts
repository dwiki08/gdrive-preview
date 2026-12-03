import type { SortOption } from '@/lib/types/drive';

/**
 * Single Source of Truth (SSOT) for Google Drive API v3 configuration and URL builders.
 */
export const DRIVE_CONFIG = {
  apiBaseUrl: 'https://www.googleapis.com/drive/v3',
  defaultPageSize: 24,
  maxPageSize: 60,
  thumbnailWidth: 900,
  previewWidth: 2000,
  revalidateSeconds: 300,
} as const;

export const SORT_ORDER_MAP: Record<SortOption, { label: string; apiOrderBy: string }> = {
  newest: { label: 'Newest first', apiOrderBy: 'createdTime desc' },
  oldest: { label: 'Oldest first', apiOrderBy: 'createdTime asc' },
  name_asc: { label: 'Name (A–Z)', apiOrderBy: 'name asc' },
  name_desc: { label: 'Name (Z–A)', apiOrderBy: 'name desc' },
};

export function getOptionalDriveCredentials(): {
  apiKey: string | null;
  folderId: string | null;
} {
  return {
    apiKey: process.env.GOOGLE_DRIVE_API_KEY?.trim() || null,
    folderId: process.env.GOOGLE_DRIVE_FOLDER_ID?.trim() || null,
  };
}

export function resolveDriveApiKey(overrideApiKey?: string | null): string {
  const apiKey = overrideApiKey?.trim() || getOptionalDriveCredentials().apiKey;
  if (!apiKey) {
    throw new Error(
      'Missing Google Drive API key. Set GOOGLE_DRIVE_API_KEY in .env or configure it in Drive Setup.'
    );
  }
  return apiKey;
}

export function resolveDriveCredentials(overrides?: {
  apiKey?: string | null;
  folderId?: string | null;
}): { apiKey: string; folderId: string } {
  const defaults = getOptionalDriveCredentials();
  const apiKey = overrides?.apiKey?.trim() || defaults.apiKey;
  const folderId = overrides?.folderId?.trim() || defaults.folderId;

  if (!apiKey || !folderId) {
    throw new Error(
      'Missing Google Drive configuration. Set GOOGLE_DRIVE_API_KEY and GOOGLE_DRIVE_FOLDER_ID in .env or configure them in Drive Setup.'
    );
  }

  return { apiKey, folderId };
}

export function buildDriveImageUrl(fileId: string, width: number): string {
  return `https://lh3.googleusercontent.com/d/${encodeURIComponent(fileId)}=w${width}`;
}

export function buildDrivePreviewUrl(fileId: string, customApiKey?: string | null): string {
  const params = new URLSearchParams({ mode: 'full' });
  if (customApiKey?.trim()) {
    params.set('apiKey', customApiKey.trim());
  }
  return `/api/media/${encodeURIComponent(fileId)}?${params.toString()}`;
}

export function buildDriveDownloadUrl(fileId: string, customApiKey?: string | null): string {
  const params = new URLSearchParams({ mode: 'download' });
  if (customApiKey?.trim()) {
    params.set('apiKey', customApiKey.trim());
  }
  return `/api/media/${encodeURIComponent(fileId)}?${params.toString()}`;
}
