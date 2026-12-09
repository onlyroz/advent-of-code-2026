import { useEffect, useRef } from "react";

const COLORS = {
  bg: "#12160f",
  grid: "#1c2418",
  dust: "rgba(106, 143, 69, 0.35)",
  point: "#9ccc6e",
  hot: "#f4ffb0",
  link: "rgba(244, 255, 176, 0.85)",
  shovel: "#e8a0bf",
  x: "#7ec8e3",
  label: "#e8f0dc",
  muted: "#8a9a78",
  panel: "rgba(14, 18, 12, 0.82)",
  viewport: "rgba(196, 232, 154, 0.9)",
};

const PAD = 36;

const extentOf = (pts) => {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of Object.values(pts)) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  if (!Number.isFinite(minX)) return null;
  return { minX, maxX, minY, maxY };
};

const padBounds = (b, frac = 0.18, minPad = 8) => {
  if (!b) return null;
  const sx = Math.max(minPad, (b.maxX - b.minX) * frac);
  const sy = Math.max(minPad, (b.maxY - b.minY) * frac);
  return {
    minX: b.minX - sx,
    maxX: b.maxX + sx,
    minY: b.minY - sy,
    maxY: b.maxY + sy,
  };
};

const projector = (bounds, x0, y0, w, h) => {
  const spanX = Math.max(1e-6, bounds.maxX - bounds.minX);
  const spanY = Math.max(1e-6, bounds.maxY - bounds.minY);
  const scale = Math.min(w / spanX, h / spanY);
  const ox = x0 + (w - spanX * scale) / 2;
  const oy = y0 + (h - spanY * scale) / 2;
  // y grows up on the map
  return (xy) => [
    ox + (xy[0] - bounds.minX) * scale,
    oy + spanY * scale - (xy[1] - bounds.minY) * scale,
  ];
};

