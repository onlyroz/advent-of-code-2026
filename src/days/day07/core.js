/** Day 7 shared solvers + viz frame builders. */

export const parseClues = (input) => {
  const anchors = [];
  const rules = [];
  for (const line of input.trim().split("\n")) {
    if (!line.trim()) continue;
    if (line.includes(" is at ")) {
      const [name, rest] = line.split(" is at ");
      const [x, y] = rest.split(",").map(Number);
      anchors.push({ name, x, y });
    } else if (line.includes(" is between ")) {
      const [name, rest] = line.split(" is between ");
      const [a, b] = rest.split(" and ");
      rules.push({ name, op: "between", a, b });
    } else {
      const [name, rest] = line.split(" is ");
      const [diff, from] = rest.split(" from ");
      const [dx, dy] = diff.split(",").map(Number);
      rules.push({ name, op: "diff", from, dx, dy });
    }
  }
  return { anchors, rules };
};

/** Snapshot helper: plain object of name → [x,y]. */
const snap = (coords) =>
  Object.fromEntries([...coords].map(([k, v]) => [k, [...v]]));

const clueLine = (rule) => {
  if (!rule) return null;
  if (rule.op === "between")
    return `${rule.name} is between ${rule.a} and ${rule.b}`;
  const dx = rule.dx >= 0 ? `+${rule.dx}` : `${rule.dx}`;
  const dy = rule.dy >= 0 ? `+${rule.dy}` : `${rule.dy}`;
  return `${rule.name} is ${dx},${dy} from ${rule.from}`;
};

const focusForLinks = (links, extra = []) => {
  const names = new Set(extra);
  for (const link of links) {
    names.add(link.name);
    if (link.a) names.add(link.a);
    if (link.b) names.add(link.b);
    if (link.from) names.add(link.from);
  }
  return [...names];
};

/**
 * Part 1 as frames: anchors first, then each propagation wave.
 * Links mark the clue that placed each new point.
 */
export const part1Frames = (input) => {
  const { anchors, rules } = parseClues(input);
  const coords = new Map();
  const frames = [];

  for (const { name, x, y } of anchors) coords.set(name, [x, y]);
  frames.push({
    points: snap(coords),
    added: anchors.map((a) => a.name),
    links: [],
    focus: null,
    kind: "anchors",
    title: "Known landmarks",
    detail: "Part 1 starts from places with hard coordinates (“is at”).",
    caption: `${anchors.length} anchors on the map`,
  });

  let guard = 0;
  while (!coords.has("SHOVEL") && guard++ < coords.size + rules.length + 5) {
    const added = [];
    const links = [];
    for (const rule of rules) {
      if (coords.has(rule.name)) continue;
      if (rule.op === "between" && coords.has(rule.a) && coords.has(rule.b)) {
        const [ax, ay] = coords.get(rule.a);
        const [bx, by] = coords.get(rule.b);
        coords.set(rule.name, [(ax + bx) / 2, (ay + by) / 2]);
        added.push(rule.name);
        links.push({
          kind: "between",
          name: rule.name,
          a: rule.a,
          b: rule.b,
        });
      } else if (rule.op === "diff" && coords.has(rule.from)) {
        const [x, y] = coords.get(rule.from);
        coords.set(rule.name, [x + rule.dx, y + rule.dy]);
        added.push(rule.name);
        links.push({
          kind: "diff",
          name: rule.name,
          from: rule.from,
          dx: rule.dx,
          dy: rule.dy,
        });
      }
    }
    if (!added.length) break;
    const foundShovel = added.includes("SHOVEL");
    frames.push({
      points: snap(coords),
      added,
      links,
      focus: foundShovel
        ? focusForLinks(links.filter((l) => l.name === "SHOVEL"), ["SHOVEL"])
        : added.length <= 12
          ? focusForLinks(links, added)
          : null,
      kind: foundShovel ? "shovel" : "wave",
      title: foundShovel ? "SHOVEL found" : "New places from clues",
      detail: foundShovel
        ? clueLine(rules.find((r) => r.name === "SHOVEL")) ??
          "SHOVEL’s clue just became solvable."
        : `${added.length} place${added.length === 1 ? "" : "s"} deduced this step (yellow). Lines show the clue used.`,
      caption: foundShovel
        ? `SHOVEL at ${coords.get("SHOVEL").join(",")}`
        : `+${added.length} deduced`,
      callout: foundShovel
        ? {
            name: "SHOVEL",
            coords: coords.get("SHOVEL").join(","),
            clue: clueLine(rules.find((r) => r.name === "SHOVEL")),
          }
        : null,
    });
  }

  const shovel = coords.get("SHOVEL") ?? null;
  return {
    frames,
    shovel,
    answer: shovel ? `${shovel[0]},${shovel[1]}` : null,
    pointCount: coords.size,
  };
};

