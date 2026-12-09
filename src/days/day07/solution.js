import { part2Solve } from "./core.js";

export function part1(input) {
  const coords = new Map();
  const locations = [];

  for (const line of input.split("\n")) {
    if (line.includes("is at")) {
      const [name, rest] = line.split(" is at ");
      const [x, y] = rest.split(",");
      coords.set(name, [Number(x), Number(y)]);
    } else if (line.includes("is between")) {
      const [name, rest] = line.split(" is between ");
      const [start, end] = rest.split(" and ");
      locations.push([name, { op: "between", start, end }]);
    } else {
      const [name, rest] = line.split(" is ");
      const [diffs, from] = rest.split(" from ");
      const [xdiff, ydiff] = diffs.split(",");
      locations.push([
        name,
        {
          op: "diff",
          xdiff: Number(xdiff),
          ydiff: Number(ydiff),
          from,
        },
      ]);
    }
  }

  while (!coords.has("SHOVEL")) {
    const unfound = locations.filter(([name]) => !coords.has(name));
    unfound.forEach(([name, location]) => {
      if (
        location.op === "between" &&
        coords.has(location.start) &&
        coords.has(location.end)
      ) {
        const [xstart, ystart] = coords.get(location.start);
        const [xend, yend] = coords.get(location.end);
        coords.set(name, [(xstart + xend) / 2, (ystart + yend) / 2]);
      } else if (location.op === "diff" && coords.has(location.from)) {
        const [xfrom, yfrom] = coords.get(location.from);
        coords.set(name, [xfrom + location.xdiff, yfrom + location.ydiff]);
      }
    });
  }

  const [x, y] = coords.get("SHOVEL");
  return `${x},${y}`;
}

export function part2(input) {
  const { answer } = part2Solve(input);
  return answer ?? "NaN,NaN";
}
