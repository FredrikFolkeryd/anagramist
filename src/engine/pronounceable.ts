/**
 * Pronounceability checker.
 *
 * Determines whether a given string of letters can be read aloud as one or
 * more English-like syllables by attempting to parse it into a sequence of
 * valid (onset? + nucleus + coda?) groups.
 *
 * This is intentionally heuristic — it won't match a dictionary, but it will
 * filter out unpronounceable gibberish like "bxqz" while keeping plausible
 * invented words like "blint" or "grelm".
 */

import {
  VOWELS,
  VOWEL_DIGRAPHS,
  VALID_ONSETS,
  VALID_CODAS,
  isVowel,
} from "./phonotactics";

/** Maximum onset length to try (English max is 3, e.g. "str") */
const MAX_ONSET = 3;
/** Maximum coda length to try */
const MAX_CODA = 4;

/**
 * Try to consume a nucleus (vowel / vowel digraph) starting at `pos`.
 * Returns the index after the nucleus, or -1 if no vowel found.
 */
function consumeNucleus(word: string, pos: number): number {
  if (pos >= word.length) return -1;

  // Try digraph first
  if (pos + 1 < word.length) {
    const pair = word.slice(pos, pos + 2);
    if (VOWEL_DIGRAPHS.has(pair)) return pos + 2;
  }

  // Single vowel
  if (VOWELS.has(word[pos])) return pos + 1;

  return -1;
}

/**
 * Recursively try to parse `word` starting at `pos` into valid syllables.
 * Returns true if the entire remaining string can be consumed.
 */
function parseSyllables(word: string, pos: number): boolean {
  if (pos >= word.length) return true; // consumed everything — success

  // ── 1. Try to consume an onset (longest match first) ──────────────────
  let onsetEnd = pos; // default: zero-length onset (vowel-initial syllable)

  const onsetCandidates: number[] = [pos]; // no onset
  for (let len = 1; len <= MAX_ONSET && pos + len <= word.length; len++) {
    const cluster = word.slice(pos, pos + len);
    if (VALID_ONSETS.has(cluster)) {
      onsetCandidates.push(pos + len);
    }
  }

  // Try each candidate onset (longest first for greedy preference)
  for (let oi = onsetCandidates.length - 1; oi >= 0; oi--) {
    onsetEnd = onsetCandidates[oi];

    // ── 2. Consume a nucleus ────────────────────────────────────────────
    const nucleusEnd = consumeNucleus(word, onsetEnd);
    if (nucleusEnd === -1) continue; // no vowel after this onset — try shorter

    // ── 3. Try to consume a coda (longest valid that still lets the rest
    //       parse). We also try zero-length coda. ────────────────────────
    // Collect consonants after the nucleus
    let consEnd = nucleusEnd;
    while (consEnd < word.length && !isVowel(word[consEnd])) {
      consEnd++;
    }
    const consonantRun = word.slice(nucleusEnd, consEnd);

    // Try splitting the consonant run between coda of this syllable and
    // onset of the next syllable, from longest coda to zero coda.
    for (let codaLen = consonantRun.length; codaLen >= 0; codaLen--) {
      const coda = consonantRun.slice(0, codaLen);

      // Zero-length coda is always valid
      if (codaLen > 0 && !VALID_CODAS.has(coda)) continue;

      const afterCoda = nucleusEnd + codaLen;

      // If we've consumed everything, success
      if (afterCoda >= word.length) return true;

      // Otherwise the remainder must start a new syllable
      if (parseSyllables(word, afterCoda)) return true;
    }
  }

  return false; // no valid parse found
}

/**
 * Check whether `input` is pronounceable as English-like syllables.
 * Only lowercase a-z letters are expected; anything else returns false.
 */
export function isPronounceable(input: string): boolean {
  const word = input.toLowerCase().replace(/[^a-z]/g, "");
  if (word.length === 0) return false;

  // Must contain at least one vowel
  if (![...word].some((ch) => isVowel(ch))) return false;

  return parseSyllables(word, 0);
}
