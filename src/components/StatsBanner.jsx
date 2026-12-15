import { useState } from 'react';

// Persistent stats banner shown at the top of both Home and Typing screens
export default function StatsBanner({
  userName = 'Sandeep',
  wpm = 0,
  totalHours = 0,
  timerStatus = null,
  onResetStats = null,
}) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <section
      aria-label="Typing statistics"
      className="w-full rounded-2xl bg-brand-surface border border-brand-border shadow-sm px-6 py-4 flex flex-wrap items-center justify-between gap-4"
    >
      <div className="flex items-center gap-3">
        <div
          aria-hidden="true"
          className="h-10 w-10 rounded-full bg-brand-primary text-black font-bold flex items-center justify-center border border-brand-accent/60"
        >
          {userName.charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="text-xs uppercase tracking-wider text-brand-muted font-medium">
            Reader
          </p>
          <p className="text-lg font-semibold text-brand-text leading-tight">
            {userName}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-6 sm:gap-8">
        <div className="text-right sm:text-left">
          <p className="text-xs uppercase tracking-wider text-brand-muted font-medium">
            Avg Speed
          </p>
          <p className="text-xl font-bold text-brand-text tabular-nums">
            {Math.round(wpm)} <span className="text-sm font-medium text-brand-muted">WPM</span>
          </p>
        </div>

        <div className="h-8 w-px bg-brand-border" aria-hidden="true" />

        <div className="text-right sm:text-left">
          <p className="text-xs uppercase tracking-wider text-brand-muted font-medium flex items-center gap-1.5 justify-end sm:justify-start">
            <span>Time Typed</span>
            {timerStatus && (
              <span
                title={timerStatus === 'active' ? 'Timer active' : 'Timer paused (idle or unfocused)'}
                className={`inline-block h-2 w-2 rounded-full ${
                  timerStatus === 'active' ? 'bg-emerald-500' : 'bg-brand-border'
                }`}
              />
            )}
          </p>
          <p className="text-xl font-bold text-brand-text tabular-nums">
            {totalHours.toFixed(2)}{' '}
            <span className="text-sm font-medium text-brand-muted">hrs</span>
          </p>
        </div>

        {onResetStats && (
          <div className="flex items-center gap-1.5">
            {confirmReset ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onResetStats();
                    setConfirmReset(false);
                  }}
                  className="rounded-lg px-2.5 py-1 text-xs font-semibold text-rose-300 bg-rose-950/70 hover:bg-rose-900/80 border border-rose-700/60 transition"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg px-2 py-1 text-xs font-medium text-brand-muted hover:bg-brand-tint transition"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="rounded-lg px-2.5 py-1 text-xs font-medium text-brand-muted hover:text-brand-text bg-brand-tint/60 hover:bg-brand-tint border border-brand-border transition"
              >
                Reset stats
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
