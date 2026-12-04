/**
 * Shortest instruction length that can reproduce this barcode when repeated.
 * ? = wildcard (any colour is fine in that position).
 *
 * Try periods L from 1..n. For a candidate L, each residue slot r (0..L-1)
 * covers positions r, r+L, r+2L, ... — all known colours in that slot must agree.
 */
const minPeriod = (barcode) => {
  const n = barcode.length;

  // Try instruction lengths from shortest to longest
  for (let L = 1; L <= n; L++) {
    let ok = true;

    // Each residue r is one slot in the repeating instructions
    for (let r = 0; r < L; r++) {
      let known = null;
      for (let i = r; i < n; i += L) {
        const colour = barcode[i];
        if (colour === "?") continue; // unknown — anything is fine
        if (known === null) {
          known = colour; // first known colour in this slot
        } else if (colour !== known) {
          ok = false; // conflict — L cannot be the period
          break;
        }
      }
      if (!ok) break; // this L fails; try a longer period
    }

    if (ok) return L; // shortest working L (L === n always works)
  }
};

/** Sum of min instruction lengths for each barcode line. */
export function part1(input) {
  return input.split("\n").reduce((sum, line) => sum + minPeriod(line), 0);
}

/** Same check, treating the whole input as one concatenated barcode. */
export function part2(input) {
  return minPeriod(input.split("\n").join(""));
}
