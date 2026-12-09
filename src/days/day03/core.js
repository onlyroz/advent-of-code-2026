/** Shared Day 3 square finder + viz frame builder. */

const key = (x, y) => `${x},${y}`;

export const parseTrees = (input) =>
  input
    .trim()
    .split("\n")
    .filter((line) => line.length > 0)
    .flatMap((line, x) =>
      [...line].flatMap((tree, y) => (tree === "#" ? [{ x, y }] : [])),
    );

export const boardSize = (input) => {
  const lines = input.trim().split("\n").filter(Boolean);
  return { rows: lines.length, cols: lines[0]?.length ?? 0 };
};

const cornerKey = (corners) =>
  corners
    .map(([x, y]) => key(x, y))
    .sort()
    .join("|");

/** Axis-aligned squares as { id, corners, kind }. */
export const findUprightSquares = (trees) => {
  const points = new Set(trees.map((t) => key(t.x, t.y)));
  const seen = new Set();
  const out = [];

  for (let i = 0; i < trees.length; i++) {
    for (let j = i + 1; j < trees.length; j++) {
      const a = trees[i];
      const b = trees[j];
      if (a.x !== b.x) continue;

      const left = a.y < b.y ? a : b;
      const right = a.y < b.y ? b : a;
      const dy = right.y - left.y;
      const c = [left.x + dy, left.y];
      const d = [left.x + dy, left.y + dy];
      if (!points.has(key(...c)) || !points.has(key(...d))) continue;

      const corners = [
        [left.x, left.y],
        [right.x, right.y],
        d,
        c,
      ];
      const id = cornerKey(corners);
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ id, corners, kind: "upright" });
    }
  }
  return out;
};

