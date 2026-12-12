import { parseGrid, getNeighbors, DIRECTIONS_4 } from "../../utils/index.js";

const find = (grid, ch) => {
  for (let r = 0; r < grid.length; r++) {
    const c = grid[r].indexOf(ch);
    if (c !== -1) return [r, c];
  }
};

/** Full-height `#` columns are walls; slice between consecutive walls (inclusive). */
const splitSubgrids = ({ grid, rows }) => {
  const walls = [...grid[0].keys()].filter((c) =>
    grid.every((row) => row[c] === "#"),
  );
  return walls.slice(0, -1).map((left, i) => {
    const right = walls[i + 1];
    const sliced = grid.map((row) => row.slice(left, right + 1));
    return {
      grid: sliced,
      rows,
      cols: sliced[0].length,
      start: find(sliced, "@"), // robot
      end: find(sliced, "S"), // shelter
    };
  });
};

/** Regions → each region is an array of chambers. */
const parse = (input) =>
  input
    .trim()
    .split(/\n\s*\n/)
    .map((block) => splitSubgrids(parseGrid(block)));

const posKey = (positions) => positions.map(([r, c]) => `${r},${c}`).join("|");

/** BFS from `origin` → Map of "r,c" → distance. */
const bfs = ({ grid, rows, cols }, origin) => {
  const dist = new Map([[`${origin[0]},${origin[1]}`, 0]]);
  const queue = [[...origin, 0]];
  while (queue.length) {
    const [r, c, steps] = queue.shift();

    for (const [nr, nc] of getNeighbors(r, c, rows, cols)) {
      const key = `${nr},${nc}`;
      if (dist.has(key) || grid[nr][nc] === "#") continue;
      dist.set(key, steps + 1);
      queue.push([nr, nc, steps + 1]);
    }
  }
  return dist;
};

/**
 * Joint A*: every robot moves with the same direction each step (wall = stay).
 * Heuristic = max remaining single-robot distance to S (admissible).
 */
const bfsCombined = (chambers) => {
  const starts = chambers.map((chamber) => chamber.start);
  const endKey = posKey(chambers.map((chamber) => chamber.end));
  const dists = chambers.map((chamber) => bfs(chamber, chamber.end));
  const heuristic = (positions) =>
    Math.max(
      ...positions.map(([r, c], i) => dists[i].get(`${r},${c}`)),
    );

  const bestG = new Map([[posKey(starts), 0]]);
  const buckets = new Map(); // f → [[positions, g], ...]
  const push = (f, item) => {
    if (!buckets.has(f)) buckets.set(f, []);
    buckets.get(f).push(item);
  };

  let fMin = heuristic(starts);
  push(fMin, [starts, 0]);

  while (buckets.size) {
    while (!buckets.get(fMin)?.length) {
      buckets.delete(fMin);
      fMin++;
    }
    const [positions, g] = buckets.get(fMin).pop();
    const key = posKey(positions);
    if (g !== bestG.get(key)) continue; // stale
    if (key === endKey) return g;

    for (const [dr, dc] of DIRECTIONS_4) {
      const next = positions.map(([r, c], i) => {
        const nr = r + dr;
        const nc = c + dc;
        return (chambers[i].grid[nr]?.[nc] ?? "#") === "#"
          ? [r, c]
          : [nr, nc];
      });
      const nextKey = posKey(next);
      const nextG = g + 1;
      if ((bestG.get(nextKey) ?? Infinity) <= nextG) continue;
      bestG.set(nextKey, nextG);
      const f = nextG + heuristic(next);
      push(f, [next, nextG]);
      if (f < fMin) fMin = f;
    }
  }
};

export function part1(input) {
  const regions = parse(input);
  let result = 1;

  for (const chambers of regions) {
    let regionTotal = 0;
    for (const chamber of chambers) {
      const { start, end } = chamber;
      regionTotal += bfs(chamber, start).get(`${end[0]},${end[1]}`);
    }
    result *= regionTotal;
  }

  return result;
}

export function part2(input) {
  const regions = parse(input);
  let result = 1;

  for (const chambers of regions) {
    result *= bfsCombined(chambers);
  }

  return result;
}
