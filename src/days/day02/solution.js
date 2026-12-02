const cycle = ["r", "o", "y", "g", "b", "v"];
const n = cycle.length;
const index = Object.fromEntries(cycle.map((c, i) => [c, i]));
const orderList = [cycle[0], ...cycle.slice(1).reverse()];
const rank = Object.fromEntries(orderList.map((c, i) => [c, i]));

const getSteps = (start, end) => {
  const d = (index[end] - index[start] + n) % n;
  return d || n;
};

const getNewSequence = (sequence) =>
  [...sequence].sort((a, b) => rank[a] - rank[b]);

const totalSteps = (sequence) =>
  sequence
    .slice(1)
    .reduce((sum, end, i) => sum + getSteps(sequence[i], end), 0);

export function part1(input) {
  return totalSteps(["r", ...input.split("")]);
}

export function part2(input) {
  return totalSteps(["r", ...getNewSequence(input.split(""))]);
}
