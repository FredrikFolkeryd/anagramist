/**
 * Permutation generator with duplicate-letter awareness.
 *
 * Given a multiset of letters (e.g. "aab") we generate each *unique*
 * permutation exactly once and feed it through the pronounceability filter.
 *
 * For small inputs (≤ 10 letters) we enumerate all permutations.
 * For larger inputs we cap results and warn the caller.
 */

import { isPronounceable } from "./pronounceable";

/** Hard ceiling so the server doesn't hang on huge inputs. */
const MAX_PERMUTATIONS = 500_000;

/**
 * Generate all unique permutations of the characters in `letters`.
 * Uses Heap-like iterative approach with dedup via sorted-order generation.
 */
function* uniquePermutations(letters: string): Generator<string> {
  const arr = [...letters].sort();
  const n = arr.length;
  if (n === 0) return;

  yield arr.join("");

  // Compute next lexicographic permutation in-place
  while (true) {
    // 1. Find largest i such that arr[i] < arr[i+1]
    let i = n - 2;
    while (i >= 0 && arr[i] >= arr[i + 1]) i--;
    if (i < 0) break; // last permutation

    // 2. Find largest j such that arr[i] < arr[j]
    let j = n - 1;
    while (arr[j] <= arr[i]) j--;

    // 3. Swap arr[i] and arr[j]
    [arr[i], arr[j]] = [arr[j], arr[i]];

    // 4. Reverse from i+1 to end
    let left = i + 1;
    let right = n - 1;
    while (left < right) {
      [arr[left], arr[right]] = [arr[right], arr[left]];
      left++;
      right--;
    }

    yield arr.join("");
  }
}

export interface GenerateResult {
  /** Pronounceable variations found. */
  words: string[];
  /** Total unique permutations checked. */
  totalChecked: number;
  /** Whether we hit the permutation cap before finishing. */
  capped: boolean;
}

/**
 * Generate all pronounceable arrangements of `letters`.
 */
export function generatePronounceable(letters: string): GenerateResult {
  const clean = letters.toLowerCase().replace(/[^a-z]/g, "");
  const words: string[] = [];
  let totalChecked = 0;
  let capped = false;

  for (const perm of uniquePermutations(clean)) {
    totalChecked++;
    if (totalChecked > MAX_PERMUTATIONS) {
      capped = true;
      break;
    }
    if (isPronounceable(perm)) {
      words.push(perm);
    }
  }

  // Sort results alphabetically for nicer display
  words.sort();

  return { words, totalChecked, capped };
}
