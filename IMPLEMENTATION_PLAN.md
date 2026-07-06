# Anagramist Phoneme-Aware Pronounceability Engine — Implementation Plan

## Goal

Rewrite the anagramist pronounceability engine to:

1. **Superimpose Ranglish value** — adopt Ranglish's phoneme→grapheme mapping so the
   system reasons about phonemes (IPA) rather than raw spelling.
2. **Phoneme-based syllable parsing** — convert grapheme input to candidate phoneme
   sequences, then validate those against phonotactic rules.
3. **Positional syllable rules** — distinguish initial, medial, and final syllables
   with different onset/coda constraints per position.
4. **Inner sandhi** — model assimilation, coarticulation, and cluster simplification
   at syllable boundaries within a word.

## Architecture

```
src/engine/
  phonemes.ts          — phoneme inventory + grapheme↔phoneme maps (NEW)
  phonotactics.ts      — positional onset/nucleus/coda sets + sandhi rules (REWRITE)
  pronounceable.ts     — syllable parser rewritten on phoneme layer (REWRITE)
  generator.ts         — unchanged (uses isPronounceable)
  index.ts             — unchanged (re-exports)
```

## Detailed Design

### 1. `phonemes.ts` — Phoneme Inventory & Grapheme Mapping

**Consonant phonemes** (merged from Ranglish + Wikipedia English phonology):

| IPA | Graphemes (onset) | Graphemes (coda) |
|-----|-------------------|------------------|
| p   | p                 | p                |
| b   | b                 | b                |
| t   | t                 | t                |
| d   | d                 | d                |
| k   | c, k, ck          | k, ck, c         |
| ɡ   | g                 | g                |
| tʃ  | ch                | ch, tch          |
| dʒ  | j, g(e/i)         | dge, ge          |
| f   | f, ph             | f, ph, ff        |
| v   | v                 | v, ve            |
| θ   | th                | th               |
| ð   | th                | th               |
| s   | s, c(e/i)         | s, se, ss, ce    |
| z   | z                 | z, ze, s, se     |
| ʃ   | sh                | sh               |
| ʒ   | (rare onset)      | ge               |
| h   | h                 | —                |
| m   | m                 | m                |
| n   | n                 | n                |
| ŋ   | —                 | ng, n(k)         |
| l   | l                 | l, ll            |
| r   | r, wr             | r                |
| j   | y                 | —                |
| w   | w, wh             | —                |

**Vowel phonemes** (GA-based, from Ranglish + expanded):

| IPA  | Graphemes        | Wells keyword |
|------|------------------|---------------|
| ɪ    | i                | KIT           |
| i    | ee, ea, e_e, ie  | FLEECE        |
| ʊ    | u, oo            | FOOT          |
| u    | oo, ue, ew       | GOOSE         |
| ɛ    | e, ea            | DRESS         |
| ə    | a, e, o, u       | COMMA/schwa   |
| æ    | a                | TRAP          |
| ʌ    | u, o             | STRUT         |
| ɑ    | o, a             | LOT           |
| eɪ   | a_e, ay, ai, ey  | FACE          |
| oʊ   | o_e, ow, oa      | GOAT          |
| aɪ   | i_e, igh, y      | PRICE         |
| ɔɪ   | oi, oy           | CHOICE        |
| aʊ   | ow, ou           | MOUTH         |

The module exports:
- `GRAPHEME_TO_PHONEMES: Map<string, string[]>` — maps each grapheme cluster
  (longest-match-first) to candidate phoneme(s).
- `Phoneme` interface: `{ ipa: string; type: 'consonant' | 'vowel' }`
- `isVowelPhoneme(ipa: string): boolean`
- `isConsonantPhoneme(ipa: string): boolean`

### 2. `phonotactics.ts` — Positional Rules & Sandhi

#### Positional onset/coda sets

Three positions with different constraints:

**INITIAL onsets** (word/utterance start) — the full Wikipedia onset table:
- Singles: all consonant phonemes except /ŋ/
- Stop + approximant: /pl, bl, kl, ɡl, pr, br, tr, dr, kr, ɡr, tw, dw, kw/
- Fricative + approximant: /fl, sl, θl, ʃl, fr, θr, ʃr, sw, hw/
- /s/ + stop: /sp, st, sk/
- /s/ + nasal: /sm, sn/
- /s/ + fricative: /sf/
- /s/ + stop + approx: /spl, skl, spr, str, skr, skw/

**MEDIAL onsets** (syllable-internal after another syllable) — same as initial
PLUS clusters that can arise from resyllabification:
- All initial onsets
- Additional: ambisyllabic consonants (see sandhi below)

**FINAL codas** (word-final position) — the full Wikipedia coda table:
- Singles: all consonant phonemes except /h, w, j/
- L + stop/affricate/fricative: /lp, lb, lt, ld, ltʃ, ldʒ, lk, lf, lv, lθ, ls, lz, lʃ/
- R + stop/fricative: /rp, rb, rt, rd, rtʃ, rdʒ, rk, rɡ, rf, rv, rθ, rð, rs, rz, rʃ/
- L/R + nasal: /lm, ln, rm, rn, rl/
- Nasal + homorganic stop: /mp, nt, nd, ntʃ, ndʒ, ŋk/
- Nasal + fricative: /mf, mθ, nθ, ns, nz, ŋθ/
- Fricative + stop: /ft, sp, st, sk, fθ, pt, kt/
- Stop + fricative: /pθ, ps, ts, dθ, ks/
- Complex: /lpt, lps, lfθ, lst, lks, rmθ, rpt, rps, rts, rst, rkt, mpt, mps, ndθ, ŋkt, ŋks, ksθ, kst/

**MEDIAL codas** (before another syllable within a word) — subset of final codas,
excluding clusters that only arise from morphological suffixation (e.g., /ksθ/,
/kst/ are word-final only):
- All single codas
- Two-consonant clusters up to /ŋk, mp, nt, nd, ft, sp, st, sk, lk, lt, etc./
- Longer clusters only if the remainder forms a valid medial onset

#### Sandhi rules at syllable boundaries

Applied when splitting a consonant run between coda of syllable N and onset of
syllable N+1:

1. **Nasal place assimilation**: /n/ → /m/ before labials (/p, b, f, v/);
   /n/ → /ŋ/ before velars (/k, ɡ/). This means "np" is valid internally
   as /mp/, and "nk" is valid as /ŋk/.

2. **Voicing assimilation in obstruent clusters**: avoid mixing voiceless
   and voiced obstruents across the boundary. A coda ending in a voiceless
   obstruent should not be immediately followed by a voiced obstruent onset,
   and vice versa (e.g., /tb/ is disallowed, /tp/ marginal, /db/ is /db/).

3. **Degemination**: identical consonants at the boundary are permitted and
   treated as a single articulation (/nn/, /ll/, /ss/ → the consonant is
   ambisyllabic). The grapheme sequence "nn" = coda /n/ + onset /n/.

4. **Maximal Onset Principle**: when splitting a consonant cluster between
   syllables, maximize the onset of the following syllable, subject to:
   - The resulting onset must be in MEDIAL_ONSETS
   - The resulting coda must be in MEDIAL_CODAS
   - The preceding syllable must not end in an unreduced short vowel
     (i.e., every syllable must have either a coda or a long/diphthong nucleus)

5. **Prohibited boundary clusters**: certain sequences are blocked regardless:
   - Two stops with different places of articulation and no release (/pk, /tg/)
   - /h/ in coda position
   - /ŋ/ in onset position
   - /w, j/ in coda position

### 3. `pronounceable.ts` — Revised Parser

The parser is rewritten to:

1. **Grapheme→phoneme conversion**: scan left-to-right with longest-match-first,
   producing a list of candidate phoneme sequences (since many graphemes are
   ambiguous, e.g., "th" → /θ/ or /ð/, we generate alternatives).

