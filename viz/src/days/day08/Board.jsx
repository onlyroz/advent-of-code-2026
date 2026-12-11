import { useEffect, useRef } from "react";

const COLORS = {
  bg: "#12160f",
  seed: "#8fb86a",
  old: "#5a7048",
  source: "#f4ffb0",
  appended: "#7ec8e3",
  window: "#e8a0bf",
  windowBg: "rgba(232, 160, 191, 0.22)",
  label: "#e8f0dc",
  muted: "#8a9a78",
  hop: "#c4e89a",
  hopActive: "#f4ffb0",
  panel: "rgba(14, 18, 12, 0.85)",
};

const fmt = (n) => {
  if (n == null) return "";
  if (n >= 1e12) return n.toExponential(4);
  return n.toLocaleString();
};

/** Part 1: character ribbon with source / append / window highlights. */
export function GrowBoard({
  text = "",
  seedLen = 0,
  source = null,
  appendStart = null,
  appended = "",
  window = null,
  showWindow = false,
  sizeHint = 640,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = sizeHint;
    const cols = Math.min(48, Math.max(16, Math.ceil(Math.sqrt(Math.max(text.length, 1) * 2.2))));
    const cell = Math.max(11, Math.min(22, Math.floor((W - 24) / cols)));
    const rows = Math.max(1, Math.ceil(Math.max(text.length, 1) / cols));
    const H = Math.max(160, rows * cell + 48);
    canvas.width = W;
    canvas.height = H;

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, W, H);

    const ox = 12;
    const oy = 28;
    ctx.fillStyle = COLORS.muted;
    ctx.font = '11px "IBM Plex Mono", monospace';
    ctx.textAlign = "left";
    ctx.fillText(`length ${text.length}`, ox, 16);

    const winStart = window ? window.start - 1 : -1;
    const winEnd = window ? winStart + window.length : -1;
    const appLen = appended?.length ?? 0;

    for (let i = 0; i < text.length; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = ox + col * cell;
      const y = oy + row * cell;

      const inSource = source && i >= source.start && i < source.end;
      const inAppend =
        appendStart != null && appLen > 0 && i >= appendStart && i < appendStart + appLen;
      const inWindow = showWindow && i >= winStart && i < winEnd;

      if (inWindow) {
        ctx.fillStyle = COLORS.windowBg;
        ctx.fillRect(x, y, cell, cell);
      }

      let color = i < seedLen ? COLORS.seed : COLORS.old;
      if (inSource) color = COLORS.source;
      if (inAppend) color = COLORS.appended;
      if (inWindow && !inAppend && !inSource) color = COLORS.window;

      ctx.fillStyle = color;
      ctx.font = `600 ${Math.max(9, cell - 6)}px "IBM Plex Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text[i], x + cell / 2, y + cell / 2 + 0.5);

      if (inSource || inAppend) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
      }
    }

    const ly = H - 18;
    ctx.font = '10px "IBM Plex Mono", monospace';
    ctx.textAlign = "left";
    const bits = [
      [COLORS.seed, "seed"],
      [COLORS.source, "source"],
      [COLORS.appended, "appended"],
      [COLORS.window, "password"],
    ];
    let lx = ox;
    for (const [col, lab] of bits) {
      ctx.fillStyle = col;
      ctx.fillRect(lx, ly - 7, 8, 8);
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(lab, lx + 12, ly);
      lx += ctx.measureText(lab).width + 28;
    }
  }, [text, seedLen, source, appendStart, appended, window, showWindow, sizeHint]);

  return <canvas ref={canvasRef} className="board-canvas" />;
}

/** Part 2: seed + hop trail + password assembly. */
export function TraceBoard({
  seed = "",
  hops = [],
  seedIndex = null,
  passwordSoFar = "",
  char = null,
  targetPos = null,
  sizeHint = 640,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = sizeHint;
    const H = 420;
    canvas.width = W;
    canvas.height = H;

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = COLORS.muted;
    ctx.font = '11px "IBM Plex Mono", monospace';
    ctx.textAlign = "left";
    ctx.fillText("SEED", 16, 22);

    const cell = Math.min(36, Math.floor((W - 40) / Math.max(seed.length, 1)));
    const seedY = 48;
    for (let i = 0; i < seed.length; i++) {
      const x = 20 + i * cell;
      const active = seedIndex === i + 1;
      ctx.fillStyle = active ? COLORS.appended : COLORS.seed;
      ctx.strokeStyle = active ? COLORS.appended : COLORS.old;
      ctx.lineWidth = active ? 2 : 1;
      ctx.fillRect(x, seedY, cell - 4, cell - 4);
      ctx.strokeRect(x + 0.5, seedY + 0.5, cell - 5, cell - 5);
      ctx.fillStyle = COLORS.bg;
      ctx.font = `700 ${Math.max(12, cell - 14)}px "IBM Plex Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(seed[i], x + (cell - 4) / 2, seedY + (cell - 4) / 2);
      if (active) {
        ctx.fillStyle = COLORS.label;
        ctx.font = '10px "IBM Plex Mono", monospace';
        ctx.fillText(String(i + 1), x + (cell - 4) / 2, seedY + cell + 6);
      }
    }

    ctx.fillStyle = COLORS.muted;
    ctx.font = '11px "IBM Plex Mono", monospace';
    ctx.textAlign = "left";
    ctx.fillText("REVERSE HOPS", 16, seedY + cell + 36);

    const hopTop = seedY + cell + 48;
    const hopH = Math.min(22, Math.floor(180 / Math.max(hops.length || 1, 1)));
    const show = hops.slice(-12);
    const startIdx = Math.max(0, hops.length - show.length);
    show.forEach((h, i) => {
      const y = hopTop + i * (hopH + 4);
      const active = i === show.length - 1;
      ctx.fillStyle = COLORS.panel;
      ctx.strokeStyle = active ? COLORS.hopActive : COLORS.old;
      ctx.lineWidth = active ? 1.5 : 1;
      const boxW = W - 32;
      ctx.fillRect(16, y, boxW, hopH);
      ctx.strokeRect(16.5, y + 0.5, boxW - 1, hopH - 1);
      ctx.fillStyle = active ? COLORS.hopActive : COLORS.hop;
      ctx.font = `600 ${Math.max(10, hopH - 8)}px "IBM Plex Mono", monospace`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(
        `#${startIdx + i + 1}  pos ${fmt(h.position)}  step ${h.step}  →  ${fmt(h.next)}`,
        24,
        y + hopH / 2,
      );
    });
    if (!hops.length) {
      ctx.fillStyle = COLORS.muted;
      ctx.font = '12px "IBM Plex Mono", monospace';
      ctx.fillText("No hops yet — press Play.", 24, hopTop + 12);
    } else if (hops.length > show.length) {
      ctx.fillStyle = COLORS.muted;
      ctx.font = '10px "IBM Plex Mono", monospace';
      ctx.fillText(`… ${hops.length - show.length} earlier hops`, 24, hopTop - 6);
    }

    const py = H - 56;
    ctx.fillStyle = COLORS.muted;
    ctx.font = '11px "IBM Plex Mono", monospace';
    ctx.textAlign = "left";
    ctx.fillText("PASSWORD", 16, py - 8);

    const pcell = 28;
    const chars = passwordSoFar.split("");
    for (let i = 0; i < chars.length; i++) {
      const x = 20 + i * pcell;
      const latest = i === chars.length - 1 && char;
      ctx.fillStyle = latest ? COLORS.window : COLORS.old;
      ctx.fillRect(x, py, pcell - 4, pcell - 4);
      ctx.fillStyle = COLORS.label;
      ctx.font = `700 14px "IBM Plex Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(chars[i], x + (pcell - 4) / 2, py + (pcell - 4) / 2);
    }

    if (targetPos != null) {
      ctx.fillStyle = COLORS.muted;
      ctx.font = '10px "IBM Plex Mono", monospace';
      ctx.textAlign = "right";
      ctx.fillText(`target ${fmt(targetPos)}`, W - 16, 22);
    }
  }, [seed, hops, seedIndex, passwordSoFar, char, targetPos, sizeHint]);

  return <canvas ref={canvasRef} className="board-canvas" />;
}

export default function Board(props) {
  if (props.mode === "trace") return <TraceBoard {...props} />;
  return <GrowBoard {...props} />;
}
