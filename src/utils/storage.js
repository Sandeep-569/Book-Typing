const PROGRESS_KEY = 'book_typing_progress_v1';
const STATS_KEY = 'book_typing_stats_v1';

// Load all per-book progress records from localStorage
export function loadAllProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getBookProgress(bookId) {
  const all = loadAllProgress();
  return (
    all[bookId] || {
      startChunkIndex: 0,
      currentChunkIndex: 0,
      charIndex: 0,
      credited: [],
    }
  );
}

export function saveBookProgress(bookId, progress) {
  const all = loadAllProgress();
  all[bookId] = {
    startChunkIndex: progress.startChunkIndex ?? 0,
    currentChunkIndex: progress.currentChunkIndex ?? 0,
    charIndex: progress.charIndex ?? 0,
    credited: progress.credited ?? [],
    updatedAt: Date.now(),
  };
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(all));
}

export function deleteBookProgress(bookId) {
  const all = loadAllProgress();
  delete all[bookId];
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(all));
}

// Expand compact [[start, end], ...] intervals into a Set of character positions
export function rangesToSet(ranges, fallbackEndExclusive = 0) {
  const set = new Set();
  if (Array.isArray(ranges)) {
    for (const [start, end] of ranges) {
      for (let i = start; i <= end; i++) {
        set.add(i);
      }
    }
    return set;
  }

  for (let i = 0; i < fallbackEndExclusive; i++) {
    set.add(i);
  }
  return set;
}

// Compress a Set of character positions into compact [[start, end], ...] intervals
export function setToRanges(set) {
  if (!set || set.size === 0) return [];
  const sorted = Array.from(set).sort((a, b) => a - b);
  const ranges = [];
  let start = sorted[0];
  let end = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === end + 1) {
      end = sorted[i];
    } else {
      ranges.push([start, end]);
      start = sorted[i];
      end = sorted[i];
    }
  }
  ranges.push([start, end]);
  return ranges;
}

// Compute completion % starting from the user's chosen startChunkIndex
export function computePercentCompleted(book, progress) {
  const chunks = book?.chunks || [];
  if (chunks.length === 0) return 0;

  const startIdx = Math.min(progress?.startChunkIndex ?? 0, chunks.length - 1);
  const rawCurrentIdx = progress?.currentChunkIndex ?? startIdx;
  if (rawCurrentIdx >= chunks.length) return 100;

  const currentIdx = Math.max(startIdx, rawCurrentIdx);
  const charIdx = Math.max(0, progress?.charIndex ?? 0);

  let totalCharsFromStart = 0;
  let typedCharsFromStart = 0;

  for (let i = startIdx; i < chunks.length; i++) {
    const len = chunks[i].length;
    totalCharsFromStart += len;
    if (i < currentIdx) {
      typedCharsFromStart += len;
    } else if (i === currentIdx) {
      typedCharsFromStart += Math.min(charIdx, len);
    }
  }

  if (totalCharsFromStart === 0) return 0;
  return (typedCharsFromStart / totalCharsFromStart) * 100;
}

// Split books into active (sorted by completion % descending) and completed sections
export function arrangeBooks(books, progressMap) {
  const enriched = books.map((book, index) => {
    const progress = progressMap[book.id] || {
      startChunkIndex: 0,
      currentChunkIndex: 0,
      charIndex: 0,
    };
    const percentCompleted = computePercentCompleted(book, progress);
    const totalChunks = book.totalChunks ?? book.chunks?.length ?? 0;
    const isCompleted =
      (totalChunks > 0 && (progress.currentChunkIndex ?? 0) >= totalChunks) ||
      percentCompleted >= 100;

    return { book, progress, percentCompleted, isCompleted, index };
  });

  const activeBooks = enriched
    .filter((item) => !item.isCompleted)
    .sort((a, b) => {
      if (b.percentCompleted !== a.percentCompleted) {
        return b.percentCompleted - a.percentCompleted;
      }
      const updatedDiff = (b.progress.updatedAt || 0) - (a.progress.updatedAt || 0);
      if (updatedDiff !== 0) return updatedDiff;
      return a.index - b.index;
    });

  const completedBooks = enriched
    .filter((item) => item.isCompleted)
    .sort((a, b) => {
      const updatedDiff = (b.progress.updatedAt || 0) - (a.progress.updatedAt || 0);
      if (updatedDiff !== 0) return updatedDiff;
      return a.index - b.index;
    });

  return { activeBooks, completedBooks };
}

// Load cumulative typing stats across all sessions
export function loadStats() {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) {
      return { userName: 'Sandeep', totalCorrectChars: 0, totalActiveMs: 0 };
    }
    const parsed = JSON.parse(raw);
    return {
      userName: 'Sandeep',
      totalCorrectChars: Math.max(0, Number(parsed.totalCorrectChars) || 0),
      totalActiveMs: Math.max(0, Number(parsed.totalActiveMs) || 0),
    };
  } catch {
    return { userName: 'Sandeep', totalCorrectChars: 0, totalActiveMs: 0 };
  }
}

export function saveStats(stats) {
  localStorage.setItem(
    STATS_KEY,
    JSON.stringify({
      userName: stats.userName || 'Sandeep',
      totalCorrectChars: Math.max(0, Math.floor(stats.totalCorrectChars || 0)),
      totalActiveMs: Math.max(0, Math.floor(stats.totalActiveMs || 0)),
      updatedAt: Date.now(),
    })
  );
}

// WPM = (correct characters / 5) / active minutes
export function computeWpm(totalCorrectChars, totalActiveMs) {
  if (totalCorrectChars <= 0 || totalActiveMs < 1000) return 0;
  const activeMinutes = totalActiveMs / 60000;
  return totalCorrectChars / 5 / activeMinutes;
}
