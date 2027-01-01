#!/usr/bin/env python3
"""Draws FindCraft's original pixel-art items as small SVG files (public/items/*.svg).
Run:  python3 tools/make_items.py     (inspired by the look of Minecraft items; not Mojang artwork)
Hotbar icons are 16x16, the planted weapons are 16x32 (vertical, like the planted diamond sword), HUD icons are 9x9."""
import math, os

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "items")
OL = "#15111a"   # outline


def mix(a, b, t):
    """blend colour a toward b by t (0..1); colours are #rrggbb"""
    pa = [int(a[i:i + 2], 16) for i in (1, 3, 5)]; pb = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(pa, pb))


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

    def rim(s, amt=0.22):
        """soft light on the top/left edges of every shape, like a lit 3D item"""
        for (x, y), c in list(s.p.items()):
            if (x, y - 1) not in s.p or (x - 1, y) not in s.p:
                s.p[(x, y)] = mix(c, "#ffffff", amt)

    def outline(s, c=OL, diag=True):
        if c == OL:                                   # default: soft outline tinted by the colour it surrounds
            s.rim()
            fill = dict(s.p)
            add = {}
            for (x, y) in fill:
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        q = (x + dx, y + dy)
                        if (dx or dy) and q not in fill and 0 <= q[0] < s.w and 0 <= q[1] < s.h:
                            add.setdefault(q, []).append(fill[(x, y)])
            for q, cols in add.items():
                s.p[q] = mix(cols[0], "#000000", 0.62)
            return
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
    im.rim(0.16); return im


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
    im.put(7, 6, "#bff5cf"); im.rim(0.16); return im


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



# ---------------------------------------------------------------- scenery: mobs, tree, flowers (original pixel art)
def rect(im, x, y, w, h, c):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            im.put(xx, yy, c)


def speckle(im, x, y, w, h, colors, seed=7):
    """deterministic 'noise' so flat colours look like Minecraft textures"""
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            v = (xx * 73 + yy * 151 + seed * 31) % 11
            if v < len(colors):
                im.put(xx, yy, colors[v])


def pig():
    im = Img(16, 12)
    rect(im, 1, 3, 10, 5, "#f2a7b0"); rect(im, 1, 7, 10, 1, "#d98a95"); rect(im, 1, 3, 10, 1, "#f9bcc3")
    rect(im, 10, 2, 5, 5, "#f2a7b0"); rect(im, 14, 4, 2, 3, "#f8c9cf"); im.put(15, 5, "#c9707c"); im.put(15, 6, "#c9707c")
    im.put(12, 3, "#1a1014"); rect(im, 11, 1, 2, 1, "#d98a95"); im.put(0, 4, "#d98a95"); im.put(0, 3, "#d98a95")
    for x in (2, 4, 8, 10): rect(im, x, 8, 2, 3, "#d98a95"); im.put(x, 10, "#8a5560"); im.put(x + 1, 10, "#8a5560")
    return im


def cow():
    im = Img(16, 13)
    rect(im, 1, 3, 11, 6, "#ececec"); rect(im, 3, 3, 3, 3, "#4a3024"); rect(im, 8, 5, 3, 3, "#4a3024"); rect(im, 1, 8, 11, 1, "#c9c9c9")
    rect(im, 11, 2, 4, 5, "#4a3024"); rect(im, 13, 5, 3, 2, "#e3b9a3"); im.put(12, 3, "#ffffff"); im.put(13, 3, "#1a1014")
    im.put(11, 1, "#e8e0c8"); im.put(14, 1, "#e8e0c8")
    for x in (2, 4, 9, 11): rect(im, x, 9, 2, 3, "#ececec"); im.put(x, 11, "#4a3a2a"); im.put(x + 1, 11, "#4a3a2a")
    rect(im, 7, 9, 2, 1, "#e9a9b5"); im.put(0, 4, "#4a3024")
    return im


