import { useEffect, useRef, useState } from "react";
import { solveWithFrames } from "@aoc/day06/core.js";
import Board from "./Board.jsx";
import sampleTest from "./samples/test.txt?raw";

const realModules = import.meta.glob("./samples/real.txt", {
  query: "?raw",
  import: "default",
  eager: true,
});
const bundledReal = realModules["./samples/real.txt"] ?? null;

const FRAME_MS = 120;

const SOURCES = {
  test: { label: "Sample (3×3)", input: () => sampleTest, sizeHint: 520 },
  real: { label: "Real input (41×41)", input: null, sizeHint: 720 },
};

const looksLikeInput = (text) =>
  Boolean(text) &&
  !text.includes("<!doctype") &&
  !text.includes("<html") &&
  text.trim().split("\n").length >= 3;

export default function Day06() {
  const [source, setSource] = useState("test");
  const realInput = looksLikeInput(bundledReal) ? bundledReal : null;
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
          <h1>Day 6 · Holiday Lights</h1>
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
              {run.n}×{run.n}
            </span>
            <span>
              Frame {frame + 1} / {run.frames.length}
            </span>
            <span>{current.caption}</span>
            <span>
              Center {run.center} · Answer {run.answer}
            </span>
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
              frame={current}
              sizeHint={SOURCES[source]?.sizeHint ?? 520}
            />
          </div>
        </>
      )}

      {!run && !loading && source === "real" && (
        <p className="hint">
          Missing <code>viz/src/days/day06/samples/real.txt</code>. Run{" "}
          <code>
            cp src/days/day06/input.txt viz/src/days/day06/samples/real.txt
          </code>{" "}
          then refresh.
        </p>
      )}
    </div>
  );
}
