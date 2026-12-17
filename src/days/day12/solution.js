/**
 * Day 12
 *
 * We need the shortest walk from the left side of the workshop to the right.
 * The workshop is room T nested inside itself many times — too big to draw.
 *
 * Trick: for each room type, only remember "if I enter door X, how many steps
 * to leave by door Y?" That's a small cheat sheet (doors.L.R, etc.).
 *
 * 1. Fill cheat sheets from the small #/. floor plans (BFS).
 * 2. Nine times: use each room's name-grid + those cheat sheets to make
 *    bigger cheat sheets (walk door-to-door with Dijkstra).
 * 3. Read T's left→right number.
 */
import { getNeighbors } from "../../utils/index.js";

const DOORS = ["U", "D", "L", "R"];

// If you walk out the Right door, you enter the neighbor's Left door (etc.).
const FACE = { U: "D", D: "U", L: "R", R: "L" };
const DELTA = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] };

// Blank cheat sheet. null = "can't get there".
const emptyDoors = () => ({
  U: { D: null, L: null, R: null },
  D: { U: null, L: null, R: null },
  L: { U: null, D: null, R: null },
  R: { U: null, D: null, L: null },
});

// Where the middle door sits on each side of an n×n square.
const midDoors = (n) => {
  const mid = (n - 1) / 2;
  return {
    U: [0, mid],
    D: [n - 1, mid],
    L: [mid, 0],
    R: [mid, n - 1],
  };
};

// Each room has two grids: names (recursive) and walls/floors (mundane).
const parseInput = (input) => {
  const rooms = new Map();
  let roomId = null;
  input.split("\n").forEach((line) => {
    if (line.includes("Room")) {
      roomId = line.match(/Room "(.+)"/)[1];
      rooms.set(roomId, { recursive: [], mundane: [] });
    } else if (line !== "") {
      const room = rooms.get(roomId);
      if (line.includes("#") || line.includes("."))
        room.mundane.push(line.split(""));
      else room.recursive.push(line.split(""));
    }
  });
  return rooms;
};

// How far is every open cell from `start` on a #/. floor plan?
const bfs = (grid, start) => {
  const rows = grid.length;
  const cols = grid[0].length;
  const dist = new Map([[`${start[0]},${start[1]}`, 0]]);
  const queue = [[...start, 0]];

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

const nodeKey = (r, c, d) => `${r},${c},${d}`;

/**
 * Shortest door-to-door walks across a grid of child rooms.
 *
 * Imagine standing in a doorway (not walking every floor tile).
 * From a doorway you can:
 *   - walk across that child room to another of its doors (cost = cheat sheet)
 *   - take one step into the next child room (cost = 1)
 *
 * We use Dijkstra because those costs aren't all 1 (BFS would be wrong).
 */
const dijkstraDoors = (template, tables, start) => {
  const n = template.length;
  const [sr, sc, sd] = start;
  const dist = new Map([[nodeKey(sr, sc, sd), 0]]);
  const queue = [[0, sr, sc, sd]]; // [steps so far, row, col, which door]

  // If this path to a doorway is cheaper than what we know, keep it.
  const pushIfBetter = (cost, nr, nc, nd, w) => {
    const key = nodeKey(nr, nc, nd);
    const next = cost + w;
    if (next >= (dist.get(key) ?? Infinity)) return;
    dist.set(key, next);
    queue.push([next, nr, nc, nd]);
  };

  while (queue.length) {
    // Always expand the cheapest doorway next (small graph, so scan the list).
    let best = 0;
    for (let i = 1; i < queue.length; i++) {
      if (queue[i][0] < queue[best][0]) best = i;
    }
    const [cost, r, c, d] = queue.splice(best, 1)[0];
    if (cost !== dist.get(nodeKey(r, c, d))) continue; // outdated entry

    // Option A: stay in this child, go to a different door.
    const child = tables.get(template[r][c]);
    for (const to of DOORS) {
      if (to !== d && child[d][to] != null) {
        pushIfBetter(cost, r, c, to, child[d][to]);
      }
    }

    // Option B: step through this door into the neighboring child.
    const [dr, dc] = DELTA[d];
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < n && nc >= 0 && nc < n) {
      pushIfBetter(cost, nr, nc, FACE[d], 1);
    }
  }
  return dist;
};

/**
 * Build the next round of cheat sheets for every room type.
 *
 * For room X: look at X's name-grid. Pretend each name is a child with the
 * *current* cheat sheets. Find distances between X's four outer mid-doors.
 * That becomes X's new cheat sheet.
 *
 * We build a whole new Map so we don't mix "old" and "new" mid-pass.
 */
const composeOnce = (rooms, tables) => {
  const next = new Map();

  for (const [id, room] of rooms) {
    const template = room.recursive;
    const outer = midDoors(template.length); // X's four outer door cells

    const doors = emptyDoors();
    for (const from of DOORS) {
      // Cheapest way from outer door `from` to everywhere.
      // Key `from` is the door label; pack it into the Dijkstra start node.
      const dist = dijkstraDoors(template, tables, [...outer[from], from]);
      // Save how far the other three outer doors were.
      for (const to of Object.keys(doors[from])) {
        const [tr, tc] = outer[to];
        doors[from][to] = dist.get(nodeKey(tr, tc, to)) ?? null;
      }
    }
    next.set(id, doors);
  }
  return next;
};

export function part1(input) {
  const rooms = parseInput(input);
  const doorPos = midDoors(rooms.get("T").mundane.length);

  // Round 0: cheat sheets from the real floor plans.
  let tables = new Map();
  for (const [id, room] of rooms) {
    const doors = emptyDoors();
    for (const from of Object.keys(doors)) {
      const dist = bfs(room.mundane, doorPos[from]);
      for (const to of Object.keys(doors[from])) {
        const [er, ec] = doorPos[to];
        doors[from][to] = dist.get(`${er},${ec}`) ?? null;
      }
    }
    tables.set(id, doors);
  }

  // Puzzle: recursive T + 8 expansions. That needs 9 compose rounds.
  // (After 1 round, sample T left→right is 40; after 9 it is 19472200.)
  for (let i = 0; i < 9; i++) {
    tables = composeOnce(rooms, tables);
  }

  return tables.get("T").L.R;
}

export function part2(input) {
  return input;
}