def sheep():
    im = Img(16, 13)
    rect(im, 1, 2, 11, 7, "#f2f2f2"); speckle(im, 1, 2, 11, 7, ["#dcdcdc", "#e6e6e6"], 3); rect(im, 1, 8, 11, 1, "#cfcfcf")
    rect(im, 11, 3, 4, 4, "#b9a48c"); im.put(12, 4, "#ffffff"); im.put(13, 4, "#1a1014"); rect(im, 14, 5, 2, 2, "#a8927a"); rect(im, 11, 2, 3, 1, "#f2f2f2")
    for x in (2, 4, 9, 11): rect(im, x, 9, 2, 3, "#b9a48c"); im.put(x, 11, "#6a5846"); im.put(x + 1, 11, "#6a5846")
    return im


def creeper():
    im = Img(16, 24)
    rect(im, 4, 0, 8, 8, "#4caf50"); speckle(im, 4, 0, 8, 8, ["#3d8b40", "#5fc263"], 5)
    for x, y in [(5, 2), (6, 2), (5, 3), (6, 3), (9, 2), (10, 2), (9, 3), (10, 3), (7, 4), (8, 4), (6, 5), (7, 5), (8, 5), (9, 5), (6, 6), (9, 6)]:
        im.put(x, y, "#101810")
    rect(im, 4, 8, 8, 10, "#4caf50"); speckle(im, 4, 8, 8, 10, ["#3d8b40", "#5fc263"], 9)
    rect(im, 4, 18, 4, 6, "#3d8b40"); rect(im, 8, 18, 4, 6, "#4caf50"); speckle(im, 4, 18, 8, 6, ["#2f6e33", "#5fc263"], 2); rect(im, 8, 18, 1, 6, "#2f6e33")
    return im


def zombie():
    im = Img(16, 24)
    rect(im, 4, 0, 8, 8, "#5e9c4a"); speckle(im, 4, 0, 8, 8, ["#4f8a3d", "#6fae58"], 4)
    rect(im, 5, 3, 2, 1, "#101810"); rect(im, 9, 3, 2, 1, "#101810"); rect(im, 6, 6, 4, 1, "#3a5a2a")
    rect(im, 4, 8, 8, 8, "#2f8da8"); rect(im, 4, 15, 8, 1, "#236b80")
    rect(im, 1, 8, 3, 8, "#5e9c4a"); rect(im, 12, 8, 3, 8, "#5e9c4a"); rect(im, 1, 8, 3, 3, "#2f8da8"); rect(im, 12, 8, 3, 3, "#2f8da8")
    rect(im, 4, 16, 4, 8, "#3a3fa0"); rect(im, 8, 16, 4, 8, "#30338a"); rect(im, 4, 22, 4, 2, "#262626"); rect(im, 8, 22, 4, 2, "#1c1c1c")
    return im


def oak_tree():
    im = Img(20, 28)
    rect(im, 8, 14, 4, 14, "#6b4a2b"); rect(im, 8, 14, 1, 14, "#54381f"); rect(im, 11, 14, 1, 14, "#7c5836")
    for (x, y, w, h) in [(3, 4, 14, 10), (1, 7, 18, 6), (5, 1, 10, 4), (4, 12, 12, 2)]:
        rect(im, x, y, w, h, "#3f8f2f")
    speckle(im, 1, 1, 18, 13, ["#2f6f23", "#56a83d", "#2f6f23"], 6)
    for x in range(1, 19):                                    # carve the leaf-blob silhouette back into shape
        for y in range(0, 14):
            inside = any(a <= x < a + w and b <= y < b + h for (a, b, w, h) in [(3, 4, 14, 10), (1, 7, 18, 6), (5, 1, 10, 4), (4, 12, 12, 2)])
            if not inside: im.p.pop((x, y), None)
    return im


def poppy():
    im = Img(6, 8)
    for y in range(3, 8): im.put(2, y, "#3f8f2f")
    im.put(3, 5, "#3f8f2f"); im.put(1, 6, "#3f8f2f")
    for x, y in [(1, 1), (2, 0), (3, 1), (2, 1), (1, 2), (3, 2), (2, 2)]: im.put(x, y, "#d42b2b")
    im.put(2, 1, "#1a1014"); return im


