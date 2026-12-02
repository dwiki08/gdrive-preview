export type SortOption = 'newest' | 'oldest' | 'name_asc' | 'name_desc';

export type LayoutMode = 'masonry' | 'grid';

export type MediaKind = 'image' | 'video';

export interface DriveMediaItem {
  id: string;
  name: string;
  mimeType: string;
  kind: MediaKind;
  width: number | null;
  height: number | null;
  durationMillis: number | null;
  sizeBytes: number | null;
  createdTime: string | null;
  modifiedTime: string | null;
  thumbnailUrl: string;
  previewUrl: string;
  originalUrl: string;
  downloadUrl: string;
}

export interface DriveFolder {
  id: string;
  name: string;
}

export interface AlbumMetadata {
  id: string;
  title: string;
}

export interface AlbumPage {
  folder: AlbumMetadata;
  subfolders: DriveFolder[];
  items: DriveMediaItem[];
  nextPageToken: string | null;
}
