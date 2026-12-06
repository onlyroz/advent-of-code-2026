from collections import defaultdict, deque
from math import isqrt

TRANSFORMS = [
    lambda x, y: (x, y),
    lambda x, y: (-y, x),
    lambda x, y: (-x, -y),
    lambda x, y: (y, -x),
    lambda x, y: (y, x),
    lambda x, y: (-x, y),
    lambda x, y: (-y, -x),
    lambda x, y: (x, -y),
]


def parse(input: str):
    g = defaultdict(set)
    for line in input.strip().splitlines():
        a, rest = line.split("-")
        a = int(a)
        for b in map(int, rest.split(",")):
            g[a].add(b)
            g[b].add(a)
    return g


def corners(g):
    return [i for i, ns in g.items() if len(ns) == 2]


def bfs_dist(g, start):
    dist, q = {start: 0}, deque([start])
    while q:
        u = q.popleft()
        for v in g[u]:
            if v not in dist:
                dist[v] = dist[u] + 1
                q.append(v)
    return dist


def assign_coords(g):
    """Local (x, y) for every light from distances to three corners.

    Origin corner = (0, 0). The two corners at distance n-1 are the axis ends
    (n-1, 0) and (0, n-1). Then:
      x = (dist(origin) - dist(x_axis) + n - 1) // 2
      y = (dist(origin) - dist(y_axis) + n - 1) // 2
    Orientation is arbitrary; world_coords fixes it later.
    """
    n = isqrt(len(g))
    all_corners = corners(g)
    origin = all_corners[0]
    dist_from_origin = bfs_dist(g, origin)
    # Adjacent corners are n-1 away; the opposite corner is 2(n-1) away.
    x_axis_corner, y_axis_corner = (
        c for c in all_corners if c != origin and dist_from_origin[c] == n - 1
    )
    dist_from_x_axis = bfs_dist(g, x_axis_corner)
    dist_from_y_axis = bfs_dist(g, y_axis_corner)
    return {
        i: (
            (dist_from_origin[i] - dist_from_x_axis[i] + n - 1) // 2,
            (dist_from_origin[i] - dist_from_y_axis[i] + n - 1) // 2,
        )
        for i in g
    }


def world_coords(pos, targets, answer_id):
    for T in TRANSFORMS:
        lx, ly = T(*pos[1])
        tx, ty = targets[1]
        ox, oy = tx - lx, ty - ly

        def at(i, T=T, ox=ox, oy=oy):
            x, y = T(*pos[i])
            return x + ox, y + oy

        if at(2) == targets[2] and at(3) == targets[3]:
            x, y = at(answer_id)
            return f"{x},{y}"
    raise ValueError("no orientation matched")


def part1(input: str):
    g = parse(input)
    n = isqrt(len(g))
    dists = [bfs_dist(g, c) for c in corners(g)]
    return next(i for i in g if all(d[i] == n - 1 for d in dists))


def part2(input: str):
    g = parse(input)
    pos = assign_coords(g)
    if 2026 in g:
        targets, answer_id = {1: (47, 30), 2: (29, 59), 3: (56, 35)}, 2026
    else:
        targets, answer_id = {1: (11, 20), 2: (10, 22), 3: (12, 20)}, 7
    return world_coords(pos, targets, answer_id)
