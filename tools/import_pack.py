#!/usr/bin/env python3
"""Converts icons from a Minecraft resource pack into FindCraft's item SVGs (public/items/*.svg).
Usage: python3 tools/import_pack.py /path/to/unzipped/pack
The pack used: "Crystal PvP LT3 Essentials v26" (from Texture-Packs.com), supplied by the site owner, who chose to use it.
It has no published licence; it is built on Minecraft textures. To drop it again, run `python3 tools/make_items.py` (original drawings)."""
import os, sys
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from make_items import Img, OUT

pack = sys.argv[1]
T = os.path.join(pack, "assets", "minecraft", "textures")

def load(rel, frame=None):
    im = Image.open(os.path.join(T, rel)).convert("RGBA")
    if frame is not None: im = im.crop((0, 0, im.size[0], im.size[0]))      # first frame of an animated strip
    return im

def to_svg(name, im, tint=None):
    out = Img(*im.size)
    for y in range(im.size[1]):
        for x in range(im.size[0]):
            r, g, b, a = im.getpixel((x, y))
            if a < 40: continue
            if tint: r, g, b = r * tint[0] // 255, g * tint[1] // 255, b * tint[2] // 255
            out.put(x, y, f"#{r:02x}{g:02x}{b:02x}")
    open(os.path.join(OUT, name + ".svg"), "w").write(out.svg()); print("imported", name, im.size)

ITEMS = {"sword": "item/iron_sword.png", "spear": "item/netherite_spear.png", "trident": "item/trident.png", "wind-charge": "item/wind_charge.png",
         "elytra": "item/elytra.png", "ender-pearl": "item/ender_pearl.png", "nether-star": "item/nether_star.png", "book": "item/book.png",
         "diamond": "item/diamond.png", "pickaxe-icon": "item/diamond_pickaxe.png", "heart": "gui/sprites/hud/heart/full.png",
         "heart-empty": "gui/sprites/hud/heart/container.png", "food": "gui/sprites/hud/food_full.png", "food-empty": "gui/sprites/hud/food_empty.png",
         "poppy": "block/poppy.png", "dandelion": "block/dandelion.png"}
for name, rel in ITEMS.items():
    if os.path.exists(os.path.join(T, rel)): to_svg(name, load(rel))
to_svg("golden-apple", load("item/golden_apple.png", frame=0))

# oak tree built from the pack's log and (green-tinted) leaf blocks, 3x2 leaf tiles on a 1x2 trunk
log, leaves = load("block/oak_log.png"), load("block/oak_leaves.png")
tree = Image.new("RGBA", (48, 64), (0, 0, 0, 0))
for tx in range(3):
    for ty in range(2): tree.paste(leaves, (tx * 16, ty * 16))
for ty in range(2): tree.paste(log, (16, 32 + ty * 16))
to_svg("oak-tree", tree, tint=(175, 255, 105))

# mace = the pack's heavy-core block (head) on the pack's rod texture (handle); the pack has no flat mace or totem image
core = load("block/heavy_core.png")
rod = load("item/blaze_rod.png") if os.path.exists(os.path.join(T, "item/blaze_rod.png")) else None
if rod is not None:                                              # breeze-rod colours: recolour the rod's light/dark pattern to pale tan
    for y in range(16):
        for x in range(16):
            r, g, b, a = rod.getpixel((x, y))
            if a:
                v = (r + g + b) / 3 / 255
                rod.putpixel((x, y), (int(150 + 105 * v), int(112 + 100 * v), int(50 + 80 * v), a))
if rod is not None:
    m = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    m.paste(rod, (-2, 3), rod)                                   # rod shifted down-left, handle end stays in frame
    head = core.resize((9, 9), Image.BOX)
    m.paste(head, (6, 0), head)
    to_svg("mace", m)
    vr = rod.rotate(45, resample=Image.NEAREST, expand=False)   # planted: vertical rod + big head
    shaft = Image.new("RGBA", (16, 32), (0, 0, 0, 0))
    cols = [rod.getpixel((x, y)) for x in range(16) for y in range(16) if rod.getpixel((x, y))[3] > 200]
    mid = sorted(cols, key=lambda c: sum(c[:3]))
    lo, md, hi = mid[len(mid) // 6], mid[len(mid) // 2], mid[-len(mid) // 6]
    for y in range(13, 32):
        for x, c in zip((6, 7, 8, 9), (hi, md, md, lo)): shaft.putpixel((x, y), c)
    big = core.resize((12, 12), Image.BOX); shaft.paste(big, (2, 2), big)
    to_svg("mace-planted", shaft)
