#!/usr/bin/env python3
"""Draws FindCraft's original pixel-art items as small SVG files (public/items/*.svg).
Run:  python3 tools/make_items.py     (inspired by the look of Minecraft items; not Mojang artwork)
Hotbar icons are 16x16, the planted weapons are 16x32 (vertical, like the planted diamond sword), HUD icons are 9x9."""
import math, os

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "items")
OL = "#15111a"   # outline


class Img:
    def __init__(s, w=16, h=16):
        s.w, s.h, s.p = w, h, {}

    def put(s, x, y, c):
        x, y = int(x), int(y)
        if 0 <= x < s.w and 0 <= y < s.h:
            s.p[(x, y)] = c

    def line(s, x0, y0, x1, y1, c):
        n = max(abs(x1 - x0), abs(y1 - y0)) or 1
        for i in range(n + 1):
            s.put(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n), c)

    def disc(s, cx, cy, r, fn):
        for y in range(s.h):
            for x in range(s.w):
                d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
                if d <= r:
                    s.put(x, y, fn(x, y, d))

    def outline(s, c=OL, diag=True):
        add = set()
        for (x, y) in list(s.p):
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    if (dx or dy) and (diag or not (dx and dy)) and (x + dx, y + dy) not in s.p and 0 <= x + dx < s.w and 0 <= y + dy < s.h:
                        add.add((x + dx, y + dy))
        for k in add:
            s.p[k] = c

    def ascii(s, rows, legend, ox=0, oy=0):
        for y, row in enumerate(rows):
            for x, ch in enumerate(row):
                if ch in legend:
                    s.put(x + ox, y + oy, legend[ch])

    def svg(s):
        rects = []
        for y in range(s.h):                       # merge horizontal runs of one colour
            x = 0
            while x < s.w:
                c = s.p.get((x, y))
                if c is None:
                    x += 1
                    continue
                x2 = x
                while x2 + 1 < s.w and s.p.get((x2 + 1, y)) == c:
                    x2 += 1
                rects.append(f'<rect x="{x}" y="{y}" width="{x2 - x + 1}" height="1" fill="{c}"/>')
                x = x2 + 1
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s.w} {s.h}" shape-rendering="crispEdges">' + "".join(rects) + "</svg>")


def thick_diag(im, x0, y0, x1, y1, main, edge):
    """2px wide staircase line: main pixel + an edge pixel to its left"""
    n = max(abs(x1 - x0), abs(y1 - y0))
    for i in range(n + 1):
        x = round(x0 + (x1 - x0) * i / n); y = round(y0 + (y1 - y0) * i / n)
        im.put(x - 1, y, edge); im.put(x, y, main)


# ---------------------------------------------------------------- palettes
WOOD, WOOD_D, GOLD = "#8b5a2b", "#5a3a1d", "#e0a93a"


def shade_ball(base, light, dark, hl):
    def fn(x, y, d, cx=0, cy=0):
        return base
    return fn


def ball(im, cx, cy, r, base, light, dark, hl=None):
    def fn(x, y, d):
        dx, dy = x + 0.5 - cx, y + 0.5 - cy
        lit = (-dx - dy) / (r * 1.4)          # >0 = toward the top-left light
        if hl and dx < 0 and dy < 0 and d > r * 0.3 and d < r * 0.75 and lit > 0.55:
            return hl
        return light if lit > 0.35 else dark if lit < -0.35 else base
    im.disc(cx, cy, r, fn)


# ---------------------------------------------------------------- diagonal hotbar icons (16x16)
def sword():
    im = Img()
    thick_diag(im, 14, 1, 7, 8, "#8a809c", "#4b4258")      # blade: light edge, dark body
    im.put(15, 0, "#b4aac6")
    im.line(4, 8, 8, 12, "#2e2838"); im.line(4, 9, 7, 12, "#5a5068")   # guard
    thick_diag(im, 6, 11, 3, 14, WOOD, WOOD_D)              # handle
    im.put(2, 15, GOLD)
    im.outline(); return im


def mace():
    im = Img()
    thick_diag(im, 8, 8, 1, 15, WOOD, WOOD_D)               # handle
    im.line(8, 8, 9, 7, GOLD); im.line(7, 9, 8, 8, GOLD); im.put(9, 8, GOLD)   # bronze collar
    cx, cy = 11.5, 4.5
    ball(im, cx, cy, 3.9, "#55555f", "#8d8d9b", "#34343b", "#c9c9d6")
    for a in (270, 315, 0, 45, 225, 180, 90):               # spikes (not toward the handle)
        sx, sy = cx + math.cos(math.radians(a)) * 5.0, cy + math.sin(math.radians(a)) * 5.0
        im.put(sx - 0.5, sy - 0.5, "#a8a8b6")
    im.outline(); return im


