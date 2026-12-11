import { lazy } from "react";

/**
 * Register a day viz here to show it as a tab.
 * Each entry: { id, label, title, load }
 * `load` should return a default-export React component.
 */
export const DAYS = [
  {
    id: "3",
    label: "Day 3",
    title: "Squares in the Grove",
    load: () => import("./day03/Day03.jsx"),
  },
  {
    id: "6",
    label: "Day 6",
    title: "Holiday Lights",
    load: () => import("./day06/Day06.jsx"),
  },
  {
    id: "7",
    label: "Day 7",
    title: "Treasure Map",
    load: () => import("./day07/Day07.jsx"),
  },
  {
    id: "8",
    label: "Day 8",
    title: "Password String",
    load: () => import("./day08/Day08.jsx"),
  },
  {
    id: "9",
    label: "Day 9",
    title: "Peaceful Parlor",
    load: () => import("./day09/Day09.jsx"),
  },
];

export const lazyDays = Object.fromEntries(
  DAYS.map((day) => [day.id, lazy(day.load)]),
);
