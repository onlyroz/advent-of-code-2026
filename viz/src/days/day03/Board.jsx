import { useEffect, useRef } from "react";

const COLORS = {
  bg: "#12160f",
  cell: "#1a2116",
  tree: "#2a3524",
  tree1: "#4a5c40",
  tree2: "#6a8f45",
  tree3: "#c4e89a",
  uprightHot: "rgba(126, 200, 227, 0.5)",
  uprightStroke: "#7ec8e3",
  tiltedHot: "rgba(240, 198, 116, 0.5)",
  tiltedStroke: "#f0c674",
  probe: "#e8a0bf",
  ghost: "rgba(232, 160, 191, 0.55)",
  label: "#e8f0dc",
  muted: "#8a9a78",
};

function hotBox(squares, rows, cols, pad) {
  let minR = rows,
    maxR = 0,
    minC = cols,
    maxC = 0,
    any = false;
  for (const sq of squares) {
    if (!sq.hot) continue;
    any = true;
    for (const [r, c] of sq.corners) {
      minR = Math.min(minR, r);
      maxR = Math.max(maxR, r);
      minC = Math.min(minC, c);
      maxC = Math.max(maxC, c);
    }
  }
  if (!any) return null;
  return {
    r0: Math.max(0, minR - pad),
    r1: Math.min(rows - 1, maxR + pad),
    c0: Math.max(0, minC - pad),
    c1: Math.min(cols - 1, maxC + pad),
  };
}

/** Canvas grove: zoomed batches, or a tree heatmap — never a 1000-square mud pile. */
export default function Board({ frame, sizeHint = 640 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !frame) return;

    const { rows, cols, trees, squares = [], probe, heat } = frame;
    const mode =
      frame.phase === "finale" && rows * cols > 400
        ? "heatmap"
        : (frame.mode ?? "full");
    const large = rows * cols > 400;

    canvas.width = sizeHint;
    canvas.height = sizeHint;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, sizeHint, sizeHint);

    let view = { r0: 0, r1: rows - 1, c0: 0, c1: cols - 1 };
    if (large && (mode === "discover" || mode === "showcase")) {
      const pad =
        mode === "showcase"
          ? Math.max(3, (Math.min(rows, cols) / 20) | 0)
          : Math.max(6, (Math.min(rows, cols) / 12) | 0);
      const box = hotBox(squares, rows, cols, pad);
      if (box) {
        const side = Math.max(box.r1 - box.r0, box.c1 - box.c0, 12);
        const cr = (box.r0 + box.r1) / 2;
        const cc = (box.c0 + box.c1) / 2;
        view = {
          r0: Math.max(0, Math.floor(cr - side / 2)),
          r1: Math.min(rows - 1, Math.ceil(cr + side / 2)),
          c0: Math.max(0, Math.floor(cc - side / 2)),
          c1: Math.min(cols - 1, Math.ceil(cc + side / 2)),
        };
      }
    }

    const viewH = view.r1 - view.r0 + 1;
    const viewW = view.c1 - view.c0 + 1;
    const cell = sizeHint / Math.max(viewH, viewW);
    const ox = (sizeHint - viewW * cell) / 2;
    const oy = (sizeHint - viewH * cell) / 2;
    const cx = (c) => ox + (c - view.c0) * cell + cell / 2;
    const cy = (r) => oy + (r - view.r0) * cell + cell / 2;
    const inView = (r, c) =>
      r >= view.r0 && r <= view.r1 && c >= view.c0 && c <= view.c1;

    if (cell >= 9) {
      ctx.strokeStyle = COLORS.cell;
      ctx.lineWidth = 1;
      for (let r = view.r0; r <= view.r1 + 1; r++) {
        ctx.beginPath();
        ctx.moveTo(ox, oy + (r - view.r0) * cell);
        ctx.lineTo(ox + viewW * cell, oy + (r - view.r0) * cell);
        ctx.stroke();
      }
      for (let c = view.c0; c <= view.c1 + 1; c++) {
        ctx.beginPath();
        ctx.moveTo(ox + (c - view.c0) * cell, oy);
        ctx.lineTo(ox + (c - view.c0) * cell, oy + viewH * cell);
        ctx.stroke();
      }
    }

    const drawQuad = (corners, { fill, stroke, lineWidth }) => {
      ctx.beginPath();
      corners.forEach(([r, c], i) => {
        const x = cx(c),
          y = cy(r);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      }
    };

    // Squares only in discover / showcase / full — NEVER in heatmap
    if (mode === "discover" || mode === "showcase" || mode === "full") {
      for (const sq of squares) {
        if (!sq.hot && mode !== "full") continue;
        const tilted = sq.kind === "tilted";
        const hot = sq.hot || mode === "full";
        drawQuad(sq.corners, {
          fill: hot
            ? tilted
              ? COLORS.tiltedHot
              : COLORS.uprightHot
            : null,
          stroke: tilted ? COLORS.tiltedStroke : COLORS.uprightStroke,
          lineWidth: Math.max(1.5, cell * 0.08),
        });
      }
    }

    if (probe && mode !== "heatmap") {
      const [ar, ac] = probe.a;
      const [br, bc] = probe.b;
      ctx.strokeStyle = COLORS.probe;
      ctx.lineWidth = Math.max(2, cell * 0.1);
      ctx.beginPath();
      ctx.moveTo(cx(ac), cy(ar));
      ctx.lineTo(cx(bc), cy(br));
      ctx.stroke();
      for (const [gr, gc] of probe.ghosts) {
        ctx.beginPath();
        ctx.fillStyle = probe.ok ? COLORS.tree3 : COLORS.ghost;
        ctx.arc(cx(gc), cy(gr), Math.max(2, cell * 0.25), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Trees
    const maxHeat = heat
      ? Math.max(1, ...Object.values(heat))
      : 1;
    const baseR = Math.max(
      mode === "heatmap" ? 2.2 : 1.2,
      cell * (mode === "heatmap" ? 0.32 : cell >= 8 ? 0.22 : 0.35),
    );

    for (const [r, c] of trees) {
      if (large && mode !== "heatmap" && mode !== "outlines" && !inView(r, c))
        continue;
      const h = heat?.[`${r},${c}`] ?? 0;
      let color = COLORS.tree1;
      let rad = baseR;
      if (mode === "heatmap") {
        const t = h / maxHeat;
        if (t <= 0) color = COLORS.tree;
        else if (t < 0.2) color = COLORS.tree1;
        else if (t < 0.5) color = COLORS.tree2;
        else color = COLORS.tree3;
        rad = baseR * (0.7 + 0.9 * t);
      }
      ctx.beginPath();
      ctx.fillStyle = color;
      ctx.arc(cx(c), cy(r), rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // On-canvas explanation for heatmap / zoom
    ctx.textAlign = "left";
    ctx.font = '600 13px "IBM Plex Mono", monospace';
    if (mode === "heatmap") {
      ctx.fillStyle = COLORS.label;
      ctx.fillText("Tree heatmap (no square overlays)", 10, 22);
      ctx.font = '11px "IBM Plex Mono", monospace';
      ctx.fillStyle = COLORS.muted;
      ctx.fillText("dim = few squares · bright = corner of many", 10, 40);
    } else if (large && (mode === "discover" || mode === "showcase")) {
      ctx.fillStyle = COLORS.muted;
      ctx.font = '11px "IBM Plex Mono", monospace';
      ctx.fillText(
        `zoomed · ${squares.filter((s) => s.hot).length} square(s) in view`,
        10,
        sizeHint - 12,
      );
    }
  }, [frame, sizeHint]);

  return <canvas ref={canvasRef} className="board-canvas" />;
}