def spear():
    im = Img()
    thick_diag(im, 9, 7, 1, 15, WOOD, WOOD_D)               # shaft
    im.line(9, 7, 10, 6, "#c4783a"); im.line(8, 8, 9, 7, "#c4783a")             # copper band
    for k, (x, y) in enumerate([(11, 5), (12, 4), (13, 3), (14, 2)]):           # leaf-shaped head
        im.put(x, y, "#c9cfdf"); im.put(x - 1, y, "#8a90a4"); im.put(x, y + 1, "#8a90a4")
    im.put(12, 3, "#e8edf8"); im.put(13, 2, "#e8edf8"); im.put(15, 1, "#e8edf8"); im.put(14, 3, "#8a90a4")
    im.outline(); return im


def trident():
    im = Img()
    thick_diag(im, 10, 6, 1, 15, "#7d97a3", "#4a6270")      # shaft
    TEAL, TEAL_D, TEAL_L = "#35c4b0", "#1b7a6e", "#aef7ea"
    im.line(8, 4, 12, 8, TEAL_D); im.line(9, 4, 12, 7, TEAL)                     # crossbar
    im.line(8, 4, 10, 2, TEAL); im.line(10, 2, 11, 1, TEAL_L)                     # left prong
    im.line(12, 8, 14, 6, TEAL); im.line(14, 6, 15, 5, TEAL_L)                    # right prong
    im.line(10, 6, 14, 2, TEAL); im.line(11, 6, 14, 3, TEAL_D); im.put(15, 1, TEAL_L)   # middle prong
    im.outline(); return im


def wind_charge():
    im = Img()
    ball(im, 7.5, 7.5, 5.4, "#d6efff", "#f4fbff", "#9fcbe6")
    for x, y in [(5, 4), (6, 4), (7, 4), (8, 4), (9, 5), (10, 6), (10, 7), (9, 9), (8, 10), (6, 10), (5, 9), (4, 8), (4, 7), (5, 6), (6, 6), (7, 6), (8, 7), (8, 8), (7, 8)]:
        im.put(x, y, "#6fb3d8")
    for x, y in [(6, 5), (7, 5), (5, 7)]:
        im.put(x, y, "#ffffff")
    im.outline("#4f8fb2"); return im


def elytra():
    im = Img()
    left = ["...kkk..", "..kgggk.", ".kggpggk", "kgggdggk", "kgpggdgk", "kggdgggk", ".kgdggk.", ".kgggk..", "..kggk..", "..kdgk..", "...kk..."]
    legend = {"k": "#2a2433", "g": "#aaaabb", "d": "#6a6a80", "p": "#9a7fd0"}
    im.ascii(left, legend, 0, 2)
    right = [r[::-1] for r in left]
    im.ascii(right, legend, 8, 2)
    return im


def totem():
    im = Img()
    rows = ["....kkkkkkkk....", "...kyyyyyyyyk...", "..kyyyyyyyyyyk..", "..kyyEyyyyEyyk..", "..kyyEyyyyEyyk..", "..kyyyyGGyyyyk..", "..kyyyyGGyyyyk..", "..kyyyyyyyyyyk..", "...kyyMMMMyyk...", "...kyyyyyyyyk...", "....kyyyyyyk....", "....kyyyyyyk....", ".....kyyyyk.....", "......kkkk......"]
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == "k": im.put(x, y + 1, "#4a3306")
            elif ch == "y": im.put(x, y + 1, "#ffe48a" if (x + y) % 7 == 0 else "#f0c64a" if x < 8 else "#d9a92f")
            elif ch == "E": im.put(x, y + 1, "#2b1a05")
            elif ch == "G": im.put(x, y + 1, "#3ec96f")
            elif ch == "M": im.put(x, y + 1, "#2b1a05")
    im.put(7, 6, "#bff5cf"); return im


def ender_pearl():
    im = Img()
    ball(im, 7.5, 7.5, 5.4, "#1f9c82", "#5ee6c4", "#0b4a45", "#d4fff4")
    for x, y in [(8, 8), (9, 8), (9, 9), (7, 9), (6, 8), (10, 6), (6, 10)]:
        im.put(x, y, "#0b4a45")
    im.outline(); return im


