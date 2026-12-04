def min_period(s: str) -> int:
    n = len(s)
    for L in range(1, n + 1):
        if all(
            len({s[i] for i in range(r, n, L) if s[i] != "?"}) <= 1
            for r in range(L)
        ):
            return L


def part1(input: str) -> int:
    return sum(min_period(line) for line in input.splitlines())


def part2(input: str) -> int:
    return min_period("".join(input.splitlines()))
