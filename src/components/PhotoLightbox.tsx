'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Film,
  ImageOff,
  RotateCcw,
  X,
} from 'lucide-react';
import type { DriveMediaItem } from '@/lib/types/drive';
import {
  formatDisplayDate,
  formatDuration,
  formatFileSize,
  stripFileExtension,
} from '@/lib/utils/format';

interface PhotoLightboxProps {
  items: DriveMediaItem[];
  selectedIndex: number | null;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

export function PhotoLightbox({
  items,
  selectedIndex,
  onClose,
  onNavigate,
}: PhotoLightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [fallbackState, setFallbackState] = useState<{
    id: string;
    stage: 'thumbnail' | 'failed';
  } | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const isOpen = selectedIndex !== null && selectedIndex >= 0 && selectedIndex < items.length;
  const currentItem = isOpen ? items[selectedIndex] : null;
  const hasPrevious = isOpen && selectedIndex > 0;
  const hasNext = isOpen && selectedIndex < items.length - 1;

  // Open/close native modal dialog in sync with selectedIndex
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Fallback light-dismiss for browsers without native closedby="any" (e.g. Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }

    const isOutside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    let pressedOutside = false;

    const handlePointerDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event);
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  // Arrow-key navigation while lightbox is open
  useEffect(() => {
    if (!isOpen || selectedIndex === null) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft' && hasPrevious) {
        event.preventDefault();
        onNavigate(selectedIndex - 1);
      } else if (event.key === 'ArrowRight' && hasNext) {
        event.preventDefault();
        onNavigate(selectedIndex + 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedIndex, hasPrevious, hasNext, onNavigate]);

  const title = currentItem ? stripFileExtension(currentItem.name) : 'Media preview';
  const sizeLabel = currentItem ? formatFileSize(currentItem.sizeBytes) : null;
  const dateLabel = currentItem ? formatDisplayDate(currentItem.createdTime) : null;
  const durationLabel =
    currentItem?.kind === 'video' ? formatDuration(currentItem.durationMillis) : null;
  const dimensionsLabel =
    currentItem?.width && currentItem?.height
      ? `${currentItem.width} × ${currentItem.height}`
      : null;

  const activeStage =
    currentItem && fallbackState?.id === currentItem.id ? fallbackState.stage : 'primary';

  const activeImageSrc = currentItem
    ? activeStage === 'thumbnail'
      ? currentItem.thumbnailUrl
      : currentItem.previewUrl
    : '';

  const handleMediaError = () => {
    if (!currentItem) return;
    if (currentItem.kind === 'image' && activeStage === 'primary') {
      setFallbackState({ id: currentItem.id, stage: 'thumbnail' });
    } else {
      setFallbackState({ id: currentItem.id, stage: 'failed' });
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="lightbox-title"
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = '';
        }
        onClose();
      }}
      className="m-auto max-h-[92dvh] w-[min(94vw,1120px)] overflow-hidden rounded-2xl border border-white/15 bg-zinc-950 p-0 text-zinc-100 shadow-2xl"
    >
      {currentItem && selectedIndex !== null ? (
        <div className="flex max-h-[92dvh] flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <h1 id="lightbox-title" className="truncate text-sm font-semibold sm:text-base">
                {title}
              </h1>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-zinc-400">
                <span>
                  {selectedIndex + 1} of {items.length}
                </span>
                {durationLabel ? <span>• {durationLabel}</span> : null}
                {dimensionsLabel ? <span>• {dimensionsLabel}</span> : null}
                {sizeLabel ? <span>• {sizeLabel}</span> : null}
                {dateLabel ? <span>• {dateLabel}</span> : null}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {currentItem.kind === 'image' ? (
                <a
                  href={currentItem.originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 text-xs font-medium text-white transition hover:bg-white/20"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Original</span>
                </a>
              ) : null}

              <a
                href={currentItem.downloadUrl}
                download={currentItem.name}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 text-xs font-medium text-white transition hover:bg-white/20"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Download</span>
              </a>

              <form method="dialog">
                <button
                  type="submit"
                  aria-label="Close media preview"
                  autoFocus
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            </div>
          </div>

          <div className="relative flex min-h-[300px] flex-1 items-center justify-center overflow-hidden bg-black p-3 sm:p-6">
            {activeStage === 'failed' ? (
              <div className="flex flex-col items-center gap-3 py-16 text-sm text-zinc-400">
                {currentItem.kind === 'video' ? (
                  <Film className="h-8 w-8 opacity-70" aria-hidden="true" />
                ) : (
                  <ImageOff className="h-8 w-8 opacity-70" aria-hidden="true" />
                )}
                <span>
                  {currentItem.kind === 'video'
                    ? 'Unable to stream video preview.'
                    : 'Unable to load full-resolution preview.'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFallbackState(null);
                    setRetryCount((count) => count + 1);
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 text-xs font-medium text-white transition hover:bg-white/20"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              </div>
            ) : currentItem.kind === 'video' ? (
              <video
                key={`${currentItem.id}-${retryCount}`}
                src={currentItem.previewUrl}
                poster={currentItem.thumbnailUrl}
                controls
                autoPlay
                playsInline
                preload="metadata"
                onError={handleMediaError}
                className="max-h-[74dvh] max-w-full rounded-lg bg-black outline-none"
              />
            ) : (
              <img
                key={`${currentItem.id}-${activeStage}-${retryCount}`}
                src={activeImageSrc}
                alt={title}
                decoding="async"
                referrerPolicy="no-referrer"
                onError={handleMediaError}
                className="max-h-[74dvh] max-w-full rounded-lg object-contain select-none"
              />
            )}

            {hasPrevious ? (
              <button
                type="button"
                onClick={() => onNavigate(selectedIndex - 1)}
                aria-label="Previous item"
                className="absolute top-1/2 left-3 -translate-y-1/2 rounded-full border border-white/15 bg-black/60 p-2.5 text-white backdrop-blur-xs transition hover:bg-black/85"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}

            {hasNext ? (
              <button
                type="button"
                onClick={() => onNavigate(selectedIndex + 1)}
                aria-label="Next item"
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full border border-white/15 bg-black/60 p-2.5 text-white backdrop-blur-xs transition hover:bg-black/85"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
