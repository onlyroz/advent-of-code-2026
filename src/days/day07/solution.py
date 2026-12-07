from sympy import Eq, linear_eq_to_matrix, linsolve, symbols


def parse(input: str):
    ats, diffs, betweens = [], [], []
    for line in input.strip().splitlines():
        if " is at " in line:
            name, rest = line.split(" is at ")
            x, y = map(int, rest.split(","))
            ats.append((name, x, y))
        elif " is between " in line:
            name, rest = line.split(" is between ")
            a, b = rest.split(" and ")
            betweens.append((name, a, b))
        else:
            name, rest = line.split(" is ")
            diffs_str, src = rest.split(" from ")
            dx, dy = map(int, diffs_str.split(","))
            diffs.append((name, src, dx, dy))
    return ats, diffs, betweens


def part1(input: str):
    ats, diffs, betweens = parse(input)
    coords = {name: (x, y) for name, x, y in ats}

    progress = True
    while "SHOVEL" not in coords and progress:
        progress = False
        for name, a, b in betweens:
            if name not in coords and a in coords and b in coords:
                ax, ay = coords[a]
                bx, by = coords[b]
                coords[name] = ((ax + bx) // 2, (ay + by) // 2)
                progress = True
        for name, src, dx, dy in diffs:
            if name not in coords and src in coords:
                x, y = coords[src]
                coords[name] = (x + dx, y + dy)
                progress = True

    x, y = coords["SHOVEL"]
    return f"{x},{y}"


def parse_equations(input: str):
    """One pass: build sympy symbols and x/y equation lists."""
    syms = {}
    eqs_x, eqs_y = [], []

    def sym(name):
        if name not in syms:
            syms[name] = symbols(name)
        return syms[name]

    for line in input.strip().splitlines():
        if " is at " in line:
            name, rest = line.split(" is at ")
            x, y = map(int, rest.split(","))
            eqs_x.append(Eq(sym(name), x))
            eqs_y.append(Eq(sym(name), y))
        elif " is between " in line:
            name, rest = line.split(" is between ")
            a, b = rest.split(" and ")
            eqs_x.append(Eq(2 * sym(name), sym(a) + sym(b)))
            eqs_y.append(Eq(2 * sym(name), sym(a) + sym(b)))
        else:
            name, rest = line.split(" is ")
            diffs_str, src = rest.split(" from ")
            dx, dy = map(int, diffs_str.split(","))
            eqs_x.append(Eq(sym(name), sym(src) + dx))
            eqs_y.append(Eq(sym(name), sym(src) + dy))

    return syms, eqs_x, eqs_y


def part2(input: str):
    syms, eqs_x, eqs_y = parse_equations(input)
    names = sorted(syms)
    variables = [syms[name] for name in names]
    target = names.index("X")

    def solve(eqs):
        A, b = linear_eq_to_matrix(eqs, variables)
        return next(iter(linsolve((A, b), variables)))[target]

    return f"{solve(eqs_x)},{solve(eqs_y)}"