def dandelion():
    im = Img(6, 8)
    for y in range(4, 8): im.put(2, y, "#3f8f2f")
    im.put(1, 6, "#3f8f2f")
    for x, y in [(1, 1), (2, 0), (3, 1), (1, 2), (2, 2), (3, 2), (2, 3), (2, 1)]: im.put(x, y, "#ffd21a")
    im.put(2, 1, "#e0a200"); return im

def diamond():
    im = Img(16, 16)
    for r, (x0, x1) in enumerate([(5, 10), (3, 12), (2, 13), (3, 12), (4, 11), (5, 10), (6, 9), (7, 8)]):
        for x in range(x0, x1 + 1): im.put(x, r + 3, "#4aedd9" if x < 8 else "#2bc2c9")
    for x in range(3, 13): im.put(x, 5, "#b7fff5")
    im.put(5, 4, "#b7fff5"); im.put(6, 4, "#b7fff5"); im.put(4, 6, "#dffffb"); im.put(5, 6, "#dffffb")
    for x in range(9, 13): im.put(x, 7, "#1f8f9a")
    im.outline(); return im


def book():
    im = Img(16, 16)
    rect(im, 3, 2, 10, 12, "#7b4a2b"); rect(im, 4, 3, 8, 10, "#a8713e"); rect(im, 3, 2, 2, 12, "#5a341d")
    rect(im, 6, 5, 5, 1, "#e9d8a6"); rect(im, 6, 7, 5, 1, "#e9d8a6"); rect(im, 6, 9, 3, 1, "#e9d8a6")
    im.outline(); return im


def chest():
    im = Img(16, 16)
    rect(im, 1, 4, 14, 10, "#a8713e"); rect(im, 1, 4, 14, 4, "#bd8447"); rect(im, 1, 8, 14, 1, "#5a341d")
    rect(im, 1, 13, 14, 1, "#7b4a2b"); rect(im, 7, 7, 2, 3, "#c9c9c9"); rect(im, 7, 9, 2, 1, "#6e6e6e")
    speckle(im, 1, 4, 14, 10, ["#8f5e33", "#b37a40"], 3)
    im.outline(); return im


def grass_block():
    im = Img(16, 16)
    rect(im, 2, 4, 12, 10, "#7a5230"); speckle(im, 2, 6, 12, 8, ["#6a4526", "#8a5d38"], 5)
    rect(im, 2, 4, 12, 3, "#5aa33f"); speckle(im, 2, 4, 12, 3, ["#4a8f33", "#6ab84a"], 9)
    for x in (3, 6, 9, 12): im.put(x, 7, "#5aa33f")
    im.outline(); return im


def nether_star():
    im = Img(16, 16)
    pts = [(7, 1), (8, 1), (7, 2), (8, 2), (7, 3), (8, 3), (6, 4), (9, 4), (1, 7), (2, 7), (3, 7), (4, 7), (5, 7), (10, 7), (11, 7), (12, 7), (13, 7), (14, 7),
           (1, 8), (2, 8), (3, 8), (4, 8), (5, 8), (10, 8), (11, 8), (12, 8), (13, 8), (14, 8), (4, 5), (5, 5), (10, 5), (11, 5), (6, 5), (7, 5), (8, 5), (9, 5),
           (5, 6), (6, 6), (7, 6), (8, 6), (9, 6), (10, 6), (6, 7), (7, 7), (8, 7), (9, 7), (6, 8), (7, 8), (8, 8), (9, 8), (5, 9), (6, 9), (7, 9), (8, 9), (9, 9), (10, 9),
           (4, 10), (5, 10), (6, 10), (9, 10), (10, 10), (11, 10), (5, 11), (10, 11), (4, 12), (11, 12)]
    for x, y in pts: im.put(x, y, "#f4f0c8")
    for x, y in [(7, 6), (8, 6), (7, 7), (8, 7)]: im.put(x, y, "#ffffff")
    im.outline(); return im


