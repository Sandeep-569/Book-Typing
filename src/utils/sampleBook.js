import { cleanBookText } from './textCleanup.js';
import { chunkBookText } from './chunker.js';

// Original placeholder text written for testing cleanup, paragraph breaks, and multi-chunk splitting
const RAW_SAMPLE_TEXT = `Title Page — Typing Practice Guide (Placeholder)

Copyright Notice: Personal Practice Edition — Sample Front Matter.


Chapter 1: Finding Your Steady Rhythm

“Consistency beats intensity,” the quiet studio sign read — reminding every visitor that calm repetition builds lasting skill. When you sit down at your desk, place your fingers lightly on the home row, relax your shoulders, and take one unhurried breath before touching the first key.

Many learners think speed arrives by forcing their hands to move faster. In reality, speed is the natural byproduct of clean accuracy… and zero hesitation. Whenever you mistype a letter, your fingers pause, your eyes dart back, and your rhythm breaks. Slow down just enough to type each word cleanly on the first attempt.

Every paragraph break in this exercise requires only a single keystroke — either Enter or Space — so your hands stay relaxed as you move from one idea to the next. Notice how curly quotes, em-dashes, and ellipses have all been simplified into everyday keyboard characters.

Keep your gaze slightly ahead of your cursor. Reading two or three words forward gives your brain time to prepare the next finger pattern before you arrive there.


Chapter 2: Building Effortless Flow

Soon you will notice familiar words flowing out as single unified motions rather than isolated letters. Short common words like “the,” “and,” “that,” and “with” become automatic chords played smoothly by your fingers.

Do not worry if a complex word slows you down at first — unfamiliar combinations simply ask for a moment of deliberate attention. Type each syllable steadily, trust the backspace key whenever a slip occurs, and return immediately to your natural cadence.

Over several short sessions across the week, small gains compound quietly. Five focused minutes each morning can transform awkward stretches into comfortable territory. You begin to notice punctuation — commas, hyphens, quotation marks — landing right on beat without stealing focus from the story you are reading.

By practicing with long-form prose instead of random word lists, you train both concentration and stamina. Real sentences carry meaning, cadence, and structure, turning every typing session into a calm reading ritual as well.


Chapter 3: Turning Practice Into Habit

When you finish one section and move seamlessly into the next, momentum takes over. Keep your posture upright, your wrists floating lightly rather than pressed hard against the desk edge, and your eyes relaxed.

Measure your progress over days and weeks rather than a single minute. Even modest daily practice steadily raises your baseline speed while keeping errors low. Enjoy the quiet rhythm of keys clicking forward, one clean sentence at a time.`;

export function createSamplePlaceholderBook() {
  const cleaned = cleanBookText(RAW_SAMPLE_TEXT);
  const chunks = chunkBookText(cleaned);

  return {
    id: `sample-placeholder-${Date.now()}`,
    title: 'Typing Practice Guide (Placeholder)',
    format: 'txt',
    chunks,
    totalChunks: chunks.length,
    totalChars: chunks.reduce((sum, c) => sum + c.length, 0),
    createdAt: Date.now(),
  };
}
