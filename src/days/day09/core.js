/** Shared Day 9 graph solver + optional frame recording for viz. */

export const PRINT_COST = { "|": 2, "-": 3, F: 5, "7": 7, L: 11, J: 13 };
const DIR_DELTA = { 1: [-1, 0], 2: [1, 0], 4: [0, -1], 8: [0, 1] };
const SHAPE_BY_MASK = { 3: "|", 12: "-", 10: "F", 6: "7", 9: "L", 5: "J" };
export const OPENINGS = Object.fromEntries(
  Object.entries(SHAPE_BY_MASK).map(([mask, shape]) => [
    shape,
    Object.entries(DIR_DELTA)
      .filter(([bit]) => mask & bit)
      .map(([, delta]) => delta),
  ]),
);
OPENINGS["."] = Object.values(DIR_DELTA);

export const cellId = (row, col, cols) => row * cols + col;
export const cellCoords = (id, cols) => [(id / cols) | 0, id % cols];

export const parseBoard = (input) => {
  const grid = input
    .trim()
    .split("\n")
    .filter((line) => line.length > 0)
    .map((line) => [...line]);
  return { grid, rows: grid.length, cols: grid[0]?.length ?? 0 };
};

export const buildGraph = (grid, rows, cols) => {
  const neighbors = new Map();
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const tile = grid[row][col];
      if (tile === "#") continue;
      const links = new Set();
      for (const [dRow, dCol] of OPENINGS[tile] ?? OPENINGS["."]) {
        const nextRow = row + dRow;
        const nextCol = col + dCol;
        if (nextRow < 0 || nextRow >= rows || nextCol < 0 || nextCol >= cols)
          continue;
        if (grid[nextRow][nextCol] === "#") continue;
        links.add(cellId(nextRow, nextCol, cols));
      }
      neighbors.set(cellId(row, col, cols), links);
    }
  }
  return neighbors;
};

const shapeAt = (neighbors, id, cols) => {
  const links = neighbors.get(id);
  if (!links || links.size !== 2) return null;
  const [row, col] = cellCoords(id, cols);
  let mask = 0;
  for (const other of links) {
    const [otherRow, otherCol] = cellCoords(other, cols);
    if (otherRow < row) mask |= 1;
    else if (otherRow > row) mask |= 2;
    else if (otherCol < col) mask |= 4;
    else mask |= 8;
  }
  return SHAPE_BY_MASK[mask] ?? null;
};

/** Paint revealed cells onto a copy of the original input grid. */
export const paintRevealed = (baseGrid, neighbors, revealed, cols) => {
  const grid = baseGrid.map((row) => [...row]);
  for (const id of revealed) {
    const shape = shapeAt(neighbors, id, cols);
    if (!shape) continue;
    const [row, col] = cellCoords(id, cols);
    grid[row][col] = shape;
  }
  return grid;
};

/**
 * Propagate constraints. If `record` is set, call it with (neighbors, freshIds)
 * when cells become fully determined (degree 2).
 * `known` — cells already treated as determined (won't re-record).
 * `granularity`: "cell" = callback per new cell; "pass" = once per sweep.
 */
export const propagate = (
  neighbors,
  preventEarlyLoops,
  { record, granularity = "pass", known = null } = {},
) => {
  const determined =
    known ??
    new Set(
      [...neighbors].filter(([, links]) => links.size === 2).map(([id]) => id),
    );

  const flushNew = (candidateIds) => {
    if (!record) return;
    const fresh = [];
    for (const id of candidateIds) {
      if (neighbors.get(id)?.size === 2 && !determined.has(id)) {
        determined.add(id);
        fresh.push(id);
        if (granularity === "cell") record(neighbors, [id]);
      }
    }
    if (granularity === "pass" && fresh.length) record(neighbors, fresh);
  };

  // Reveal cells that are already degree-2 but not yet marked known (e.g. edge dots).
  if (record) flushNew([...neighbors.keys()]);

  let changed = true;
  while (changed) {
    changed = false;
    const touched = [];

    for (const [cell, links] of neighbors) {
      for (const other of [...links]) {
        if (!neighbors.get(other)?.has(cell)) {
          links.delete(other);
          changed = true;
          touched.push(cell);
        }
      }

      const forced = [...links].filter(
        (other) => neighbors.get(other).size === 2,
      );

      if (forced.length === 2 && links.size !== 2) {
        links.clear();
        for (const other of forced) links.add(other);
        changed = true;
        touched.push(cell);
      }

      if (preventEarlyLoops && forced.length === 1) {
        let prev = cell;
        let tip = forced[0];
        let chainLength = 2;
        while (neighbors.get(tip).size === 2) {
          const next = [...neighbors.get(tip)].find((other) => other !== prev);
          prev = tip;
          tip = next;
          chainLength++;
        }
        if (chainLength < neighbors.size && links.has(tip)) {
          links.delete(tip);
          changed = true;
          touched.push(cell);
        }
      }

      if (granularity === "cell") flushNew([cell]);
    }

    if (granularity === "pass") flushNew(touched);
  }
};

export const score = (neighbors, cols) => {
  let total = 0;
  for (const [id, links] of neighbors) {
    if (links.size !== 2) continue;
    const [row, col] = cellCoords(id, cols);
    let mask = 0;
    for (const other of links) {
      const [otherRow, otherCol] = cellCoords(other, cols);
      if (otherRow < row) mask |= 1;
      else if (otherRow > row) mask |= 2;
      else if (otherCol < col) mask |= 4;
      else mask |= 8;
    }
    const cost = PRINT_COST[SHAPE_BY_MASK[mask]];
    if (cost) total += cost * (1 + row + 1000 * col);
  }
  return total;
};

/** Run solver; return answer plus animation frames starting from the raw input. */
export const solveWithFrames = (input, preventEarlyLoops) => {
  const { grid, rows, cols } = parseBoard(input);
  const neighbors = buildGraph(grid, rows, cols);

  // Only letters from the puzzle input count as "already shown".
  const revealed = new Set();
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const tile = grid[row][col];
      if (tile !== "#" && tile !== ".") revealed.add(cellId(row, col, cols));
    }
  }

  const frames = [grid.map((row) => [...row])];
  const push = () => frames.push(paintRevealed(grid, neighbors, revealed, cols));

  // Always walk cell-by-cell for recording; batch pushes on large boards so the
  // flood is gradual (a whole pass can unlock thousands of cells at once).
  const cells = rows * cols;
  const batchEvery = cells <= 500 ? 1 : cells <= 3000 ? 25 : 80;
  let pending = 0;

  propagate(neighbors, preventEarlyLoops, {
    known: new Set(revealed),
    granularity: "cell",
    record: (_neighbors, freshIds) => {
      for (const id of freshIds) revealed.add(id);
      pending += freshIds.length;
      if (pending >= batchEvery) {
        push();
        pending = 0;
      }
    },
  });
  if (pending > 0) push();

  return {
    rows,
    cols,
    frames,
    score: score(neighbors, cols),
  };
};

export const solve = (input, preventEarlyLoops) => {
  const { grid, rows, cols } = parseBoard(input);
  const neighbors = buildGraph(grid, rows, cols);
  propagate(neighbors, preventEarlyLoops);
  return score(neighbors, cols);
};
