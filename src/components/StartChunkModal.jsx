import { useEffect, useState } from 'react';

// Modal to either set the starting chunk (skip front matter) or jump directly to a chunk
export default function StartChunkModal({
  book,
  currentStartChunk,
  currentChunkIndex,
  onSetStartChunk,
  onJumpToChunk,
  onClose,
}) {
  const [chunkInput, setChunkInput] = useState(String((currentChunkIndex ?? 0) + 1));

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const chunks = book?.chunks || [];

  const parseChunkNumber = () => {
    const num = Number.parseInt(chunkInput, 10);
    if (Number.isNaN(num) || num < 1 || num > chunks.length) return null;
    return num - 1;
  };

  const handleJumpSubmit = (e) => {
    e.preventDefault();
    const idx = parseChunkNumber();
    if (idx !== null) onJumpToChunk(idx);
  };

  const handleSetStartClick = () => {
    const idx = parseChunkNumber();
    if (idx !== null) onSetStartChunk(idx);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="start-chunk-modal-title"
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] rounded-2xl bg-brand-surface border border-brand-primary/60 shadow-xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-brand-border bg-brand-tint flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 id="start-chunk-modal-title" className="text-lg font-semibold text-brand-text truncate">
              Choose Chunk
            </h2>
            <p className="text-xs text-brand-muted truncate">
              {book.title} ({chunks.length} chunks) — jump to any chunk or set where % starts
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium text-brand-text hover:bg-brand-primary/20 border border-brand-border transition"
          >
            Close
          </button>
        </div>

        {/* Direct chunk number jump or start-baseline update */}
        <form
          onSubmit={handleJumpSubmit}
          className="px-6 py-3 border-b border-brand-border bg-brand-bg/70 flex flex-wrap items-center gap-3"
        >
          <label htmlFor="chunk-number-input" className="text-sm font-medium text-brand-text">
            Chunk #:
          </label>
          <input
            id="chunk-number-input"
            type="number"
            min={1}
            max={chunks.length}
            value={chunkInput}
            onChange={(e) => setChunkInput(e.target.value)}
            className="w-24 rounded-lg border border-brand-border bg-black px-3 py-1.5 text-sm text-brand-text focus:outline-none focus:ring-2 focus:ring-brand-primary"
          />
          <button
            type="submit"
            className="rounded-lg bg-brand-primary hover:bg-brand-accent px-3.5 py-1.5 text-sm font-semibold text-black hover:text-white border border-brand-accent/60 transition"
          >
            Jump to Chunk
          </button>
          <button
            type="button"
            onClick={handleSetStartClick}
            className="rounded-lg bg-brand-tint hover:bg-brand-primary/25 px-3.5 py-1.5 text-sm font-medium text-brand-text border border-brand-border transition"
          >
            Set as Start
          </button>
        </form>

        {/* Scrollable list with opening preview of each chunk */}
        <div className="p-4 overflow-y-auto flex-1 flex flex-col gap-2">
          {chunks.map((chunk, idx) => {
            const isStart = idx === currentStartChunk;
            const isCurrent = idx === currentChunkIndex;
            const snippet = chunk.replace(/\n/g, ' ').slice(0, 140);
            const wordCount = chunk.split(/\s+/).filter(Boolean).length;

            return (
              <div
                key={idx}
                className={`w-full rounded-xl p-3.5 border transition ${
                  isCurrent
                    ? 'bg-brand-tint border-brand-primary ring-1 ring-brand-primary'
                    : 'bg-black/60 border-brand-border'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-brand-text">
                      Chunk {idx + 1}
                    </span>
                    <span className="text-xs text-brand-muted tabular-nums">
                      ({wordCount} words)
                    </span>
                    {isCurrent && (
                      <span className="rounded-full bg-brand-primary/20 border border-brand-primary/50 px-2 py-0.5 text-[11px] font-semibold text-brand-primary">
                        Current
                      </span>
                    )}
                    {isStart && (
                      <span className="rounded-full bg-brand-tint border border-brand-border px-2 py-0.5 text-[11px] font-medium text-brand-muted">
                        Start
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSetStartChunk(idx)}
                      className="rounded-lg px-2.5 py-1 text-xs font-medium text-brand-muted hover:text-brand-text bg-brand-surface hover:bg-brand-tint border border-brand-border transition"
                    >
                      Set start
                    </button>
                    <button
                      type="button"
                      onClick={() => onJumpToChunk(idx)}
                      className="rounded-lg px-2.5 py-1 text-xs font-semibold text-black hover:text-white bg-brand-primary hover:bg-brand-accent border border-brand-accent/60 transition"
                    >
                      Jump here
                    </button>
                  </div>
                </div>

                <p className="mt-1.5 text-xs text-brand-muted line-clamp-2 font-mono">
                  {snippet}
                  {chunk.length > 140 ? '...' : ''}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
