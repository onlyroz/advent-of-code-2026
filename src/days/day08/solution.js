const parse = (input) =>
  input.split("\n").map((line) => {
    const value = line.split(": ")[1];
    const n = Number(value);
    return Number.isNaN(n) ? value : n;
  });

export function part1(input) {
  const [seed, passwordStart, passwordLength] = parse(input);

  // Grow the string until it covers the password window.
  let password = seed;
  for (let step = 1; password.length < passwordStart + passwordLength - 1; step++) {
    // Step N: reverse the N letters starting at the Nth letter (1-based), append.
    password += [...password.slice(step - 1, step - 1 + step)].reverse().join("");
  }

  return password.slice(passwordStart - 1, passwordStart - 1 + passwordLength);
}

/*
s = length of seed
n = step
L(n) = length of string at step n = s + n(n+1)/2

For given position p, find step n that produced it:
  L(n - 1) < p <= L(n)

p <= s + n(n + 1) / 2
p - s <= n(n + 1) / 2
2(p - s) <= n^2 + n
0 <= n^2 + n - 2(p - s)
n = ceil((-1 + sqrt(1 + 8(p - s))) / 2)
*/
export function part2(input) {
  let [seed, passwordStart, passwordLength] = parse(input);
  passwordStart += 100000000000000;

  const seedLength = seed.length;
  const lengthAtStep = (step) => seedLength + (step * (step + 1)) / 2;
  let password = "";

  for (let offset = 0; offset < passwordLength; offset++) {
    let position = passwordStart + offset;

    while (position > seedLength) {
      // Step that appended the chunk containing this position.
      const step = Math.ceil(
        (-1 + Math.sqrt(1 + 8 * (position - seedLength))) / 2,
      );
      // String length just before that append.
      const lengthBefore = lengthAtStep(step - 1);
      // 1-based index of this position inside the appended chunk.
      const offsetInPaste = position - lengthBefore;
      // Step N appended reverse(letters N..2N-1); the k-th appended letter came from 2N-k.
      position = 2 * step - offsetInPaste;
    }

    password += seed[position - 1];
  }

  return password;
}
