import re

LINE = re.compile(
    r"acc = (?:acc \+ (-?\d+)|(-?\d+) - acc)(?: if acc ([<>]) (-?\d+))?"
)
INF = 10**30


def parse(raw: str):
    ops = []
    for line in raw.strip().splitlines():
        m = LINE.fullmatch(line)
        ops.append((m[1] is not None, int(m[1] or m[2]), m[3], int(m[4] or 0)))
    return ops


def clip(lo, hi, a, b):
    lo, hi = max(lo, a), min(hi, b)
    return [(lo, hi)] if lo <= hi else []


def merge(rs):
    out = []
    for lo, hi in sorted(rs):
        if out and lo <= out[-1][1] + 1:
            out[-1][1] = max(out[-1][1], hi)
        else:
            out.append([lo, hi])
    return out


def part1(input: str) -> int:
    acc = 2026
    for add, x, cmp, y in parse(input):
        if cmp == "<" and not acc < y:
            continue
        if cmp == ">" and not acc > y:
            continue
        acc = acc + x if add else x - acc
    return acc


def part2(input: str) -> int:
    ranges = [[2026, 2026]]
    for add, x, cmp, y in reversed(parse(input)):
        nxt = []
        for lo, hi in ranges:
            ulo, uhi = (lo - x, hi - x) if add else (x - hi, x - lo)
            if not cmp:
                nxt.append((ulo, uhi))
                continue
            nxt += clip(lo, hi, y, INF) if cmp == "<" else clip(lo, hi, -INF, y)
            nxt += (
                clip(ulo, uhi, -INF, y - 1)
                if cmp == "<"
                else clip(ulo, uhi, y + 1, INF)
            )
        ranges = merge(nxt)
    return sum(hi - lo + 1 for lo, hi in ranges)
