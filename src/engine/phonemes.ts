/**
 * Phoneme inventory and grapheme↔phoneme mapping for English (General American).
 *
 * Merged from Ranglish's IPA-based data and expanded with additional
 * grapheme spellings drawn from English orthographic conventions.
 *
 * The system works grapheme-first: user input is a string of letters, and
 * we try to map it to plausible phoneme sequences (longest grapheme match
 * first). Ambiguity is tolerated — "th" maps to both /θ/ and /ð/.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Phoneme types
// ─────────────────────────────────────────────────────────────────────────────

export type PhonemeType = "consonant" | "vowel";

export interface Phoneme {
  readonly ipa: string;
  readonly type: PhonemeType;
}

// ─────────────────────────────────────────────────────────────────────────────
// Consonant phonemes
// ─────────────────────────────────────────────────────────────────────────────

export const CONSONANT_PHONEMES: ReadonlySet<string> = new Set([
  "p", "b", "t", "d", "k", "ɡ",
  "tʃ", "dʒ",
  "f", "v", "θ", "ð", "s", "z", "ʃ", "ʒ", "h",
  "m", "n", "ŋ",
  "l", "r", "j", "w",
]);

// ─────────────────────────────────────────────────────────────────────────────
// Vowel phonemes (monophthongs + diphthongs, General American)
// ─────────────────────────────────────────────────────────────────────────────

export const VOWEL_PHONEMES: ReadonlySet<string> = new Set([
  // monophthongs
  "ɪ", "i", "ʊ", "u",
  "ɛ", "ə", "æ", "ʌ", "ɑ",
  // diphthongs
  "eɪ", "oʊ", "aɪ", "ɔɪ", "aʊ",
]);

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

export function isVowelPhoneme(ipa: string): boolean {
  return VOWEL_PHONEMES.has(ipa);
}

export function isConsonantPhoneme(ipa: string): boolean {
  return CONSONANT_PHONEMES.has(ipa);
}

// ─────────────────────────────────────────────────────────────────────────────
// Grapheme → Phoneme mapping
// ─────────────────────────────────────────────────────────────────────────────
//
// Each entry maps a grapheme string (lowercase) to an array of possible
// phoneme interpretations. Longest graphemes are tried first by the parser.
//
// Multi-character graphemes MUST come before their prefixes in a lookup;
// the parser handles ordering by sorting keys by descending length.
// ─────────────────────────────────────────────────────────────────────────────

const G2P_RAW: [string, string[]][] = [
  // ── Vowel graphemes (longest first in source, but parser sorts) ─────────

  // Diphthong / digraph spellings
  ["igh", ["aɪ"]],
  ["oi",  ["ɔɪ"]],
  ["oy",  ["ɔɪ"]],
  ["ou",  ["aʊ", "ʌ", "u"]],
  ["ow",  ["aʊ", "oʊ"]],
  ["oo",  ["u", "ʊ"]],
  ["ee",  ["i"]],
  ["ea",  ["i", "ɛ"]],
  ["ai",  ["eɪ", "ɛ"]],
  ["ay",  ["eɪ"]],
  ["ei",  ["eɪ", "i", "aɪ"]],
  ["ey",  ["eɪ", "i"]],
  ["oa",  ["oʊ"]],
  ["oe",  ["oʊ", "u"]],
  ["ue",  ["u", "ʊ"]],
  ["ui",  ["ɪ", "u"]],
  ["ew",  ["u", "oʊ"]],
  ["au",  ["ɑ", "aʊ"]],
  ["aw",  ["ɑ"]],
  ["ie",  ["i", "aɪ"]],
  ["io",  ["aɪ", "i"]],  // rare, but "ion" etc.
  ["ia",  ["i", "aɪ"]],
  ["ua",  ["ɑ", "ʌ"]],
  ["eu",  ["u"]],

  // Single vowels — each has multiple phoneme readings
  ["a",   ["æ", "eɪ", "ɑ", "ə"]],
  ["e",   ["ɛ", "i", "ə"]],
  ["i",   ["ɪ", "aɪ", "i", "ə"]],
  ["o",   ["ɑ", "oʊ", "ʌ", "ə"]],
  ["u",   ["ʌ", "ʊ", "u", "ə"]],
  ["y",   ["ɪ", "aɪ", "i"]],  // as vowel (e.g. "gym", "my", "happy")

  // ── Consonant graphemes ─────────────────────────────────────────────────

  // Multi-char consonant graphemes (longest first in source)
  ["tch", ["tʃ"]],
  ["dge", ["dʒ"]],
  ["sch", ["ʃ", "sk"]],
  ["scr", ["skr"]],
  ["shr", ["ʃr"]],
  ["spl", ["spl"]],
  ["spr", ["spr"]],
  ["squ", ["skw"]],
  ["str", ["str"]],
  ["thr", ["θr"]],
  ["chr", ["kr"]],
  ["phr", ["fr"]],

  ["ch",  ["tʃ", "k"]],
  ["ck",  ["k"]],
  ["sh",  ["ʃ"]],
  ["th",  ["θ", "ð"]],
  ["ph",  ["f"]],
  ["gh",  ["ɡ", "f"]],   // "ghost" = /ɡ/, "rough" = /f/
  ["wh",  ["w", "hw"]],
  ["wr",  ["r"]],
  ["kn",  ["n"]],
  ["gn",  ["n", "ɡn"]],
  ["ng",  ["ŋ", "ndʒ"]],
  ["nk",  ["ŋk"]],
  ["qu",  ["kw"]],
  ["sc",  ["sk", "s"]],
  ["ss",  ["s"]],
  ["ff",  ["f"]],
  ["ll",  ["l"]],
  ["zz",  ["z"]],
  ["mm",  ["m"]],
  ["nn",  ["n"]],
  ["pp",  ["p"]],
  ["tt",  ["t"]],
  ["dd",  ["d"]],
  ["bb",  ["b"]],
  ["gg",  ["ɡ"]],
  ["rr",  ["r"]],
  ["cc",  ["k", "ks"]],
  ["bl",  ["bl"]],
  ["br",  ["br"]],
  ["cl",  ["kl"]],
  ["cr",  ["kr"]],
  ["dr",  ["dr"]],
  ["dw",  ["dw"]],
  ["fl",  ["fl"]],
  ["fr",  ["fr"]],
  ["gl",  ["ɡl"]],
  ["gr",  ["ɡr"]],
  ["pl",  ["pl"]],
  ["pr",  ["pr"]],
  ["sk",  ["sk"]],
  ["sl",  ["sl"]],
  ["sm",  ["sm"]],
  ["sn",  ["sn"]],
  ["sp",  ["sp"]],
  ["st",  ["st"]],
  ["sw",  ["sw"]],
  ["tr",  ["tr"]],
  ["tw",  ["tw"]],
  ["ft",  ["ft"]],
  ["ld",  ["ld"]],
  ["lk",  ["lk"]],
  ["lm",  ["lm"]],
  ["ln",  ["ln"]],
  ["lp",  ["lp"]],
  ["lt",  ["lt"]],
  ["mp",  ["mp"]],
  ["nd",  ["nd"]],
  ["nt",  ["nt"]],
  ["pt",  ["pt"]],
  ["rb",  ["rb"]],
  ["rd",  ["rd"]],
  ["rk",  ["rk"]],
  ["rl",  ["rl"]],
  ["rm",  ["rm"]],
  ["rn",  ["rn"]],
  ["rp",  ["rp"]],
  ["rs",  ["rs", "rz"]],
  ["rt",  ["rt"]],
  ["ct",  ["kt"]],
  ["xt",  ["kst"]],

  // Single consonants
  ["b",   ["b"]],
  ["c",   ["k", "s"]],
  ["d",   ["d"]],
  ["f",   ["f"]],
  ["g",   ["ɡ", "dʒ"]],
  ["h",   ["h"]],
  ["j",   ["dʒ"]],
  ["k",   ["k"]],
  ["l",   ["l"]],
  ["m",   ["m"]],
  ["n",   ["n"]],
  ["p",   ["p"]],
  ["q",   ["k"]],
  ["r",   ["r"]],
  ["s",   ["s", "z"]],
  ["t",   ["t"]],
  ["v",   ["v"]],
  ["w",   ["w"]],
  ["x",   ["ks", "z"]],
  ["y",   ["j"]],        // as consonant (e.g. "yes")
  ["z",   ["z"]],
];

/**
 * Grapheme-to-phoneme lookup, sorted by descending grapheme length.
 * Each entry: [grapheme, possiblePhonemes[]].
 */
export const GRAPHEME_TO_PHONEMES: ReadonlyArray<readonly [string, readonly string[]]> =
  G2P_RAW
    .sort((a, b) => b[0].length - a[0].length)
    .map(([g, ps]) => [g, ps] as const);

/** Maximum grapheme length in the map (for scan window). */
export const MAX_GRAPHEME_LEN: number =
  GRAPHEME_TO_PHONEMES.reduce((mx, [g]) => Math.max(mx, g.length), 0);

/**
 * Quick check: is a single letter a vowel grapheme?
 * Used for fast pre-screening before full phoneme parse.
 */
const VOWEL_LETTERS = new Set(["a", "e", "i", "o", "u"]);
export function isVowelLetter(ch: string): boolean {
  return VOWEL_LETTERS.has(ch.toLowerCase());
}
