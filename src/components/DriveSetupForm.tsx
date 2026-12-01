'use client';

import { useState } from 'react';
import { Eye, EyeOff, Loader2, RotateCcw } from 'lucide-react';
import type { AlbumPage } from '@/lib/types/drive';
import { extractDriveFolderId, isValidDriveApiKey } from '@/lib/utils/drive-folder';

interface DriveSetupFormProps {
  initialFolderId?: string;
  initialApiKey?: string;
  defaultFolderId?: string;
  hasDefaultCredentials?: boolean;
  submitLabel?: string;
  onSuccess: (result: {
    folderId: string;
    apiKey: string;
    albumPage: AlbumPage;
  }) => void;
  onCancel?: () => void;
  onResetDefault?: () => Promise<void>;
}

export function DriveSetupForm({
  initialFolderId = '',
  initialApiKey = '',
  defaultFolderId = '',
  hasDefaultCredentials = false,
  submitLabel = 'Save & Continue',
  onSuccess,
  onCancel,
  onResetDefault,
}: DriveSetupFormProps) {
  const [folderInput, setFolderInput] = useState(initialFolderId);
  const [apiKeyInput, setApiKeyInput] = useState(initialApiKey);
  const [showApiKey, setShowApiKey] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsedFolderId = extractDriveFolderId(folderInput);
    if (!parsedFolderId) {
      setErrorMessage(
        'Enter a valid Google Drive folder ID or a full drive.google.com/drive/folders/... URL.'
      );
      return;
    }

    const trimmedApiKey = apiKeyInput.trim();
    if (!trimmedApiKey) {
      setErrorMessage('Google Drive API Key is required.');
      return;
    }

    if (!isValidDriveApiKey(trimmedApiKey)) {
      setErrorMessage('Enter a valid Google Drive API key.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const searchParams = new URLSearchParams({
        folderId: parsedFolderId,
        sort: 'newest',
      });

      const response = await fetch(`/api/album?${searchParams.toString()}`, {
        headers: {
          'x-drive-api-key': trimmedApiKey,
        },
      });
      const payload = (await response.json()) as AlbumPage & { error?: string };

      if (!response.ok) {
        throw new Error(
          payload.error || 'Unable to access this Google Drive folder with the provided API key.'
        );
      }

      onSuccess({
        folderId: payload.folder.id,
        apiKey: trimmedApiKey,
        albumPage: payload,
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to verify Google Drive credentials.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = async () => {
    if (!onResetDefault) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await onResetDefault();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to reset to default folder.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const isCustomConfig =
    (defaultFolderId ? initialFolderId !== defaultFolderId : Boolean(initialFolderId)) ||
    Boolean(initialApiKey);

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="drive-folder-input"
          className="block text-sm font-medium"
        >
          Folder ID or Share URL <span className="text-red-500">*</span>
        </label>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Paste a public Google Drive folder ID or sharing link (&ldquo;Anyone with the link&rdquo;).
        </p>
        <input
          id="drive-folder-input"
          type="text"
          required
          autoFocus
          value={folderInput}
          onChange={(event) => {
            setFolderInput(event.target.value);
            if (errorMessage) setErrorMessage(null);
          }}
          placeholder="e.g. 1AIIHKnik81qR8NIJwnR9kdltY96cfDHd"
          className="mt-2 h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--background)] px-3 font-mono text-sm outline-none transition focus:border-zinc-500"
        />
      </div>

      <div>
        <label
          htmlFor="drive-api-key-input"
          className="block text-sm font-medium"
        >
          Google Drive API Key <span className="text-red-500">*</span>
        </label>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Required. Your API key is stored locally in your browser&apos;s localStorage.
        </p>
        <div className="relative mt-2">
          <input
            id="drive-api-key-input"
            type={showApiKey ? 'text' : 'password'}
            required
            value={apiKeyInput}
            onChange={(event) => {
              setApiKeyInput(event.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
            placeholder="AIzaSy..."
            autoComplete="off"
            className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--background)] pr-10 pl-3 font-mono text-sm outline-none transition focus:border-zinc-500"
          />
          <button
            type="button"
            onClick={() => setShowApiKey((visible) => !visible)}
            aria-label={showApiKey ? 'Hide API key' : 'Show API key'}
            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            {showApiKey ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400"
        >
          {errorMessage}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        {isCustomConfig && hasDefaultCredentials && onResetDefault ? (
          <button
            type="button"
            onClick={handleReset}
            disabled={isSubmitting}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 text-xs font-medium text-[var(--muted)] transition hover:text-[var(--foreground)] disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset to default</span>
          </button>
        ) : (
          <span className="text-xs text-[var(--muted)]">
            Stored in browser localStorage
          </span>
        )}

        <div className="flex items-center gap-2">
          {onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="inline-flex h-9 items-center rounded-lg border border-[var(--border-subtle)] px-3.5 text-xs font-medium transition hover:bg-zinc-100 disabled:opacity-50 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
          ) : null}
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--foreground)] px-4 text-xs font-medium text-[var(--background)] transition hover:opacity-90 disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>Verifying…</span>
              </>
            ) : (
              <span>{submitLabel}</span>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
