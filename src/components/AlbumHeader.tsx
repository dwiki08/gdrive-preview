'use client';

import { Columns3, FolderCog, Grid2x2, Images, Search, X } from 'lucide-react';
import { SORT_ORDER_MAP } from '@/lib/config/drive-config';
import type { LayoutMode, SortOption } from '@/lib/types/drive';

interface AlbumHeaderProps {
  albumTitle: string;
  imageCount: number;
  hasMore: boolean;
  isCustomFolder: boolean;
  onOpenFolderSettings: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  sortOrder: SortOption;
  onSortChange: (value: SortOption) => void;
  layoutMode: LayoutMode;
  onLayoutChange: (value: LayoutMode) => void;
  isUpdating: boolean;
}

export function AlbumHeader({
  albumTitle,
  imageCount,
  hasMore,
  isCustomFolder,
  onOpenFolderSettings,
  searchQuery,
  onSearchChange,
  sortOrder,
  onSortChange,
  layoutMode,
  onLayoutChange,
  isUpdating,
}: AlbumHeaderProps) {
  const countLabel = `${imageCount}${hasMore ? '+' : ''} ${imageCount === 1 ? 'item' : 'items'}`;

  return (
    <header className="sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[color-mix(in_oklab,var(--background)_85%,transparent)] backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] shadow-xs">
            <Images className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="truncate text-lg font-semibold tracking-tight sm:text-xl">
                {albumTitle}
              </h1>
              <span className="inline-flex shrink-0 items-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-0.5 text-xs font-medium text-[var(--muted)]">
                {countLabel}
              </span>
            </div>
            <p className="text-xs text-[var(--muted)]">
              Synced from Google Drive
              {isUpdating ? ' • Updating…' : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1 sm:w-64 sm:flex-none">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search photos & videos…"
              aria-label="Search photos and videos by name"
              className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] pr-8 pl-9 text-sm outline-none transition focus:border-zinc-500"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-[var(--muted)] hover:text-[var(--foreground)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <label className="sr-only" htmlFor="album-sort-select">
            Sort photos
          </label>
          <select
            id="album-sort-select"
            value={sortOrder}
            onChange={(event) => onSortChange(event.target.value as SortOption)}
            className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 text-sm outline-none transition focus:border-zinc-500"
          >
            {Object.entries(SORT_ORDER_MAP).map(([key, option]) => (
              <option key={key} value={key}>
                {option.label}
              </option>
            ))}
          </select>

          <div
            role="group"
            aria-label="Gallery layout"
            className="inline-flex h-9 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-0.5"
          >
            <button
              type="button"
              onClick={() => onLayoutChange('masonry')}
              aria-pressed={layoutMode === 'masonry'}
              title="Masonry layout"
              className={`inline-flex h-7.5 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition ${
                layoutMode === 'masonry'
                  ? 'bg-[var(--foreground)] text-[var(--background)]'
                  : 'text-[var(--muted)] hover:text-[var(--foreground)]'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Masonry</span>
            </button>
            <button
              type="button"
              onClick={() => onLayoutChange('grid')}
              aria-pressed={layoutMode === 'grid'}
              title="Uniform grid layout"
              className={`inline-flex h-7.5 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition ${
                layoutMode === 'grid'
                  ? 'bg-[var(--foreground)] text-[var(--background)]'
                  : 'text-[var(--muted)] hover:text-[var(--foreground)]'
              }`}
            >
              <Grid2x2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Grid</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenFolderSettings}
            title="Configure Google Drive folder ID and API key"
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition ${
              isCustomFolder
                ? 'border-[var(--foreground)] bg-[var(--foreground)] text-[var(--background)]'
                : 'border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--foreground)] hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <FolderCog className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Drive Setup</span>
          </button>
        </div>
      </div>
    </header>
  );
}
