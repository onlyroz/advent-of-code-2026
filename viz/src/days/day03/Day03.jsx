import { useEffect, useRef, useState } from "react";
import { solveWithFrames } from "@aoc/day03/core.js";
import Board from "./Board.jsx";
import sampleSmall from "./samples/small.txt?raw";
import sampleTest from "./samples/test.txt?raw";

const realModules = import.meta.glob("./samples/real.txt", {
  query: "?raw",
  import: "default",
  eager: true,
});
const bundledReal = realModules["./samples/real.txt"] ?? null;

const FRAME_MS = 140;

const SOURCES = {
  small: { label: "Sample (5×5)", input: () => sampleSmall, sizeHint: 480 },
  test: { label: "Puzzle sample", input: () => sampleTest, sizeHint: 480 },
  real: { label: "Real input (141×141)", input: null, sizeHint: 720 },
};

const looksLikeBoard = (text) => {
  if (!text || text.includes("<!doctype") || text.includes("<html")) return false;
  const lines = text.trim().split("\n").filter(Boolean);
  return lines.length >= 3 && lines[0].length >= 3;
};

export default function Day03() {
  const [source, setSource] = useState("small");
  const realInput = looksLikeBoard(bundledReal) ? bundledReal : null;
  const [run, setRun] = useState(null);
  const [loading, setLoading] = useState(false);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const playingRef = useRef(false);

  const input = source === "real" ? realInput : SOURCES[source].input();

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
      // Rebuild every time input changes so finale/heatmap updates aren't stale.
      const next = solveWithFrames(input);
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

  const current = run?.frames[frame];

  return (
    <div className="day">
      <header className="hero">
        <div className="hero-text">
          <h1>Day 3 · Squares in the Grove</h1>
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

      {run && !loading && current && (
        <>
          <div className="meta">
            <span>
              {run.rows}×{run.cols}
            </span>
            <span>
              Frame {frame + 1} / {run.frames.length}
            </span>
            <span>
              Part1 {current.counts.upright} · Part2 {current.counts.total}
            </span>
          </div>
          <p className="viz-caption">{current.caption}</p>
          {current.detail && <p className="viz-detail">{current.detail}</p>}
          <ul className="viz-legend">
            {(current.mode === "heatmap" || current.phase === "finale") &&
            run.rows * run.cols > 400 ? (
              <li>
                <span className="swatch swatch-tree" /> tree brightness = how
                many squares use it as a corner
              </li>
            ) : (
              <>
                <li>
                  <span className="swatch swatch-tree" /> tree
                </li>
                <li>
                  <span className="swatch swatch-upright" /> upright (part 1)
                </li>
                <li>
                  <span className="swatch swatch-tilted" /> tilted (part 2)
                </li>
                <li>
                  <span className="swatch swatch-probe" /> probe / ghosts
                </li>
              </>
            )}
          </ul>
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
              frame={current}
              sizeHint={SOURCES[source]?.sizeHint ?? 480}
            />
          </div>
        </>
      )}

      {!run && !loading && source === "real" && (
        <p className="hint">
          Missing <code>viz/src/days/day03/samples/real.txt</code>. Run{" "}
          <code>
            cp src/days/day03/input.txt viz/src/days/day03/samples/real.txt
          </code>{" "}
          then refresh.
        </p>
      )}
    </div>
  );
}