2. **Syllable parsing over phoneme sequences**: for each candidate phoneme
   sequence, attempt the recursive syllable parse:
   - Try to consume an onset from `INITIAL_ONSETS` (first syllable) or
     `MEDIAL_ONSETS` (subsequent syllables)
   - Consume a nucleus (vowel phoneme or diphthong)
   - Try to consume a coda from `MEDIAL_CODAS` (if more syllables follow) or
     `FINAL_CODAS` (if word-final)
   - Apply sandhi validation at coda↔onset boundaries
   - Recurse for remaining phonemes

3. **Ambiguity pruning**: to keep performance tractable (this runs on ≤10-letter
   permutations), limit branching:
   - Most graphemes have only 1–2 phoneme readings
   - Prune branches that fail early (no valid onset/nucleus possible)
   - Cache intermediate results for repeated sub-sequences

4. Return `true` if ANY candidate phoneme parse yields a valid complete
   syllable sequence.

### 4. Files unchanged

- `generator.ts` — calls `isPronounceable(perm)` which retains its signature.
- `index.ts` — re-exports the same public API.
- `server.ts` — calls `generatePronounceable(letters)` unchanged.

## Implementation Order

| Step | File | Description |
|------|------|-------------|
| 1 | `phonemes.ts` | Create phoneme inventory, grapheme→phoneme map, helpers |
| 2 | `phonotactics.ts` | Rewrite: positional onset/coda/nucleus sets, sandhi rules |
| 3 | `pronounceable.ts` | Rewrite: grapheme→phoneme conversion + phoneme-level syllable parser |
| 4 | `index.ts` | No change expected; verify exports |
| 5 | Build & test | `npm run build`, test with sample words |

## Key Decisions

- **General American** phoneme inventory (following Ranglish's lead).
- **Grapheme-first input**: the user submits letters, not IPA. The system must
  infer plausible phoneme sequences from spelling.
- **Ambiguity tolerance**: "th" can be /θ/ or /ð/ — both are tried. The word
  passes if *any* valid reading exists.
- **No dictionary dependency**: this remains a heuristic system, not a lookup.
- **Performance budget**: ≤10 letters → ≤3.6M permutations worst case; each
  permutation must be checkable in sub-millisecond time.
- **Markov scoring layer**: deferred to a future phase. The current work builds
  the structural rule engine. A bigram phoneme transition scorer can be added
  later to rank accepted candidates by naturalness.

## Source Context (for resuming after context window reset)

**Existing anagramist files** (all under `d:\git\FredrikFolkeryd\anagramist\src\engine\`):
- `phonotactics.ts` — current: flat Sets of grapheme-level VOWELS, VOWEL_DIGRAPHS, VALID_ONSETS, VALID_CODAS, plus `isVowel()` / `isConsonant()` helpers. TO BE REWRITTEN.
- `pronounceable.ts` — current: `consumeNucleus()`, recursive `parseSyllables()`, `isPronounceable()`. Works on raw grapheme strings. TO BE REWRITTEN.
- `generator.ts` — current: `uniquePermutations()` generator, `generatePronounceable()` that filters with `isPronounceable()`. UNCHANGED.
- `index.ts` — re-exports `isPronounceable` and `generatePronounceable`. UNCHANGED.
- `../server.ts` — Express server with POST `/api/generate`. UNCHANGED.

**Ranglish reference** (read-only, at `d:\git\FrederickRoman\Ranglish\server\src\api\services\word\`):
- `onset.ts` — 53 IPA onset entries with grapheme mappings
- `nucleus.ts` — 11 IPA vowel entries with grapheme mappings
- `coda.ts` — ~94 IPA coda entries with grapheme mappings
- `WordService.ts` — random single-syllable word generator

**Project config**: TypeScript ES2020, strict mode, outDir=dist, rootDir=src.
Dependencies: express + @types. Build: `npm run build` → `tsc`.
