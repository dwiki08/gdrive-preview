'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, FolderCog } from 'lucide-react';
import Link from 'next/link';
import { DriveSetupForm } from '@/components/DriveSetupForm';
import { getSavedDriveSetup, saveDriveSetup } from '@/lib/storage/drive-setup-storage';

export default function SetupPage() {
  const router = useRouter();
  const [initialValues, setInitialValues] = useState<{
    ready: boolean;
    folderId: string;
    apiKey: string;
  }>({
    ready: false,
    folderId: '',
    apiKey: '',
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = getSavedDriveSetup();
      setInitialValues({
        ready: true,
        folderId: saved.folderId ?? '',
        apiKey: saved.apiKey ?? '',
      });
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const hasSavedSetup = Boolean(initialValues.folderId && initialValues.apiKey);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--background)]">
              <FolderCog className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">
                Google Drive Setup
              </h1>
              <p className="text-xs text-[var(--muted)]">
                Connect your Google Drive API v3 key and public folder ID
              </p>
            </div>
          </div>

          {hasSavedSetup ? (
            <Link
              href="/"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 text-xs font-medium text-[var(--muted)] transition hover:text-[var(--foreground)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Gallery</span>
            </Link>
          ) : null}
        </div>

        {initialValues.ready ? (
          <DriveSetupForm
            key={`${initialValues.folderId}-${initialValues.apiKey}`}
            initialFolderId={initialValues.folderId}
            initialApiKey={initialValues.apiKey}
            submitLabel="Save & Open Album"
            onSuccess={({ folderId, apiKey }) => {
              saveDriveSetup({ folderId, apiKey });
              router.push(`/?folder=${encodeURIComponent(folderId)}`);
            }}
          />
        ) : (
          <div className="space-y-4">
            <div className="h-16 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-16 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800" />
          </div>
        )}
      </div>
    </main>
  );
}
