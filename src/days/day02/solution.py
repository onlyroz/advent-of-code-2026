CYCLE = "roygbv"
RANK = {c: i for i, c in enumerate(CYCLE[0] + CYCLE[1:][::-1])}

def steps(a, b):
    d = (CYCLE.index(b) - CYCLE.index(a)) % len(CYCLE)
    return d or len(CYCLE)

def total(seq):
    return sum(steps(a, b) for a, b in zip(seq, seq[1:]))

def part1(input: str):
    return total("r" + input)

def part2(input: str):
    return total("r" + "".join(sorted(input, key=RANK.get)))