def pickaxe_icon():
    im = Img(16, 16)
    im.line(3, 13, 11, 5, "#7b4a2b"); im.line(4, 13, 12, 5, "#a8713e")
    for x, y in [(4, 3), (5, 2), (6, 2), (7, 2), (8, 2), (9, 3), (10, 4), (11, 5), (12, 6), (12, 7), (13, 8), (3, 4), (2, 5), (11, 4)]: im.put(x, y, "#5decf5")
    im.outline(); return im

# ---------------------------------------------------------------- v2 tools: bolder shapes, 3-tone shading (light edge / body / shadow)
def band(im, x0, y0, x1, y1, cols):
    """staircase stripe from (x0,y0) to (x1,y1); cols = colours from the lit (left) edge to the shadow (right) edge"""
    n = max(abs(x1 - x0), abs(y1 - y0)) or 1
    for i in range(n + 1):
        x = round(x0 + (x1 - x0) * i / n); y = round(y0 + (y1 - y0) * i / n)
        for k, c in enumerate(cols):
            im.put(x + k, y, c)


GOLD3 = ["#fff0a0", "#f0b428", "#a8701a"]
WOOD3 = ["#b98552", "#8b5a2b", "#5a3a1d"]


def handle_and_guard(im, gx, gy):
    """gold crossguard centred on (gx,gy) running down-right, then a wooden grip going down-left with a gold pommel"""
    for k in range(-3, 4):
        im.put(gx + k, gy + k, GOLD3[1]); im.put(gx + k, gy + k + 1, GOLD3[2])
    im.put(gx - 3, gy - 3, GOLD3[0]); im.put(gx - 2, gy - 2, GOLD3[0])
    band(im, gx - 1, gy + 2, gx - 4, gy + 5, WOOD3[:2])
    im.put(gx - 5, gy + 6, GOLD3[1]); im.put(gx - 5, gy + 5, GOLD3[0])


def sword():
    im = Img()
    band(im, 14, 0, 7, 7, ["#d8fffb", "#3fe3d1", "#1c8f9c"])         # diamond blade
    im.put(15, 0, "#ffffff"); im.put(14, 1, "#ffffff")
    for x, y in [(11, 3), (10, 4), (9, 5)]: im.put(x, y, "#bffcf5")        # glint
    handle_and_guard(im, 7, 9)
    im.outline(); return im


def mace():
    im = Img()
    band(im, 9, 8, 2, 15, WOOD3[:2])
    for x, y in [(8, 8), (9, 7), (10, 6)]: im.put(x, y, GOLD3[1]); im.put(x + 1, y, GOLD3[2])
    cx, cy = 11, 4.5
    ball(im, cx, cy, 4.3, "#5b5b66", "#a3a3b5", "#30303a", "#e2e2f0")
    for (sx, sy) in [(11, 0), (15, 4), (14, 1), (6, 3), (7, 0), (15, 7), (12, 9)]:
        im.put(sx, sy, "#c7c7d8")
    for (sx, sy) in [(10, 1), (13, 2), (8, 4), (14, 6)]:
        im.put(sx, sy, "#8a8a9c")
    im.outline(); return im


def spear():
    im = Img()
    band(im, 9, 7, 1, 15, WOOD3[:2])
    for x, y in [(8, 8), (9, 7)]: im.put(x, y, "#d58a45"); im.put(x + 1, y, "#8f5424")          # copper wrap
    band(im, 14, 1, 10, 5, ["#ffffff", "#c6cde0", "#7d86a0"])                                      # leaf blade
    for x, y in [(15, 0), (13, 3), (12, 2), (11, 4)]: im.put(x, y, "#e9eefb")
    im.put(15, 2, "#7d86a0"); im.put(12, 5, "#7d86a0"); im.put(14, 3, "#5d6680")
    im.outline(); return im


