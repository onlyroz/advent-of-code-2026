COST = {"|": 2, "-": 3, "F": 5, "7": 7, "L": 11, "J": 13}
DIRS = {
    "|": {-1, 1},
    "-": {-1j, 1j},
    "F": {1, 1j},
    "7": {1, -1j},
    "L": {-1, 1j},
    "J": {-1, -1j},
    ".": {-1, 1, -1j, 1j},
}


def solve(raw: str, part2: bool = False) -> int:
    # Complex coords: row + col*1j. Each cell → candidate neighbour set.
    g = {
        (p := r + c * 1j): {p + d for d in DIRS[ch]}
        for r, row in enumerate(raw.strip().splitlines())
        for c, ch in enumerate(row)
        if ch != "#"
    }
    g = {p: {q for q in qs if q in g} for p, qs in g.items()}

    while True:
        before = {p: frozenset(qs) for p, qs in g.items()}
        for p, qs in g.items():
            g[p] = {q for q in qs if p in g[q]}  # mutual only
            forced = {q for q in g[p] if len(g[q]) == 2}
            if len(forced) == 2:
                g[p] = forced
            elif part2 and len(forced) == 1:
                # Walk the finished chain; drop a premature loop-closing edge.
                a, b, n = p, next(iter(forced)), 2
                while len(g[b]) == 2:
                    a, b = b, next(iter(g[b] - {a}))
                    n += 1
                if n < len(g):
                    g[p].discard(b)
        if {p: frozenset(qs) for p, qs in g.items()} == before:
            break

    return sum(
        COST[shape] * (1 + int(p.real) + 1000 * int(p.imag))
        for p, qs in g.items()
        if len(qs) == 2
        for shape, deltas in DIRS.items()
        if shape != "." and deltas == {q - p for q in qs}
    )


def part1(raw: str) -> int:
    return solve(raw, False)


def part2(raw: str) -> int:
    return solve(raw, True)
