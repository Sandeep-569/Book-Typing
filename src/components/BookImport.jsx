// Import card for adding .txt or DRM-free .epub files stored locally in IndexedDB
export default function BookImport({ onImportFile, onLoadSample, isImporting, error }) {
  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    onImportFile(file);
    event.target.value = '';
  };

  return (
    <div className="rounded-2xl border-2 border-dashed border-brand-border bg-brand-surface/70 p-5 flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-brand-text">Add a book</h3>
          <p className="text-sm text-brand-muted">
            Import a <code className="font-mono">.txt</code> or DRM-free{' '}
            <code className="font-mono">.epub</code> file from your computer. Saved locally in IndexedDB.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isImporting}
            onClick={onLoadSample}
            className="rounded-xl bg-brand-surface hover:bg-brand-tint text-brand-text font-medium text-sm px-3.5 py-2.5 border border-brand-border shadow-sm transition disabled:opacity-50"
          >
            Load Sample Text
          </button>

          <label
            className={`cursor-pointer inline-flex items-center justify-center rounded-xl bg-brand-primary hover:bg-brand-accent text-black hover:text-white font-semibold text-sm px-4 py-2.5 border border-brand-accent/60 shadow-sm transition ${
              isImporting ? 'opacity-60 pointer-events-none' : ''
            }`}
          >
            <span>{isImporting ? 'Importing...' : 'Import Book'}</span>
            <input
              type="file"
              accept=".txt,.epub"
              disabled={isImporting}
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-rose-300 bg-rose-950/60 border border-rose-700/60 rounded-xl px-4 py-2.5">
          {error}
        </p>
      )}
    </div>
  );
}
