import { useEffect, useState } from 'react';

// Modal allowing the user to pick which chunk a book starts from (e.g. skipping EPUB front matter)
export default function StartChunkModal({ book, currentStartChunk, onSelect, onClose }) {
  const [jumpInput, setJumpInput] = useState(String(currentStartChunk + 1));

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const chunks = book?.chunks || [];

  const handleJumpSubmit = (e) => {
    e.preventDefault();
    const num = Number.parseInt(jumpInput, 10);
    if (!Number.isNaN(num) && num >= 1 && num <= chunks.length) {
      onSelect(num - 1);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-brand-text/40 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="start-chunk-modal-title"
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] rounded-2xl bg-brand-surface border border-brand-border shadow-xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-brand-border bg-brand-tint/40 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 id="start-chunk-modal-title" className="text-lg font-semibold text-brand-text truncate">
              Choose Starting Chunk
            </h2>
            <p className="text-xs text-brand-muted truncate">
              {book.title} ({chunks.length} chunks) — skip cover, contents, or front matter
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium text-brand-text hover:bg-brand-tint border border-brand-border transition"
          >
            Close
          </button>
        </div>

        {/* Direct chunk number jump */}
        <form
          onSubmit={handleJumpSubmit}
          className="px-6 py-3 border-b border-brand-border bg-brand-bg/50 flex flex-wrap items-center gap-3"
        >
          <label htmlFor="chunk-number-input" className="text-sm font-medium text-brand-text">
            Jump to chunk #:
          </label>
          <input
            id="chunk-number-input"
            type="number"
            min={1}
            max={chunks.length}
            value={jumpInput}
            onChange={(e) => setJumpInput(e.target.value)}
            className="w-24 rounded-lg border border-brand-border bg-white px-3 py-1.5 text-sm text-brand-text focus:outline-none focus:ring-2 focus:ring-brand-accent"
          />
          <button
            type="submit"
            className="rounded-lg bg-brand-primary hover:bg-brand-accent/90 px-3.5 py-1.5 text-sm font-semibold text-brand-text border border-brand-accent/50 transition"
          >
            Set Start
          </button>
        </form>

        {/* Scrollable list with opening preview of each chunk */}
        <div className="p-4 overflow-y-auto flex-1 flex flex-col gap-2">
          {chunks.map((chunk, idx) => {
            const isSelected = idx === currentStartChunk;
            const snippet = chunk.replace(/\n/g, ' ').slice(0, 140);
            const wordCount = chunk.split(/\s+/).filter(Boolean).length;

            return (
              <button
                key={idx}
                type="button"
                onClick={() => onSelect(idx)}
                className={`w-full text-left rounded-xl p-3.5 border transition ${
                  isSelected
                    ? 'bg-brand-tint border-brand-accent ring-1 ring-brand-accent'
                    : 'bg-white/70 border-brand-border hover:bg-brand-tint/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-brand-text">
                    Chunk {idx + 1}
                    {isSelected && (
                      <span className="ml-2 text-xs font-medium text-brand-muted">
                        (Current start)
                      </span>
                    )}
                  </span>
                  <span className="text-xs text-brand-muted tabular-nums">
                    {wordCount} words
                  </span>
                </div>
                <p className="mt-1 text-xs text-brand-muted line-clamp-2 font-mono">
                  {snippet}
                  {chunk.length > 140 ? '...' : ''}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
