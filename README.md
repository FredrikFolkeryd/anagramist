# Anagramist

Minimal Node + TypeScript tool that takes a set of English letters and generates
every **pronounceable** rearrangement of those letters, served through a
localhost web UI.

## Prerequisites

- **Node.js** ≥ 18 and **npm**

## Quick start

```bash
npm install        # install dependencies
npm run build      # compile TypeScript → dist/
npm start          # start server on http://localhost:3000
```

Or in one shot:

```bash
npm run dev        # build + start
```

Then open **http://localhost:3000** in your browser.

## How it works

1. You type a set of letters (max 10) into the input field.
2. The server generates every **unique permutation** of those letters.
3. Each permutation is tested against English **phonotactic rules** — valid
   syllable onsets, vowel nuclei, and codas — to decide if it's pronounceable.
4. Only the pronounceable words are returned.

### Example

Input: `blot` → produces words like *blot*, *bolt*, *lotb* (if pronounceable),
and filters out unreadable sequences like *tbol*.

## Project structure

```
Anagramist/
├── public/
│   └── index.html          # Single-page frontend
├── src/
│   ├── server.ts           # Express server + API route
│   └── engine/
│       ├── index.ts         # Re-exports
│       ├── phonotactics.ts  # Onset / coda / vowel tables
│       ├── pronounceable.ts # Syllable parser & pronounceability check
│       └── generator.ts     # Unique permutation generator + filter
├── package.json
├── tsconfig.json
└── README.md
```

## API

### `POST /api/generate`

**Body** (JSON):
```json
{ "letters": "blot" }
```

**Response**:
```json
{
  "input": "blot",
  "count": 2,
  "totalChecked": 24,
  "capped": false,
  "words": ["blot", "bolt"]
}
```

## Planned features

- **Letter duplication** — optionally repeat certain letters to expand the search space.
- **Multi-word splitting** — split anagrams across word boundaries (e.g. 2-word combos).
- **Position locking** — fix specific letters in specific positions before generating.
