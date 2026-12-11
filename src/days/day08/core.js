/** Day 8 — string growth + reverse-trace frames for viz. */

export const parse = (input) => {
  const [seed, passwordStart, passwordLength] = input
    .trim()
    .split("\n")
    .map((line) => {
      const value = line.split(": ")[1];
      const n = Number(value);
      return Number.isNaN(n) ? value : n;
    });
  return { seed, passwordStart, passwordLength };
};

const lengthAtStep = (seedLen, step) => seedLen + (step * (step + 1)) / 2;

/** Trace one 1-based position back to the seed; return hop list + seed index. */
export const tracePosition = (seed, position) => {
  const seedLen = seed.length;
  const hops = [];
  let p = position;
  while (p > seedLen) {
    const step = Math.ceil((-1 + Math.sqrt(1 + 8 * (p - seedLen))) / 2);
    const lengthBefore = lengthAtStep(seedLen, step - 1);
    const offsetInPaste = p - lengthBefore;
    const next = 2 * step - offsetInPaste;
    hops.push({
      position: p,
      step,
      lengthBefore,
      offsetInPaste,
      next,
    });
    p = next;
  }
  return { hops, seedIndex: p, char: seed[p - 1] };
};

/**
 * Part 1: grow the string step by step until the password window is covered.
 */
export const part1Frames = (input) => {
  const { seed, passwordStart, passwordLength } = parse(input);
  const need = passwordStart + passwordLength - 1;
  const frames = [];

  let text = seed;
  frames.push({
    kind: "seed",
    title: "Start with the seed",
    detail: `Seed “${seed}” (${seed.length} letters). Grow until length ≥ ${need} so the password window fits.`,
    text,
    step: 0,
    source: null,
    appended: "",
    window: { start: passwordStart, length: passwordLength },
    showWindow: false,
    caption: `len ${text.length}`,
    answer: null,
  });

  for (let step = 1; text.length < need; step++) {
    const srcStart = step - 1; // 0-based
    const srcEnd = srcStart + step; // exclusive
    const slice = text.slice(srcStart, srcEnd);
    const appended = [...slice].reverse().join("");
    const before = text.length;
    text += appended;
    frames.push({
      kind: "grow",
      title: `Step ${step}: reverse & append`,
      detail: `Take letters ${step}…${step + step - 1} (“${slice}”), reverse → “${appended}”, append. Length ${before} → ${text.length}.`,
      text,
      step,
      source: { start: srcStart, end: srcEnd },
      appended,
      appendStart: before,
      window: { start: passwordStart, length: passwordLength },
      showWindow: text.length >= need,
      caption: `step ${step} · len ${text.length}`,
      answer: null,
    });
  }

  const answer = text.slice(
    passwordStart - 1,
    passwordStart - 1 + passwordLength,
  );
  frames.push({
    kind: "answer",
    title: `Password = ${answer}`,
    detail: `Window starts at index ${passwordStart} (1-based), length ${passwordLength}.`,
    text,
    step: frames.length - 1,
    source: null,
    appended: "",
    window: { start: passwordStart, length: passwordLength },
    showWindow: true,
    caption: `answer ${answer}`,
    answer,
  });

  return { frames, answer, seed, passwordStart, passwordLength };
};

/**
 * Part 2: huge start offset — can't grow. Trace each password char back to seed.
 */
export const part2Frames = (input) => {
  const parsed = parse(input);
  const { seed, passwordLength } = parsed;
  const passwordStart = parsed.passwordStart + 100000000000000;
  const frames = [];

  frames.push({
    kind: "intro",
    title: "Too big to grow",
    detail: `Part 2 shifts the window by 10¹⁴ → start ${passwordStart.toLocaleString()}. Trace each letter backward through reverse-append steps to the seed.`,
    seed,
    passwordSoFar: "",
    hops: [],
    seedIndex: null,
    char: null,
    charIndex: -1,
    targetPos: passwordStart,
    caption: `window @ ${passwordStart}`,
    answer: null,
  });

  let password = "";
  for (let offset = 0; offset < passwordLength; offset++) {
    const targetPos = passwordStart + offset;
    const { hops, seedIndex, char } = tracePosition(seed, targetPos);
    password += char;

    // For the first character, emit hop-by-hop frames so you see the unwind.
    if (offset === 0 && hops.length > 0) {
      const maxHopFrames = Math.min(hops.length, 8);
      const stride = Math.max(1, Math.ceil(hops.length / maxHopFrames));
      for (let i = 0; i < hops.length; i += stride) {
        const slice = hops.slice(0, Math.min(i + stride, hops.length));
        const last = slice[slice.length - 1];
        frames.push({
          kind: "hop",
          title: `Char 1: unwind position`,
          detail: `Pos ${last.position.toLocaleString()} was written at step ${last.step} → maps back to ${last.next.toLocaleString()}.`,
          seed,
          passwordSoFar: "",
          hops: slice,
          currentHop: last,
          seedIndex: null,
          char: null,
          charIndex: 0,
          targetPos,
          caption: `hop ${slice.length}/${hops.length}`,
          answer: null,
        });
      }
    }

    frames.push({
      kind: "char",
      title: `Char ${offset + 1}: “${char}” from seed[${seedIndex}]`,
      detail: `${hops.length} reverse hop${hops.length === 1 ? "" : "s"} from pos ${targetPos.toLocaleString()} → seed index ${seedIndex} (“${char}”).`,
      seed,
      passwordSoFar: password,
      hops,
      currentHop: hops[hops.length - 1] ?? null,
      seedIndex,
      char,
      charIndex: offset,
      targetPos,
      caption: `password “${password}”`,
      answer: null,
    });
  }

  frames.push({
    kind: "answer",
    title: `Password = ${password}`,
    detail: "Part 2 answer — every letter traced back without building the huge string.",
    seed,
    passwordSoFar: password,
    hops: [],
    seedIndex: null,
    char: null,
    charIndex: passwordLength - 1,
    targetPos: passwordStart,
    caption: `answer ${password}`,
    answer: password,
  });

  return {
    frames,
    answer: password,
    seed,
    passwordStart,
    passwordLength,
  };
};
