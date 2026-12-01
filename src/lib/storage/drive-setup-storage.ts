import { isValidDriveApiKey, isValidDriveFolderId } from '@/lib/utils/drive-folder';

export const DRIVE_STORAGE_KEYS = {
  folderId: 'gdrive_album_folder_id',
  apiKey: 'gdrive_album_api_key',
} as const;

export interface SavedDriveSetup {
  folderId: string;
  apiKey: string;
}

export function getSavedDriveSetup(): {
  folderId: string | null;
  apiKey: string | null;
} {
  if (typeof window === 'undefined') {
    return { folderId: null, apiKey: null };
  }

  const rawFolderId = window.localStorage.getItem(DRIVE_STORAGE_KEYS.folderId)?.trim() ?? '';
  const rawApiKey = window.localStorage.getItem(DRIVE_STORAGE_KEYS.apiKey)?.trim() ?? '';

  return {
    folderId: rawFolderId && isValidDriveFolderId(rawFolderId) ? rawFolderId : null,
    apiKey: rawApiKey && isValidDriveApiKey(rawApiKey) ? rawApiKey : null,
  };
}

export function saveDriveSetup(setup: Partial<SavedDriveSetup>): void {
  if (typeof window === 'undefined') return;

  if (setup.folderId !== undefined) {
    const trimmed = setup.folderId.trim();
    if (trimmed) {
      window.localStorage.setItem(DRIVE_STORAGE_KEYS.folderId, trimmed);
    } else {
      window.localStorage.removeItem(DRIVE_STORAGE_KEYS.folderId);
    }
  }

  if (setup.apiKey !== undefined) {
    const trimmed = setup.apiKey.trim();
    if (trimmed) {
      window.localStorage.setItem(DRIVE_STORAGE_KEYS.apiKey, trimmed);
    } else {
      window.localStorage.removeItem(DRIVE_STORAGE_KEYS.apiKey);
    }
  }
}

export function clearDriveSetup(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(DRIVE_STORAGE_KEYS.folderId);
  window.localStorage.removeItem(DRIVE_STORAGE_KEYS.apiKey);
}
