import fs from 'node:fs';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Serves personal files from the gitignored /books directory without bundling them
function localBooksPlugin() {
  const booksDir = path.resolve(process.cwd(), 'books');

  const middleware = (req, res, next) => {
    const reqPath = (req.url || '').split('?')[0];
    if (!reqPath.startsWith('/__local_books/')) {
      return next();
    }

    const item = reqPath.slice('/__local_books/'.length);

    if (item === 'manifest.json') {
      let files = [];
      if (fs.existsSync(booksDir)) {
        files = fs
          .readdirSync(booksDir, { withFileTypes: true })
          .filter((entry) => entry.isFile() && /\.(txt|epub)$/i.test(entry.name))
          .map((entry) => entry.name)
          .sort();
      }
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(files));
      return;
    }

    const safeName = path.basename(decodeURIComponent(item));
    const fullPath = path.join(booksDir, safeName);

    if (!/\.(txt|epub)$/i.test(safeName) || !fs.existsSync(fullPath)) {
      res.statusCode = 404;
      res.end('Not found');
      return;
    }

    const isEpub = safeName.toLowerCase().endsWith('.epub');
    res.setHeader(
      'Content-Type',
      isEpub ? 'application/epub+zip' : 'text/plain; charset=utf-8'
    );
    fs.createReadStream(fullPath).pipe(res);
  };

  return {
    name: 'local-books-preloader',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), localBooksPlugin()],
  server: {
    host: true,
    port: 5173,
  },
});
