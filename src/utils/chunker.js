const TARGET_WORDS = 250;
const MIN_WORDS = 190;
const MAX_WORDS = 310;
const HARD_FALLBACK_WORDS = 360;

// Common abbreviations that end with a period but not a sentence
const ABBREVIATIONS = new Set([
  'mr.',
  'mrs.',
  'ms.',
  'dr.',
  'prof.',
  'sr.',
  'jr.',
  'st.',
  'vs.',
  'etc.',
  'e.g.',
  'i.e.',
  'fig.',
  'no.',
  'vol.',
  'pp.',
]);

function isSentenceEnd(word) {
  // Match punctuation like . ! ? or ..." followed by optional closing quotes/parens
  if (!/[.!?]["')\]]*$/.test(word)) return false;

  const normalized = word.toLowerCase().replace(/["')\]]+$/g, '');
  if (ABBREVIATIONS.has(normalized)) return false;

  // Avoid splitting on single-letter initials like "J." or "U.S."
  if (/^[a-z]\.$/.test(normalized) || /^([a-z]\.){2,}$/.test(normalized)) {
    return false;
  }

  return true;
}

// Splits cleaned book text into ~250-word chunks ending on sentence boundaries
export function chunkBookText(cleanedText) {
  if (!cleanedText) return [];

  // Tokenize into words while remembering each word's end offset in the source text
  const tokens = [];
  const wordRegex = /\S+/g;
  let match;
  while ((match = wordRegex.exec(cleanedText)) !== null) {
    tokens.push({
      word: match[0],
      start: match.index,
      end: match.index + match[0].length,
    });
  }

  if (tokens.length === 0) return [];

  const chunks = [];
  let startTokenIdx = 0;

  while (startTokenIdx < tokens.length) {
    const remaining = tokens.length - startTokenIdx;

    // If remaining text fits nicely in one final chunk, take it all
    if (remaining <= MAX_WORDS) {
      const slice = cleanedText.slice(tokens[startTokenIdx].start).trim();
      if (slice) chunks.push(slice);
      break;
    }

    let bestIdx = -1;
    let bestDistance = Infinity;
    let firstBoundaryAfterMin = -1;

    const searchLimit = Math.min(tokens.length - 1, startTokenIdx + HARD_FALLBACK_WORDS);

    for (let i = startTokenIdx; i <= searchLimit; i++) {
      const wordCount = i - startTokenIdx + 1;
      if (!isSentenceEnd(tokens[i].word)) continue;

      if (wordCount >= MIN_WORDS && wordCount <= MAX_WORDS) {
        const distance = Math.abs(wordCount - TARGET_WORDS);
        if (distance < bestDistance) {
          bestDistance = distance;
          bestIdx = i;
        }
      } else if (wordCount > MAX_WORDS && firstBoundaryAfterMin === -1) {
        firstBoundaryAfterMin = i;
        break;
      }
    }

    let endTokenIdx;
    if (bestIdx !== -1) {
      endTokenIdx = bestIdx;
    } else if (firstBoundaryAfterMin !== -1) {
      endTokenIdx = firstBoundaryAfterMin;
    } else {
      // Fallback for unpunctuated front matter (e.g., cover or table of contents)
      endTokenIdx = Math.min(tokens.length - 1, startTokenIdx + TARGET_WORDS - 1);
    }

    const chunkSlice = cleanedText
      .slice(tokens[startTokenIdx].start, tokens[endTokenIdx].end)
      .trim();

    if (chunkSlice) {
      chunks.push(chunkSlice);
    }

    startTokenIdx = endTokenIdx + 1;
  }

  return chunks;
}
