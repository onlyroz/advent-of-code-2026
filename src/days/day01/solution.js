export function part1(input) {
  return [
    ...input
      .split("\n")
      .map(Number)
      .reduce((counts, n) => {
        counts.set(n, (counts.get(n) ?? 0) + 1);
        return counts;
      }, new Map()),
  ]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([n]) => n)
    .reduce((acc, n) => acc * n, 1);
}

export function part2(input) {
  return [
    ...input
      .split("\n")
      .map(Number)
      .reduce((counts, n) => {
        counts.set(n, (counts.get(n) ?? 0) + 1);
        return counts;
      }, new Map()),
  ]
    .sort((a, b) => a[1] - b[1])
    .slice(0, 3)
    .map(([n]) => n)
    .reduce((acc, n) => acc * n, 1);
}
