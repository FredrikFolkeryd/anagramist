/**
 * English phonotactic constraints — phoneme-level, position-sensitive.
 *
 * Syllable structure: (Onset) + Nucleus + (Coda)
 *
 * Onsets and codas are validated at the **phoneme** level (IPA strings).
 * Three positional contexts are distinguished:
 *   • INITIAL  — the first syllable of a word
 *   • MEDIAL   — non-initial, non-final syllable
 *   • FINAL    — the last syllable (or the only syllable)
 *
 * Sandhi rules govern which coda→onset transitions are legal at syllable
 * boundaries within a word.
 *
 * Sources:
 *   - Wikipedia "English phonology" § Phonotactics (onset/coda tables)
 *   - Ranglish (FrederickRoman) onset.ts / coda.ts / nucleus.ts
 *   - Wikipedia "Sandhi" § English
 */

import { isVowelPhoneme, isConsonantPhoneme } from "./phonemes";

// ─────────────────────────────────────────────────────────────────────────────
// Vowel / consonant helpers (re-exported for backward compat)
// ─────────────────────────────────────────────────────────────────────────────

const VOWEL_LETTERS = new Set(["a", "e", "i", "o", "u"]);
export function isVowel(ch: string): boolean {
  return VOWEL_LETTERS.has(ch.toLowerCase());
}
export function isConsonant(ch: string): boolean {
  const lower = ch.toLowerCase();
  return lower >= "a" && lower <= "z" && !VOWEL_LETTERS.has(lower);
}

// ─────────────────────────────────────────────────────────────────────────────
// Valid ONSETS (phoneme-level clusters that can begin a syllable)
// ─────────────────────────────────────────────────────────────────────────────
// Based on the full Wikipedia English phonotactics onset table + Ranglish.
// Every entry is a string of IPA phoneme(s) concatenated (e.g. "str").
// Multi-phoneme clusters use the same IPA symbols as the phonemes module.

/** Onsets valid in word-initial and medial positions. */
export const VALID_ONSETS: ReadonlySet<string> = new Set([
  // ── single consonants (all except /ŋ/) ──
  "p", "b", "t", "d", "k", "ɡ",
  "tʃ", "dʒ",
  "f", "v", "θ", "ð", "s", "z", "ʃ", "ʒ", "h",
  "m", "n",
  "l", "r", "j", "w",

  // ── stop + approximant ──
  "pl", "bl", "kl", "ɡl",
  "pr", "br", "tr", "dr", "kr", "ɡr",
  "tw", "dw", "kw", "ɡw",

  // ── voiceless fricative + approximant ──
  "fl", "sl", "θl", "ʃl",
  "fr", "θr", "ʃr",
  "sw", "hw",

  // ── /s/ + voiceless stop ──
  "sp", "st", "sk",

  // ── /s/ + nasal ──
  "sm", "sn",

  // ── /s/ + voiceless fricative ──
  "sf",

  // ── /s/ + voiceless stop + approximant ──
  "spl", "skl", "spr", "str", "skr", "skw",
]);

/** Additional onsets that only appear after the first syllable (medial). */
const MEDIAL_ONLY_ONSETS: ReadonlySet<string> = new Set([
  // Ambisyllabic / resyllabification cases — these are rare but possible
  // as medial onsets when the preceding coda is completed.
  "ŋ",   // only medially after vowel (e.g. singer /sɪŋ.ər/ → ŋ onset not real,
         // but we allow /ə/ after ŋ coda, so ŋ never actually starts an onset)
]);

/** All onsets valid in medial position = base + medial-only. */
export const MEDIAL_ONSETS: ReadonlySet<string> = new Set([
  ...VALID_ONSETS,
  ...MEDIAL_ONLY_ONSETS,
]);

// ─────────────────────────────────────────────────────────────────────────────
// Valid CODAS (phoneme-level clusters that can end a syllable)
// ─────────────────────────────────────────────────────────────────────────────

/** Codas valid in word-final position (the full English coda inventory). */
export const FINAL_CODAS: ReadonlySet<string> = new Set([
  // ── singles (all consonants except /h, w, j/) ──
  "p", "b", "t", "d", "k", "ɡ",
  "tʃ", "dʒ",
  "f", "v", "θ", "ð", "s", "z", "ʃ", "ʒ",
  "m", "n", "ŋ",
  "l", "r",

  // ── lateral + stop/affricate ──
  "lp", "lb", "lt", "ld", "ltʃ", "ldʒ", "lk",

  // ── /r/ + stop/affricate ──
  "rp", "rb", "rt", "rd", "rtʃ", "rdʒ", "rk", "rɡ",

  // ── lateral + fricative ──
  "lf", "lv", "lθ", "ls", "lz", "lʃ",

  // ── /r/ + fricative ──
  "rf", "rv", "rθ", "rð", "rs", "rz", "rʃ",

  // ── lateral + nasal ──
  "lm", "ln",

  // ── /r/ + nasal or lateral ──
  "rm", "rn", "rl",

  // ── nasal + homorganic stop/affricate ──
  "mp", "nt", "nd", "ntʃ", "ndʒ", "ŋk",

  // ── nasal + fricative ──
  "mf", "mθ", "nθ", "ns", "nz", "ŋθ",

  // ── voiceless fricative + voiceless stop ──
  "ft", "sp", "st", "sk",

  // ── two voiceless fricatives ──
  "fθ",

  // ── two voiceless stops ──
  "pt", "kt",

  // ── stop + fricative ──
  "pθ", "ps", "ts", "dθ", "ks",

  // ── lateral + two consonants ──
  "lpt", "lps", "lfθ", "lst", "lks",

  // ── /r/ + two consonants ──
  "rmθ", "rpt", "rps", "rts", "rst", "rkt",

  // ── nasal + homorganic stop + stop/fricative ──
  "mpt", "mps", "nts", "ntθ", "ŋkt", "ŋks",

  // ── three obstruents ──
  "ksθ", "kst",
]);

