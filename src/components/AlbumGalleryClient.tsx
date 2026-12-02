'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ChevronRight, Folder, FolderCog, ImageOff, Loader2 } from 'lucide-react';
import { AlbumHeader } from '@/components/AlbumHeader';
import { FolderSettingsDialog } from '@/components/FolderSettingsDialog';
import { PhotoGrid } from '@/components/PhotoGrid';
import { PhotoLightbox } from '@/components/PhotoLightbox';
import {
  clearDriveSetup,
  getSavedDriveSetup,
  saveDriveSetup,
} from '@/lib/storage/drive-setup-storage';
import { extractDriveFolderId } from '@/lib/utils/drive-folder';
import type {
  AlbumPage,
  DriveFolder,
  DriveMediaItem,
  LayoutMode,
  SortOption,
} from '@/lib/types/drive';

interface AlbumGalleryClientProps {
  initialPage: AlbumPage;
  defaultFolderId: string;
  hasDefaultCredentials: boolean;
  initialError?: string | null;
}

function syncFolderUrl(
  folderId: string,
  defaultFolderId: string,
  mode: 'replace' | 'push' = 'replace'
) {
  const url = new URL(window.location.href);
  if (!folderId || folderId === defaultFolderId) {
    url.searchParams.delete('folder');
  } else {
    url.searchParams.set('folder', folderId);
  }
  if (mode === 'push') {
    window.history.pushState({ folderId }, '', url.toString());
  } else {
    window.history.replaceState({ folderId }, '', url.toString());
  }
}

