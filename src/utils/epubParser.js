import JSZip from 'jszip';
import { cleanBookText } from './textCleanup.js';

const BLOCK_TAGS = new Set([
  'ADDRESS',
  'ARTICLE',
  'ASIDE',
  'BLOCKQUOTE',
  'DD',
  'DIV',
  'DL',
  'DT',
  'FIGCAPTION',
  'FIGURE',
  'FOOTER',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'HEADER',
  'HR',
  'LI',
  'MAIN',
  'NAV',
  'OL',
  'P',
  'PRE',
  'SECTION',
  'TABLE',
  'TR',
  'UL',
]);

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'HEAD']);

// Resolve a manifest href relative to the OPF directory
function resolveZipPath(baseDir, href) {
  const cleanHref = decodeURIComponent(href.split('#')[0]);
  const combined = baseDir ? `${baseDir}/${cleanHref}` : cleanHref;
  const parts = [];

  for (const part of combined.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') {
      parts.pop();
    } else {
      parts.push(part);
    }
  }

  return parts.join('/');
}

// Lookup a zip entry even if path casing differs slightly
function findZipEntry(zip, targetPath) {
  const exact = zip.file(targetPath);
  if (exact) return exact;

  const lower = targetPath.toLowerCase();
  const matchName = Object.keys(zip.files).find((name) => name.toLowerCase() === lower);
  return matchName ? zip.file(matchName) : null;
}

// Walk DOM nodes to extract text while keeping block/paragraph boundaries intact
function extractReadableText(node, out) {
  if (!node) return;

  if (node.nodeType === Node.TEXT_NODE) {
    out.push(node.nodeValue || '');
    return;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return;

  const tag = node.tagName.toUpperCase();
  if (SKIP_TAGS.has(tag)) return;

  if (tag === 'BR') {
    out.push('\n');
    return;
  }

  const isBlock = BLOCK_TAGS.has(tag);
  if (isBlock) out.push('\n');

  for (const child of node.childNodes) {
    extractReadableText(child, out);
  }

  if (isBlock) out.push('\n');
}

function parseHtmlToText(markup) {
  const parser = new DOMParser();
  let doc = parser.parseFromString(markup, 'application/xhtml+xml');

  // Fall back to HTML parser if the XHTML document is slightly malformed
  if (doc.querySelector('parsererror')) {
    doc = parser.parseFromString(markup, 'text/html');
  }

  const root = doc.body || doc.documentElement;
  const parts = [];
  extractReadableText(root, parts);
  return parts.join('');
}

// Parses a DRM-free .epub file into { title, text }
export async function parseEpubFile(file) {
  const buffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buffer);

  // Check for DRM encryption (ignore standard font obfuscation algorithms)
  const encryptionFile = findZipEntry(zip, 'META-INF/encryption.xml');
  if (encryptionFile) {
    const encXml = await encryptionFile.async('string');
    const isFontOnly =
      encXml.includes('http://www.idpf.org/2008/embedding') ||
      encXml.includes('http://ns.adobe.com/pdf/enc#RC');
    const hasContentEncryption =
      encXml.includes('CipherData') && !isFontOnly;

    if (hasContentEncryption) {
      throw new Error(
        'This EPUB appears to be DRM-protected. Please import a DRM-free .epub or .txt file.'
      );
    }
  }

  const containerEntry = findZipEntry(zip, 'META-INF/container.xml');
  if (!containerEntry) {
    throw new Error('Invalid EPUB: missing META-INF/container.xml.');
  }

  const containerXml = await containerEntry.async('string');
  const parser = new DOMParser();
  const containerDoc = parser.parseFromString(containerXml, 'application/xml');
  const rootfileEl = containerDoc.querySelector('rootfile');
  const opfPath = rootfileEl?.getAttribute('full-path');

  if (!opfPath) {
    throw new Error('Invalid EPUB: could not find OPF package file.');
  }

  const opfEntry = findZipEntry(zip, opfPath);
  if (!opfEntry) {
    throw new Error('Invalid EPUB: OPF package file is missing.');
  }

  const opfXml = await opfEntry.async('string');
  const opfDoc = parser.parseFromString(opfXml, 'application/xml');
  const opfDir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/')) : '';

  // Read book title from metadata, falling back to filename
  const titleNode = opfDoc.getElementsByTagNameNS('*', 'title')[0] || opfDoc.querySelector('title');
  const fallbackTitle = file.name.replace(/\.epub$/i, '');
  const title = titleNode?.textContent?.trim() || fallbackTitle;

  // Build manifest map: id -> { path, mediaType }
  const manifest = new Map();
  for (const item of opfDoc.querySelectorAll('manifest > item')) {
    const id = item.getAttribute('id');
    const href = item.getAttribute('href');
    const mediaType = item.getAttribute('media-type') || '';
    if (id && href) {
      manifest.set(id, {
        path: resolveZipPath(opfDir, href),
        mediaType,
      });
    }
  }

  // Read spine items in reading order
  const spineItems = Array.from(opfDoc.querySelectorAll('spine > itemref'));
  if (spineItems.length === 0) {
    throw new Error('Invalid EPUB: spine has no readable chapters.');
  }

  const chapterTexts = [];
  for (const itemref of spineItems) {
    const idref = itemref.getAttribute('idref');
    const entryMeta = idref ? manifest.get(idref) : null;
    if (!entryMeta) continue;

    // Only extract HTML/XHTML documents
    const isHtml =
      entryMeta.mediaType.includes('html') ||
      /\.(xhtml|html|htm)$/i.test(entryMeta.path);
    if (!isHtml) continue;

    const zipEntry = findZipEntry(zip, entryMeta.path);
    if (!zipEntry) continue;

    const markup = await zipEntry.async('string');
    const extracted = parseHtmlToText(markup).trim();
    if (extracted) {
      chapterTexts.push(extracted);
    }
  }

  const combined = cleanBookText(chapterTexts.join('\n'));
  if (!combined) {
    throw new Error('No readable text could be extracted from this EPUB.');
  }

  return { title, text: combined };
}

// Format filenames like "atomic_habits.txt" into "Atomic Habits"
function formatFilenameTitle(filename, extRegex) {
  const base = filename.replace(extRegex, '').trim();
  if (!base) return 'Untitled Book';
  if (/^[a-z0-9_-]+$/i.test(base) && /[_-]/.test(base)) {
    return base
      .replace(/[_-]+/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }
  return base;
}

// Parses a plain .txt file into { title, text }
export async function parseTxtFile(file) {
  const raw = await file.text();
  const text = cleanBookText(raw);
  if (!text) {
    throw new Error('This text file appears to be empty.');
  }

  const title = formatFilenameTitle(file.name, /\.txt$/i);
  return { title, text };
}
