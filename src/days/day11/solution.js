/** Parse lines into { add?, x, cmp?, y }. */
const parse = (input) =>
  input
    .trim()
    .split("\n")
    .map((line) => {
      const [body, cond] = line.split(" if ");
      const [, expr] = body.split(" = ");
      const [a, , b] = expr.split(" ");
      const add = a === "acc"; // acc + X  vs  X - acc
      const x = Number(add ? b : a);
      if (!cond) return { add, x };
      const [, cmp, y] = cond.split(" ");
      return { add, x, cmp, y: Number(y) };
    });

const run = (ops, acc) => {
  for (const { add, x, cmp, y } of ops) {
    if (cmp === "<" && !(acc < y)) continue;
    if (cmp === ">" && !(acc > y)) continue;
    acc = add ? acc + x : x - acc;
  }
  return acc;
};

/** Overlap of [lo, hi] with [clo, chi], or null if empty. */
const clip = (lo, hi, clo, chi) => {
  const a = Math.max(lo, clo);
  const b = Math.min(hi, chi);
  return a <= b ? [a, b] : null;
};

/**
 * Walk instructions last → first. `ranges` is the set of acc values that
 * still map to the target after the remaining (later) instructions.
 */
const runBackwards = (ops, acc) => {
  let ranges = [[acc, acc]];

  for (const { add, x, cmp, y } of ops) {
    const next = [];

    for (const [lo, hi] of ranges) {
      // Step 1 — undo the arithmetic on this interval.
      //   acc = acc + x  →  previous = acc - x
      //   acc = x - acc  →  previous = x - acc  (flip; bounds swap)
      const ulo = add ? lo - x : x - hi;
      const uhi = add ? hi - x : x - lo;

      // Step 2 — no `if`: the op always ran, so just keep the inverted range.
      if (!cmp) {
        next.push([ulo, uhi]);
        continue;
      }

      // Step 3 — skipped branch: acc did not change, so the guard failed.
      //   `if acc < y` failed  →  acc >= y
      //   `if acc > y` failed  →  acc <= y
      const skipped =
        cmp === "<"
          ? clip(lo, hi, y, Infinity)
          : clip(lo, hi, -Infinity, y);
      if (skipped) next.push(skipped);

      // Step 4 — applied branch: undo first, then keep only values that
      // would have passed the guard *before* the op.
      //   `if acc < y` passed  →  previous < y
      //   `if acc > y` passed  →  previous > y
      const applied =
        cmp === "<"
          ? clip(ulo, uhi, -Infinity, y - 1)
          : clip(ulo, uhi, y + 1, Infinity);
      if (applied) next.push(applied);
    }

    // Step 5 — sort and merge overlapping / touching intervals so we
    // don't store the same integers twice.
    next.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    ranges = [];
    for (const [lo, hi] of next) {
      const last = ranges[ranges.length - 1];
      if (last && lo <= last[1] + 1) last[1] = Math.max(last[1], hi);
      else ranges.push([lo, hi]);
    }
  }

  // Step 6 — count integers across all remaining ranges.
  return ranges.reduce((n, [lo, hi]) => n + BigInt(hi - lo + 1), 0n);
};

export function part1(input) {
  const ops = parse(input);
  return run(ops, 2026);
}

export function part2(input) {
  const ops = [...parse(input)].reverse();
  return runBackwards(ops, 2026);
}