export function AlbumGalleryClient({
  initialPage,
  defaultFolderId,
  hasDefaultCredentials,
  initialError = null,
}: AlbumGalleryClientProps) {
  const router = useRouter();
  const [albumTitle, setAlbumTitle] = useState(initialPage.folder.title);
  const [rootFolderId, setRootFolderId] = useState(initialPage.folder.id);
  const [activeFolderId, setActiveFolderId] = useState(initialPage.folder.id);
  const [customApiKey, setCustomApiKey] = useState('');
  const [breadcrumbs, setBreadcrumbs] = useState<DriveFolder[]>(
    initialPage.folder.id
      ? [{ id: initialPage.folder.id, name: initialPage.folder.title }]
      : []
  );
  const [subfolders, setSubfolders] = useState<DriveFolder[]>(initialPage.subfolders);
  const [items, setItems] = useState<DriveMediaItem[]>(initialPage.items);
  const [nextPageToken, setNextPageToken] = useState<string | null>(
    initialPage.nextPageToken
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOption>('newest');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('masonry');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);
  const [isFolderDialogOpen, setIsFolderDialogOpen] = useState(false);

  const didRestoreRef = useRef(false);
  const lastSearchSortRef = useRef({ query: '', sort: 'newest' as SortOption });
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchAlbumPage = useCallback(
    async (params: {
      folderId: string;
      apiKey?: string;
      query: string;
      sort: SortOption;
      pageToken?: string | null;
      append?: boolean;
    }) => {
      if (!params.folderId) {
        return null;
      }

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      if (params.append) {
        setIsLoadingMore(true);
      } else {
        setIsUpdating(true);
      }
      setErrorMessage(null);

      try {
        const searchParams = new URLSearchParams({
          sort: params.sort,
          folderId: params.folderId,
        });
        if (params.query.trim()) {
          searchParams.set('q', params.query.trim());
        }
        if (params.pageToken) {
          searchParams.set('pageToken', params.pageToken);
        }

        const headers: HeadersInit = {};
        if (params.apiKey?.trim()) {
          headers['x-drive-api-key'] = params.apiKey.trim();
        }

        const response = await fetch(`/api/album?${searchParams.toString()}`, {
          signal: controller.signal,
          headers,
        });
        const payload = (await response.json()) as AlbumPage & { error?: string };

        if (!response.ok) {
          throw new Error(payload.error || 'Failed to load media.');
        }

        setAlbumTitle(payload.folder.title);
        setActiveFolderId(payload.folder.id);
        if (!params.append) {
          setSubfolders(payload.subfolders);
        }
        setItems((prev) =>
          params.append ? [...prev, ...payload.items] : payload.items
        );
        setNextPageToken(payload.nextPageToken);
        return payload;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          return null;
        }
        setErrorMessage(
          error instanceof Error ? error.message : 'Unable to load media.'
        );
        return null;
      } finally {
        setIsUpdating(false);
        setIsLoadingMore(false);
      }
    },
    []
  );

  // Restore saved setup from localStorage once on mount, or redirect to /setup when unconfigured
  useEffect(() => {
    if (didRestoreRef.current) {
      return;
    }
    didRestoreRef.current = true;

    const saved = getSavedDriveSetup();

    if (!hasDefaultCredentials && (!saved.folderId || !saved.apiKey)) {
      router.replace('/setup');
      return;
    }

    const url = new URL(window.location.href);
    const rawUrlFolder = url.searchParams.get('folder');
    const urlFolder = rawUrlFolder ? extractDriveFolderId(rawUrlFolder) ?? '' : '';
    const savedRootFolderId = saved.folderId || defaultFolderId || initialPage.folder.id;
    const targetFolderId = urlFolder || saved.folderId || initialPage.folder.id;
    const savedApiKey = saved.apiKey ?? '';

    const shouldFetchSaved =
      Boolean(savedApiKey) ||
      Boolean(targetFolderId && targetFolderId !== initialPage.folder.id);

    if (!shouldFetchSaved) {
      return;
    }

    const timer = window.setTimeout(async () => {
      if (savedApiKey) {
        setCustomApiKey(savedApiKey);
      }
      if (savedRootFolderId) {
        setRootFolderId(savedRootFolderId);
      }
      if (targetFolderId) {
        syncFolderUrl(targetFolderId, savedRootFolderId || defaultFolderId, 'replace');
        const payload = await fetchAlbumPage({
          folderId: targetFolderId,
          apiKey: savedApiKey,
          query: '',
          sort: 'newest',
        });
        if (payload) {
          setBreadcrumbs([{ id: payload.folder.id, name: payload.folder.title }]);
        }
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, [defaultFolderId, fetchAlbumPage, hasDefaultCredentials, initialPage.folder.id, router]);

  // Only re-fetch when searchQuery or sortOrder actually changes
  useEffect(() => {
    if (
      lastSearchSortRef.current.query === searchQuery &&
      lastSearchSortRef.current.sort === sortOrder
    ) {
      return;
    }
    lastSearchSortRef.current = { query: searchQuery, sort: sortOrder };

    if (!activeFolderId) {
      return;
    }

    const timer = window.setTimeout(() => {
      void fetchAlbumPage({
        folderId: activeFolderId,
        apiKey: customApiKey,
        query: searchQuery,
        sort: sortOrder,
      });
    }, 280);

    return () => window.clearTimeout(timer);
  }, [searchQuery, sortOrder, activeFolderId, customApiKey, fetchAlbumPage]);

  // Support browser Back/Forward buttons across subfolders
  useEffect(() => {
    const handlePopState = () => {
      const url = new URL(window.location.href);
      const targetId = url.searchParams.get('folder') || rootFolderId || defaultFolderId;
      if (!targetId) return;

      setSelectedIndex(null);
      setSearchQuery('');
      lastSearchSortRef.current = { query: '', sort: sortOrder };

      void fetchAlbumPage({
        folderId: targetId,
        apiKey: customApiKey,
        query: '',
        sort: sortOrder,
      }).then((payload) => {
        if (!payload) return;
        setBreadcrumbs((prev) => {
          const existingIndex = prev.findIndex((entry) => entry.id === targetId);
          if (existingIndex >= 0) {
            return prev.slice(0, existingIndex + 1);
          }
          return [{ id: payload.folder.id, name: payload.folder.title }];
        });
      });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [customApiKey, defaultFolderId, fetchAlbumPage, rootFolderId, sortOrder]);

  const handleLoadMore = () => {
    if (!nextPageToken || isLoadingMore || !activeFolderId) return;
    void fetchAlbumPage({
      folderId: activeFolderId,
      apiKey: customApiKey,
      query: searchQuery,
      sort: sortOrder,
      pageToken: nextPageToken,
      append: true,
    });
  };

  const navigateToSubfolder = async (targetFolder: DriveFolder) => {
    setSelectedIndex(null);
    setSearchQuery('');
    lastSearchSortRef.current = { query: '', sort: sortOrder };
    syncFolderUrl(targetFolder.id, defaultFolderId, 'push');
    const payload = await fetchAlbumPage({
      folderId: targetFolder.id,
      apiKey: customApiKey,
      query: '',
      sort: sortOrder,
    });
    if (payload) {
      setBreadcrumbs((prev) => {
        const existingIndex = prev.findIndex((entry) => entry.id === targetFolder.id);
        if (existingIndex >= 0) {
          return prev.slice(0, existingIndex + 1);
        }
        return [...prev, { id: payload.folder.id, name: payload.folder.title }];
      });
    }
  };

  const handleSetupSuccess = (result: {
    folderId: string;
    apiKey: string;
    albumPage: AlbumPage;
  }) => {
    saveDriveSetup({ folderId: result.folderId, apiKey: result.apiKey });
    setCustomApiKey(result.apiKey);
    setRootFolderId(result.albumPage.folder.id);
    setActiveFolderId(result.albumPage.folder.id);
    setAlbumTitle(result.albumPage.folder.title);
    setBreadcrumbs([
      { id: result.albumPage.folder.id, name: result.albumPage.folder.title },
    ]);
    setSubfolders(result.albumPage.subfolders);
    setItems(result.albumPage.items);
    setNextPageToken(result.albumPage.nextPageToken);
    setSearchQuery('');
    lastSearchSortRef.current = { query: '', sort: sortOrder };
    setSelectedIndex(null);
    setErrorMessage(null);
    syncFolderUrl(result.albumPage.folder.id, defaultFolderId, 'replace');
  };

  const handleResetDefault = async () => {
    clearDriveSetup();
    setCustomApiKey('');
    setRootFolderId(defaultFolderId);
    setSearchQuery('');
    lastSearchSortRef.current = { query: '', sort: sortOrder };
    setSelectedIndex(null);
    syncFolderUrl(defaultFolderId, defaultFolderId, 'replace');

    const payload = await fetchAlbumPage({
      folderId: defaultFolderId,
      apiKey: '',
      query: '',
      sort: sortOrder,
    });
    if (payload) {
      setBreadcrumbs([{ id: payload.folder.id, name: payload.folder.title }]);
    }
  };

  const isCustomConfig =
    (defaultFolderId ? rootFolderId !== defaultFolderId : Boolean(rootFolderId)) ||
    Boolean(customApiKey);

  return (
    <div className="flex min-h-screen flex-col">
      <AlbumHeader
        albumTitle={albumTitle}
        imageCount={items.length}
        hasMore={Boolean(nextPageToken)}
        isCustomFolder={isCustomConfig}
        onOpenFolderSettings={() => setIsFolderDialogOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        sortOrder={sortOrder}
        onSortChange={setSortOrder}
        layoutMode={layoutMode}
        onLayoutChange={setLayoutMode}
        isUpdating={isUpdating}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {breadcrumbs.length > 1 ? (
          <nav aria-label="Folder breadcrumbs" className="mb-5 flex flex-wrap items-center gap-2 text-sm">
            <button
              type="button"
              onClick={() => void navigateToSubfolder(breadcrumbs[breadcrumbs.length - 2])}
              className="inline-flex h-7.5 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 text-xs font-medium text-[var(--foreground)] shadow-xs transition hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>
            <div className="flex flex-wrap items-center gap-1.5">
              {breadcrumbs.map((crumb, index) => {
                const isCurrent = index === breadcrumbs.length - 1;
                return (
                  <div key={crumb.id} className="flex items-center gap-1.5">
                    {index > 0 ? (
                      <ChevronRight className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden="true" />
                    ) : null}
                    {isCurrent ? (
                      <span className="font-medium text-[var(--foreground)]">
                        {crumb.name}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void navigateToSubfolder(crumb)}
                        className="rounded-md px-1.5 py-0.5 text-[var(--muted)] transition hover:bg-zinc-200/60 hover:text-[var(--foreground)] dark:hover:bg-zinc-800/60"
                      >
                        {crumb.name}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </nav>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400"
          >
            {errorMessage}
          </div>
        ) : null}

        {subfolders.length > 0 ? (
          <section aria-label="Subfolders" className="mb-6">
            <h2 className="mb-3 text-xs font-semibold tracking-wider text-[var(--muted)] uppercase">
              Folders ({subfolders.length})
            </h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {subfolders.map((folder) => (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => void navigateToSubfolder(folder)}
                  className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3.5 py-2.5 text-left text-sm font-medium shadow-xs transition hover:-translate-y-0.5 hover:border-zinc-400 hover:shadow-sm dark:hover:border-zinc-600"
                >
                  <Folder className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden="true" />
                  <span className="truncate">{folder.name}</span>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {!activeFolderId && !isUpdating ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-6 py-20 text-center">
            <FolderCog className="mb-3 h-10 w-10 text-[var(--muted)]" aria-hidden="true" />
            <h2 className="text-base font-semibold">Configure Google Drive</h2>
            <p className="mt-1 max-w-md text-sm text-[var(--muted)]">
              Enter your Google Drive API key and public folder ID to load your album.
            </p>
            <button
              type="button"
              onClick={() => router.push('/setup')}
              className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--foreground)] px-4 text-xs font-medium text-[var(--background)] transition hover:opacity-90"
            >
              <FolderCog className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Go to Setup</span>
            </button>
          </div>
        ) : items.length === 0 && subfolders.length === 0 && !isUpdating ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-6 py-20 text-center">
            <ImageOff className="mb-3 h-10 w-10 text-[var(--muted)]" aria-hidden="true" />
            <h2 className="text-base font-semibold">No media found</h2>
            <p className="mt-1 max-w-sm text-sm text-[var(--muted)]">
              {searchQuery
                ? `No photos, videos, or folders match "${searchQuery}". Try another search term.`
                : 'This Google Drive folder does not contain any visible photos, videos, or subfolders.'}
            </p>
          </div>
        ) : items.length > 0 ? (
          <PhotoGrid
            items={items}
            layoutMode={layoutMode}
            onSelectItem={(index) => setSelectedIndex(index)}
          />
        ) : null}

        {nextPageToken ? (
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={handleLoadMore}
              disabled={isLoadingMore}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-5 text-sm font-medium shadow-xs transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-zinc-800"
            >
              {isLoadingMore ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Loading more…</span>
                </>
              ) : (
                <span>Load more media</span>
              )}
            </button>
          </div>
        ) : null}
      </main>

      <PhotoLightbox
        items={items}
        selectedIndex={selectedIndex}
        onClose={() => setSelectedIndex(null)}
        onNavigate={(nextIndex) => setSelectedIndex(nextIndex)}
      />

      <FolderSettingsDialog
        isOpen={isFolderDialogOpen}
        currentFolderId={rootFolderId}
        currentApiKey={customApiKey}
        defaultFolderId={defaultFolderId}
        hasDefaultCredentials={hasDefaultCredentials}
        onClose={() => setIsFolderDialogOpen(false)}
        onSuccess={handleSetupSuccess}
        onResetDefault={handleResetDefault}
      />
    </div>
  );
}
