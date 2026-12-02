from collections import Counter
from functools import reduce
from operator import mul


def _top_by_freq(input: str, *, reverse: bool) -> int:
    counts = Counter(int(n) for n in input.splitlines())
    top_three = sorted(counts, key=counts.get, reverse=reverse)[:3]
    return reduce(mul, top_three, 1)


def part1(input: str):
    return _top_by_freq(input, reverse=True)


def part2(input: str):
    return _top_by_freq(input, reverse=False)
