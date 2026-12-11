import { useEffect, useRef, useState } from "react";
import { part1Frames, part2Frames } from "@aoc/day08/core.js";
import Board from "./Board.jsx";
import sampleTest from "./samples/test.txt?raw";

const realModules = import.meta.glob("./samples/real.txt", {
  query: "?raw",
  import: "default",
  eager: true,
});
const bundledReal = realModules["./samples/real.txt"] ?? null;

const FRAME_MS = { 1: 480, 2: 650 };

const SOURCES = {
  test: { label: "Puzzle sample", input: () => sampleTest, sizeHint: 620 },
  real: { label: "Real input", input: null, sizeHint: 680 },
};

const looksLike = (text) =>
  Boolean(text) &&
  !text.includes("<!doctype") &&
  text.includes("Seed:") &&
  text.includes("Password");

export default function Day08() {
  const [source, setSource] = useState("test");
  const [part, setPart] = useState(1);
  const realInput = looksLike(bundledReal) ? bundledReal : null;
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
      const next = part === 1 ? part1Frames(input) : part2Frames(input);
      if (!cancelled) {
        setRun(next);
        setFrame(0);
        setLoading(false);
      }
    }, 20);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [input, part]);

  useEffect(() => {
    playingRef.current = playing;
    if (!playing || !run) return;
    const kind = run.frames[frame]?.kind;
    const ms =
      kind === "answer" || kind === "intro"
        ? 1200
        : kind === "char"
          ? 900
          : FRAME_MS[part] ?? 500;
    const id = setTimeout(() => {
      setFrame((f) => {
        if (f >= run.frames.length - 1) {
          playingRef.current = false;
          setPlaying(false);
          return f;
        }
        return f + 1;
      });
    }, ms);
    return () => clearTimeout(id);
  }, [playing, run, part, frame]);

  const current = run?.frames[frame];

  return (
    <div className="day">
      <header className="hero">
        <div className="hero-text">
          <h1>Day 8 · Password String</h1>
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
          <label>
            Part
            <select
              value={part}
              onChange={(e) => setPart(Number(e.target.value))}
            >
              <option value={1}>1 · Grow the string</option>
              <option value={2}>2 · Reverse-trace</option>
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
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setFrame(0);
              }}
            >
              Reset
            </button>
          </div>
        </div>
      </header>

      {loading && <p className="hint">Building frames…</p>}

      {run && !loading && current && (
        <>
          <p className="viz-caption">{current.title}</p>
          <p className="viz-detail">{current.detail}</p>

          <ul className="viz-legend">
            {part === 1 ? (
              <>
                <li>
                  <span className="swatch" style={{ background: "#8fb86a" }} />{" "}
                  Seed
                </li>
                <li>
                  <span className="swatch" style={{ background: "#f4ffb0" }} />{" "}
                  Source slice
                </li>
                <li>
                  <span className="swatch" style={{ background: "#7ec8e3" }} />{" "}
                  Just appended
                </li>
                <li>
                  <span className="swatch" style={{ background: "#e8a0bf" }} />{" "}
                  Password window
                </li>
              </>
            ) : (
              <>
                <li>
                  <span className="swatch" style={{ background: "#8fb86a" }} />{" "}
                  Seed
                </li>
                <li>
                  <span className="swatch" style={{ background: "#7ec8e3" }} />{" "}
                  Source letter
                </li>
                <li>
                  <span className="swatch" style={{ background: "#e8a0bf" }} />{" "}
                  Password so far
                </li>
              </>
            )}
          </ul>

          <div className="meta">
            <span>
              Step {frame + 1} / {run.frames.length}
            </span>
            {current.caption && <span>{current.caption}</span>}
            {run.answer && <span>Answer {run.answer}</span>}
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
            {part === 1 ? (
              <Board
                mode="grow"
                text={current.text}
                seedLen={run.seed?.length ?? 0}
                source={current.source}
                appendStart={current.appendStart}
                appended={current.appended}
                window={current.window}
                showWindow={current.showWindow}
                sizeHint={SOURCES[source]?.sizeHint ?? 620}
              />
            ) : (
              <Board
                mode="trace"
                seed={current.seed}
                hops={current.hops}
                seedIndex={current.seedIndex}
                passwordSoFar={current.passwordSoFar}
                char={current.char}
                targetPos={current.targetPos}
                sizeHint={SOURCES[source]?.sizeHint ?? 620}
              />
            )}
          </div>
        </>
      )}

      {!run && !loading && source === "real" && (
        <p className="hint">
          Missing <code>viz/src/days/day08/samples/real.txt</code>. Run{" "}
          <code>
            cp src/days/day08/input.txt viz/src/days/day08/samples/real.txt
          </code>{" "}
          then refresh.
        </p>
      )}
    </div>
  );
}