/** All squares (including rotated). */
export const findAllSquares = (trees) => {
  const points = new Set(trees.map((t) => key(t.x, t.y)));
  const seen = new Set();
  const out = [];

  for (let i = 0; i < trees.length; i++) {
    for (let j = i + 1; j < trees.length; j++) {
      const a = trees[i];
      const b = trees[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const rx = dy;
      const ry = -dx;
      const c = [a.x + rx, a.y + ry];
      const d = [b.x + rx, b.y + ry];
      if (!points.has(key(...c)) || !points.has(key(...d))) continue;

      const corners = [
        [a.x, a.y],
        [b.x, b.y],
        d,
        c,
      ];
      const id = cornerKey(corners);
      if (seen.has(id)) continue;
      seen.add(id);
      // Classify: axis-aligned if sides are horizontal/vertical
      const upright = dx === 0 || dy === 0;
      out.push({ id, corners, kind: upright ? "upright" : "tilted" });
    }
  }
  return out;
};

export const part1 = (input) => findUprightSquares(parseTrees(input)).length;
export const part2 = (input) => findAllSquares(parseTrees(input)).length;

const batchSize = (n) => {
  if (n <= 20) return 1;
  if (n <= 100) return 3;
  if (n <= 400) return 8;
  return 20;
};

/**
 * Story frames: grove → upright squares → tilted squares → finale.
 * On small boards, briefly probe each candidate before confirming.
 */
export const solveWithFrames = (input) => {
  const { rows, cols } = boardSize(input);
  const trees = parseTrees(input);
  const treePts = trees.map((t) => [t.x, t.y]);
  const upright = findUprightSquares(trees);
  const all = findAllSquares(trees);
  const uprightIds = new Set(upright.map((s) => s.id));
  const tilted = all.filter((s) => !uprightIds.has(s.id));

  const small = rows * cols <= 100 && upright.length + tilted.length <= 30;

  const frames = [];
  const push = (partial) => {
    frames.push({
      rows,
      cols,
      trees: treePts,
      squares: partial.squares,
      probe: partial.probe ?? null,
      caption: partial.caption,
      detail: partial.detail ?? "",
      counts: partial.counts,
      phase: partial.phase,
      mode: partial.mode ?? (small ? "full" : "discover"),
      heat: partial.heat ?? null,
    });
  };

  const cornerHeat = (list) => {
    const heat = {};
    for (const sq of list) {
      for (const [r, c] of sq.corners) {
        const k = `${r},${c}`;
        heat[k] = (heat[k] ?? 0) + 1;
      }
    }
    return heat;
  };

  // 1. Empty grove
  for (let i = 0; i < 3; i++) {
    push({
      phase: "grove",
      mode: small ? "full" : "outlines",
      caption: "Each green dot is a tree (#)",
      detail: small
        ? "The puzzle: count squares whose four corners are all trees."
        : "Big map — we'll zoom to each new batch of squares so they stay readable.",
      squares: [],
      counts: { upright: 0, total: 0 },
    });
  }

  // 2. Upright squares
  if (upright.length === 0) {
    push({
      phase: "upright",
      caption: "Part 1: no upright squares here",
      detail:
        "Part 1 only counts axis-aligned squares (sides parallel to the grid).",
      squares: [],
      counts: { upright: 0, total: 0 },
    });
  } else if (small) {
    const shown = [];
    for (let i = 0; i < upright.length; i++) {
      const sq = upright[i];
      const [tl, tr, br, bl] = sq.corners;
      push({
        phase: "upright",
        mode: "full",
        caption: "Part 1: pick two trees on one row",
        detail:
          "Pink line = top edge. Pink ghosts = where the bottom corners must be.",
        squares: shown.map((s) => ({ ...s, hot: false })),
        probe: { a: tl, b: tr, ghosts: [bl, br], ok: null },
        counts: { upright: shown.length, total: shown.length },
      });
      shown.push({ ...sq, hot: true });
      push({
        phase: "upright",
        mode: "full",
        caption: "Both bottom corners are trees → count it",
        detail: "Cyan fill = an upright (axis-aligned) square. That is part 1.",
        squares: shown.map((s, idx) => ({
          ...s,
          hot: idx === shown.length - 1,
        })),
        probe: { a: tl, b: tr, ghosts: [bl, br], ok: true },
        counts: { upright: shown.length, total: shown.length },
      });
    }
  } else {
    // Large: only draw the current batch (zoomed); counts still accumulate.
    const step = batchSize(upright.length);
    for (let i = 0; i < upright.length; i += step) {
      const batch = upright.slice(i, i + step);
      const count = Math.min(i + step, upright.length);
      push({
        phase: "upright",
        mode: "discover",
        caption: `Part 1: found ${count} / ${upright.length} upright`,
        detail:
          "Zoomed to this batch. Only new cyan squares are filled — not the whole pile.",
        squares: batch.map((s) => ({ ...s, hot: true })),
        counts: { upright: count, total: count },
      });
    }
  }

  // Hold after part 1 — outlines / heatmap, not a mud pile
  push({
    phase: "upright-done",
    mode: small ? "full" : "heatmap",
    caption: `Part 1 answer · ${upright.length}`,
    detail: small
      ? "Next: also count squares that are tilted (part 2)."
      : "Brighter trees sit in more upright squares. Next: tilted squares.",
    squares: small
      ? upright.map((s) => ({ ...s, hot: false }))
      : [],
    heat: small ? null : cornerHeat(upright),
    counts: { upright: upright.length, total: upright.length },
  });

  // 3. Tilted squares (part 2 extras)
  if (tilted.length === 0) {
    push({
      phase: "tilted",
      caption: "Part 2: no extra tilted squares",
      detail: "Every square was already upright — part 2 equals part 1.",
      squares: upright.map((s) => ({ ...s, hot: false })),
      counts: { upright: upright.length, total: upright.length },
    });
  } else if (small) {
    const shown = upright.map((s) => ({ ...s, hot: false }));
    for (let i = 0; i < tilted.length; i++) {
      const sq = tilted[i];
      const [a, b, d, c] = sq.corners;
      push({
        phase: "tilted",
        mode: "full",
        caption: "Part 2: pick any side, rotate 90°",
        detail:
          "Pink line = one side. Ghosts = the other two corners after a right-angle turn.",
        squares: shown.map((s) => ({ ...s, hot: false })),
        probe: { a, b, ghosts: [c, d], ok: null },
        counts: { upright: upright.length, total: shown.length },
      });
      shown.push({ ...sq, hot: true });
      push({
        phase: "tilted",
        mode: "full",
        caption: "Those corners are trees → count the tilted square",
        detail: "Gold fill = a rotated square. Part 2 counts these too.",
        squares: shown.map((s, idx) => ({
          ...s,
          hot: idx === shown.length - 1,
        })),
        probe: { a, b, ghosts: [c, d], ok: true },
        counts: { upright: upright.length, total: shown.length },
      });
    }
  } else {
    const step = batchSize(tilted.length);
    for (let i = 0; i < tilted.length; i += step) {
      const batch = tilted.slice(i, i + step);
      const tiltedCount = Math.min(i + step, tilted.length);
      push({
        phase: "tilted",
        mode: "discover",
        caption: `Part 2: found ${tiltedCount} / ${tilted.length} tilted`,
        detail:
          "Zoomed to this gold batch. Running total includes the upright ones already counted.",
        squares: batch.map((s) => ({ ...s, hot: true })),
        counts: {
          upright: upright.length,
          total: upright.length + tiltedCount,
        },
      });
    }
  }

  // 4. Finale
  if (small) {
    for (let i = 0; i < 6; i++) {
      push({
        phase: "finale",
        mode: "full",
        caption: `Done · part 1 = ${upright.length}, part 2 = ${all.length}`,
        detail:
          "Part 2 is every square (upright + tilted). Part 1 is upright only.",
        squares: all.map((s) => ({ ...s, hot: false })),
        counts: { upright: upright.length, total: all.length },
      });
    }
  } else {
    // A few zoomed examples first (so Play doesn't end on a random zoom).
    const area = (sq) => {
      const [a, b] = sq.corners;
      const dx = b[0] - a[0],
        dy = b[1] - a[1];
      return dx * dx + dy * dy;
    };
    // Prefer medium sizes — the absolute largest often covers the whole map.
    const ranked = [...all].sort((a, b) => area(b) - area(a));
    const mid = ranked.slice(
      Math.min(20, ranked.length - 1),
      Math.min(20, ranked.length - 1) + 8,
    );
    const showcases = (mid.length ? mid : ranked.slice(0, 8)).slice(0, 6);
    for (const [i, sq] of showcases.entries()) {
      push({
        phase: "showcase",
        mode: "showcase",
        caption: `Example ${i + 1} / ${showcases.length} · ${sq.kind} square`,
        detail:
          "One square zoomed in. After these, we end on the full-map heatmap.",
        squares: [{ ...sq, hot: true }],
        counts: { upright: upright.length, total: all.length },
      });
    }

    // True ending: hold heatmap so the last screen is stable and readable.
    const finaleHeat = cornerHeat(all);
    for (let i = 0; i < 10; i++) {
      push({
        phase: "finale",
        mode: "heatmap",
        caption: `Done · part 1 = ${upright.length}, part 2 = ${all.length}`,
        detail:
          "Final screen: tree heatmap only. Brighter = corner of more squares (no square overlays).",
        squares: [],
        heat: finaleHeat,
        counts: { upright: upright.length, total: all.length },
      });
    }
  }

  return {
    rows,
    cols,
    treeCount: trees.length,
    upright: upright.length,
    total: all.length,
    frames,
  };
};