/** Clues → dense Ax=b for one axis. */
export const buildAxis = (input, axis) => {
  const names = new Map();
  const ensure = (n) =>
    names.has(n) ? names.get(n) : names.set(n, names.size).get(n);
  const rows = [];

  for (const line of input.trim().split("\n")) {
    if (!line.trim()) continue;
    const coeffs = new Map();
    let b = 0;
    const add = (name, c) => {
      const i = ensure(name);
      coeffs.set(i, (coeffs.get(i) ?? 0) + c);
    };

    if (line.includes(" is at ")) {
      const [name, rest] = line.split(" is at ");
      add(name, 1);
      b = rest.split(",").map(Number)[axis];
    } else if (line.includes(" is between ")) {
      const [name, rest] = line.split(" is between ");
      const [a, bname] = rest.split(" and ");
      add(name, 2);
      add(a, -1);
      add(bname, -1);
    } else {
      const [name, rest] = line.split(" is ");
      const [diff, from] = rest.split(" from ");
      add(name, 1);
      add(from, -1);
      b = diff.split(",").map(Number)[axis];
    }
    rows.push({ coeffs, b });
  }

  const n = names.size;
  const M = rows.map(({ coeffs, b }) => {
    const row = new Float64Array(n + 1);
    for (const [i, c] of coeffs) row[i] = c;
    row[n] = b;
    return row;
  });
  return { M, names, n };
};

/**
 * Gaussian elimination → particular solution (free = 0) plus which
 * variables are uniquely determined (pivot row independent of free cols).
 */
export const solveAxis = (M, n) => {
  const a = M.map((r) => Float64Array.from(r));
  const m = a.length;
  let row = 0;
  const pivotOf = Array(n).fill(-1);

  for (let col = 0; col < n && row < m; col++) {
    let piv = row;
    for (let i = row + 1; i < m; i++) {
      if (Math.abs(a[i][col]) > Math.abs(a[piv][col])) piv = i;
    }
    if (Math.abs(a[piv][col]) < 1e-9) continue;
    [a[row], a[piv]] = [a[piv], a[row]];
    const div = a[row][col];
    for (let j = col; j <= n; j++) a[row][j] /= div;
    for (let i = 0; i < m; i++) {
      if (i === row || a[i][col] === 0) continue;
      const f = a[i][col];
      for (let j = col; j <= n; j++) a[i][j] -= f * a[row][j];
    }
    pivotOf[col] = row++;
  }

  const free = [];
  for (let col = 0; col < n; col++) if (pivotOf[col] < 0) free.push(col);

  const values = Array(n).fill(0);
  const unique = Array(n).fill(false);
  for (let col = 0; col < n; col++) {
    const r = pivotOf[col];
    if (r < 0) continue;
    values[col] = a[r][n];
    unique[col] = free.every((f) => Math.abs(a[r][f]) < 1e-9);
  }
  return { values, unique, freeCount: free.length };
};

/** Solve both axes; return unique points + X. */
export const part2Solve = (input) => {
  const sx = buildAxis(input, 0);
  const sy = buildAxis(input, 1);
  if (!sx.names.has("X")) {
    return { points: {}, uniqueNames: [], x: null, answer: null, freeCount: 0 };
  }

  const rx = solveAxis(sx.M, sx.n);
  const ry = solveAxis(sy.M, sy.n);

  // Align by name: both axes share the same name→index order (same parse order).
  const points = {};
  const uniqueNames = [];
  for (const [name, i] of sx.names) {
    if (rx.unique[i] && ry.unique[i]) {
      const xy = [Math.round(rx.values[i]), Math.round(ry.values[i])];
      points[name] = xy;
      uniqueNames.push(name);
    }
  }

  const at = (name) => {
    const i = sx.names.get(name);
    if (i === undefined) return null;
    return [Math.round(rx.values[i]), Math.round(ry.values[i])];
  };

  const xi = sx.names.get("X");
  const x = [Math.round(rx.values[xi]), Math.round(ry.values[xi])];
  return {
    points,
    uniqueNames,
    at,
    x,
    answer: `${x[0]},${x[1]}`,
    freeCount: rx.freeCount,
    varCount: sx.n,
  };
};

