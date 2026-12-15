import TopBar from './TopBar';
import StatsBanner from './StatsBanner';
import BookCard from './BookCard';
import BookImport from './BookImport';
import { arrangeBooks } from '../utils/storage';

// Home screen layout: TopBar -> StatsBanner -> Active Books (by % desc) -> Import -> Completed
export default function HomeScreen({
  books,
  progressMap,
  stats,
  isLoadingBooks,
  isImporting,
  importError,
  onOpenBook,
  onChangeStartChunk,
  onDeleteBook,
  onImportFile,
  onLoadSample,
  onResetStats,
}) {
  const { activeBooks, completedBooks } = arrangeBooks(books, progressMap);

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg text-brand-text">
      <TopBar />

      <main className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 flex-1 flex flex-col gap-6">
        <StatsBanner
          userName={stats.userName}
          wpm={stats.wpm}
          totalHours={stats.totalHours}
          onResetStats={onResetStats}
        />

        <section aria-label="Your books" className="flex flex-col gap-4">
          {isLoadingBooks ? (
            <div className="rounded-2xl bg-brand-surface border border-brand-border p-6 text-sm text-brand-muted">
              Loading your saved books...
            </div>
          ) : (
            activeBooks.map(({ book, progress, percentCompleted }) => (
              <BookCard
                key={book.id}
                book={book}
                progress={progress}
                percentCompleted={percentCompleted}
                onOpen={onOpenBook}
                onChangeStartChunk={onChangeStartChunk}
                onDelete={onDeleteBook}
              />
            ))
          )}

          <BookImport
            onImportFile={onImportFile}
            onLoadSample={onLoadSample}
            isImporting={isImporting}
            error={importError}
          />
        </section>

        {!isLoadingBooks && completedBooks.length > 0 && (
          <section aria-label="Completed books" className="flex flex-col gap-4 pt-2">
            <div className="flex items-center gap-3">
              <h2 className="text-xs uppercase tracking-wider text-brand-muted font-semibold">
                Completed ({completedBooks.length})
              </h2>
              <div className="h-px flex-1 bg-brand-border" aria-hidden="true" />
            </div>

            {completedBooks.map(({ book, progress, percentCompleted }) => (
              <BookCard
                key={book.id}
                book={book}
                progress={progress}
                percentCompleted={percentCompleted}
                onOpen={onOpenBook}
                onChangeStartChunk={onChangeStartChunk}
                onDelete={onDeleteBook}
              />
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
