const key = (x, y) => `${x},${y}`;

/** Collect grid positions of every "#" (x = row, y = column). */
const parseTrees = (input) =>
  input
    .split("\n")
    .flatMap((line, x) =>
      [...line].flatMap((tree, y) => (tree === "#" ? [{ x, y }] : [])),
    );

/**
 * Record a square by its four corners. Sorting the corner keys means the
 * same square is counted once no matter which edge/order we found it from.
 */
const addSquare = (squares, corners) => {
  squares.add(
    corners
      .map(([x, y]) => key(x, y))
      .sort()
      .join("|"),
  );
};

/** Count upright (axis-aligned) squares. */
export function part1(input) {
  const trees = parseTrees(input);
  const points = new Set(trees.map((t) => key(t.x, t.y)));
  const squares = new Set();

  // Each unordered pair once; only same-row pairs can be a top edge
  for (let i = 0; i < trees.length; i++) {
    for (let j = i + 1; j < trees.length; j++) {
      const a = trees[i];
      const b = trees[j];
      if (a.x !== b.x) continue;

      const left = a.y < b.y ? a : b;
      const right = a.y < b.y ? b : a;
      const dy = right.y - left.y;

      // Bottom-left and bottom-right must also be trees
      if (
        points.has(key(left.x + dy, left.y)) &&
        points.has(key(left.x + dy, left.y + dy))
      ) {
        addSquare(squares, [
          [left.x, left.y],
          [right.x, right.y],
          [left.x + dy, left.y],
          [left.x + dy, left.y + dy],
        ]);
      }
    }
  }

  return squares.size;
}

/** Count all squares, including rotated ones. */
export function part2(input) {
  const trees = parseTrees(input);
  const points = new Set(trees.map((t) => key(t.x, t.y)));
  const squares = new Set();

  // Every pair is a possible side. One 90° rotation is enough: with each
  // unordered pair directed by list order, every square has at least one
  // side where that direction matches, so the other corners are found.
  for (let i = 0; i < trees.length; i++) {
    for (let j = i + 1; j < trees.length; j++) {
      const a = trees[i];
      const b = trees[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const rx = dy; // rotate (dx, dy) 90° clockwise → (dy, -dx)
      const ry = -dx;

      if (
        points.has(key(a.x + rx, a.y + ry)) &&
        points.has(key(b.x + rx, b.y + ry))
      ) {
        addSquare(squares, [
          [a.x, a.y],
          [b.x, b.y],
          [a.x + rx, a.y + ry],
          [b.x + rx, b.y + ry],
        ]);
      }
    }
  }

  return squares.size;
}