const eqText = (rule) => {
  if (!rule) return null;
  if (rule.op === "between") return `2·${rule.name} = ${rule.a} + ${rule.b}`;
  const dx = rule.dx >= 0 ? `+${rule.dx}` : `${rule.dx}`;
  const dy = rule.dy >= 0 ? `+${rule.dy}` : `${rule.dy}`;
  return `${rule.name} = ${rule.from} + (${dx}, ${dy})`;
};

/** Forward-propagate as far as possible (don’t stop at SHOVEL). */
const forwardUntilStuck = (anchors, rules) => {
  const coords = new Map(anchors.map((a) => [a.name, [a.x, a.y]]));
  const waves = [
    {
      added: anchors.map((a) => a.name),
      links: [],
      rulesUsed: anchors.map((a) => ({
        name: a.name,
        text: `${a.name} = (${a.x}, ${a.y})`,
      })),
      points: snap(coords),
    },
  ];

  let guard = 0;
  while (guard++ < rules.length + 5) {
    const added = [];
    const links = [];
    const rulesUsed = [];
    for (const rule of rules) {
      if (coords.has(rule.name)) continue;
      if (rule.op === "between" && coords.has(rule.a) && coords.has(rule.b)) {
        const [ax, ay] = coords.get(rule.a);
        const [bx, by] = coords.get(rule.b);
        coords.set(rule.name, [(ax + bx) / 2, (ay + by) / 2]);
        added.push(rule.name);
        links.push({ kind: "between", name: rule.name, a: rule.a, b: rule.b });
        rulesUsed.push({ name: rule.name, text: eqText(rule) });
      } else if (rule.op === "diff" && coords.has(rule.from)) {
        const [x, y] = coords.get(rule.from);
        coords.set(rule.name, [x + rule.dx, y + rule.dy]);
        added.push(rule.name);
        links.push({
          kind: "diff",
          name: rule.name,
          from: rule.from,
          dx: rule.dx,
          dy: rule.dy,
        });
        rulesUsed.push({ name: rule.name, text: eqText(rule) });
      }
    }
    if (!added.length) break;
    waves.push({ added, links, rulesUsed, points: snap(coords) });
  }
  return { waves, coords };
};

/** Coalesce tiny waves so real input stays watchable (~12 forward steps). */
const coalesceWaves = (waves, target = 12) => {
  if (waves.length <= target + 1) return waves;
  const out = [waves[0]];
  const rest = waves.slice(1);
  const chunk = Math.ceil(rest.length / (target - 1));
  for (let i = 0; i < rest.length; i += chunk) {
    const group = rest.slice(i, i + chunk);
    const last = group[group.length - 1];
    out.push({
      added: group.flatMap((w) => w.added),
      links: group.flatMap((w) => w.links),
      rulesUsed: group.flatMap((w) => w.rulesUsed).slice(-6),
      points: last.points,
    });
  }
  return out;
};

/**
 * Part 2 frames: watch forward solving, get stuck, then linear solve unlocks X.
 */
