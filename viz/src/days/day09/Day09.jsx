import { useEffect, useRef, useState } from "react";
import { solveWithFrames } from "@aoc/day09/core.js";
import Board from "./Board.jsx";
import sampleSmall from "./samples/small.txt?raw";
import sampleLarge from "./samples/large.txt?raw";
import sampleMedium from "./samples/medium.txt?raw";
import sampleMid from "./samples/mid.txt?raw";

// Prefer a local copy (gitignored). Falls back to empty if missing.
const realModules = import.meta.glob("./samples/real.txt", {
  query: "?raw",
  import: "default",
  eager: true,
});
const bundledReal = realModules["./samples/real.txt"] ?? null;

const FRAME_MS = 120;

const SOURCES = {
  small: { label: "Sample (6×6)", input: () => sampleSmall, sizeHint: 480 },
  large: { label: "Sample (10×10)", input: () => sampleLarge, sizeHint: 480 },
  medium: { label: "Medium (30×30)", input: () => sampleMedium, sizeHint: 560 },
  mid: { label: "Mid (50×50)", input: () => sampleMid, sizeHint: 720 },
  real: { label: "Real input (140×140)", input: null, sizeHint: 900 },
};

const looksLikeBoard = (text) => {
  if (!text || text.includes("<!doctype") || text.includes("<html")) return false;
  const lines = text.trim().split("\n").filter(Boolean);
  return lines.length >= 3 && lines[0].length >= 3;
};

export default function Day09() {
  const [source, setSource] = useState("mid");
  const realInput = looksLikeBoard(bundledReal) ? bundledReal : null;
  const [run, setRun] = useState(null);
  const [loading, setLoading] = useState(false);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const playingRef = useRef(false);

  const input =
    source === "real" ? realInput : SOURCES[source].input();

  useEffect(() => {
    if (!input) {
      setRun(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setPlaying(false);
    playingRef.current = false;
    const t = setTimeout(() => {
      // Part 2 rule (no early loops) — the full propagation story.
      const next = solveWithFrames(input, true);
      if (!cancelled) {
        setRun(next);
        setFrame(0);
        setLoading(false);
      }
    }, 30);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [input]);

  useEffect(() => {
    playingRef.current = playing;
    if (!playing || !run) return;
    const id = setInterval(() => {
      setFrame((f) => {
        if (f >= run.frames.length - 1) {
          playingRef.current = false;
          setPlaying(false);
          return f;
        }
        return f + 1;
      });
    }, FRAME_MS);
    return () => clearInterval(id);
  }, [playing, run]);

  const grid = run?.frames[frame];
  const prev = frame > 0 ? run?.frames[frame - 1] : null;
  const deduced = grid
    ? grid.flat().filter((c) => c !== "#" && c !== ".").length
    : 0;
  const total = grid
    ? grid.flat().filter((c) => c !== "#").length
    : 0;

  return (
    <div className="day">
      <header className="hero">
        <div className="hero-text">
          <h1>Day 9 · Peaceful Parlor</h1>
        </div>
        <div className="controls">
          <label>
            Input
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
            >
              {Object.entries(SOURCES).map(([key, meta]) => (
                <option
                  key={key}
                  value={key}
                  disabled={key === "real" && !realInput}
                >
                  {key === "real" && !realInput
                    ? "Real input (missing)"
                    : meta.label}
                </option>
              ))}
            </select>
          </label>
          <div className="buttons">
            <button
              type="button"
              disabled={!run || loading}
              onClick={() => {
                if (playing) {
                  setPlaying(false);
                  return;
                }
                if (run && frame >= run.frames.length - 1) setFrame(0);
                setPlaying(true);
              }}
            >
              {playing ? "Pause" : "Play"}
            </button>
            <button type="button" onClick={() => setFrame(0)}>
              Reset
            </button>
          </div>
        </div>
      </header>

      {loading && <p className="hint">Computing frames…</p>}

      {run && !loading && (
        <>
          <div className="meta">
            <span>
              {run.rows}×{run.cols}
            </span>
            <span>
              Frame {frame + 1} / {run.frames.length}
            </span>
            <span>
              Traces {deduced} / {total}
            </span>
            <span>Score {run.score}</span>
          </div>
          <input
            className="scrub"
            type="range"
            min={0}
            max={Math.max(0, run.frames.length - 1)}
            value={frame}
            onChange={(e) => {
              setPlaying(false);
              setFrame(Number(e.target.value));
            }}
          />
          <div className="stage">
            <Board
              grid={grid}
              prevGrid={prev}
              sizeHint={SOURCES[source]?.sizeHint ?? 480}
            />
          </div>
        </>
      )}

      {!run && !loading && source === "real" && (
        <p className="hint">
          Missing <code>viz/src/days/day09/samples/real.txt</code>. Run{" "}
          <code>
            cp src/days/day09/input.txt viz/src/days/day09/samples/real.txt
          </code>{" "}
          then refresh.
        </p>
      )}
    </div>
  );
}
