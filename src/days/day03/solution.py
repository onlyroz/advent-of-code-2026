from itertools import combinations


def _count(input: str, axis_only=False):
    trees = [
        (r, c)
        for r, line in enumerate(input.splitlines())
        for c, ch in enumerate(line)
        if ch == "#"
    ]
    points, squares = set(trees), set()
    for a, b in combinations(trees, 2):
        dx, dy = b[0] - a[0], b[1] - a[1]
        if axis_only and dx and dy:
            continue
        # One 90° rotation is enough with unordered pairs
        c = (a[0] + dy, a[1] - dx)
        d = (b[0] + dy, b[1] - dx)
        if c in points and d in points:
            squares.add(frozenset((a, b, c, d)))
    return len(squares)


def part1(input: str):
    return _count(input, axis_only=True)


def part2(input: str):
    return _count(input)