export const part2Frames = (input) => {
  const { anchors, rules } = parseClues(input);
  const solved = part2Solve(input);
  const xRule = rules.find((r) => r.name === "X");
  const xClue = clueLine(xRule);
  const xEq = eqText(xRule);

  if (!solved.answer) {
    return {
      frames: [
        {
          points: Object.fromEntries(anchors.map((a) => [a.name, [a.x, a.y]])),
          added: anchors.map((a) => a.name),
          links: [],
          focus: null,
          kind: "anchors",
          title: "No X in this input",
          detail: "Part 2 needs a place named X. Try the cycle sample or real input.",
          caption: "No X",
          equations: [],
        },
      ],
      ...solved,
    };
  }

  const { waves: rawWaves, coords: forwardCoords } = forwardUntilStuck(
    anchors,
    rules,
  );
  const waves = coalesceWaves(rawWaves, 10);
  const forwardHadX = forwardCoords.has("X");

  const frames = [];

  // Intro
  frames.push({
    points: Object.fromEntries(anchors.map((a) => [a.name, [a.x, a.y]])),
    added: anchors.map((a) => a.name),
    links: [],
    focus: null,
    kind: "intro",
    title: "Start from known coordinates",
    detail:
      "Part 2 still begins like part 1: apply any clue whose inputs are already known. Watch places lock in.",
    caption: `${anchors.length} anchors`,
    equations: anchors.slice(0, 5).map((a) => ({
      text: `${a.name} = (${a.x}, ${a.y})`,
      state: "done",
    })),
    status: { known: anchors.length, target: "X = ???" },
  });

  // Forward waves (skip duplicate of intro anchors-only if same)
  for (let i = 1; i < waves.length; i++) {
    const w = waves[i];
    const eqs = (w.rulesUsed ?? []).slice(-5).map((r) => ({
      text: r.text,
      state: "active",
    }));
    if (xEq) {
      eqs.push({
        text: xEq,
        state: forwardCoords.has("X") ? "done" : "blocked",
      });
    }
    frames.push({
      points: w.points,
      added: w.added,
      links: w.links,
      focus: w.added.length <= 8 ? focusForLinks(w.links, w.added) : null,
      kind: "forward",
      title: "Solving forward…",
      detail: `Applied ${w.added.length} clue${w.added.length === 1 ? "" : "s"} this step. Yellow = just locked.`,
      caption: `${Object.keys(w.points).length} known`,
      equations: eqs,
      status: {
        known: Object.keys(w.points).length,
        target: forwardCoords.has("X") ? `X = ${solved.answer}` : "X = ???",
      },
    });
  }

  if (!forwardHadX) {
    // Stuck
    const stuckPts = snap(forwardCoords);
    const blocked = [];
    if (xRule?.op === "between") {
      const miss = [xRule.a, xRule.b].filter((n) => !forwardCoords.has(n));
      blocked.push({
        text: miss.length
          ? `need ${miss.join(", ")} first`
          : `${xRule.a}, ${xRule.b} known`,
        state: miss.length ? "blocked" : "done",
      });
    } else if (xRule?.op === "diff" && !forwardCoords.has(xRule.from)) {
      blocked.push({ text: `need ${xRule.from} first`, state: "blocked" });
    }
    blocked.push({ text: xEq ?? "X = ???", state: "blocked" });
    frames.push({
      points: stuckPts,
      added: [],
      links: [],
      focus: null,
      kind: "stuck",
      title: "Stuck — forward search can’t reach X",
      detail: xClue
        ? `Need “${xClue}”, but that clue’s inputs aren’t both known (cycle / mutual dependence). Time for the linear system.`
        : "X isn’t reachable by walking clues forward.",
      caption: `${forwardCoords.size} known · X missing`,
      equations: blocked,
      status: { known: forwardCoords.size, target: "X = ???" },
    });

    // Linear solve unlocks remaining unique vars
    const unlocked = {};
    for (const name of solved.uniqueNames) {
      unlocked[name] = solved.points[name];
    }
    // Keep forward points too (may include non-unique? forward only has deduced)
    const merged = { ...stuckPts, ...unlocked };
    const newNames = solved.uniqueNames.filter((n) => !forwardCoords.has(n));

    frames.push({
      points: merged,
      added: newNames,
      links: [],
      focus: null,
      kind: "linsolve",
      title: "Linear system unlocks the rest",
      detail: `Treat every clue as an equation (Ax = b). Gaussian elimination pins ${solved.uniqueNames.length} variables — including the ${newNames.length} forward search missed.`,
      caption: `+${newNames.length} from linsolve`,
      equations: [
        { text: `${solved.varCount} variables · ${solved.uniqueNames.length} unique`, state: "active" },
        ...(xEq ? [{ text: xEq, state: "active" }] : []),
        { text: `X → (${solved.answer})`, state: "done" },
      ],
      status: { known: Object.keys(merged).length, target: `X = ${solved.answer}` },
      highlight: "X",
    });
  }

  // Finale: zoom on X
  const [xx, xy] = solved.x;
  const near = Object.entries(solved.points)
    .filter(([name]) => name !== "X")
    .sort(
      (a, b) =>
        Math.hypot(a[1][0] - xx, a[1][1] - xy) -
        Math.hypot(b[1][0] - xx, b[1][1] - xy),
    )
    .slice(0, 12)
    .map(([name]) => name);

  frames.push({
    points: { ...solved.points },
    added: ["X"],
    links: [],
    focus: ["X", ...near],
    highlight: "X",
    kind: "answer",
    title: `Solved: X = ${solved.answer}`,
    detail: "That’s the part 2 answer — coordinates the forward walk could never reach.",
    caption: `Answer ${solved.answer}`,
    equations: [
      ...(xEq ? [{ text: xEq, state: "done" }] : []),
      { text: `X = (${solved.answer})`, state: "done" },
    ],
    status: { known: solved.uniqueNames.length, target: `X = ${solved.answer}` },
    callout: {
      name: "X",
      coords: solved.answer,
      clue: xClue,
    },
  });

  return { frames, ...solved };
};
