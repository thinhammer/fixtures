#!/usr/bin/env python3
"""Write Fleet.js (both styles): where each ship sits, where its engines are."""
import math, pathlib

ui = pathlib.Path(__file__).resolve().parents[2] / "wallpapers/pixel-voyage/contents/ui"
W, H = 1024, 640


def sub(a, b): return [x - y for x, y in zip(a, b)]
def dot(a, b): return sum(x * y for x, y in zip(a, b))
def unit(a): return [x / math.sqrt(dot(a, a)) for x in a]
def cross(a, b): return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


# The camera in ship.frag.
eye = [13 * x for x in unit([0.74, 0.46, -0.62])]
forward = unit([-x for x in eye])
right = [-x for x in unit(cross(forward, [0, 1, 0]))]
up = unit(cross(right, forward))
if up[1] < 0:
    up = [-x for x in up]


def project(p):
    v = sub(p, eye)
    z = dot(v, forward)
    return (dot(v, right) / z * 3 / 0.98 / 1.6 + 0.5, 0.5 - dot(v, up) / z * 3 / 0.98)


engines = [[(0, -0.01, -2.0), (0, 0, -2.15), (0, 0, -2.1), (0, -0.05, -1.72), (0, 0, -2.04)],
           [(0, -0.03, -1.93), (0, 0, -2.1), (0, 0, -2.03), (0, -0.02, -1.74), (0, 0.02, -1.72)]]
a, b = project((0, 0, -1)), project((0, 0, 1))
dx, dy = (b[0] - a[0]) * W, (b[1] - a[1]) * H
heading = (dx / math.hypot(dx, dy), dy / math.hypot(dx, dy))


# Screen places in heights of the screen; x is a fraction of its width.
#          cell, x,    y,    size, x/y/size on arrival, turn to jump
layout = [(1, 0.19, 0.22, 0.66, 0.14, 0.20, 0.30, 2),
          (4, 0.74, 0.27, 0.62, 0.86, 0.18, 0.28, 1),
          (3, 0.17, 0.77, 0.56, 0.12, 0.74, 0.27, 0),
          (2, 0.70, 0.73, 0.80, 0.85, 0.78, 0.34, 3),
          (0, 0.43, 0.50, 0.98, 0.31, 0.83, 0.42, 4)]
styles = []
for style in range(2):
    ships = []
    for cell, x, y, size, x2, y2, size2, turn in layout:
        u, v = project(engines[style][cell])
        ships.append("    { cell: %d, x: %g, y: %g, size: %g, toX: %g, toY: %g, toSize: %g, turn: %d, u: %.4f, v: %.4f }"
                     % (cell, x, y, size, x2, y2, size2, turn, u, v))
    styles.append("{ ships: [\n%s\n] }" % ",\n".join(ships))

(ui / "Fleet.js").write_text(""".pragma library
// Written by scripts/ships/fleet.py.

// The screen direction every ship is heading.
var heading = [%.4f, %.4f]

// 0 is angular, 1 is rounded. Ships are listed from the back of the formation to the front.
var styles = [%s]
""" % (*heading, ",\n".join(styles)))
