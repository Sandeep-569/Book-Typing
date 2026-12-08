# Book Typing

A local-first React + Vite + Tailwind CSS typing practice app where you improve typing speed by typing through books one ~250-word sentence-boundary chunk at a time.

## Features
- **Local storage only**: Book text and chunks live in browser **IndexedDB**; typing progress and cumulative stats live in **localStorage**.
- **Import or preload**: Import `.txt` or DRM-free `.epub` files from your computer, or drop personal books in `/books` (gitignored) to preload them automatically on startup.
- **Starting chunk selector**: Skip cover pages, table of contents, or front matter by choosing any starting chunk.
- **Direct-over-text typing**: Type directly over the text with real-time green/red feedback, Backspace mistake fixing, single-keystroke (`Enter` or `Space`) paragraph breaks, auto-scroll, and disabled paste.
- **Accurate WPM & active timer**: Computes `WPM = (correct characters / 5) / active minutes`, never double-counts Backspace retypes, and pauses automatically after 5 seconds idle or when the tab loses focus.

## Running locally
```bash
npm install
npm run dev
```
