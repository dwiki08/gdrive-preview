'use client';

import { useEffect, useRef } from 'react';
import { FolderCog, X } from 'lucide-react';
import { DriveSetupForm } from '@/components/DriveSetupForm';
import type { AlbumPage } from '@/lib/types/drive';

interface FolderSettingsDialogProps {
  isOpen: boolean;
  currentFolderId: string;
  currentApiKey: string;
  defaultFolderId: string;
  hasDefaultCredentials: boolean;
  onClose: () => void;
  onSuccess: (result: {
    folderId: string;
    apiKey: string;
    albumPage: AlbumPage;
  }) => void;
  onResetDefault: () => Promise<void>;
}

export function FolderSettingsDialog({
  isOpen,
  currentFolderId,
  currentApiKey,
  defaultFolderId,
  hasDefaultCredentials,
  onClose,
  onSuccess,
  onResetDefault,
}: FolderSettingsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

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

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="folder-settings-title"
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = '';
        }
        onClose();
      }}
      className="m-auto w-[min(92vw,500px)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-0 text-[var(--foreground)] shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <FolderCog className="h-5 w-5 text-[var(--muted)]" aria-hidden="true" />
          <h1 id="folder-settings-title" className="text-base font-semibold">
            Google Drive Setup
          </h1>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Google Drive setup"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] transition hover:bg-zinc-100 hover:text-[var(--foreground)] dark:hover:bg-zinc-800"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {isOpen ? (
        <div className="px-5 py-5">
          <DriveSetupForm
            key={`${currentFolderId}-${currentApiKey}`}
            initialFolderId={currentFolderId}
            initialApiKey={currentApiKey}
            defaultFolderId={defaultFolderId}
            hasDefaultCredentials={hasDefaultCredentials}
            submitLabel="Save & Load"
            onCancel={onClose}
            onSuccess={(result) => {
              onSuccess(result);
              onClose();
            }}
            onResetDefault={async () => {
              await onResetDefault();
              onClose();
            }}
          />
        </div>
      ) : null}
    </dialog>
  );
}
