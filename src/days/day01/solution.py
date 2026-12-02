from collections import Counter
from math import prod


def part1(input: str):
    counts = Counter(int(n) for n in input.splitlines())
    return prod(n for n, _ in counts.most_common(3))


def part2(input: str):
    counts = Counter(int(n) for n in input.splitlines())
    return prod(n for n, _ in counts.most_common()[-3:])
