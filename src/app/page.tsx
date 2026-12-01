import { Suspense } from 'react';
import { AlbumGalleryClient } from '@/components/AlbumGalleryClient';
import { getOptionalDriveCredentials } from '@/lib/config/drive-config';
import { listAlbumImages } from '@/lib/services/google-drive';
import type { AlbumPage } from '@/lib/types/drive';
import { extractDriveFolderId } from '@/lib/utils/drive-folder';

function AlbumSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 h-12 w-64 animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-800" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="aspect-[4/3] animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-800"
          />
        ))}
      </div>
    </div>
  );
}

interface AlbumLoaderProps {
  searchParams: Promise<{ folder?: string | string[] }>;
}

const EMPTY_ALBUM_PAGE: AlbumPage = {
  folder: { id: '', title: 'Drive Album' },
  subfolders: [],
  items: [],
  nextPageToken: null,
};

async function AlbumLoader({ searchParams }: AlbumLoaderProps) {
  const resolvedParams = await searchParams;
  const rawFolder = Array.isArray(resolvedParams.folder)
    ? resolvedParams.folder[0]
    : resolvedParams.folder;
  const customFolderId = rawFolder ? extractDriveFolderId(rawFolder) ?? undefined : undefined;
  const { apiKey: defaultApiKey, folderId: defaultFolderId } = getOptionalDriveCredentials();
  const hasDefaultCredentials = Boolean(defaultApiKey && defaultFolderId);

  let initialPage: AlbumPage = EMPTY_ALBUM_PAGE;
  let initialError: string | null = null;

  if (defaultApiKey && (customFolderId || defaultFolderId)) {
    try {
      initialPage = await listAlbumImages({
        folderId: customFolderId,
        sort: 'newest',
      });
    } catch (error) {
      initialError =
        error instanceof Error
          ? error.message
          : 'Unable to connect to Google Drive API v3.';
    }
  }

  return (
    <AlbumGalleryClient
      initialPage={initialPage}
      defaultFolderId={defaultFolderId ?? ''}
      hasDefaultCredentials={hasDefaultCredentials}
      initialError={initialError}
    />
  );
}

export default function HomePage({ searchParams }: PageProps<'/'>) {
  return (
    <Suspense fallback={<AlbumSkeleton />}>
      <AlbumLoader searchParams={searchParams} />
    </Suspense>
  );
}
