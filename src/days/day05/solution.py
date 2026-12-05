def process(op, s):
    if op == "oct":
        return format(int(s), "o")
    if op == "bksp":
        return s[:-1] or "0"
    if "->" in op:
        a, b = op.split("->")
        return s.replace(a, b)
    if op[0] == "/":
        return str(int(s) // int(op[1:]))
    if op[0] == "*":
        return str(int(s) * int(op[1:]))
    return op if s == "0" else s + op


def reachable(buttons, max_presses=float("inf"), max_digits=float("inf")):
    seen, frontier, depth = {"0"}, ["0"], 0
    while frontier and depth < max_presses:
        next_frontier = []
        for value in frontier:
            for button in buttons:
                r = process(button, value)
                if len(r) <= max_digits and r not in seen:
                    seen.add(r)
                    next_frontier.append(r)
        frontier, depth = next_frontier, depth + 1
    return sum(map(int, seen))


def parse_buttons(input):
    return input.replace("[", "").replace("]", "").split()


def part1(input: str):
    return reachable(parse_buttons(input), max_presses=3)


def part2(input: str):
    return reachable(parse_buttons(input), max_digits=4)
