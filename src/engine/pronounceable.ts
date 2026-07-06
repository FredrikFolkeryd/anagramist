/**
 * Pronounceability checker — phoneme-aware, position-sensitive.
 *
 * Two-phase approach:
 *   1. Convert grapheme string → candidate phoneme sequences (ambiguous
 *      graphemes like "th" produce branches for /θ/ and /ð/).
 *   2. For each candidate phoneme sequence, attempt to parse it into valid
 *      syllables with positional onset/coda constraints and sandhi rules
 *      at syllable boundaries.
 *
 * A word is pronounceable if ANY candidate parse succeeds.
 *
 * Performance: limited to ≤10 grapheme letters; branching is pruned
 * aggressively and cached.
 */

import {
  GRAPHEME_TO_PHONEMES,
  MAX_GRAPHEME_LEN,
  isVowelPhoneme,
  isConsonantPhoneme,
  isVowelLetter,
} from "./phonemes";

import {
  VALID_ONSETS,
  MEDIAL_ONSETS,
  FINAL_CODAS,
  MEDIAL_CODAS,
  isValidBoundary,
} from "./phonotactics";

// ─────────────────────────────────────────────────────────────────────────────
// Phase 1: Grapheme → Phoneme conversion
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Maximum number of phoneme-sequence branches to explore.
 * Keeps worst-case bounded — most words produce very few branches.
 */
const MAX_BRANCHES = 64;

/**
 * Segment a grapheme string into candidate phoneme-sequence arrays.
 *
 * Uses longest-match-first with backtracking and produces multiple
 * alternatives when a grapheme has >1 phoneme reading.
 *
 * Returns an array of phoneme-string arrays, e.g. for "th" →
 * [["θ"], ["ð"]].
 */
function graphemesToPhonemes(word: string): string[][] {
  const results: string[][] = [];

  function backtrack(pos: number, current: string[]): void {
    if (results.length >= MAX_BRANCHES) return;
    if (pos >= word.length) {
      results.push([...current]);
      return;
    }

    // Try graphemes from longest to shortest
    const maxLen = Math.min(MAX_GRAPHEME_LEN, word.length - pos);
    let matched = false;

    for (let len = maxLen; len >= 1; len--) {
      const slice = word.slice(pos, pos + len);

      for (const [grapheme, phonemes] of GRAPHEME_TO_PHONEMES) {
        if (grapheme !== slice) continue;

        matched = true;
        for (const phoneme of phonemes) {
          // A phoneme string may represent a cluster (e.g. "str" → "str").
          // We split it into individual phonemes for the syllable parser.
          const split = splitPhonemeCluster(phoneme);
          current.push(...split);
          backtrack(pos + len, current);
          current.splice(current.length - split.length, split.length);

          if (results.length >= MAX_BRANCHES) return;
        }
        break; // first matching grapheme entry wins for this length
      }

      if (matched) break; // don't try shorter lengths if we found a match
    }

    // If nothing matched (shouldn't happen for a-z), skip one char
    if (!matched) {
      backtrack(pos + 1, current);
    }
  }

  backtrack(0, []);
  return results;
}

// ── Known multi-char IPA units (must match phonemes.ts inventory) ───────────

const MULTI_CHAR_IPA = [
  "tʃ", "dʒ", "eɪ", "oʊ", "aɪ", "ɔɪ", "aʊ", "ŋk",
  "ʃr", "ʃl", "θr", "θl",
  "skr", "skl", "skw", "spl", "spr", "str",
  "ɡr", "ɡl", "ɡw",
  "hw",
  "bl", "br", "kl", "kr", "dr", "dw", "fl", "fr",
  "pl", "pr", "sl", "sm", "sn", "sp", "st", "sk", "sw", "sf",
  "tr", "tw", "kw",
];

/**
 * Split a phoneme cluster string like "str" into individual phonemes
 * ["s", "t", "r"]. Respects multi-character phonemes like "tʃ".
 */
function splitPhonemeCluster(cluster: string): string[] {
  const result: string[] = [];
  let i = 0;
  while (i < cluster.length) {
    let found = false;
    // Try matching multi-char phonemes: affricates, diphthongs, ŋ
    for (const mc of ["tʃ", "dʒ", "eɪ", "oʊ", "aɪ", "ɔɪ", "aʊ", "ŋ"]) {
      if (cluster.startsWith(mc, i)) {
        result.push(mc);
        i += mc.length;
        found = true;
        break;
      }
    }
    if (!found) {
      result.push(cluster[i]);
      i++;
    }
  }
  return result;
}

// ─────────────────────────────────────────────────────────────────────────────
// Phase 2: Syllable parsing over phoneme sequences
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Parse a phoneme array into valid syllables.
 *
 * Returns true if the entire array can be consumed as a sequence of well-
 * formed syllables respecting positional constraints and sandhi.
 *
 * `syllableIndex` tracks which syllable we're on (0 = initial).
 */
