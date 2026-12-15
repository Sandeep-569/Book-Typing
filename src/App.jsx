import { useCallback, useEffect, useRef, useState } from 'react';
import HomeScreen from './components/HomeScreen';
import TypingScreen from './components/TypingScreen';
import StartChunkModal from './components/StartChunkModal';
import { deleteBook, getAllBooks, saveBook } from './utils/bookDb';
import { parseEpubFile, parseTxtFile } from './utils/epubParser';
import { chunkBookText } from './utils/chunker';
import { createSamplePlaceholderBook } from './utils/sampleBook';
import {
  computeWpm,
  deleteBookProgress,
  loadAllProgress,
  loadStats,
  saveBookProgress,
  saveStats,
} from './utils/storage';

const SAVE_DEBOUNCE_MS = 200;
let preloadInFlight = null;

export default function App() {
  const [books, setBooks] = useState([]);
  const [progressMap, setProgressMap] = useState(() => loadAllProgress());
  const [statsState, setStatsState] = useState(() => loadStats());
  const [sessionStats, setSessionStats] = useState({ correctChars: 0, activeMs: 0 });
  const [activeBookId, setActiveBookId] = useState(null);
  const [chunkModalBookId, setChunkModalBookId] = useState(null);

  const [isLoadingBooks, setIsLoadingBooks] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState('');

  // Keep refs of latest stats/progress so debounced and unload saves never read stale data
  const statsRef = useRef(statsState);
  const progressMapRef = useRef(progressMap);
  const activeBookIdRef = useRef(activeBookId);
  const debounceTimerRef = useRef(null);

  useEffect(() => {
    activeBookIdRef.current = activeBookId;
  }, [activeBookId]);

  useEffect(() => {
    let active = true;

    async function preloadBookSource(existingBooks, { url, filename, titleOverride, sourceKey }) {
      if (existingBooks.some((b) => b.sourceKey === sourceKey)) return null;

      const fileRes = await fetch(url);
      if (!fileRes.ok) return null;

      const blob = await fileRes.blob();
      const file = new File([blob], filename, { type: blob.type });
      const lower = filename.toLowerCase();
      const parsed = lower.endsWith('.epub')
        ? await parseEpubFile(file)
        : await parseTxtFile(file);

      const chunks = chunkBookText(parsed.text);
      if (chunks.length === 0) return null;

      const totalChars = chunks.reduce((sum, c) => sum + c.length, 0);
      const finalTitle = titleOverride || parsed.title;

      // Upgrade an existing manually imported match in place, or skip if already preloaded under another key
      const existingMatch = existingBooks.find(
        (b) => b.totalChars === totalChars && b.totalChunks === chunks.length
      );
      if (existingMatch) {
        if (!existingMatch.sourceKey) {
          await saveBook({
            ...existingMatch,
            sourceKey,
            isPreloaded: true,
            title: finalTitle,
          });
        }
        return null;
      }

      const preloadedBook = {
        id: sourceKey,
        sourceKey,
        isPreloaded: true,
        title: finalTitle,
        format: lower.endsWith('.epub') ? 'epub' : 'txt',
        chunks,
        totalChunks: chunks.length,
        totalChars,
        createdAt: Date.now(),
      };

      await saveBook(preloadedBook);

      if (!progressMapRef.current[preloadedBook.id]) {
        const initProgress = {
          startChunkIndex: 0,
          currentChunkIndex: 0,
          charIndex: 0,
          credited: [],
        };
        progressMapRef.current = {
          ...progressMapRef.current,
          [preloadedBook.id]: initProgress,
        };
        saveBookProgress(preloadedBook.id, initProgress);
      }

      return preloadedBook;
    }

    async function loadAndPreloadBooks() {
      if (!preloadInFlight) {
        preloadInFlight = (async () => {
          const existing = await getAllBooks();

          // 1. Preload built-in copyright-free public-domain books (works on GitHub Pages and locally)
          try {
            const pubRes = await fetch('./books/manifest.json');
            if (pubRes.ok) {
              const entries = await pubRes.json();
              for (const entry of entries) {
                const added = await preloadBookSource(existing, {
                  url: `./books/${encodeURIComponent(entry.filename)}`,
                  filename: entry.filename,
                  titleOverride: entry.title,
                  sourceKey: `public-book:${entry.filename}`,
                });
                if (added) existing.unshift(added);
              }
            }
          } catch {
            // Optional public-domain manifest
          }

          // 2. Preload personal /books files when running locally via Vite
          const isLocalHost =
            window.location.hostname === 'localhost' ||
            window.location.hostname === '127.0.0.1';
          if (isLocalHost) {
            try {
              const localRes = await fetch('/__local_books/manifest.json');
              if (localRes.ok) {
                const filenames = await localRes.json();
                for (const filename of filenames) {
                  const added = await preloadBookSource(existing, {
                    url: `/__local_books/${encodeURIComponent(filename)}`,
                    filename,
                    sourceKey: `local-book:${filename}`,
                  });
                  if (added) existing.unshift(added);
                }
              }
            } catch {
              // Optional local /books middleware
            }
          }
        })();
      }

      await preloadInFlight;
      const currentBooks = await getAllBooks();

      if (active) {
        setProgressMap({ ...progressMapRef.current });
        setBooks(currentBooks);
      }
    }

    loadAndPreloadBooks()
      .catch((err) => {
        if (active) setImportError(err.message || 'Failed to read books from IndexedDB.');
      })
      .finally(() => {
        if (active) setIsLoadingBooks(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const flushSave = useCallback(() => {
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    saveStats(statsRef.current);
    const bookId = activeBookIdRef.current;
    if (bookId && progressMapRef.current[bookId]) {
      saveBookProgress(bookId, progressMapRef.current[bookId]);
    }
  }, []);

  const scheduleDebouncedSave = useCallback(() => {
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      flushSave();
    }, SAVE_DEBOUNCE_MS);
  }, [flushSave]);

  // Flush stats/progress if the page closes while on either screen
  useEffect(() => {
    window.addEventListener('beforeunload', flushSave);
    window.addEventListener('pagehide', flushSave);
    return () => {
      window.removeEventListener('beforeunload', flushSave);
      window.removeEventListener('pagehide', flushSave);
      flushSave();
    };
  }, [flushSave]);

  const persistProgressImmediate = (bookId, nextProgress) => {
    progressMapRef.current = {
      ...progressMapRef.current,
      [bookId]: nextProgress,
    };
    setProgressMap(progressMapRef.current);
    saveBookProgress(bookId, nextProgress);
  };

  const handleImportFile = async (file) => {
    setImportError('');
    setIsImporting(true);

    try {
      const lower = file.name.toLowerCase();
      let parsed;

      if (lower.endsWith('.epub')) {
        parsed = await parseEpubFile(file);
      } else if (lower.endsWith('.txt')) {
        parsed = await parseTxtFile(file);
      } else {
        throw new Error('Unsupported file format. Please choose a .txt or DRM-free .epub file.');
      }

      const chunks = chunkBookText(parsed.text);
      if (chunks.length === 0) {
        throw new Error('Could not find any readable sentences in this file.');
      }

      const newBook = {
        id: `book-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: parsed.title,
        format: lower.endsWith('.epub') ? 'epub' : 'txt',
        chunks,
        totalChunks: chunks.length,
        totalChars: chunks.reduce((sum, c) => sum + c.length, 0),
        createdAt: Date.now(),
      };

      await saveBook(newBook);
      setBooks((prev) => [newBook, ...prev]);

      persistProgressImmediate(newBook.id, {
        startChunkIndex: 0,
        currentChunkIndex: 0,
        charIndex: 0,
        credited: [],
      });
    } catch (err) {
      setImportError(err.message || 'Failed to import book.');
    } finally {
      setIsImporting(false);
    }
  };

  const handleLoadSample = async () => {
    setImportError('');
    setIsImporting(true);
    try {
      const sampleBook = createSamplePlaceholderBook();
      await saveBook(sampleBook);
      setBooks((prev) => [sampleBook, ...prev]);
      persistProgressImmediate(sampleBook.id, {
        startChunkIndex: 0,
        currentChunkIndex: 0,
        charIndex: 0,
        credited: [],
      });
    } catch (err) {
      setImportError(err.message || 'Failed to save sample book.');
    } finally {
      setIsImporting(false);
    }
  };

  const handleDeleteBook = async (bookId) => {
    await deleteBook(bookId);
    deleteBookProgress(bookId);
    const nextMap = { ...progressMapRef.current };
    delete nextMap[bookId];
    progressMapRef.current = nextMap;
    setProgressMap(nextMap);
    setBooks((prev) => prev.filter((b) => b.id !== bookId));
    if (activeBookId === bookId) setActiveBookId(null);
  };

  const handleSelectStartChunk = (chunkIndex) => {
    if (!chunkModalBookId) return;
    const existing = progressMapRef.current[chunkModalBookId] || {
      startChunkIndex: 0,
      currentChunkIndex: 0,
      charIndex: 0,
      credited: [],
    };
    const isBehindNewStart = (existing.currentChunkIndex ?? 0) < chunkIndex;

    persistProgressImmediate(chunkModalBookId, {
      startChunkIndex: chunkIndex,
      currentChunkIndex: isBehindNewStart ? chunkIndex : existing.currentChunkIndex,
      charIndex: isBehindNewStart ? 0 : existing.charIndex ?? 0,
      credited: isBehindNewStart ? [] : existing.credited ?? [],
    });
    setChunkModalBookId(null);
  };

  const handleJumpToChunk = (chunkIndex) => {
    if (!chunkModalBookId) return;
    const existing = progressMapRef.current[chunkModalBookId] || {
      startChunkIndex: 0,
      currentChunkIndex: 0,
      charIndex: 0,
      credited: [],
    };
    const nextStart = Math.min(existing.startChunkIndex ?? 0, chunkIndex);

    persistProgressImmediate(chunkModalBookId, {
      startChunkIndex: nextStart,
      currentChunkIndex: chunkIndex,
      charIndex: 0,
      credited: [],
    });
    setChunkModalBookId(null);
  };

  const handleCorrectNewChar = useCallback(() => {
    const nextStats = {
      ...statsRef.current,
      totalCorrectChars: statsRef.current.totalCorrectChars + 1,
    };
    statsRef.current = nextStats;
    setStatsState(nextStats);
    setSessionStats((prev) => ({ ...prev, correctChars: prev.correctChars + 1 }));
    scheduleDebouncedSave();
  }, [scheduleDebouncedSave]);

  const handleAddActiveTime = useCallback(
    (deltaMs) => {
      if (deltaMs <= 0) return;
      const nextStats = {
        ...statsRef.current,
        totalActiveMs: statsRef.current.totalActiveMs + deltaMs,
      };
      statsRef.current = nextStats;
      setStatsState(nextStats);
      setSessionStats((prev) => ({ ...prev, activeMs: prev.activeMs + deltaMs }));
      scheduleDebouncedSave();
    },
    [scheduleDebouncedSave]
  );

  const handleResetStats = useCallback(() => {
    const freshStats = { userName: 'Sandeep', totalCorrectChars: 0, totalActiveMs: 0 };
    statsRef.current = freshStats;
    setStatsState(freshStats);
    setSessionStats({ correctChars: 0, activeMs: 0 });
    saveStats(freshStats);
  }, []);

  const bannerStats = {
    userName: statsState.userName,
    wpm: computeWpm(statsState.totalCorrectChars, statsState.totalActiveMs),
    totalHours: statsState.totalActiveMs / 3600000,
  };

  const activeBook = books.find((b) => b.id === activeBookId) ?? null;
  const activeProgress = activeBook
    ? progressMap[activeBook.id] || {
        startChunkIndex: 0,
        currentChunkIndex: 0,
        charIndex: 0,
        credited: [],
      }
    : null;

  const modalBook = books.find((b) => b.id === chunkModalBookId) ?? null;

  if (activeBook && activeProgress) {
    const safeChunkIdx = Math.max(
      0,
      Math.min(activeProgress.currentChunkIndex ?? 0, activeBook.chunks.length)
    );

    const handleProgressChange = (chunkIdx, charIdx, creditedRanges) => {
      const current = progressMapRef.current[activeBook.id] || activeProgress;
      const nextProgress = {
        ...current,
        currentChunkIndex: chunkIdx,
        charIndex: charIdx,
        credited: creditedRanges,
      };
      progressMapRef.current = {
        ...progressMapRef.current,
        [activeBook.id]: nextProgress,
      };
      setProgressMap(progressMapRef.current);
      if (charIdx % 5 === 0) {
        flushSave();
      } else {
        scheduleDebouncedSave();
      }
    };

    const handleChunkComplete = (completedChunkIdx) => {
      const current = progressMapRef.current[activeBook.id] || activeProgress;
      const nextChunkIdx = Math.min(completedChunkIdx + 1, activeBook.chunks.length);
      persistProgressImmediate(activeBook.id, {
        ...current,
        currentChunkIndex: nextChunkIdx,
        charIndex: 0,
        credited: [],
      });
      saveStats(statsRef.current);
    };

    return (
      <TypingScreen
        key={`${activeBook.id}-${safeChunkIdx}`}
        book={activeBook}
        chunkIndex={safeChunkIdx}
        initialCharIndex={activeProgress.charIndex ?? 0}
        initialCredited={activeProgress.credited}
        stats={bannerStats}
        sessionStats={sessionStats}
        onCorrectNewChar={handleCorrectNewChar}
        onAddActiveTime={handleAddActiveTime}
        onProgressChange={handleProgressChange}
        onChunkComplete={handleChunkComplete}
        onFlushSave={flushSave}
        onBack={() => {
          flushSave();
          setActiveBookId(null);
        }}
      />
    );
  }

  return (
    <>
      <HomeScreen
        books={books}
        progressMap={progressMap}
        stats={bannerStats}
        isLoadingBooks={isLoadingBooks}
        isImporting={isImporting}
        importError={importError}
        onOpenBook={(bookId) => {
          setSessionStats({ correctChars: 0, activeMs: 0 });
          setActiveBookId(bookId);
        }}
        onChangeStartChunk={(bookId) => setChunkModalBookId(bookId)}
        onDeleteBook={handleDeleteBook}
        onImportFile={handleImportFile}
        onLoadSample={handleLoadSample}
        onResetStats={handleResetStats}
      />

      {modalBook && (
        <StartChunkModal
          book={modalBook}
          currentStartChunk={progressMap[modalBook.id]?.startChunkIndex ?? 0}
          currentChunkIndex={progressMap[modalBook.id]?.currentChunkIndex ?? 0}
          onSetStartChunk={handleSelectStartChunk}
          onJumpToChunk={handleJumpToChunk}
          onClose={() => setChunkModalBookId(null)}
        />
      )}
    </>
  );
}
