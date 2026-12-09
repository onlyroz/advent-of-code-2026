/** Shared Day 6 solver + viz frame builder. */

const link = (map, a, b) => {
  if (!map.has(a)) map.set(a, { neighbours: new Set() });
  map.get(a).neighbours.add(b);
};

export const connections = (input) =>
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

export const gridSize = (map) => Math.sqrt(map.size);

export const getCorners = (map) =>
  [...map.keys()].filter((id) => map.get(id).neighbours.size === 2);

export const bfsDist = (map, start) => {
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

export const findCenter = (map) => {
  const n = gridSize(map);
  const dists = getCorners(map).map((c) => bfsDist(map, c));
  return [...map.keys()].find((id) =>
    dists.every((d) => d.get(id) === n - 1),
  );
};

const TRANSFORMS = [
  { name: "identity", fn: (x, y) => [x, y] },
  { name: "rotate 90°", fn: (x, y) => [-y, x] },
  { name: "rotate 180°", fn: (x, y) => [-x, -y] },
  { name: "rotate 270°", fn: (x, y) => [y, -x] },
  { name: "flip ╱", fn: (x, y) => [y, x] },
  { name: "flip ↔", fn: (x, y) => [-x, y] },
  { name: "flip ╲", fn: (x, y) => [-y, -x] },
  { name: "flip ↕", fn: (x, y) => [x, -y] },
];

/** Apply transform ti, pin light 1 to its target, return placer + whether 2 & 3 match. */
export const applyOrientation = (local, targets, ti) => {
  const T = TRANSFORMS[ti].fn;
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
  const matches =
    x2 === targets[2][0] &&
    y2 === targets[2][1] &&
    x3 === targets[3][0] &&
    y3 === targets[3][1];
  return { at, matches, name: TRANSFORMS[ti].name };
};

export const worldCoords = (local, targets, answerId) => {
  for (let ti = 0; ti < TRANSFORMS.length; ti++) {
    const { at, matches, name } = applyOrientation(local, targets, ti);
    if (!matches) continue;
    const [x, y] = at(answerId);
    return { answer: `${x},${y}`, transformIndex: ti, name, at };
  }
  throw new Error("no orientation matched lights 1, 2, 3");
};

export const part2Targets = (map) => {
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

export const assignLocalCoords = (map) => {
  const n = gridSize(map);
  const allCorners = getCorners(map);
  const origin = allCorners[0];
  const distFromOrigin = bfsDist(map, origin);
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
  return { positions, origin, xAxisCorner, yAxisCorner, n };
};

export const solve = (input) => {
  const map = connections(input);
  return {
    part1: findCenter(map),
    part2: (() => {
      const { positions } = assignLocalCoords(map);
      const { targets, answerId } = part2Targets(map);
      return worldCoords((id) => positions.get(id), targets, answerId).answer;
    })(),
  };
};

const mulberry = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

const edgesOf = (map) => {
  const edges = [];
  for (const [a, { neighbours }] of map) {
    for (const b of neighbours) {
      if (a < b) edges.push([a, b]);
    }
  }
  return edges;
};

/** Normalize a Map<id,[x,y]> into 0..1 box with padding. */
const normalize = (posMap, pad = 0.08) => {
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  for (const [x, y] of posMap.values()) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const spanX = Math.max(1e-9, maxX - minX);
  const spanY = Math.max(1e-9, maxY - minY);
  const span = Math.max(spanX, spanY);
  const out = new Map();
  for (const [id, [x, y]] of posMap) {
    const nx = pad + ((x - minX) / span) * (1 - 2 * pad);
    const ny = pad + ((y - minY) / span) * (1 - 2 * pad);
    out.set(id, [nx, ny]);
  }
  return out;
};

const toObj = (posMap) => {
  const o = {};
  for (const [id, xy] of posMap) o[id] = xy;
  return o;
};

/**
 * Build an animated story:
 * chaos → corners → distance rings → center → unfold → orient → answer
 */
export const solveWithFrames = (input) => {
  const map = connections(input);
  const ids = [...map.keys()].sort((a, b) => a - b);
  const edges = edgesOf(map);
  const corners = getCorners(map);
  const center = findCenter(map);
  const { positions: local, n } = assignLocalCoords(map);
  const { targets, answerId } = part2Targets(map);
  const localFn = (id) => local.get(id);
  const { answer, at, transformIndex } = worldCoords(
    localFn,
    targets,
    answerId,
  );

  const rnd = mulberry(6 * n + ids.length);
  const chaos = new Map();
  for (const id of ids) {
    // Soft blob — not a perfect circle, so untangling is obvious.
    const ang = rnd() * Math.PI * 2;
    const rad = 0.15 + rnd() * 0.7;
    chaos.set(id, [
      0.5 + Math.cos(ang) * rad * 0.45,
      0.5 + Math.sin(ang) * rad * 0.45,
    ]);
  }

  const gridNorm = normalize(local);

  // Precompute normalized layout for every orientation attempt.
  const orientLayouts = TRANSFORMS.map((_, ti) => {
    const { at: place, matches, name } = applyOrientation(localFn, targets, ti);
    const raw = new Map();
    for (const id of ids) raw.set(id, place(id));
    return { name, matches, positions: normalize(raw) };
  });
  const worldNorm = orientLayouts[transformIndex].positions;

  // Distance field from first corner for ring animation
  const ringCorner = corners[0];
  const dist = bfsDist(map, ringCorner);
  const maxDist = Math.max(...dist.values());

  const frames = [];
  const push = (partial) => {
    frames.push({
      n,
      edges,
      corners,
      center,
      answerId,
      targets,
      answer,
      phase: partial.phase,
      caption: partial.caption,
      positions: partial.positions,
      lit: partial.lit ?? null, // Set of ids or null
      ringDist: partial.ringDist ?? null,
      showLabels: partial.showLabels ?? n <= 5,
      orientMatch: partial.orientMatch ?? null,
    });
  };

  // 1. Chaos settle
  for (let i = 0; i < 3; i++) {
    push({
      phase: "chaos",
      caption: "Wired lights — orientation unknown",
      positions: toObj(chaos),
    });
  }

  // 2. Mark corners
  push({
    phase: "corners",
    caption: "Corners: exactly two wires each",
    positions: toObj(chaos),
    lit: corners,
  });

  // 3. Distance rings from one corner
  const ringSteps = Math.min(maxDist, n <= 5 ? maxDist : 12);
  for (let d = 0; d <= ringSteps; d++) {
    const lit = ids.filter((id) => dist.get(id) <= d);
    push({
      phase: "rings",
      caption: `Distance from a corner · step ${d}`,
      positions: toObj(chaos),
      lit,
      ringDist: d,
    });
  }

  // 4. Center
  push({
    phase: "center",
    caption: `Middle light · id ${center}`,
    positions: toObj(chaos),
    lit: [center, ...corners],
  });

  // 5. Unfold chaos → local grid
  const morphSteps = n <= 5 ? 18 : 28;
  for (let i = 0; i <= morphSteps; i++) {
    const t = i / morphSteps;
    // ease in-out
    const e = t * t * (3 - 2 * t);
    const pos = new Map();
    for (const id of ids) {
      pos.set(id, mix(chaos.get(id), gridNorm.get(id), e));
    }
    push({
      phase: "unfold",
      caption: "Reconstruct the square from corner distances",
      positions: toObj(pos),
      lit: i === morphSteps ? [center, ...corners] : null,
    });
  }

  // 6. Hold on local grid briefly
  push({
    phase: "grid",
    caption: `Local ${n}×${n} grid`,
    positions: toObj(gridNorm),
    lit: [center, ...corners],
    showLabels: n <= 5,
  });

  // 7. Try each rotate/flip — pin light 1, check whether 2 & 3 land on targets
  const holdPerTry = n <= 5 ? 5 : 3;
  let prevOrient = gridNorm;
  for (let ti = 0; ti < orientLayouts.length; ti++) {
    const { name, matches, positions: nextOrient } = orientLayouts[ti];
    // Morph into this orientation
    const steps = n <= 5 ? 8 : 6;
    for (let i = 1; i <= steps; i++) {
      const e = i / steps;
      const ease = e * e * (3 - 2 * e);
      const pos = new Map();
      for (const id of ids) {
        pos.set(id, mix(prevOrient.get(id), nextOrient.get(id), ease));
      }
      push({
        phase: "orient",
        caption: `Try ${name}…`,
        positions: toObj(pos),
        lit: [1, 2, 3],
        showLabels: true,
        orientMatch: null,
      });
    }
    // Hold and announce hit/miss
    for (let h = 0; h < holdPerTry; h++) {
      push({
        phase: "orient",
        caption: matches
          ? `${name} · lights 1–3 match`
          : `${name} · miss`,
        positions: toObj(nextOrient),
        lit: matches ? [1, 2, 3, answerId] : [1, 2, 3],
        showLabels: true,
        orientMatch: matches,
      });
    }
    prevOrient = nextOrient;
    if (matches) break; // stop once we find the working orientation
  }

  // 8. Final answer
  for (let i = 0; i < 5; i++) {
    push({
      phase: "answer",
      caption: `Light ${answerId} → ${answer}`,
      positions: toObj(worldNorm),
      lit: [answerId, 1, 2, 3],
      showLabels: true,
      orientMatch: true,
    });
  }

  return {
    n,
    nodeCount: ids.length,
    edgeCount: edges.length,
    center,
    answer,
    answerId,
    frames,
  };
};
