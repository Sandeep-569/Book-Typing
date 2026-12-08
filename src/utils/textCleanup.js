// Converts typographic characters and irregular spacing into standard keyboard characters
export function cleanBookText(rawText) {
  if (!rawText) return '';

  let text = rawText
    // Normalize line endings first
    .replace(/\r\n?/g, '\n')
    // Curly double quotes -> straight double quote
    .replace(/[\u201C\u201D\u201E\u201F\u00AB\u00BB]/g, '"')
    // Curly single quotes, apostrophes, primes -> straight apostrophe
    .replace(/[\u2018\u2019\u201A\u201B\u2039\u203A\u2032]/g, "'")
    // Em-dashes, en-dashes, horizontal bars, minus signs -> single hyphen
    .replace(/[\u2014\u2013\u2015\u2212]/g, '-')
    // Ellipsis -> three dots
    .replace(/\u2026/g, '...')
    // Common ligatures
    .replace(/\uFB00/g, 'ff')
    .replace(/\uFB01/g, 'fi')
    .replace(/\uFB02/g, 'fl')
    .replace(/\uFB03/g, 'ffi')
    .replace(/\uFB04/g, 'ffl')
    // Common symbols -> ASCII equivalents
    .replace(/[\u2022\u25E6\u25AA\u00B7]/g, '-')
    .replace(/\u00D7/g, 'x')
    .replace(/\u00F7/g, '/')
    .replace(/\u00BD/g, '1/2')
    .replace(/\u00BC/g, '1/4')
    .replace(/\u00BE/g, '3/4')
    .replace(/[\u00A9\u00AE\u2122]/g, '')
    // Strip zero-width characters and soft hyphens
    .replace(/(\u00AD|\u200B|\u200C|\u200D|\uFEFF)/g, '')
    // Normalize accented characters (e.g. cafe, naive) so standard keyboards can type them
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    // Non-breaking and exotic spaces/tabs -> standard space
    .replace(/[\u00A0\u2000-\u200A\u202F\u205F\u3000\t\v\f]/g, ' ');

  // Collapse multiple spaces into one, trim spaces around newlines, and keep single \n for paragraph breaks
  text = text
    .replace(/ {2,}/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();

  return text;
}