/** Scatter map with optional focus-zoom + minimap. */
export default function Board({
  points = {},
  worldPoints = null,
  added = [],
  links = [],
  focus = null,
  highlight = null,
  callout = null,
  sizeHint = 720,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = sizeHint;
    const H = Math.round(sizeHint * 0.7);
    canvas.width = W;
    canvas.height = H;

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, W, H);

    const allPts = worldPoints ?? points;
    const entries = Object.entries(points);
    if (!entries.length && !Object.keys(allPts).length) {
      ctx.fillStyle = COLORS.muted;
      ctx.font = '13px "IBM Plex Mono", monospace';
      ctx.fillText("No points yet", 24, 36);
      return;
    }

    const world = padBounds(extentOf(allPts), 0.05, 1);
    const focusPts = {};
    if (focus?.length) {
      for (const name of focus) {
        if (points[name]) focusPts[name] = points[name];
        else if (allPts[name]) focusPts[name] = allPts[name];
      }
    }
    const focusCount = Object.keys(focusPts).length;
    const zoomed = focusCount >= 1;
    let camera = world;
    if (zoomed) {
      const local = extentOf(focusPts);
      // Single point (or very tight cluster): open a window relative to the world.
      const worldSpan = Math.max(
        world.maxX - world.minX,
        world.maxY - world.minY,
      );
      const localSpan = Math.max(
        local.maxX - local.minX,
        local.maxY - local.minY,
        worldSpan * 0.04,
      );
      const pad = Math.max(localSpan * 0.55, worldSpan * 0.03);
      camera = {
        minX: (local.minX + local.maxX) / 2 - pad,
        maxX: (local.minX + local.maxX) / 2 + pad,
        minY: (local.minY + local.maxY) / 2 - pad,
        maxY: (local.minY + local.maxY) / 2 + pad,
      };
    }

    const mainX = PAD;
    const mainY = PAD;
    const mainW = W - PAD * 2;
    const mainH = H - PAD * 2 - (callout ? 8 : 0);
    const toScreen = projector(camera, mainX, mainY, mainW, mainH);

    // Grid
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 6; i++) {
      const gx = mainX + (mainW * i) / 6;
      const gy = mainY + (mainH * i) / 6;
      ctx.beginPath();
      ctx.moveTo(gx, mainY);
      ctx.lineTo(gx, mainY + mainH);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mainX, gy);
      ctx.lineTo(mainX + mainW, gy);
      ctx.stroke();
    }

    const addedSet = new Set(added);
    const dense = Object.keys(allPts).length > 60;

    // Context dust: all world points in the camera view
    for (const [name, xy] of Object.entries(allPts)) {
      if (focus?.includes(name)) continue;
      if (name === "X" || name === "SHOVEL") continue;
      const [sx, sy] = toScreen(xy);
      if (sx < mainX - 4 || sy < mainY - 4 || sx > mainX + mainW + 4 || sy > mainY + mainH + 4)
        continue;
      ctx.fillStyle = COLORS.dust;
      ctx.beginPath();
      ctx.arc(sx, sy, dense ? 1.6 : 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Links
    for (const link of links) {
      ctx.strokeStyle = COLORS.link;
      ctx.lineWidth = zoomed ? 2.5 : dense ? 1.2 : 2;
      ctx.setLineDash(link.kind === "between" ? [8, 6] : []);
      ctx.beginPath();
      if (link.kind === "between" && allPts[link.a] && allPts[link.b]) {
        const [x1, y1] = toScreen(allPts[link.a]);
        const [x2, y2] = toScreen(allPts[link.b]);
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        // Midpoint tick
        if (allPts[link.name]) {
          const [mx, my] = toScreen(allPts[link.name]);
          ctx.setLineDash([]);
          ctx.fillStyle = COLORS.hot;
          ctx.beginPath();
          ctx.arc(mx, my, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (
        link.kind === "diff" &&
        allPts[link.from] &&
        allPts[link.name]
      ) {
        const [x1, y1] = toScreen(allPts[link.from]);
        const [x2, y2] = toScreen(allPts[link.name]);
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    const drawSpecial = (name, xy, color) => {
      const [sx, sy] = toScreen(xy);
      if (zoomed) {
        // Short crosshair ticks only when zoomed (full-span lines obscure the map).
        const tick = 22;
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx - tick, sy);
        ctx.lineTo(sx + tick, sy);
        ctx.moveTo(sx, sy - tick);
        ctx.lineTo(sx, sy + tick);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(sx, sy, zoomed ? 9 : dense ? 6 : 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, zoomed ? 14 : dense ? 10 : 12, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = COLORS.label;
      ctx.font = `700 ${zoomed ? 15 : 13}px "IBM Plex Mono", monospace`;
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(name, sx + 16, sy - 10);
    };

    // Hot / focus endpoints first
    for (const name of focus ?? []) {
      if (name === "X" || name === "SHOVEL") continue;
      const xy = allPts[name];
      if (!xy) continue;
      const [sx, sy] = toScreen(xy);
      ctx.fillStyle = addedSet.has(name) ? COLORS.hot : COLORS.point;
      ctx.beginPath();
      ctx.arc(sx, sy, zoomed ? 7 : 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.label;
      ctx.font = `600 ${zoomed ? 13 : 11}px "IBM Plex Mono", monospace`;
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(name, sx + 10, sy - 6);
    }

    // Non-special hot points (part 1 waves)
    if (!zoomed) {
      for (const name of added) {
        if (name === "X" || name === "SHOVEL" || focus?.includes(name)) continue;
        const xy = points[name] ?? allPts[name];
        if (!xy) continue;
        const [sx, sy] = toScreen(xy);
        ctx.fillStyle = COLORS.hot;
        ctx.beginPath();
        ctx.arc(sx, sy, dense ? 2.8 : 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const inCamera = (xy) => {
      const [sx, sy] = toScreen(xy);
      return (
        sx >= mainX - 20 &&
        sy >= mainY - 20 &&
        sx <= mainX + mainW + 20 &&
        sy <= mainY + mainH + 20
      );
    };

    if (allPts.SHOVEL && inCamera(allPts.SHOVEL))
      drawSpecial("SHOVEL", allPts.SHOVEL, COLORS.shovel);
    if (allPts.X && inCamera(allPts.X)) drawSpecial("X", allPts.X, COLORS.x);
    else if (highlight && allPts[highlight] && inCamera(allPts[highlight]))
      drawSpecial(highlight, allPts[highlight], COLORS.x);

    // Callout card
    if (callout) {
      const text = `${callout.name}  (${callout.coords})`;
      const sub = callout.clue ?? "";
      ctx.font = '700 14px "IBM Plex Mono", monospace';
      const tw = Math.max(
        ctx.measureText(text).width,
        sub ? ctx.measureText(sub).width * 0.92 : 0,
      );
      const cardW = tw + 28;
      const cardH = sub ? 54 : 34;
      const cx = mainX + 8;
      const cy = mainY + mainH - cardH - 8;
      ctx.fillStyle = COLORS.panel;
      ctx.strokeStyle = callout.name === "X" ? COLORS.x : COLORS.shovel;
      ctx.lineWidth = 1.5;
      ctx.fillRect(cx, cy, cardW, cardH);
      ctx.strokeRect(cx, cy, cardW, cardH);
      ctx.fillStyle = COLORS.label;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(text, cx + 12, cy + 10);
      if (sub) {
        ctx.fillStyle = COLORS.muted;
        ctx.font = '12px "IBM Plex Mono", monospace';
        ctx.fillText(sub, cx + 12, cy + 30);
      }
    }

    // Minimap when zoomed
    if (zoomed && world) {
      const mw = 132;
      const mh = 96;
      const mx = W - mw - 14;
      const my = 14;
      ctx.fillStyle = COLORS.panel;
      ctx.strokeStyle = COLORS.grid;
      ctx.lineWidth = 1;
      ctx.fillRect(mx - 4, my - 4, mw + 8, mh + 8);
      ctx.strokeRect(mx - 4, my - 4, mw + 8, mh + 8);
      const mini = projector(world, mx, my, mw, mh);
      for (const xy of Object.values(allPts)) {
        const [sx, sy] = mini(xy);
        ctx.fillStyle = COLORS.dust;
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }
      if (allPts.SHOVEL) {
        const [sx, sy] = mini(allPts.SHOVEL);
        ctx.fillStyle = COLORS.shovel;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (allPts.X) {
        const [sx, sy] = mini(allPts.X);
        ctx.fillStyle = COLORS.x;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Viewport rect
      const corners = [
        [camera.minX, camera.minY],
        [camera.maxX, camera.minY],
        [camera.maxX, camera.maxY],
        [camera.minX, camera.maxY],
      ].map(mini);
      ctx.strokeStyle = COLORS.viewport;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(corners[0][0], corners[0][1]);
      for (let i = 1; i < 4; i++) ctx.lineTo(corners[i][0], corners[i][1]);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = COLORS.muted;
      ctx.font = '10px "IBM Plex Mono", monospace';
      ctx.textAlign = "left";
      ctx.fillText("overview", mx, my + mh + 12);
    }
  }, [
    points,
    worldPoints,
    added,
    links,
    focus,
    highlight,
    callout,
    sizeHint,
  ]);

  return <canvas ref={canvasRef} className="board-canvas" />;
}