def golden_apple():
    im = Img()
    ball(im, 7.5, 9.0, 5.2, "#e8b923", "#fff0a0", "#b8861a", "#ffffff")
    im.put(7, 4, "#0000"); im.p.pop((7, 4), None); im.put(8, 4, "#b8861a")        # top notch
    im.line(8, 3, 8, 2, WOOD); im.line(9, 2, 11, 2, "#4fb23a"); im.put(10, 1, "#7fe05a")   # stem + leaf
    im.outline(); return im


# ---------------------------------------------------------------- vertical planted weapons (16x32)
def mace_planted():
    im = Img(16, 32)
    for y in range(13, 32):                                    # handle sinks into the grass
        im.put(7, y, WOOD_D); im.put(8, y, WOOD)
    for y in range(11, 14):
        im.put(6, y, GOLD); im.put(7, y, "#f2c668"); im.put(8, y, "#f2c668"); im.put(9, y, GOLD)   # bronze collar
    cx, cy = 8, 5.6
    ball(im, cx, cy, 5.4, "#55555f", "#8d8d9b", "#34343b", "#c9c9d6")
    for a in range(0, 360, 45):
        sx, sy = cx + math.cos(math.radians(a)) * 6.9, cy + math.sin(math.radians(a)) * 6.9
        im.put(sx - 0.5, sy - 0.5, "#a8a8b6")
    im.outline(); return im


def trident_planted():
    im = Img(16, 32)
    for y in range(11, 32):
        im.put(7, y, "#4a6270"); im.put(8, y, "#7d97a3")
    TEAL, TEAL_D, TEAL_L = "#35c4b0", "#1b7a6e", "#aef7ea"
    for x in range(3, 13):
        im.put(x, 9, TEAL); im.put(x, 10, TEAL_D)              # crossbar
    for y in range(1, 9):
        im.put(7, y, TEAL_D); im.put(8, y, TEAL)               # middle prong
    for y in range(2, 9):
        im.put(3, y, TEAL_D); im.put(4, y, TEAL); im.put(11, y, TEAL_D); im.put(12, y, TEAL)   # side prongs
    for x, y in [(7, 0), (8, 0), (3, 1), (4, 1), (11, 1), (12, 1), (8, 1)]:
        im.put(x, y, TEAL_L)
    im.outline(); return im


# ---------------------------------------------------------------- HUD (9x9)
def heart(full=True):
    im = Img(9, 9)
    rows = [".kkk.kkk.", "kRRRkRRRk", "kRRRRRRRk", "kRRRRRRRk", ".kRRRRRk.", "..kRRRk..", "...kRk...", "....k...."]
    fill = {"R": "#e02626" if full else "#33141a"}
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == "k": im.put(x, y, "#1a0507" if full else "#000000")
            elif ch == "R": im.put(x, y, fill["R"])
    if full:
        im.put(1, 1, "#ffb3b3"); im.put(2, 1, "#ff7a7a"); im.put(1, 2, "#ff7a7a")
        im.put(6, 4, "#a81414"); im.put(5, 5, "#a81414")
    return im


def food(full=True):
    im = Img(9, 9)
    if full:
        ball(im, 5.4, 3.6, 3.2, "#b3641b", "#e39a4a", "#7a3f0e")
        im.line(4, 5, 2, 7, "#f4efe6"); im.put(1, 7, "#ffffff"); im.put(2, 8, "#ffffff"); im.put(1, 8, "#d9d3c5"); im.put(3, 6, "#d9d3c5")
        im.outline("#1a0f05")
    else:                                   # same drumstick, drawn dark
        ball(im, 5.4, 3.6, 3.2, "#2c211a", "#3a2c22", "#221a14")
        im.line(4, 5, 2, 7, "#3d3a36"); im.put(1, 7, "#4a4742"); im.put(2, 8, "#4a4742"); im.put(1, 8, "#33302c"); im.put(3, 6, "#33302c")
        im.outline("#000000")
    return im


FILES = {"sword": sword, "mace": mace, "spear": spear, "trident": trident, "wind-charge": wind_charge, "elytra": elytra, "totem": totem,
         "ender-pearl": ender_pearl, "golden-apple": golden_apple, "mace-planted": mace_planted, "trident-planted": trident_planted,
         "heart": lambda: heart(True), "heart-empty": lambda: heart(False), "food": lambda: food(True), "food-empty": lambda: food(False)}

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for name, fn in FILES.items():
        svg = fn().svg()
        open(os.path.join(OUT, name + ".svg"), "w").write(svg)
        print(f"{name:16s}{len(svg):6d} bytes")
