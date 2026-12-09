import { useEffect, useMemo, useRef, useState } from "react";
import { part1Frames, part2Frames } from "@aoc/day07/core.js";
import Board from "./Board.jsx";
import sampleTest from "./samples/test.txt?raw";
import sampleCycle from "./samples/cycle.txt?raw";

const realModules = import.meta.glob("./samples/real.txt", {
  query: "?raw",
  import: "default",
  eager: true,
});
const bundledReal = realModules["./samples/real.txt"] ?? null;

const FRAME_MS = { 1: 550, 2: 700 };

const SOURCES = {
  cycle: {
    label: "Cycle (best demo)",
    input: () => sampleCycle,
    sizeHint: 560,
  },
  test: {
    label: "Puzzle sample (SHOVEL)",
    input: () => sampleTest,
    sizeHint: 560,
  },
  real: {
    label: "Real input (~800 clues)",
    input: null,
    sizeHint: 640,
  },
};

const looksLikeClues = (text) =>
  Boolean(text) &&
  !text.includes("<!doctype") &&
  !text.includes("<html") &&
  / is (at|between) /.test(text);

function EquationPanel({ equations = [], status }) {
  if (!equations.length && !status) return null;
  return (
    <aside className="eq-panel" aria-label="Equations">
      <p className="eq-panel-label">Working equations</p>
      <ul className="eq-list">
        {equations.map((eq, i) => (
          <li key={`${eq.text}-${i}`} className={`eq eq-${eq.state ?? "active"}`}>
            <span className="eq-mark">
              {eq.state === "done" ? "✓" : eq.state === "blocked" ? "✗" : "→"}
            </span>
            <code>{eq.text}</code>
          </li>
        ))}
      </ul>
      {status && (
        <div className="eq-status">
          <span>{status.known} known</span>
          <span className="eq-target">{status.target}</span>
        </div>
      )}
    </aside>
  );
}

export default function Day07() {
  const [source, setSource] = useState("cycle");
  const [part, setPart] = useState(2);
  const realInput = looksLikeClues(bundledReal) ? bundledReal : null;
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
      kind === "stuck" || kind === "linsolve" || kind === "answer"
        ? 1600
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
  const worldPoints = useMemo(() => {
    if (!run?.frames?.length) return null;
    const all = {};
    // Prefer final solved map when available
    if (run.points) Object.assign(all, run.points);
    for (const f of run.frames) Object.assign(all, f.points);
    return all;
  }, [run]);

  return (
    <div className="day">
      <header className="hero">
        <div className="hero-text">
          <h1>Day 7 · Treasure Map</h1>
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
              <option value={1}>1 · Forward clues</option>
              <option value={2}>2 · Watch the solve</option>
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

      {loading && <p className="hint">Solving…</p>}

      {run && !loading && current && (
        <>
          <p className="viz-caption">{current.title ?? current.caption}</p>
          <p className="viz-detail">{current.detail}</p>

          <ul className="viz-legend">
            <li>
              <span className="swatch" style={{ background: "#9ccc6e" }} /> Known
            </li>
            <li>
              <span className="swatch" style={{ background: "#f4ffb0" }} /> Just
              solved
            </li>
            <li>
              <span className="swatch" style={{ background: "#e8a0bf" }} /> SHOVEL
            </li>
            <li>
              <span className="swatch" style={{ background: "#7ec8e3" }} /> X
            </li>
          </ul>

          <div className="meta">
            <span>
              Step {frame + 1} / {run.frames.length}
            </span>
            {current.caption && <span>{current.caption}</span>}
            {current.status?.target && <span>{current.status.target}</span>}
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
          <div className="stage stage-split">
            <Board
              points={current.points}
              worldPoints={worldPoints}
              added={current.added ?? []}
              links={current.links ?? []}
              focus={current.focus}
              highlight={current.highlight}
              callout={current.callout}
              sizeHint={SOURCES[source]?.sizeHint ?? 560}
            />
            {part === 2 && (
              <EquationPanel
                equations={current.equations}
                status={current.status}
              />
            )}
          </div>
        </>
      )}

      {!run && !loading && source === "real" && (
        <p className="hint">
          Missing <code>viz/src/days/day07/samples/real.txt</code>. Run{" "}
          <code>
            cp src/days/day07/input.txt viz/src/days/day07/samples/real.txt
          </code>{" "}
          then refresh.
        </p>
      )}
    </div>
  );
}
