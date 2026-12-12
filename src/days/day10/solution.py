from math import prod

W = 1000  # pack (r, c) → r + c * W
DIRS = (-1, 1, -W, W)


def regions(raw: str):
    """Yield (moves, bots, dist) per region. dist = steps to nearest S."""
    for block in raw.strip().split("\n\n"):
        maze = {
            r + c * W: ch
            for r, row in enumerate(block.splitlines())
            for c, ch in enumerate(row)
            if ch != "#"
        }
        moves = {p: [p + d if p + d in maze else p for d in DIRS] for p in maze}
        bots = tuple(p for p, ch in maze.items() if ch == "@")

        # multi-source BFS from all shelters
        q = [p for p, ch in maze.items() if ch == "S"]
        dist = {p: 0 for p in q}
        for u in q:
            for v in moves[u]:
                if v not in dist:
                    dist[v] = dist[u] + 1
                    q.append(v)

        yield moves, bots, dist


def broadcast(moves, bots, dist):
    """A*: joint state, h = max remaining single-robot distance."""
    h = lambda state: max(dist[b] for b in state)
    f = h(bots)
    seen = set()
    buckets = [[] for _ in range(10_000)]
    buckets[f] = [bots]

    while h(bots):
        while not buckets[f]:
            f += 1
        bots = buckets[f].pop()
        if bots in seen:
            continue
        seen.add(bots)
        g = f - h(bots) + 1
        for nxt in zip(*(moves[b] for b in bots)):
            if nxt not in seen:
                buckets[g + h(nxt)].append(nxt)

    return f


def part1(input: str) -> int:
    return prod(sum(dist[b] for b in bots) for _, bots, dist in regions(input))


def part2(input: str) -> int:
    return prod(broadcast(moves, bots, dist) for moves, bots, dist in regions(input))
