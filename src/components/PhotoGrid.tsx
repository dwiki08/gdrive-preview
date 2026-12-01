'use client';

import { useState } from 'react';
import { Expand, Film, ImageOff, Play } from 'lucide-react';
import type { DriveMediaItem, LayoutMode } from '@/lib/types/drive';
import {
  formatDisplayDate,
  formatDuration,
  stripFileExtension,
} from '@/lib/utils/format';

interface PhotoGridProps {
  items: DriveMediaItem[];
  layoutMode: LayoutMode;
  onSelectItem: (index: number) => void;
}

interface MediaCardProps {
  item: DriveMediaItem;
  index: number;
  layoutMode: LayoutMode;
  onSelect: (index: number) => void;
}

function MediaCard({ item, index, layoutMode, onSelect }: MediaCardProps) {
  const [hasError, setHasError] = useState(false);
  const displayName = stripFileExtension(item.name);
  const dateLabel = formatDisplayDate(item.createdTime);
  const durationLabel = item.kind === 'video' ? formatDuration(item.durationMillis) : null;
  const isLcpCandidate = index < 2;

  const aspectRatioStyle =
    layoutMode === 'masonry' && item.width && item.height
      ? { aspectRatio: `${item.width} / ${item.height}` }
      : undefined;

  return (
    <figure
      className={
        layoutMode === 'masonry' ? 'mb-4 break-inside-avoid' : 'h-full'
      }
    >
      <button
        type="button"
        onClick={() => onSelect(index)}
        aria-label={`Open ${item.kind} ${displayName} in lightbox`}
        className="group relative block w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-left shadow-xs transition duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--foreground)]"
      >
        <div
          style={aspectRatioStyle}
          className={`relative w-full overflow-hidden bg-zinc-200/60 dark:bg-zinc-800/60 ${
            layoutMode === 'grid' ? 'aspect-[4/3]' : 'min-h-[160px]'
          }`}
        >
          {hasError ? (
            <div className="flex h-full min-h-[180px] flex-col items-center justify-center gap-2 p-4 text-center text-xs text-[var(--muted)]">
              {item.kind === 'video' ? (
                <>
                  <Film className="h-7 w-7 opacity-70" aria-hidden="true" />
                  <span className="max-w-[180px] truncate font-medium text-[var(--foreground)]">
                    {displayName}
                  </span>
                  <span>Click to play video</span>
                </>
              ) : (
                <>
                  <ImageOff className="h-6 w-6 opacity-60" aria-hidden="true" />
                  <span>Preview unavailable</span>
                </>
              )}
            </div>
          ) : (
            <img
              src={item.thumbnailUrl}
              alt={displayName}
              width={item.width ?? undefined}
              height={item.height ?? undefined}
              fetchPriority={isLcpCandidate ? 'high' : undefined}
              loading={isLcpCandidate ? undefined : 'lazy'}
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setHasError(true)}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            />
          )}

          {item.kind === 'video' ? (
            <div className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
              <Play className="h-3 w-3 fill-current" aria-hidden="true" />
              <span>{durationLabel ?? 'Video'}</span>
            </div>
          ) : null}

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100" />

          <div className="pointer-events-none absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur-xs transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
            <Expand className="h-4 w-4" aria-hidden="true" />
          </div>

          <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium leading-tight">
                {displayName}
              </p>
              {dateLabel ? (
                <p className="mt-0.5 text-[11px] text-white/75">{dateLabel}</p>
              ) : null}
            </div>
          </figcaption>
        </div>
      </button>
    </figure>
  );
}

export function PhotoGrid({ items, layoutMode, onSelectItem }: PhotoGridProps) {
  if (layoutMode === 'masonry') {
    return (
      <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 xl:columns-4">
        {items.map((item, index) => (
          <MediaCard
            key={item.id}
            item={item}
            index={index}
            layoutMode={layoutMode}
            onSelect={onSelectItem}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((item, index) => (
        <MediaCard
          key={item.id}
          item={item}
          index={index}
          layoutMode={layoutMode}
          onSelect={onSelectItem}
        />
      ))}
    </div>
  );
}
