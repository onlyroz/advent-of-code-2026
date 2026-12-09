import { parseGrid } from "../../utils/helpers.js";

const PRINT_COST = { "|": 2, "-": 3, F: 5, "7": 7, L: 11, J: 13 };
// bit → [dRow, dCol]: up=1, down=2, left=4, right=8
const DIR_DELTA = { 1: [-1, 0], 2: [1, 0], 4: [0, -1], 8: [0, 1] };
const SHAPE_BY_MASK = { 3: "|", 12: "-", 10: "F", 6: "7", 9: "L", 5: "J" };
const OPENINGS = Object.fromEntries(
  Object.entries(SHAPE_BY_MASK).map(([mask, shape]) => [
    shape,
    Object.entries(DIR_DELTA)
      .filter(([bit]) => mask & bit)
      .map(([, delta]) => delta),
  ]),
);
OPENINGS["."] = Object.values(DIR_DELTA);

const cellId = (row, col, cols) => row * cols + col;
const cellCoords = (id, cols) => [(id / cols) | 0, id % cols];

/** Candidate neighbors: known pipes get their two ends; dots get all four. */
const buildGraph = (grid, rows, cols) => {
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

/**
 * Propagate constraints until the candidate links stop changing.
 * - Keep only mutual links.
 * - If two neighbours already have degree 2, those are our only links.
 * - Part 2: if exactly one forced neighbour, walk that chain; if the other
 *   end is adjacent and the chain is shorter than the board, drop that edge
 *   (it would close a loop too early).
 */
const propagate = (neighbors, preventEarlyLoops) => {
  let changed = true;
  while (changed) {
    changed = false;

    for (const [cell, links] of neighbors) {
      // Drop one-way candidates: a real connection must be listed by both cells.
      for (const other of [...links]) {
        if (!neighbors.get(other)?.has(cell)) {
          links.delete(other);
          changed = true;
        }
      }

      // Neighbours that already have exactly two links are fully decided.
      const forced = [...links].filter(
        (other) => neighbors.get(other).size === 2,
      );

      // Two decided neighbours pointing at us → those are our only two links.
      if (forced.length === 2 && links.size !== 2) {
        links.clear();
        for (const other of forced) links.add(other);
        changed = true;
      }

      // Part 2: one decided neighbour means we sit on a finished path segment.
      // Walk to the other end; if that end is adjacent and the segment is
      // shorter than the whole board, joining it would close a loop too early.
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
        }
      }
    }
  }
};

/**
 * A finished pipe has exactly two connections. After propagate, only those
 * cells are determined — look up their shape cost. More links → still unknown.
 */
const score = (neighbors, cols) => {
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

const solve = (input, preventEarlyLoops) => {
  const { grid, rows, cols } = parseGrid(input);
  const neighbors = buildGraph(grid, rows, cols);
  propagate(neighbors, preventEarlyLoops);
  return score(neighbors, cols);
};

export const part1 = (input) => solve(input, false);
export const part2 = (input) => solve(input, true);
