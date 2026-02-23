/**
 * English phonotactic constraints for pronounceability checking.
 *
 * A syllable in English roughly follows the pattern:
 *   (Onset) + Nucleus + (Coda)
 *
 * - Onset:  zero or more consonants that can legally start a syllable
 * - Nucleus: a vowel (or vowel cluster)
 * - Coda:   zero or more consonants that can legally end a syllable
 *
 * We model this with lookup sets so that the syllable parser can quickly
 * decide whether a consonant cluster is valid in a given position.
 */

// ── Vowels ──────────────────────────────────────────────────────────────────
export const VOWELS = new Set(["a", "e", "i", "o", "u"]);

// Common vowel digraphs that count as a single nucleus
export const VOWEL_DIGRAPHS = new Set([
  "ai", "au", "ay",
  "ea", "ee", "ei", "eu", "ey",
  "ia", "ie", "io",
  "oa", "oe", "oi", "oo", "ou", "ow", "oy",
  "ua", "ue", "ui",
]);

// ── Valid onsets (consonant clusters that can START a syllable) ──────────────
//    Includes single consonants + common English clusters.
export const VALID_ONSETS = new Set([
  // singles
  "b", "c", "d", "f", "g", "h", "j", "k", "l", "m",
  "n", "p", "q", "r", "s", "t", "v", "w", "x", "y", "z",
  // bl, br, cl, cr, …
  "bl", "br", "ch", "cl", "cr", "dr", "dw",
  "fl", "fr", "gh", "gl", "gn", "gr",
  "kn", "kr",
  "ph", "pl", "pr",
  "qu",
  "sc", "sh", "sk", "sl", "sm", "sn", "sp", "sq", "st", "sw",
  "th", "tr", "tw",
  "wh", "wr",
  // three-letter onsets
  "chr", "phr",
  "sch", "scr", "shr", "spl", "spr", "squ", "str",
  "thr",
]);

// ── Valid codas (consonant clusters that can END a syllable) ─────────────────
export const VALID_CODAS = new Set([
  // singles
  "b", "c", "d", "f", "g", "k", "l", "m",
  "n", "p", "r", "s", "t", "v", "x", "z",
  // digraphs
  "ch", "ck", "ct", "ft", "gh",
  "lb", "lc", "ld", "lf", "lk", "lm", "ln", "lp", "ls", "lt", "lv", "lz",
  "mb", "mp", "ms", "mt",
  "nc", "nd", "ng", "nk", "ns", "nt", "nz",
  "ph", "ps", "pt",
  "rb", "rc", "rd", "rf", "rg", "rk", "rl", "rm", "rn", "rp", "rs", "rt", "rv", "rz",
  "sh", "sk", "sm", "sp", "ss", "st",
  "th", "ts",
  "xt", "xth",
  "zz",
  // trigraphs
  "cts", "lch", "lks", "lms", "lps", "lts",
  "mps", "mpt",
  "nce", "nch", "ncs", "nds", "ngs", "nks", "nse", "nts", "ntz",
  "rbs", "rch", "rds", "rks", "rls", "rms", "rns", "rps", "rsh", "rst", "rth", "rts",
  "sks", "sts",
  "tch", "ths",
]);

// ── Helpers ─────────────────────────────────────────────────────────────────

export function isVowel(ch: string): boolean {
  return VOWELS.has(ch.toLowerCase());
}

export function isConsonant(ch: string): boolean {
  const lower = ch.toLowerCase();
  return lower >= "a" && lower <= "z" && !VOWELS.has(lower);
}
