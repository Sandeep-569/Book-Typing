import { useState } from 'react';

// Book card showing title, completion %, starting chunk selector, and delete action
export default function BookCard({
  book,
  progress,
  percentCompleted,
  onOpen,
  onChangeStartChunk,
  onDelete,
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const totalChunks = book.totalChunks ?? book.chunks?.length ?? 1;
  const startChunk = (progress?.startChunkIndex ?? 0) + 1;
  const rawChunkIdx = progress?.currentChunkIndex ?? 0;
  const isCompleted = rawChunkIdx >= totalChunks;
  const currentChunk = Math.min(rawChunkIdx + 1, totalChunks);

  return (
    <article className="relative rounded-2xl bg-brand-surface border border-brand-border shadow-sm p-5 transition hover:border-brand-accent hover:shadow-md focus-within:ring-2 focus-within:ring-brand-accent">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold text-brand-text truncate">
            {/* Stretched button makes the card clickable while keeping secondary buttons operable */}
            <button
              type="button"
              onClick={() => onOpen(book.id)}
              className="text-left focus:outline-none after:content-[''] after:absolute after:inset-0"
            >
              {book.title}
            </button>
          </h2>
          <p className="mt-1 text-sm text-brand-muted">
            {isCompleted
              ? `Completed (${totalChunks} ${totalChunks === 1 ? 'chunk' : 'chunks'})`
              : `Chunk ${currentChunk} of ${totalChunks}`}
            {startChunk > 1 ? ` (starts at chunk ${startChunk})` : ''}
          </p>
        </div>

        <span className="shrink-0 rounded-full bg-brand-tint border border-brand-primary/50 px-3 py-1 text-sm font-semibold text-brand-primary tabular-nums">
          {percentCompleted.toFixed(1)}%
        </span>
      </div>

      {/* Progress bar */}
      <div
        className="mt-4 h-2.5 w-full rounded-full bg-brand-tint overflow-hidden"
        role="progressbar"
        aria-valuenow={Math.round(percentCompleted)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${book.title} completion`}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand-accent to-brand-primary transition-all duration-300"
          style={{ width: `${Math.min(100, Math.max(0, percentCompleted))}%` }}
        />
      </div>

      {/* Secondary actions elevated above stretched card button */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-brand-muted">
        <span>Click card to resume typing</span>

        <div className="relative z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeStartChunk(book.id)}
            className="rounded-lg px-2.5 py-1 font-medium text-brand-text bg-brand-tint hover:bg-brand-primary/25 border border-brand-border transition"
          >
            Set starting chunk
          </button>

          {book.isPreloaded ? (
            <span className="rounded-lg px-2.5 py-1 font-medium text-brand-muted bg-brand-bg border border-brand-border">
              {book.sourceKey?.startsWith('public-book:') ? 'Public domain' : 'Preloaded from /books'}
            </span>
          ) : confirmDelete ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onDelete(book.id)}
                className="rounded-lg px-2.5 py-1 font-semibold text-rose-300 bg-rose-950/70 hover:bg-rose-900/80 border border-rose-700/60 transition"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg px-2 py-1 font-medium text-brand-muted hover:bg-brand-tint transition"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="rounded-lg px-2.5 py-1 font-medium text-brand-muted hover:text-rose-300 hover:bg-rose-950/50 border border-transparent hover:border-rose-700/50 transition"
            >
              Remove
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