def trident():
    im = Img()
    band(im, 11, 5, 2, 14, ["#9fc2cf", "#5f8796", "#3a5a68"])     # shaft
    T = ["#c9fff4", "#35c4b0", "#1b7a6e"]
    band(im, 7, 3, 12, 8, [T[1], T[2]])                              # crossbar (down-right)
    for (x, y) in [(7, 3), (8, 2), (9, 1), (9, 0)]: im.put(x, y, T[1])                        # left prong
    for (x, y) in [(13, 9), (14, 8), (15, 7), (15, 6)]: im.put(x, y, T[1])                    # right prong
    for (x, y) in [(10, 4), (11, 3), (12, 2), (13, 1), (14, 0)]: im.put(x, y, T[1]); im.put(x + 1, y, T[2])   # middle prong
    for (x, y) in [(9, 0), (15, 6), (14, 0)]: im.put(x, y, T[0])
    im.put(8, 2, T[0]); im.put(12, 2, T[0])
    im.outline(); return im


# ---------------------------------------------------------------- v3: heavy-core mace on a breeze rod, blocky trees
ROD3 = ["#fff0b0", "#e2b95a", "#9c742f"]      # breeze rod: light / body / shadow
CORE = {"hi": "#c5cbd9", "lit": "#98a0b3", "body": "#737b8f", "dark": "#4a5066", "deep": "#2b3040"}


def heavy_core(im, x, y, n):
    """an n x n block of 'heavy core': bevelled edges and a sunken square in the middle (concentric squares)"""
    for i in range(n):
        for j in range(n):
            im.put(x + i, y + j, CORE["body"])
    for i in range(n):
        im.put(x + i, y, CORE["hi"]); im.put(x, y + i, CORE["hi"])                  # lit top + left edge
        im.put(x + i, y + n - 1, CORE["dark"]); im.put(x + n - 1, y + i, CORE["dark"])   # shadowed bottom + right edge
    for i in range(1, n - 1):
        im.put(x + i, y + 1, CORE["lit"]); im.put(x + 1, y + i, CORE["lit"])
    m = n // 2
    for i in range(2, n - 2):                                                        # sunken ring
        im.put(x + i, y + 2, CORE["dark"]); im.put(x + 2, y + i, CORE["dark"])
        im.put(x + i, y + n - 3, CORE["lit"]); im.put(x + n - 3, y + i, CORE["lit"])
    for i in range(3, n - 3):
        for j in range(3, n - 3):
            im.put(x + i, y + j, CORE["deep"])
    if n >= 8: im.put(x + 3, y + 3, CORE["dark"])


def mace():
    im = Img()
    band(im, 7, 9, 1, 15, ROD3[:2])                               # breeze rod handle
    im.put(5, 10, ROD3[2]); im.put(6, 10, ROD3[2]); im.put(3, 12, ROD3[2]); im.put(4, 12, ROD3[2]); im.put(1, 14, ROD3[2]); im.put(2, 14, ROD3[2])   # rod rings
    heavy_core(im, 7, 1, 8)                                       # the heavy core head
    for x in range(8, 14): im.put(x, 0, CORE["dark"])             # capped top
    for x, y in [(6, 8), (6, 9), (7, 9), (8, 9)]: im.put(x, y, ROD3[0] if x < 7 else ROD3[1])     # rod collar under the head
    im.outline(); return im


def mace_planted():
    im = Img(16, 32)
    for y in range(14, 32):                                       # breeze rod sunk into the ground
        im.put(6, y, ROD3[0]); im.put(7, y, ROD3[1]); im.put(8, y, ROD3[1]); im.put(9, y, ROD3[2])
        if y % 4 == 1: im.put(7, y, ROD3[2]); im.put(8, y, ROD3[2])
    for x in range(5, 11): im.put(x, 13, ROD3[1]); im.put(x, 14, ROD3[2])     # collar
    heavy_core(im, 3, 3, 10)
    for x in range(4, 12): im.put(x, 2, CORE["dark"])
    im.outline(); return im


