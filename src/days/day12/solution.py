"""Day 12: mundane door BFS, then 9 weighted composes (heapq Dijkstra)."""

from collections import deque
from heapq import heappop, heappush

DOORS = "UDLR"
FACE = {"U": "D", "D": "U", "L": "R", "R": "L"}
DELTA = {"U": (-1, 0), "D": (1, 0), "L": (0, -1), "R": (0, 1)}


def mid_doors(n):
    m = (n - 1) // 2
    return {"U": (0, m), "D": (n - 1, m), "L": (m, 0), "R": (m, n - 1)}


def parse(raw: str):
    rooms, rid = {}, None
    for line in raw.splitlines():
        if "Room" in line:
            rid = line.split('"')[1]
            rooms[rid] = {"rec": [], "mund": []}
        elif line and rid is not None:
            key = "mund" if "#" in line or "." in line else "rec"
            rooms[rid][key].append(list(line))
    return rooms


def bfs(grid, start):
    H, W = len(grid), len(grid[0])
    dist = {start: 0}
    q = deque([start])
    while q:
        r, c = q.popleft()
        for dr, dc in DELTA.values():
            nr, nc = r + dr, c + dc
            if 0 <= nr < H and 0 <= nc < W and (nr, nc) not in dist and grid[nr][nc] != "#":
                dist[nr, nc] = dist[r, c] + 1
                q.append((nr, nc))
    return dist


def level0(rooms):
    pos = mid_doors(len(next(iter(rooms.values()))["mund"]))
    tables = {}
    for rid, room in rooms.items():
        dmap = {d: bfs(room["mund"], pos[d]) for d in DOORS}
        tables[rid] = {a: {b: dmap[a].get(pos[b]) for b in DOORS if a != b} for a in DOORS}
    return tables


def neighbors(tmpl, tables, r, c, d):
    n, child = len(tmpl), tables[tmpl[r][c]]
    for to in DOORS:
        if to != d and (w := child[d].get(to)) is not None:
            yield r, c, to, w
    dr, dc = DELTA[d]
    nr, nc = r + dr, c + dc
    if 0 <= nr < n and 0 <= nc < n:
        yield nr, nc, FACE[d], 1


def dijkstra(tmpl, tables, start):
    dist = {start: 0}
    heap = [(0, *start)]
    while heap:
        cost, r, c, d = heappop(heap)
        if cost != dist.get((r, c, d)):
            continue
        for nr, nc, nd, w in neighbors(tmpl, tables, r, c, d):
            nxt = cost + w
            if nxt < dist.get((nr, nc, nd), float("inf")):
                dist[nr, nc, nd] = nxt
                heappush(heap, (nxt, nr, nc, nd))
    return dist


def compose(rooms, tables):
    nxt = {}
    for rid, room in rooms.items():
        tmpl, n = room["rec"], len(room["rec"])
        outer = {d: (*mid_doors(n)[d], d) for d in DOORS}
        row = {}
        for a in DOORS:
            dist = dijkstra(tmpl, tables, outer[a])
            row[a] = {b: dist.get(outer[b]) for b in DOORS if a != b}
        nxt[rid] = row
    return nxt


def part1(input: str) -> int:
    rooms = parse(input)
    tables = level0(rooms)
    for _ in range(9):
        tables = compose(rooms, tables)
    return tables["T"]["L"]["R"]


def part2(input: str):
    pass
