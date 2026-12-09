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

/** Clues → dense Ax=b for one axis (underdetermined OK if X is unique). */
const buildAxis = (input, axis) => {
  const names = new Map();
  const ensure = (n) => (names.has(n) ? names.get(n) : names.set(n, names.size).get(n));
  const rows = [];

  for (const line of input.trim().split("\n")) {
    const coeffs = new Map();
    let b = 0;
    const add = (name, c) => {
      const i = ensure(name);
      coeffs.set(i, (coeffs.get(i) ?? 0) + c);
    };

    if (line.includes(" is at ")) {
      const [name, rest] = line.split(" is at ");
      add(name, 1);
      b = rest.split(",").map(Number)[axis];
    } else if (line.includes(" is between ")) {
      const [name, rest] = line.split(" is between ");
      const [a, bname] = rest.split(" and ");
      add(name, 2);
      add(a, -1);
      add(bname, -1);
    } else {
      const [name, rest] = line.split(" is ");
      const [diff, from] = rest.split(" from ");
      add(name, 1);
      add(from, -1);
      b = diff.split(",").map(Number)[axis];
    }
    rows.push({ coeffs, b });
  }

  const n = names.size;
  const M = rows.map(({ coeffs, b }) => {
    const row = new Float64Array(n + 1);
    for (const [i, c] of coeffs) row[i] = c;
    row[n] = b;
    return row;
  });
  return { M, names, n };
};

/** Gaussian elimination → particular solution (free vars = 0). */
const solveTarget = (M, n, target) => {
  const a = M.map((r) => Float64Array.from(r));
  const m = a.length;
  let row = 0;
  const pivotOf = Array(n).fill(-1);

  for (let col = 0; col < n && row < m; col++) {
    let piv = row;
    for (let i = row + 1; i < m; i++) {
      if (Math.abs(a[i][col]) > Math.abs(a[piv][col])) piv = i;
    }
    if (Math.abs(a[piv][col]) < 1e-9) continue;
    [a[row], a[piv]] = [a[piv], a[row]];
    const div = a[row][col];
    for (let j = col; j <= n; j++) a[row][j] /= div;
    for (let i = 0; i < m; i++) {
      if (i === row || a[i][col] === 0) continue;
      const f = a[i][col];
      for (let j = col; j <= n; j++) a[i][j] -= f * a[row][j];
    }
    pivotOf[col] = row++;
  }

  const x = Array(n).fill(0);
  for (let col = 0; col < n; col++) {
    if (pivotOf[col] >= 0) x[col] = a[pivotOf[col]][n];
  }
  return Math.round(x[target]);
};

export function part2(input) {
  const axis = (ax) => {
    const { M, names, n } = buildAxis(input, ax);
    return names.has("X") ? solveTarget(M, n, names.get("X")) : NaN;
  };
  return `${axis(0)},${axis(1)}`;
}