def oak_tree():
    im = Img(24, 32)
    for y in range(16, 32):                                       # trunk with bark stripes
        for x in range(9, 15):
            im.put(x, y, "#6b4a2b" if x % 3 else "#54381f")
        im.put(9, y, "#8a6238")
    cells = [(0, 1), (1, 0), (2, 0), (3, 1), (0, 2), (1, 1), (2, 1), (3, 2), (1, 2), (2, 2), (0, 3), (3, 3), (1, 3), (2, 3)]
    shades = ["#4f9d3a", "#3f8a2d", "#5fb046", "#357a27"]
    for k, (cx, cy) in enumerate(cells):                          # leaves: a cluster of 6x5 cubes, each with a lit top-left
        ox, oy = cx * 6, cy * 4
        base = shades[(cx * 7 + cy * 3 + k) % 4]
        for x in range(ox, ox + 6):
            for y in range(oy, oy + 4):
                im.put(x, y, base)
        for x in range(ox, ox + 6): im.put(x, oy, mix(base, "#ffffff", 0.18))
        for y in range(oy, oy + 4): im.put(ox, y, mix(base, "#ffffff", 0.18))
        for x in range(ox, ox + 6): im.put(x, oy + 3, mix(base, "#000000", 0.3))
        for y in range(oy, oy + 4): im.put(ox + 5, y, mix(base, "#000000", 0.3))
    return im


def grass_block():
    im = Img(16, 16)
    for x in range(1, 15):
        for y in range(2, 15):
            im.put(x, y, "#7a5230" if (x * 3 + y * 5) % 7 else "#6a4526")
    for x in range(1, 15):
        for y in range(2, 6):
            im.put(x, y, "#5aa33f" if (x + y * 2) % 5 else "#4a8f33")
        im.put(x, 6, "#5aa33f" if x % 3 else "#7a5230")
    for x in range(1, 15): im.put(x, 2, "#8fd46a")
    for y in range(2, 15): im.put(1, y, mix(im.p[(1, y)], "#ffffff", 0.2)); im.put(14, y, mix(im.p[(14, y)], "#000000", 0.3))
    for x in range(1, 15): im.put(x, 14, mix(im.p[(x, 14)], "#000000", 0.3))
    im.outline(); return im


# ---------------------------------------------------------------- v4 mace: flared dark-metal head with light rims, on a notched breeze rod
HEAD = {"hi": "#cfd3e0", "lit": "#9aa0b4", "body": "#6b7187", "dark": "#474c5f", "deep": "#2a2d3b", "rim": "#dfe3ee", "rimd": "#8e94a8"}


def mace_head(im, x, y, w, h):
    """rounded head with a top cap, a lit left side, a shaded right side, a sunken swirl and a bright rim at the bottom"""
    for j in range(h):
        for i in range(w):
            corner = (i in (0, w - 1)) and (j in (0, h - 1))
            if corner: continue
            t = i / (w - 1)
            c = HEAD["lit"] if t < 0.25 else HEAD["body"] if t < 0.65 else HEAD["dark"]
            im.put(x + i, y + j, c)
    for i in range(1, w - 1): im.put(x + i, y, HEAD["hi"])                        # top cap
    for j in range(1, h - 1): im.put(x, y + j, HEAD["hi"])                        # lit edge
    for i in range(0, w): im.put(x + i, y + h - 1, HEAD["rimd"]); im.put(x + i, y + h - 2, HEAD["rim"])   # flared bottom rim
    im.put(x, y + h - 1, None) if False else None
    cx, cy = x + w // 2, y + h // 2 - 1                                              # sunken swirl on the face
    for dx, dy in [(-1, -1), (0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 0)]:
        im.put(cx + dx, cy + dy, HEAD["deep"])
    im.put(cx, cy, HEAD["lit"])
    for j in range(2, h - 2): im.put(x + w - 1, y + j, HEAD["deep"])                # shadow side


def mace():
    im = Img()
    band(im, 7, 8, 1, 14, ROD3[:2])                                  # breeze rod
    for x, y in [(6, 9), (4, 11), (2, 13)]: im.put(x, y, ROD3[2]); im.put(x + 1, y, ROD3[2])   # rod notches
    mace_head(im, 6, 0, 9, 8)
    for x in range(6, 9): im.put(x, 8, HEAD["rimd"])                   # collar where the rod meets the head
    im.outline(); return im


