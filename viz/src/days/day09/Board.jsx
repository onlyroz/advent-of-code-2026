import { useEffect, useRef } from "react";

const GLYPH = {
  "|": "│",
  "-": "─",
  F: "┌",
  7: "┐",
  L: "└",
  J: "┘",
};

const COLORS = {
  bg: "#12160f",
  wall: "#2a3324",
  dot: "#4a5c40",
  pipe: "#c4e89a",
  pipeHot: "#f4ffb0",
  grid: "#1a2116",
};

/** Canvas board: pipes light up as frames advance. */
export default function Board({ grid, prevGrid, sizeHint = 640 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !grid?.length) return;
    const rows = grid.length;
    const cols = grid[0].length;
    // Keep cells big enough that fill vs empty is obvious on 140×140.
    const cell = Math.max(4, Math.min(28, Math.floor(sizeHint / Math.max(rows, cols))));
    canvas.width = cols * cell;
    canvas.height = rows * cell;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const fontSize = Math.max(8, cell * 0.85);
    ctx.font = `600 ${fontSize}px "IBM Plex Mono", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = grid[r][c];
        const x = c * cell;
        const y = r * cell;
        if (ch === "#") {
          ctx.fillStyle = COLORS.wall;
          ctx.fillRect(x, y, cell, cell);
          continue;
        }
        if (ch === ".") {
          ctx.fillStyle = COLORS.dot;
          const m = Math.max(1, cell * 0.25);
          ctx.fillRect(x + (cell - m) / 2, y + (cell - m) / 2, m, m);
          continue;
        }
        const justLit = prevGrid && prevGrid[r][c] !== ch;
        ctx.fillStyle = justLit ? COLORS.pipeHot : COLORS.pipe;
        if (cell < 10) {
          ctx.fillRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
        } else {
          if (cell >= 12) {
            ctx.strokeStyle = COLORS.grid;
            ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
          }
          ctx.fillText(GLYPH[ch] ?? ch, x + cell / 2, y + cell / 2 + 0.5);
        }
      }
    }
  }, [grid, prevGrid, sizeHint]);

  return <canvas ref={canvasRef} className="board-canvas" />;
}
