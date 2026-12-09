import { Suspense, useEffect, useMemo, useState } from "react";
import { DAYS, lazyDays } from "./days/registry.js";

const dayFromHash = () => {
  const match = location.hash.match(/^#?\/?day\/(\d+)/i);
  if (match && DAYS.some((d) => d.id === match[1])) return match[1];
  return DAYS[0]?.id ?? null;
};

export default function App() {
  const [dayId, setDayId] = useState(dayFromHash);

  useEffect(() => {
    const onHash = () => setDayId(dayFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    if (!dayId) return;
    const next = `#/day/${dayId}`;
    if (location.hash !== next) location.hash = next;
    const meta = DAYS.find((d) => d.id === dayId);
    document.title = meta
      ? `AoC 2026 · ${meta.label}${meta.title ? ` — ${meta.title}` : ""}`
      : "AoC 2026 Viz";
  }, [dayId]);

  const DayView = useMemo(
    () => (dayId ? lazyDays[dayId] : null),
    [dayId],
  );

  return (
    <div className="app">
      <header className="shell">
        <div className="shell-brand">
          <p className="eyebrow">Advent of Code 2026</p>
          <p className="shell-sub">Visualizations</p>
        </div>
        <nav className="day-tabs" aria-label="Days">
          {DAYS.map((day) => (
            <button
              key={day.id}
              type="button"
              className={
                day.id === dayId ? "day-tab day-tab-active" : "day-tab"
              }
              onClick={() => setDayId(day.id)}
            >
              <span className="day-tab-label">{day.label}</span>
              {day.title && (
                <span className="day-tab-title">{day.title}</span>
              )}
            </button>
          ))}
        </nav>
      </header>

      <Suspense fallback={<p className="hint">Loading day…</p>}>
        {DayView ? <DayView /> : <p className="hint">No days registered.</p>}
      </Suspense>
    </div>
  );
}