def mace_planted():
    im = Img(16, 32)
    for y in range(15, 32):
        im.put(6, y, ROD3[0]); im.put(7, y, ROD3[1]); im.put(8, y, ROD3[1]); im.put(9, y, ROD3[2])
        if y % 4 == 1: im.put(7, y, ROD3[2]); im.put(8, y, ROD3[2])
    for x in range(5, 11): im.put(x, 14, HEAD["rimd"])
    mace_head(im, 2, 2, 12, 12)
    im.outline(); return im


# ---------------------------------------------------------------- v5: hand-drawn mace and totem (vanilla-like shapes, my own pixels)
MACE_ROWS = [
    ".......kkkkk....",
    "......kmllhhk...",
    ".....kmllhhdkk..",
    "....kmlllhddddk.",
    "....kmllmddddddk",
    "....kmmmmdddddk.",
    ".....kmmmdddkk..",
    "......kkddkk....",
    "......krRrk.....",
    ".....krRrpk.....",
    "....krRrpk......",
    "...krRrpk.......",
    "..krRrpk........",
    ".kdrrpk.........",
    ".kddkk..........",
    "..kkk...........",
]
MACE_KEY = {"k": "#1b1d28", "d": "#3a3e4d", "m": "#5d6377", "l": "#8b92a6", "h": "#cdd6ee", "r": "#5a6fb4", "R": "#8e86d6", "p": "#2b3c7a"}


def mace():
    im = Img(); im.ascii(MACE_ROWS, MACE_KEY); return im


def mace_planted():
    im = Img(16, 32)
    for y in range(15, 32):
        im.put(6, y, "#8e86d6"); im.put(7, y, "#5a6fb4"); im.put(8, y, "#5a6fb4"); im.put(9, y, "#2b3c7a")
        im.put(5, y, "#1b1d28"); im.put(10, y, "#1b1d28")
    big = Img(16, 16); big.ascii(MACE_ROWS[:8], MACE_KEY)               # the mace head, scaled 2x
    for (x, y), c in big.p.items():
        for dx in (0, 1):
            for dy in (0, 1):
                im.put(x // 1 * 1 if False else (x * 2 - 8 + dx) // 1, y * 2 + dy, c) if 0 <= x * 2 - 8 + dx < 16 else None
    return im


TOTEM_ROWS = [
    "....bbbbbbbb....",
    "...byyyyyyyyb...",
    "...byywwyyyyb...",
    "...bgwyttywgb...",
    "...bGgyttygGb...",
    "bbbbotyyyytobbbb",
    "bytbotyyyytobytb",
    ".bbbbotyytobbbb.",
    "....botyytob....",
    "....bottttob....",
    "....bbbbbbbb....",
    "....botttttob...",
    "....botyytob....",
    ".....bbbbbb.....",
    "................",
    "................",
]
TOTEM_KEY = {"b": "#8a4a16", "y": "#f4e08c", "t": "#d9a94a", "o": "#c98a3a", "w": "#ffffff", "g": "#3fe07a", "G": "#12a046"}


def totem():
    im = Img(); im.ascii(TOTEM_ROWS, TOTEM_KEY); return im


FILES = {"sword": sword, "mace": mace, "spear": spear, "trident": trident, "wind-charge": wind_charge, "elytra": elytra, "totem": totem,
         "ender-pearl": ender_pearl, "golden-apple": golden_apple, "mace-planted": mace_planted, "trident-planted": trident_planted,
         "diamond": diamond, "book": book, "chest": chest, "grass-block": grass_block, "nether-star": nether_star, "pickaxe-icon": pickaxe_icon, "oak-tree": oak_tree, "poppy": poppy, "dandelion": dandelion,
         "heart": lambda: heart(True), "heart-empty": lambda: heart(False), "food": lambda: food(True), "food-empty": lambda: food(False)}

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for name, fn in FILES.items():
        svg = fn().svg()
        open(os.path.join(OUT, name + ".svg"), "w").write(svg)
        print(f"{name:16s}{len(svg):6d} bytes")