/**
 * Codas valid in medial position (before another syllable).
 * A subset of FINAL_CODAS: we exclude clusters that only arise from
 * morphological suffixes (e.g. /ksθ/, /kst/, /ntθ/) and complex
 * three+ phoneme clusters that would leave no valid following onset.
 */
export const MEDIAL_CODAS: ReadonlySet<string> = new Set([
  // singles
  "p", "b", "t", "d", "k", "ɡ",
  "tʃ", "dʒ",
  "f", "v", "θ", "ð", "s", "z", "ʃ", "ʒ",
  "m", "n", "ŋ",
  "l", "r",

  // two-consonant medial codas
  "lp", "lb", "lt", "ld", "lk",
  "lf", "lv", "lθ", "ls",
  "lm", "ln",
  "rp", "rb", "rt", "rd", "rk", "rɡ",
  "rf", "rv", "rθ", "rs",
  "rm", "rn", "rl",
  "mp", "nt", "nd", "ŋk",
  "mf", "nθ", "ns",
  "ft", "sp", "st", "sk",
  "pt", "kt",
]);

// ─────────────────────────────────────────────────────────────────────────────
// Nucleus (vowel phonemes that can be syllable nuclei)
// ─────────────────────────────────────────────────────────────────────────────

export { isVowelPhoneme, isConsonantPhoneme };

// ─────────────────────────────────────────────────────────────────────────────
// Sandhi — boundary validation between adjacent syllables
// ─────────────────────────────────────────────────────────────────────────────

/** Obstruents (stops, fricatives, affricates) partitioned by voicing. */
const VOICELESS_OBSTRUENTS: ReadonlySet<string> = new Set([
  "p", "t", "k", "tʃ", "f", "θ", "s", "ʃ",
]);
const VOICED_OBSTRUENTS: ReadonlySet<string> = new Set([
  "b", "d", "ɡ", "dʒ", "v", "ð", "z", "ʒ",
]);

/**
 * Validate a coda→onset boundary for inner-word sandhi constraints.
 *
 * Returns `true` if the transition from `coda` to `onset` is phonotactically
 * legal within a word.
 *
 * Rules implemented:
 * 1. /h/ never in coda, /ŋ/ never in onset (structural — already enforced
 *    by the coda/onset sets, but double-checked here).
 * 2. Voicing agreement: a voiceless obstruent coda should not be directly
 *    followed by a voiced obstruent onset, and vice versa — unless separated
 *    by a sonorant. We check only the boundary phonemes.
 * 3. Nasal place assimilation is *permitted* — /n/ before /p,b/ is okay
 *    (realized as [m]), /n/ before /k,ɡ/ is okay (realized as [ŋ]).
 * 4. Geminate (identical) boundary consonants are permitted.
 * 5. Two stops at the boundary with different place are marginal — allowed
 *    if voicing matches (e.g. /kt/ in "doctor"), disallowed otherwise.
 */
export function isValidBoundary(codaPhonemes: string, onsetPhonemes: string): boolean {
  // Empty coda or onset: always fine
  if (codaPhonemes.length === 0 || onsetPhonemes.length === 0) return true;

  // Extract the last phoneme of the coda and the first phoneme of the onset.
  // Phonemes can be multi-char (e.g. "tʃ", "dʒ", "ŋ"), so we parse carefully.
  const lastCoda = extractLastPhoneme(codaPhonemes);
  const firstOnset = extractFirstPhoneme(onsetPhonemes);

  if (!lastCoda || !firstOnset) return true; // can't parse → permissive

  // Rule 1: structural prohibitions
  if (lastCoda === "h" || lastCoda === "w" || lastCoda === "j") return false;
  if (firstOnset === "ŋ") return false;

  // Rule 2: voicing clash between obstruents
  const lastVoiceless = VOICELESS_OBSTRUENTS.has(lastCoda);
  const lastVoiced = VOICED_OBSTRUENTS.has(lastCoda);
  const firstVoiceless = VOICELESS_OBSTRUENTS.has(firstOnset);
  const firstVoiced = VOICED_OBSTRUENTS.has(firstOnset);

  if (lastVoiceless && firstVoiced) return false;
  if (lastVoiced && firstVoiceless) return false;

  return true;
}

// ─────────────────────────────────────────────────────────────────────────────
// IPA string phoneme extraction helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Known multi-character IPA phonemes (affricates, velar nasal). */
const MULTI_CHAR_PHONEMES = ["tʃ", "dʒ", "ŋ", "eɪ", "oʊ", "aɪ", "ɔɪ", "aʊ"];

/** Extract the first phoneme from an IPA string. */
function extractFirstPhoneme(ipa: string): string | null {
  if (ipa.length === 0) return null;
  for (const mp of MULTI_CHAR_PHONEMES) {
    if (ipa.startsWith(mp)) return mp;
  }
  return ipa[0];
}

/** Extract the last phoneme from an IPA string. */
function extractLastPhoneme(ipa: string): string | null {
  if (ipa.length === 0) return null;
  for (const mp of MULTI_CHAR_PHONEMES) {
    if (ipa.endsWith(mp)) return mp;
  }
  return ipa[ipa.length - 1];
}
