const FOLDER_ID_PATTERN = /^[a-zA-Z0-9_-]{10,128}$/;
const API_KEY_PATTERN = /^[a-zA-Z0-9_-]{20,128}$/;

/**
 * Extracts and validates a Google Drive folder ID from either a raw ID
 * or a standard Google Drive folder URL.
 */
export function extractDriveFolderId(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return null;
  }

  if (FOLDER_ID_PATTERN.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsedUrl = new URL(trimmed);
    const folderMatch = parsedUrl.pathname.match(/\/folders\/([a-zA-Z0-9_-]{10,128})/);
    if (folderMatch?.[1]) {
      return folderMatch[1];
    }

    const queryId = parsedUrl.searchParams.get('id');
    if (queryId && FOLDER_ID_PATTERN.test(queryId)) {
      return queryId;
    }
  } catch {
    return null;
  }

  return null;
}

export function isValidDriveFolderId(folderId: string): boolean {
  return FOLDER_ID_PATTERN.test(folderId.trim());
}

export function isValidDriveApiKey(apiKey: string): boolean {
  return API_KEY_PATTERN.test(apiKey.trim());
}
