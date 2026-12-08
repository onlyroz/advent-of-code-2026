from math import ceil, sqrt


def parse(raw: str):
    a, b, c = (line.split(": ", 1)[1] for line in raw.strip().splitlines())
    return a, int(b), int(c)


def part1(raw: str):
    seed, start, length = parse(raw)
    s, n = seed, 1
    while len(s) < start + length - 1:
        s += s[n - 1 : 2 * n - 1][::-1]
        n += 1
    return s[start - 1 : start - 1 + length]


def part2(raw: str):
    seed, start, length = parse(raw)
    start += 10**14
    sl = len(seed)
    out = []
    for p in range(start, start + length):
        while p > sl:
            n = ceil((-1 + sqrt(1 + 8 * (p - sl))) / 2)
            p = 2 * n - (p - sl - n * (n - 1) // 2)
        out.append(seed[p - 1])
    return "".join(out)
