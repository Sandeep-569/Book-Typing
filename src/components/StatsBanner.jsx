// Persistent stats banner shown at the top of both Home and Typing screens
export default function StatsBanner({
  userName = 'Sandeep',
  wpm = 0,
  totalHours = 0,
  timerStatus = null,
}) {
  return (
    <section
      aria-label="Typing statistics"
      className="w-full rounded-2xl bg-brand-surface border border-brand-border shadow-sm px-6 py-4 flex flex-wrap items-center justify-between gap-4"
    >
      <div className="flex items-center gap-3">
        <div
          aria-hidden="true"
          className="h-10 w-10 rounded-full bg-brand-primary text-brand-text font-bold flex items-center justify-center border border-brand-accent/50"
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

      <div className="flex items-center gap-8">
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
      </div>
    </section>
  );
}
