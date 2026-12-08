import TopBar from './TopBar';
import StatsBanner from './StatsBanner';
import BookCard from './BookCard';
import BookImport from './BookImport';
import { computePercentCompleted } from '../utils/storage';

// Home screen layout: TopBar -> StatsBanner -> Book Cards + Import control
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
}) {
  return (
    <div className="min-h-screen flex flex-col bg-brand-bg text-brand-text">
      <TopBar />

      <main className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 flex-1 flex flex-col gap-6">
        <StatsBanner
          userName={stats.userName}
          wpm={stats.wpm}
          totalHours={stats.totalHours}
        />

        <section aria-label="Your books" className="flex flex-col gap-4">
          {isLoadingBooks ? (
            <div className="rounded-2xl bg-brand-surface border border-brand-border p-6 text-sm text-brand-muted">
              Loading your saved books...
            </div>
          ) : (
            books.map((book) => {
              const progress = progressMap[book.id] || {
                startChunkIndex: 0,
                currentChunkIndex: 0,
                charIndex: 0,
              };
              const percentCompleted = computePercentCompleted(book, progress);

              return (
                <BookCard
                  key={book.id}
                  book={book}
                  progress={progress}
                  percentCompleted={percentCompleted}
                  onOpen={onOpenBook}
                  onChangeStartChunk={onChangeStartChunk}
                  onDelete={onDeleteBook}
                />
              );
            })
          )}

          <BookImport
            onImportFile={onImportFile}
            onLoadSample={onLoadSample}
            isImporting={isImporting}
            error={importError}
          />
        </section>
      </main>
    </div>
  );
}