function parseSyllables(
  phonemes: string[],
  pos: number,
  syllableIndex: number,
  memo: Map<string, boolean>,
): boolean {
  if (pos >= phonemes.length) return true;

  const key = `${pos}:${syllableIndex}`;
  if (memo.has(key)) return memo.get(key)!;

  const isInitial = syllableIndex === 0;
  const onsetSet = isInitial ? VALID_ONSETS : MEDIAL_ONSETS;

  // ── 1. Try to consume an onset ──────────────────────────────────────────
  // Collect onset candidates: 0 phonemes (vowel-initial) up to 3
  const maxOnset = Math.min(3, phonemes.length - pos);
  const onsetCandidates: number[] = [0]; // zero-length onset

  for (let len = 1; len <= maxOnset; len++) {
    const cluster = phonemes.slice(pos, pos + len).join("");
    if (onsetSet.has(cluster)) {
      onsetCandidates.push(len);
    }
  }

  // Try longest onset first
  for (let oi = onsetCandidates.length - 1; oi >= 0; oi--) {
    const onsetLen = onsetCandidates[oi];
    const afterOnset = pos + onsetLen;

    // ── 2. Consume a nucleus (one or more vowel phonemes) ──────────────
    if (afterOnset >= phonemes.length) continue;

    const nucleusEnd = consumeNucleus(phonemes, afterOnset);
    if (nucleusEnd === -1) continue;

    // ── 3. Consume a coda, splitting consonant run between this
    //       syllable's coda and next syllable's onset ────────────────────

    // Collect trailing consonant phonemes
    let consEnd = nucleusEnd;
    while (consEnd < phonemes.length && isConsonantPhoneme(phonemes[consEnd])) {
      consEnd++;
    }
    const numCons = consEnd - nucleusEnd;

    // Determine if this is the final syllable (no vowels after the consonant run)
    const hasMoreVowels = phonemes.slice(consEnd).some(isVowelPhoneme);
    const isFinal = !hasMoreVowels;

    if (isFinal) {
      // All remaining consonants become the coda
      const codaStr = phonemes.slice(nucleusEnd, consEnd).join("");
      const codaSet = FINAL_CODAS;

      if (numCons === 0 || codaSet.has(codaStr)) {
        if (consEnd >= phonemes.length) {
          memo.set(key, true);
          return true;
        }
      }
    }

    // Try splitting: coda of length 0..numCons, remainder → next onset
    for (let codaLen = numCons; codaLen >= 0; codaLen--) {
      const codaStr = phonemes.slice(nucleusEnd, nucleusEnd + codaLen).join("");
      const afterCoda = nucleusEnd + codaLen;

      // Validate coda
      if (codaLen > 0) {
        const codaSet = afterCoda >= phonemes.length ? FINAL_CODAS : MEDIAL_CODAS;
        if (!codaSet.has(codaStr)) continue;
      }

      // If we consumed everything, success
      if (afterCoda >= phonemes.length) {
        memo.set(key, true);
        return true;
      }

      // Validate sandhi at the boundary: coda ↔ next onset
      // Peek at what the next onset might start with
      const nextPhoneme = phonemes[afterCoda];
      if (codaLen > 0 && isConsonantPhoneme(nextPhoneme)) {
        if (!isValidBoundary(codaStr, nextPhoneme)) continue;
      }

      // Recurse for next syllable
      if (parseSyllables(phonemes, afterCoda, syllableIndex + 1, memo)) {
        memo.set(key, true);
        return true;
      }
    }
  }

  memo.set(key, false);
  return false;
}

/**
 * Consume a vowel nucleus starting at `pos`.
 * Returns index after the nucleus, or -1 if no vowel phoneme found.
 * Handles diphthongs (which are single phonemes in our inventory like "eɪ")
 * as well as sequences of monophthongs.
 */
function consumeNucleus(phonemes: string[], pos: number): number {
  if (pos >= phonemes.length) return -1;
  if (!isVowelPhoneme(phonemes[pos])) return -1;

  // Consume the first vowel phoneme
  let end = pos + 1;

  // Allow one additional vowel phoneme for hiatus (e.g. "ia" in "dial")
  // but keep it conservative — at most 2 vowel phonemes per nucleus
  if (end < phonemes.length && isVowelPhoneme(phonemes[end])) {
    end++;
  }

  return end;
}

// ─────────────────────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Check whether `input` is pronounceable as English-like syllables.
 *
 * Converts graphemes to phoneme candidates, then validates each candidate
 * against positional phonotactic rules with sandhi.
 */
export function isPronounceable(input: string): boolean {
  const word = input.toLowerCase().replace(/[^a-z]/g, "");
  if (word.length === 0) return false;

  // Quick reject: must contain at least one vowel letter
  if (![...word].some(isVowelLetter)) return false;

  // Convert to phoneme candidates
  const candidates = graphemesToPhonemes(word);
  if (candidates.length === 0) return false;

  // Try each candidate phoneme sequence
  for (const phonemes of candidates) {
    // Must contain at least one vowel phoneme
    if (!phonemes.some(isVowelPhoneme)) continue;

    const memo = new Map<string, boolean>();
    if (parseSyllables(phonemes, 0, 0, memo)) {
      return true;
    }
  }

  return false;
}
