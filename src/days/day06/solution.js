const link = (map, a, b) => {
  if (!map.has(a)) map.set(a, { neighbours: new Set() });
  map.get(a).neighbours.add(b);
};

// Build adjacency map from "id-n1,n2,..." lines.
const connections = (input) =>
  input
    .trim()
    .split("\n")
    .reduce((map, line) => {
      const [left, right] = line.split("-");
      const item = Number(left);
      for (const connection of right.split(",").map(Number)) {
        link(map, item, connection);
        link(map, connection, item);
      }
      return map;
    }, new Map());

const gridSize = (map) => Math.sqrt(map.size);

// Corners have exactly two wires.
const getCorners = (map) =>
  [...map.keys()].filter((id) => map.get(id).neighbours.size === 2);

// Shortest-path distances from start to every light.
const bfsDist = (map, start) => {
  const dist = new Map([[start, 0]]);
  const queue = [start];
  while (queue.length > 0) {
    const u = queue.shift();
    for (const v of map.get(u).neighbours) {
      if (!dist.has(v)) {
        dist.set(v, dist.get(u) + 1);
        queue.push(v);
      }
    }
  }
  return dist;
};

export function part1(input) {
  const map = connections(input);
  const n = gridSize(map);
  const dists = getCorners(map).map((c) => bfsDist(map, c));

  // Middle is n-1 steps from every corner.
  return [...map.keys()].find((id) =>
    dists.every((d) => d.get(id) === n - 1),
  );
}

// Dihedral group of the square: 4 rotations × with/without flip.
const TRANSFORMS = [
  (x, y) => [x, y],
  (x, y) => [-y, x],
  (x, y) => [-x, -y],
  (x, y) => [y, -x],
  (x, y) => [y, x],
  (x, y) => [-x, y],
  (x, y) => [-y, -x],
  (x, y) => [x, -y],
];

// Find rotate/flip + shift so lights 1,2,3 hit targets; return answer coords.
const worldCoords = (local, targets, answerId) => {
  for (const T of TRANSFORMS) {
    const [lx, ly] = T(...local(1));
    const [tx, ty] = targets[1];
    const ox = tx - lx;
    const oy = ty - ly;

    const at = (id) => {
      const [x, y] = T(...local(id));
      return [x + ox, y + oy];
    };

    const [x2, y2] = at(2);
    const [x3, y3] = at(3);
    if (
      x2 === targets[2][0] &&
      y2 === targets[2][1] &&
      x3 === targets[3][0] &&
      y3 === targets[3][1]
    ) {
      const [x, y] = at(answerId);
      return `${x},${y}`;
    }
  }

  throw new Error("no orientation matched lights 1, 2, 3");
};

const part2Targets = (map) => {
  // Example: small targets + light 7. Real input: puzzle targets + light 2026.
  const isTest = !map.has(2026);
  return isTest
    ? {
        targets: { 1: [11, 20], 2: [10, 22], 3: [12, 20] },
        answerId: 7,
      }
    : {
        targets: { 1: [47, 30], 2: [29, 59], 3: [56, 35] },
        answerId: 2026,
      };
};

/**
 * Give every light a local (x, y) on the square grid.
 * Orientation is arbitrary; worldCoords later rotates/flips to match the puzzle.
 *
 * Pick one corner as (0,0). The two corners n-1 steps away are the far ends of
 * the x- and y-axes: (n-1, 0) and (0, n-1). On a grid, Manhattan distances to
 * those three corners determine each light's coordinates:
 *   x = (dist(origin) - dist(xAxisCorner) + n - 1) / 2
 *   y = (dist(origin) - dist(yAxisCorner) + n - 1) / 2
 */
const assignLocalCoords = (map) => {
  const n = gridSize(map);
  const allCorners = getCorners(map);

  // Any corner can be the local origin.
  const origin = allCorners[0];
  const distFromOrigin = bfsDist(map, origin);

  // Adjacent corners are n-1 away; the opposite corner is 2(n-1) away.
  const [xAxisCorner, yAxisCorner] = allCorners.filter(
    (c) => c !== origin && distFromOrigin.get(c) === n - 1,
  );
  const distFromXAxis = bfsDist(map, xAxisCorner);
  const distFromYAxis = bfsDist(map, yAxisCorner);

  const positions = new Map();
  for (const id of map.keys()) {
    const x =
      (distFromOrigin.get(id) - distFromXAxis.get(id) + (n - 1)) / 2;
    const y =
      (distFromOrigin.get(id) - distFromYAxis.get(id) + (n - 1)) / 2;
    positions.set(id, [x, y]);
  }
  return positions;
};

export function part2(input) {
  const map = connections(input);
  const positions = assignLocalCoords(map);
  const { targets, answerId } = part2Targets(map);
  return worldCoords((id) => positions.get(id), targets, answerId);
}
