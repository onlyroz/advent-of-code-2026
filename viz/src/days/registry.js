import { lazy } from "react";

/**
 * Register a day viz here to show it as a tab.
 * Each entry: { id, label, title, load }
 * `load` should return a default-export React component.
 */
export const DAYS = [
  {
    id: "9",
    label: "Day 9",
    title: "Peaceful Parlor",
    load: () => import("./day09/Day09.jsx"),
  },
  // Example for later:
  // {
  //   id: "10",
  //   label: "Day 10",
  //   title: "…",
  //   load: () => import("./day10/Day10.jsx"),
  // },
];

export const lazyDays = Object.fromEntries(
  DAYS.map((day) => [day.id, lazy(day.load)]),
);
