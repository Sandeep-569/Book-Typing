import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import TopBar from './TopBar';
import StatsBanner from './StatsBanner';
import { rangesToSet, setToRanges } from '../utils/storage';

const IDLE_PAUSE_MS = 5000;

// Renders text with visible paragraph-break markers so each \n has a clear cursor target
function renderUntypedTail(text) {
  if (!text) return null;
  const parts = text.split('\n');
  return parts.map((segment, idx) => (
    <span key={idx}>
      {segment}
      {idx < parts.length - 1 && (
        <>
          <span className="text-brand-muted/40 text-sm select-none" aria-hidden="true">
            ↵
          </span>
          {'\n'}
        </>
      )}
    </span>
  ));
}

// Typing screen: type directly over the book text with live stats & active-time tracking
export default function TypingScreen({
  book,
  chunkIndex,
  initialCharIndex = 0,
  initialCredited = [],
  stats,
  onCorrectNewChar,
  onAddActiveTime,
  onProgressChange,
  onChunkComplete,
  onFlushSave,
  onBack,
}) {
  const chunks = book?.chunks || [];
  const totalChunks = chunks.length;
  const activeChunk = chunks[chunkIndex] || '';
  const isBookFinished = chunkIndex >= totalChunks;

  // Pre-fill expected chars up to saved position when resuming
  const [typed, setTyped] = useState(() =>
    activeChunk.slice(0, Math.min(initialCharIndex, activeChunk.length))
  );
  const [isFocused, setIsFocused] = useState(true);
  const [isTimerActive, setIsTimerActive] = useState(false);

  // Track which character positions in this chunk have already been credited toward WPM
  const creditedSetRef = useRef(
    rangesToSet(initialCredited, Math.min(initialCharIndex, activeChunk.length))
  );

  // Active typing timer state kept in a ref for exact, jitter-free timing
  const timerRef = useRef({
    active: false,
    lastTickAt: 0,
    lastActivityAt: 0,
  });

  const surfaceRef = useRef(null);
  const scrollBoxRef = useRef(null);
  const cursorRef = useRef(null);

  const pauseTimerAndFlush = useCallback(() => {
    const t = timerRef.current;
    if (t.active) {
      const now = Date.now();
      const cutoff = Math.min(now, t.lastActivityAt + IDLE_PAUSE_MS);
      const deltaMs = Math.max(0, cutoff - t.lastTickAt);
      if (deltaMs > 0) {
        onAddActiveTime?.(deltaMs);
      }
      t.active = false;
      setIsTimerActive(false);
    }
    onFlushSave?.();
  }, [onAddActiveTime, onFlushSave]);

  const markTypingActivity = useCallback(() => {
    if (document.hidden) return;
    const now = Date.now();
    const t = timerRef.current;
    t.lastActivityAt = now;
    if (!t.active) {
      t.active = true;
      t.lastTickAt = now;
      setIsTimerActive(true);
    }
  }, []);

  // Focus the typing surface when this chunk mounts
  useEffect(() => {
    surfaceRef.current?.focus();
  }, []);

  // Tick every 250ms to update live WPM/hours and pause after 5s idle
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      const t = timerRef.current;
      if (!t.active) return;

      const now = Date.now();
      const idleCutoff = t.lastActivityAt + IDLE_PAUSE_MS;

      if (now >= idleCutoff) {
        const remainingMs = Math.max(0, idleCutoff - t.lastTickAt);
        if (remainingMs > 0) {
          onAddActiveTime?.(remainingMs);
        }
        t.active = false;
        setIsTimerActive(false);
        onFlushSave?.();
        return;
      }

      const deltaMs = now - t.lastTickAt;
      t.lastTickAt = now;
      if (deltaMs > 0) {
        onAddActiveTime?.(deltaMs);
      }
    }, 250);

    return () => window.clearInterval(intervalId);
  }, [onAddActiveTime, onFlushSave]);

  // Pause timer and save immediately on tab switch, window blur, page close, or unmount
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        pauseTimerAndFlush();
      }
    };

    const handleWindowBlur = () => {
      pauseTimerAndFlush();
    };

    const handlePageHide = () => {
      pauseTimerAndFlush();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('beforeunload', handlePageHide);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('beforeunload', handlePageHide);
      window.removeEventListener('pagehide', handlePageHide);
      pauseTimerAndFlush();
    };
  }, [pauseTimerAndFlush]);

  // Auto-scroll smoothly inside the typing box so the current line always stays visible
  useLayoutEffect(() => {
    const container = scrollBoxRef.current;
    const cursorEl = cursorRef.current;
    if (!container || !cursorEl) return;

    const containerRect = container.getBoundingClientRect();
    const cursorRect = cursorEl.getBoundingClientRect();

    const paddingTop = containerRect.height * 0.25;
    const paddingBottom = containerRect.height * 0.3;

    if (cursorRect.top < containerRect.top + paddingTop) {
      container.scrollTop += cursorRect.top - (containerRect.top + paddingTop);
    } else if (cursorRect.bottom > containerRect.bottom - paddingBottom) {
      container.scrollTop += cursorRect.bottom - (containerRect.bottom - paddingBottom);
    }
  }, [typed.length, chunkIndex]);

  const wordCount = activeChunk ? activeChunk.split(/\s+/).filter(Boolean).length : 0;
  const cursorPos = typed.length;

  const isCharMatch = (expectedChar, typedChar) => {
    if (expectedChar === '\n') {
      return typedChar === '\n' || typedChar === ' ';
    }
    return typedChar === expectedChar;
  };

  const handleKeyDown = (e) => {
    if (isBookFinished || !activeChunk) return;

    // Block paste shortcuts (Ctrl+V, Cmd+V, Shift+Insert)
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
      e.preventDefault();
      return;
    }
    if (e.shiftKey && e.key === 'Insert') {
      e.preventDefault();
      return;
    }

    // Ignore other modifier shortcuts so browser shortcuts still work
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === 'Backspace') {
      e.preventDefault();
      markTypingActivity();
      if (typed.length > 0) {
        const nextTyped = typed.slice(0, -1);
        setTyped(nextTyped);
        onProgressChange?.(
          chunkIndex,
          nextTyped.length,
          setToRanges(creditedSetRef.current)
        );
      }
      return;
    }

    let inputChar = null;
    if (e.key === 'Enter') {
      inputChar = '\n';
    } else if (e.key.length === 1) {
      inputChar = e.key;
    }

    if (inputChar === null) return;

    // Prevent Space/Enter from scrolling or triggering focused controls
    e.preventDefault();
    markTypingActivity();

    if (cursorPos >= activeChunk.length) return;

    const correct = isCharMatch(activeChunk[cursorPos], inputChar);
    if (correct && !creditedSetRef.current.has(cursorPos)) {
      creditedSetRef.current.add(cursorPos);
      onCorrectNewChar?.();
    }

    const nextTyped = typed + inputChar;
    const nextPos = nextTyped.length;

    if (nextPos >= activeChunk.length) {
      // Flush active time before transitioning automatically to the next chunk
      pauseTimerAndFlush();
      onChunkComplete?.(chunkIndex);
      return;
    }

    setTyped(nextTyped);
    onProgressChange?.(chunkIndex, nextPos, setToRanges(creditedSetRef.current));
  };

  const handlePaste = (e) => {
    e.preventDefault();
  };

  const handleBackClick = () => {
    onProgressChange?.(chunkIndex, typed.length, setToRanges(creditedSetRef.current));
    pauseTimerAndFlush();
    onBack();
  };

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg text-brand-text">
      <TopBar />

      <main className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 flex-1 flex flex-col gap-5">
        <StatsBanner
          userName={stats.userName}
          wpm={stats.wpm}
          totalHours={stats.totalHours}
          timerStatus={isBookFinished ? null : isTimerActive ? 'active' : 'paused'}
        />

        {/* Navigation and chunk metadata */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBackClick}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-surface hover:bg-brand-tint border border-brand-border px-4 py-2 text-sm font-semibold text-brand-text shadow-sm transition"
          >
            <span aria-hidden="true">&larr;</span>
            <span>Back to Home</span>
          </button>

          <div className="text-right">
            <p className="text-sm font-semibold text-brand-text">{book?.title}</p>
            <p className="text-xs text-brand-muted tabular-nums">
              {isBookFinished
                ? `Completed all ${totalChunks} chunks`
                : `Chunk ${chunkIndex + 1} of ${totalChunks} · ${wordCount} words · ${cursorPos}/${activeChunk.length} chars`}
            </p>
          </div>
        </div>

        {/* Direct-over-text focusable typing card (no separate input box) */}
        <section
          ref={surfaceRef}
          tabIndex={0}
          role="textbox"
          aria-label="Book typing area. Start typing directly over the text."
          aria-multiline="true"
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onClick={() => surfaceRef.current?.focus()}
          className="relative rounded-2xl bg-brand-surface border border-brand-border shadow-sm p-6 sm:p-8 flex-1 flex flex-col justify-between gap-4 outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/40 cursor-text"
        >
          {isBookFinished ? (
            <div className="py-16 text-center flex flex-col items-center gap-3">
              <p className="text-2xl font-bold text-brand-text">Book Completed</p>
              <p className="text-sm text-brand-muted max-w-md">
                You reached the end of {book?.title}. You can return home to choose another book or adjust the starting chunk.
              </p>
              <button
                type="button"
                onClick={onBack}
                className="mt-2 rounded-xl bg-brand-primary hover:bg-brand-accent px-5 py-2.5 text-sm font-semibold text-black hover:text-white border border-brand-accent/60 shadow-sm transition"
              >
                Back to Home
              </button>
            </div>
          ) : (
            <>
              {!isFocused && (
                <div className="absolute top-3 right-4 z-10 rounded-full bg-brand-tint border border-brand-primary/60 px-3 py-1 text-xs font-medium text-brand-text shadow-sm">
                  Click anywhere on text to type
                </div>
              )}

              <div
                ref={scrollBoxRef}
                className="max-h-[28rem] overflow-y-auto pr-2 font-mono text-lg leading-relaxed whitespace-pre-wrap select-none"
              >
                {/* Typed characters (green if correct, red if wrong) */}
                {Array.from(typed).map((typedChar, i) => {
                  const expectedChar = activeChunk[i];
                  const correct = isCharMatch(expectedChar, typedChar);
                  const colorClass = correct
                    ? 'text-emerald-400 bg-emerald-500/15'
                    : 'text-rose-300 bg-rose-500/30';

                  if (expectedChar === '\n') {
                    return (
                      <span key={i}>
                        <span className={`${colorClass} text-sm rounded-[2px]`}>↵</span>
                        {'\n'}
                      </span>
                    );
                  }

                  return (
                    <span key={i} className={colorClass}>
                      {expectedChar}
                    </span>
                  );
                })}

                {/* Active cursor character */}
                {cursorPos < activeChunk.length && (
                  <span
                    ref={cursorRef}
                    className="bg-brand-primary text-black border-b-2 border-brand-text shadow-[inset_2px_0_0_#972FFF]"
                  >
                    {activeChunk[cursorPos] === '\n' ? (
                      <>
                        <span className="text-sm">↵</span>
                        {'\n'}
                      </>
                    ) : (
                      activeChunk[cursorPos]
                    )}
                  </span>
                )}

                {/* Untyped remaining characters */}
                <span className="text-brand-muted/75">
                  {renderUntypedTail(activeChunk.slice(cursorPos + 1))}
                </span>
              </div>

              <p className="text-xs text-brand-muted border-t border-brand-border pt-3">
                Type directly over the text &middot; Backspace fixes mistakes &middot; Enter or Space advances paragraph breaks &middot; Timer pauses after 5s idle
              </p>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
