const process = (operation, input) => {
  if (operation === "oct") {
    return Number(input).toString(8);
  }
  if (operation === "bksp") {
    if (input.length <= 1) return "0";
    return input.slice(0, -1);
  }
  if (operation.includes("->")) {
    const [start, end] = operation.split("->");
    return input.replaceAll(start, end);
  }
  if (operation.startsWith("/")) {
    return Math.floor(Number(input) / Number(operation.slice(1))).toString();
  }
  if (operation.startsWith("*")) {
    return (Number(input) * Number(operation.slice(1))).toString();
  }
  if (input === "0") return operation;
  return input + operation;
};

const parseButtons = (input) =>
  input.replaceAll("[", "").replaceAll("]", "").split(" ").filter(Boolean);

/**
 * BFS from "0". Each display is expanded once.
 * - maxPresses: stop after this many presses (part 1: 3; part 2: unlimited)
 * - maxDigits: skip presses that would exceed this length (part 2: 4)
 */
const reachable = (
  buttons,
  { maxPresses = Infinity, maxDigits = Infinity } = {},
) => {
  const results = new Set(["0"]);
  let frontier = ["0"];

  for (let depth = 0; depth < maxPresses && frontier.length > 0; depth++) {
    const nextFrontier = [];
    for (const value of frontier) {
      for (const button of buttons) {
        const result = process(button, value);
        if (result.length > maxDigits) continue; // button does nothing
        if (results.has(result)) continue; // already explored
        results.add(result);
        nextFrontier.push(result);
      }
    }
    frontier = nextFrontier;
  }

  return [...results].reduce((sum, n) => sum + Number(n), 0);
};

export function part1(input) {
  return reachable(parseButtons(input), { maxPresses: 3 });
}

export function part2(input) {
  return reachable(parseButtons(input), { maxDigits: 4 });
}
