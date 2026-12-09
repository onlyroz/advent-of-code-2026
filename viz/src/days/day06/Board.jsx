import { useEffect, useRef } from "react";

const COLORS = {
  bg: "#12160f",
  edge: "#2e3a28",
  edgeHot: "#5a7048",
  node: "#4a5c40",
  lit: "#c4e89a",
  corner: "#f0c674",
  center: "#7ec8e3",
  answer: "#f4ffb0",
  target: "#e8a0bf",
  label: "#e8f0dc",
};

/** Canvas: lights as nodes, wires as edges, story highlights. */
export default function Board({ frame, sizeHint = 640 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !frame) return;

    const size = sizeHint;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, size, size);

    // Orient hit/miss frame edge
    if (frame.orientMatch === true) {
      ctx.strokeStyle = COLORS.lit;
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, size - 4, size - 4);
    } else if (frame.orientMatch === false) {
      ctx.strokeStyle = "#8a4040";
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, size - 4, size - 4);
    }

    const { positions, edges, corners, center, answerId, lit, showLabels, n } =
      frame;
    const litSet = lit ? new Set(lit) : null;
    const cornerSet = new Set(corners);
    const ids = Object.keys(positions).map(Number);

    const px = (id) => {
      const [x, y] = positions[id];
      return [x * size, y * size];
    };

    // Edges — skip on large grids except when few nodes lit / always thin
    const drawEdges = n <= 8 || ids.length <= 100;
    if (drawEdges) {
      ctx.lineWidth = n <= 5 ? 2 : 1;
      for (const [a, b] of edges) {
        const hot = litSet && litSet.has(a) && litSet.has(b);
        ctx.strokeStyle = hot ? COLORS.edgeHot : COLORS.edge;
        ctx.beginPath();
        const [ax, ay] = px(a);
        const [bx, by] = px(b);
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
    } else {
      // Sparse sample of edges for large graphs
      ctx.lineWidth = 0.6;
      ctx.strokeStyle = COLORS.edge;
      const step = Math.max(1, (edges.length / 800) | 0);
      for (let i = 0; i < edges.length; i += step) {
        const [a, b] = edges[i];
        const [ax, ay] = px(a);
        const [bx, by] = px(b);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
    }

    const rBase = n <= 5 ? 14 : n <= 12 ? 5 : 2.2;

    for (const id of ids) {
      const [x, y] = px(id);
      let r = rBase;
      let color = COLORS.node;
      if (litSet?.has(id)) color = COLORS.lit;
      if (cornerSet.has(id) && (litSet?.has(id) || frame.phase === "corners")) {
        color = COLORS.corner;
        r = Math.max(r, rBase * 1.25);
      }
      if (id === center && (frame.phase === "center" || frame.phase === "grid" || frame.phase === "unfold")) {
        color = COLORS.center;
        r = Math.max(r, rBase * 1.35);
      }
      if (id === 1 || id === 2 || id === 3) {
        if (["orient", "answer"].includes(frame.phase)) {
          color = COLORS.target;
          r = Math.max(r, rBase * 1.2);
        }
      }
      if (id === answerId && (frame.phase === "orient" || frame.phase === "answer")) {
        color = COLORS.answer;
        r = Math.max(r, rBase * 1.6);
      }

      ctx.beginPath();
      ctx.fillStyle = color;
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (showLabels) {
      ctx.fillStyle = COLORS.label;
      ctx.font = `${n <= 5 ? 12 : 10}px "IBM Plex Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      const labelIds = new Set([
        ...(litSet ? [...litSet] : []),
        ...corners,
        center,
        answerId,
        1,
        2,
        3,
      ]);
      for (const id of labelIds) {
        if (!positions[id]) continue;
        const [x, y] = px(id);
        ctx.fillText(String(id), x, y - rBase - 2);
      }
    }
  }, [frame, sizeHint]);

  return <canvas ref={canvasRef} className="board-canvas" />;
}
