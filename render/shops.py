# The neighbors, 40 m apart so none lights another: six shop fronts, each 15 m wide with its front at y = 0, and a car.
# Run through bake.py, which first loads the tools and materials from street.py.
KINDS = ['COFFEE', 'BOOKS', 'REPAIR', 'LAUNDRY', 'FLOWERS', 'CLOSED', 'CAR']
green = worn('painted wood', (.008, .030, .022), (.020, .062, .044), 2.4, (.25, .5), .006, (6, 6, .8), .4); navy = worn('blue wood', (.008, .014, .040), (.020, .032, .085), 2.4, (.25, .5), .006, (6, 6, .8), .4); blush = worn('pink plaster', (.13, .055, .065), (.26, .13, .14), .7, (.45, .8), .012)
white_tile = grid('white tiles', (.42, .47, .50), (.52, .56, .58), (.10, .11, .12), (.2, .2), (.08, .3), .006, bump=.005); shutter_m = worn('shutter', (.055, .062, .078), (.13, .14, .165), 1.2, (.3, .6), .004, metal=.6); warmwall, coldwall = plain('warm wall', (.42, .27, .15), .8), plain('cold wall', (.34, .42, .46), .7)
floor_m = worn('shop floor', (.10, .07, .05), (.18, .13, .09), 1.5, (.2, .5), .004); rubber = plain('rubber', (.015, .015, .017), .7); chrome = plain('chrome', (.55, .56, .58), .15, 1.0)

def shell(name, i, wall, trim, h, inner, tone, power, sign, riser=.55, door=4.9, split=(-6.6, -3.45, -.3, 2.85), band=(.02, .022, .028)):
    """Everything the shops share: walls, window, door, sign, and the room with its light."""
    group(i * 40, 0, 0, 0); top = 3.75; a, b = split[0], split[-1]; m, w = (a + b) / 2, b - a
    box(0, .2, (h + 4.75) / 2, 15, .4, h - 4.75, wall, .02); box(0, 0, h - .08, 15.1, .7, .16, concrete, .03); box(0, 2.7, h - .3, 15, 4.9, .1, concrete, 0)
    for x in (-7.2, 7.2): box(x, .12, 2.4, .6, .45, 4.8, wall, .02)
    for s in (-1, 1): box(s * 7.42, 2.6, h / 2, .16, 4.9, h, wall, 0)
    box(m, .08, riser / 2, w + .3, .3, riser, trim, .02); box(m, .02, riser + .03, w + .4, .42, .06, trim, .01); box((b + door - .85) / 2, .1, 2, door - .85 - b, .3, 4, trim, .02); box((door + .85 + 6.9) / 2, .1, 2, 6.9 - door - .85, .3, 4, trim, .02)
    for x in split: box(x, .06, (riser + top) / 2, .11, .18, top - riser, trim, .015)
    box(m, .06, 3.1, w, .12, .07, trim, .01); box(0, .08, 3.95, 14, .34, .42, trim, .02)
    box(0, -.04, 4.42, 13.9, .28, .62, plain('band ' + name, band, .4), .02)  # the band that carries the name
    # room
    box(0, 4.6, 2, 14, .1, 4, inner, 0); box(0, 2.4, 3.98, 14, 4.6, .06, inner, 0); box(0, 2.4, .1, 14, 4.6, .1, floor_m, 0)
    for s in (-1, 1): box(s * 7.0, 2.4, 2, .1, 4.6, 4, inner, 0)
    l = lamp(0, 2.2, 3.85, 1, tone, power); l.data.shape = 'RECTANGLE'; l.data.size = 12; l.data.size_y = 2.5
    l = lamp(0, -.45, 3.3, 1, tone, power * .16, (rad(12), 0, 0)); l.data.shape = 'RECTANGLE'; l.data.size = 12; l.data.size_y = .3
    # door, half glass
    for s in (-1, 1): box(door + s * .72, .08, 1.95, .16, .1, 3.6, trim, .01)
    for z, t in ((.45, .6), (3.65, .2), (1.75, .1)): box(door, .08, z, 1.3, .09, t, trim, .01)
    box(door + .55, .0, 1.6, .035, .07, .6, chrome, .01)
    # name, and a sign that sticks out over the pavement
    if sign: words(name, -2.4, -.21, 4.42, .5, [light('s', sign, 1.25), dark], .025, len(name) * .47); l = lamp(-2.4, -.75, 4.5, 1, sign, 55, (rad(90), 0, 0)); l.data.shape = 'RECTANGLE'; l.data.size = len(name) * .5; l.data.size_y = .5; g = lamp(-2.4, -.5, 5.2, 1, sign, 9, (rad(125), 0, 0)); g.data.shape = 'RECTANGLE'; g.data.size = len(name) * .6; g.data.size_y = .3
    # clutter on the wall
    tube([(-7.05, -.16, .1), (-7.05, -.16, h - .2)], .05, dark); [box(-7.05, -.1, z, .17, .13, .04, steel, 0) for z in (1.4, 3.6, h - .6)]; hang((-7.4, -.06, h - .5), (7.4, -.06, h - .35), .22, .012); box(5.6, 1.4, h + .3, 1.6, 1.4, .9, steel, .03); box(-4.4, 2, h + .2, 1.1, 1.1, .7, dark, .03)
    box(2.6, -.33, h - 1.25, 1.05, .5, .72, plain('unit', (.34, .34, .33), .5), .03); turned(2.5, -.585, h - 1.25, [(0, 0), (.27, 0), (.29, .015), (.29, -.02)], black, 20, (rad(90), 0, 0))
    return m, w
def blade(name, sign, z=5.95, tall=2.5):
    box(6.35, -.75, z, .16, .72, tall, dark, .03); [box(6.35, -.2, z + s * tall * .36, .05, .5, .05, steel, 0) for s in (-1, 1)]
    for s in (-1, 1):
        for i, ch in enumerate(name): o = words(ch, 6.35 + s * .1, -.75, z + tall / 2 - .16 - (i + .5) * (tall - .3) / len(name), .34, [light('s', sign, 1.25)], .004); o.rotation_euler = (rad(90), 0, rad(90 * s))
        [box(6.35 + s * .085, -.75 + q * .33, z, .01, .025, tall - .1, light('edge', sign, 1.2), 0) for q in (-1, 1)]
def canopy(mat, x0, x1, out=1.15, z=4.05, drop=.55, stripes=None):
    n = 26; v, f = [], []
    for k in range(n + 1):
        x = x0 + (x1 - x0) * k / n; dip = .035 * abs(math.sin(math.pi * k / 2)); v += [(x, -.12, z), (x, -out * .55, z - drop * .5 - dip), (x, -out, z - drop), (x, -out - .01, z - drop - .2 - .03 * (k % 2))]
    for part in range(2 if stripes else 1): mesh('awning', v, [(4 * k + j, 4 * k + j + 1, 4 * k + j + 5, 4 * k + j + 4) for k in range(n) for j in range(3) if not stripes or k % 2 == part], stripes if part else mat)
    for x in (x0, (x0 + x1) / 2, x1): tube([(x, -.1, z - drop - .1), (x, -out, z - drop)], .015, dark)
def pendant(x, y, z, tone, shade=black):
    tube([(x, y, 3.95), (x, y, z + .2)], .008, black); turned(x, y, z, [(.2, 0), (.17, .08), (.04, .2), (0, .21)], shade, 12); turned(x, y, z - .01, [(0, 0), (.06, .02), (0, .1)], light('b', tone, 9), 8)
def rows(x0, x1, y, zs, deep, wide_, tall_, colors, gap=.02, fill=1.0, wood_=roomwood):
    for z in zs:
        box((x0 + x1) / 2, y, z, x1 - x0, deep + .04, .04, wood_, 0); x = x0 + .04
        while x < x1 - .06:
            w = R.uniform(*wide_); h = R.uniform(*tall_)
            if R.random() < fill and x + w < x1: box(x + w / 2, y - .01, z + .02 + h / 2, w * .94, deep * R.uniform(.7, .95), h, R.choice(colors), 0)
            x += w + gap * R.random()
def paints(name, cols, rough=.6): return [plain(f'{name} {i}', c, rough) for i, c in enumerate(cols)]
def bush(x, y, z, h, n, mat, spread=.4, blossom=None):
    for i in range(n):
        a = R.uniform(0, TAU); l = h * R.uniform(.6, 1); s = R.uniform(.3, 1) * spread; px, py = -math.sin(a) * .045, math.cos(a) * .045; p1 = (x + math.cos(a) * s * .5, y + math.sin(a) * s * .5, z + l * .7); p2 = (x + math.cos(a) * s, y + math.sin(a) * s, z + l)
        mesh('leaf', [(x, y, z), (p1[0] - px, p1[1] - py, p1[2]), (p1[0] + px, p1[1] + py, p1[2]), p2], [(0, 1, 2), (1, 3, 2)], mat)
        if blossom: r = R.uniform(.045, .085); turned(*p2, [(0, -r * .5), (r, 0), (r * .5, r * .6), (0, r * .45)], R.choice(blossom), 6, (R.uniform(-.5, .5), R.uniform(-.5, .5), 0))
def pot(x, y, r, h, mat): turned(x, y, 0, [(r * .75, 0), (r, h), (r * .88, h), (r * .8, h - .05), (0, h - .05)], mat, 12)
def stands(x, y, coat, cook=False):
    person(x, y, .88, coat, cook); m = plain('trousers', (.02, .022, .03), .8)
    for s in (-1, 1): tube([(x + s * .09, y, .92), (x + s * .10, y + .02, .48), (x + s * .11, y, .05)], .075, m); ball(x + s * .11, y + .05, .04, .055, .13, .045, black)
def sits(x, y, coat, h=.62):
    person(x, y, h, coat); turned(x, y, h - .08, [(0, .06), (.18, .06), (.18, 0), (0, 0)], roomwood, 12); tube([(x, y, 0), (x, y, h - .06)], .025, dark); turned(x, y, 0, [(.2, 0), (.03, .04)], dark, 10)
    for s in (-1, 1): tube([(x + s * .1, y + .05, h + .02), (x + s * .13, y + .4, h - .03), (x + s * .13, y + .42, max(.05, h - .45))], .07, plain('trousers', (.02, .022, .03), .8))
def table(x, y):
    turned(x, y, .72, [(0, .03), (.36, .03), (.36, 0), (0, 0)], roomwood, 16); tube([(x, y, 0), (x, y, .72)], .025, dark); turned(x, y, 0, [(.2, 0), (.03, .04)], dark, 10)
    for s in (-1, 1): turned(x + s * .62, y + .05, .42, [(0, .04), (.17, .04), (.17, 0), (0, 0)], roomwood, 12); [tube([(x + s * .62 + .13 * math.cos(q), y + .05 + .13 * math.sin(q), 0), (x + s * .62, y + .05, .42)], .012, dark) for q in (.5, 2.6, 4.7)]

# ---------- coffee ----------
tone = (1, .66, .36); m, w = shell('COFFEE', 0, brick, green, 6.6, warmwall, tone, 330, (1, .30, .38)); canopy(plain('green cloth', (.012, .06, .042), .7), -6.9, 3.1, stripes=cream); blade('COFFEE', (1, .30, .38))
box(-1.4, 2.9, .62, 7, .6, 1.1, roomwood, .02); box(-1.4, 2.85, 1.2, 7.2, .75, .06, floor_m, .01); box(.6, 2.95, 1.5, 1.0, .5, .52, chrome, .05); [turned(.35 + i * .25, 2.68, 1.32, [(0, 0), (.04, 0), (.045, .09), (0, .08)], cream, 8) for i in range(3)]
box(-3.4, 2.75, 1.5, 1.5, .5, .55, plain('case', (.5, .42, .3), .2), .03); [turned(-3.9 + i * .3, 2.48, 1.3 + .22 * (i % 2), [(0, 0), (.09, .01), (.1, .06), (0, .1)], plain('cake', c, .6), 8) for i, c in enumerate(((.35, .16, .05), (.5, .3, .12), (.25, .08, .04), (.55, .4, .25)))]
rows(-5.6, 3.6, 4.35, (2.1, 2.7, 3.25), .26, (.1, .2), (.14, .36), paints('jar', ((.62, .5, .36), (.22, .10, .05), (.7, .64, .54), (.12, .06, .04), (.36, .2, .1))), .1, .85); [box(-4.4 + i * 1.7, 4.5, 3.0, 0, 0, 0, black, 0) for i in range(0)]
[pendant(-5.6 + i * 1.6, 2.2, 2.75, tone) for i in range(6)]; stands(-1.0, 3.6, (.05, .07, .06), True); sits(-2.4, 2.1, (.12, .03, .03), .72); sits(.9, 2.1, (.03, .05, .11), .72); sits(-5.4, 1.2, (.12, .10, .08), .46); table(-5.4, 1.75); table(1.8, -1.0); table(-3.6, -1.05); pot(6.4, -.45, .22, .5, concrete); bush(6.4, -.45, .45, .8, 22, leaf); pot(-6.5, -.5, .22, .5, concrete); bush(-6.5, -.5, .45, .7, 20, leaf)
# ---------- books ----------
tone = (1, .74, .46); m, w = shell('BOOKS', 1, plaster, navy, 7.2, warmwall, tone, 330, (.16, .72, 1), band=(.008, .013, .035)); blade('BOOKS', (.16, .72, 1), 5.9)
bk_ = paints('book', ((.30, .045, .03), (.55, .40, .22), (.03, .14, .18), (.42, .19, .07), (.10, .05, .17), (.62, .56, .44), (.05, .11, .05), (.45, .33, .05), (.02, .03, .07)))
rows(-6.8, 6.8, 4.35, (.35, .85, 1.35, 1.85, 2.35, 2.85, 3.35), .3, (.07, .17), (.27, .42), bk_, .03); [box(x, 4.3, 2, .07, .4, 3.9, roomwood, 0) for x in (-6.85, -4.5, -2.2, .1, 2.4, 4.7, 6.85)]
box(-1.9, .75, .72, 8.8, .7, .06, roomwood, .01)
for i in range(13):
    x = -5.9 + i * .66; z = .76
    if i % 3 == 2: o = box(x, .75, z + .2, .3, .05, .4, R.choice(bk_), 0, (rad(-14), 0, 0)); continue
    for _ in range(R.randint(2, 5)): t = R.uniform(.05, .09); box(x, .75, z + t / 2, R.uniform(.28, .38), R.uniform(.22, .28), t, R.choice(bk_), 0, (0, 0, R.uniform(-.25, .25))); z += t
[pendant(-5 + i * 2.2, 2.2, 2.9, tone, cream) for i in range(5)]; stands(-3.4, 3.4, (.12, .05, .05)); stands(1.3, 3.2, (.05, .08, .11)); box(1.6, -.55, .5, 1.5, .5, .06, roomwood); rows(.9, 2.3, -.55, (.55,), .4, (.06, .14), (.2, .32), bk_); [tube([(1.6 + s * .7, -.55, 0), (1.6 + s * .7, -.55, .95)], .02, dark) for s in (-1, 1)]; pot(6.45, -.4, .2, .45, navy); bush(6.45, -.4, .4, .8, 20, leaf)
# ---------- repair ----------
tone = (.55, .86, 1); m, w = shell('REPAIR', 2, concrete, dark, 6.3, coldwall, tone, 230, (.02, .70, 1)); blade('REPAIR', (.02, .70, 1), 5.7); box(-1.9, -.28, 3.9, 9.6, .42, .42, shutter_m, .1); scr = [light(f'scr {i}', c, .55) for i, c in enumerate(((.05, .75, 1), (.02, .3, .65), (1, .1, .4), (.5, .8, .9), (.05, .9, .5)))]; kit = paints('kit', ((.02, .022, .028), (.05, .055, .065), (.25, .26, .27), (.10, .02, .02)))
for z in (1.0, 1.75, 2.5, 3.2):
    box(0, 4.3, z, 13, .5, .04, steel, 0); x = -6.4
    while x < 6: w_ = R.uniform(.25, .75); h_ = R.uniform(.24, .55); box(x + w_ / 2, 4.25, z + h_ / 2, w_, .3, h_, R.choice(kit), .015); R.random() < .7 and box(x + w_ / 2, 4.09, z + h_ / 2 + .01, w_ - .09, .01, h_ - .11, R.choice(scr), 0); x += w_ + R.uniform(.03, .2)
box(-2.4, 1.5, .95, 7.2, .8, .07, steel, .01); [box(-2.4 + s * 3.4, 1.5, .5, .08, .7, .9, steel, 0) for s in (-1, 1)]; [box(-5.4 + i * .75, 1.45, 1.05 + .05 * (i % 2), .34, .26, .10 + .1 * (i % 2), R.choice(kit), .01) for i in range(9)]; [tube([(x, 1.8, 1), (x + .12, 1.7, 1.5), (x - .15, 1.45, 1.62)], .014, dark) or turned(x - .15, 1.45, 1.55, [(.08, 0), (.03, .1), (0, .11)], light('desk', (1, .85, .6), 7), 10) for x in (-4.7, -1.3)]
stands(-3.6, 2.3, (.08, .10, .14), True); stands(-.6, 2.3, (.16, .05, .04), True); [box(x, 2.2, 3.85, 2.2, .1, .05, light('tube', tone, 7), 0) for x in (-4.5, -1, 2.5)]; box(6.45, -.35, .35, .6, .45, .7, kit[1], .03); crate(5.9, -.55, 0, (.02, .12, .30), .2)
# ---------- laundry ----------
tone = (.74, .90, 1); m, w = shell('LAUNDRY', 3, white_tile, steel, 6.0, white_tile, tone, 230, (.30, .42, 1), riser=.4, band=(.015, .02, .06)); blade('LAUNDRY', (.30, .42, 1), 5.6, 2.7); body = plain('washer', (.55, .58, .60), .3, Coat_Weight=.4)
for r_ in range(2):
    for i in range(8):
        x = -5.9 + i * 1.18; z = .7 + r_ * 1.22; box(x, 3.9, z, 1.1, .9, 1.16, body, .03); turned(x, 3.44, z - .06, [(.27, 0), (.30, .05), (.37, .05), (.38, -.01)], chrome, 20, (rad(90), 0, 0)); turned(x, 3.46, z - .06, [(0, 0), (.28, 0)], light('drum', R.choice([(.05, .25, .5), (.03, .12, .25), (.02, .05, .1), (.25, .1, .3)]), .35), 16, (rad(90), 0, 0)); box(x, 3.44, z + .45, .9, .02, .14, kit[1], 0); box(x + .3, 3.42, z + .45, .1, .01, .05, scr[R.choice([0, 0, 2, 4])], 0)
box(-1.8, 1.5, .45, 5, .5, .08, roomwood, .01); [box(-1.8 + s * 2.2, 1.5, .2, .08, .4, .4, steel, 0) for s in (-1, 1)]; sits(-2.9, 1.5, (.18, .05, .08), .50); stands(1.6, 2.9, (.05, .09, .15)); [box(x, 1.5, .72, .55, .4, .36, plain('basket', c, .6), .04) for x, c in ((-.9, (.5, .52, .55)), (.0, (.04, .18, .35)))]; [box(x, 2.3, 3.88, 2.8, .12, .06, light('tube', tone, 7), 0) for x in (-4.6, -.6, 3.4)]; pot(-6.5, -.45, .2, .45, steel); bush(-6.5, -.45, .4, .6, 16, leaf)
# ---------- flowers ----------
tone = (1, .78, .62); m, w = shell('FLOWERS', 4, blush, green, 6.4, warmwall, tone, 330, (1, .16, .42)); canopy(plain('rose cloth', (.34, .05, .10), .7), -6.9, 3.1, 1.0); blade('FLOWERS', (1, .16, .42), 5.8, 2.7); petals = paints('petal', ((.75, .06, .16), (.8, .45, .5), (.85, .75, .62), (.8, .28, .03), (.4, .06, .35), (.85, .55, .06)), .55); zinc = plain('zinc', (.28, .30, .32), .35, .8)
for z, y, n in ((1.0, 4.2, 12), (2.0, 4.3, 12)):
    box(-.4, y, z, 12.5, .5, .05, roomwood, 0)
    for i in range(n): x = -6.2 + i * 1.02; turned(x, y - .05, z, [(.12, 0), (.16, .3), (0, .28)], zinc, 8); bush(x, y - .05, z + .25, .5, 7, leaf, .26, [petals[i % 6], petals[(i + 1) % 6]])
for i in range(8): x = -6.0 + i * 1.15; turned(x, .95, .3, [(.13, 0), (.18, .38), (0, .34)], zinc, 10); bush(x, .95, .62, .62, 9, leaf, .3, [petals[(i * 2) % 6]])
for i, x in enumerate((-6.3, -5.65, -4.9, -.4, .4, 1.15, 1.95, 6.45)): turned(x, -.55 - .2 * (i % 2), 0, [(.14, 0), (.2, .42), (0, .38)], zinc, 10); bush(x, -.55 - .2 * (i % 2), .36, .62, 12, leaf, .34, [petals[(i * 3 + 1) % 6], petals[(i * 3) % 6]])
stands(-2.2, 2.6, (.05, .12, .08), True); stands(.9, 2.2, (.18, .13, .09)); [pendant(-5 + i * 2.0, 2.2, 2.9, tone) for i in range(5)]; hang((-6.8, -.25, 3.3), (3.0, -.25, 3.35), .25, .01)
# ---------- closed ----------
m, w = shell('CLOSED', 5, plaster, dark, 5.8, black, (.4, .5, .9), 1, None)
for z in range(28): box(-.8, -.02 - .02 * (z % 2), .12 + z * .135, 13.2, .05, .13, shutter_m, .02)
[lamp(x, -1.1, 5.0, .4, (.55, .65, 1), 45) for x in (-5, 3.6)]; box(-.8, -.2, 3.95, 13.4, .5, .5, shutter_m, .1); [box(x, -.05, 2, .16, .16, 3.9, steel, .02) for x in (-7.3, -2.4, 2.4, 5.8)]; words('CLOSED', -2.4, -.2, 4.42, .5, [plain('dead sign', (.16, .17, .22), .5)], .025, 2.9)
for i, (c, r_) in enumerate((((.75, .05, .28), .05), ((.05, .45, .6), .04))):
    pts = [(-5.6 + i * 6.4 + 3.2 * t + .35 * math.sin(t * 19 + i), -.075, 1.7 + .85 * math.sin(t * 13 + i * 2) * (.6 + .4 * math.cos(t * 5))) for t in [k / 60 for k in range(61)]]; mesh('tag', [(p[0] + dx, p[1], p[2] + dz) for p in pts for dx, dz in ((-r_, -r_), (r_, r_))], [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(60)], plain('spray', c, .5))
for i, x in enumerate((-6.5, -1.6, -.9, 4.9)): o = wide(x, -.09, 2.0 + .1 * (i % 2), .62, .88, picture('poster', 'poster.png', .02) if i % 2 else plain('paper', (.45, .42, .35), .8)); o.rotation_euler = (0, rad(R.uniform(-5, 5)), 0)
for x, y, s in ((5.6, -.5, .34), (6.2, -.6, .3), (5.9, -1.0, .27)): ball(x, y, s * .8, s, s * .9, s * .85, rubber); turned(x, y, s * 1.55, [(.03, 0), (.07, .1), (0, .06)], rubber, 8)
box(-6.7, -.45, .45, .7, .5, .9, plain('bin', (.05, .08, .07), .5), .05)
# ---------- car, nose towards -y ----------
group(6 * 40, 0, 0, 0); paint = plain('car paint', (.16, .17, .20), .22, .4, Coat_Weight=1.0, Coat_Roughness=.03); carglass = plain('car glass', (.006, .009, .014), .04, Coat_Weight=1.0)
SEC = [(-2.22, .34, .56, .80), (-2.15, .24, .68, .88), (-1.75, .20, .80, .93), (-.95, .19, .90, .94), (0, .19, .93, .95), (.9, .19, .94, .95), (1.6, .20, .95, .93), (2.05, .24, .93, .88), (2.2, .36, .86, .80)]
def loft(sec, mat, sub=1, lean=1.0):
    ring = lambda y, lo, hi, hw: [(-hw * .82, y, lo), (-hw, y, lo + (hi - lo) * .3), (-hw * (.985 if lean == 1 else .90), y, lo + (hi - lo) * .72), (-hw * .86 * lean, y, hi - .015), (-hw * .4, y, hi + .02), (hw * .4, y, hi + .02), (hw * .86 * lean, y, hi - .015), (hw * (.985 if lean == 1 else .90), y, lo + (hi - lo) * .72), (hw, y, lo + (hi - lo) * .3), (hw * .82, y, lo)]
    v = [p for s_ in sec for p in ring(*s_)]; n = 10; f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(sec) - 1) for j in range(n)] + [tuple(range(n))[::-1], tuple(range((len(sec) - 1) * n, len(sec) * n))]
    o = mesh('loft', v, f, mat); q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = sub; o.data.shade_smooth(); return o
loft(SEC, paint, 2); loft([(-.98, .86, .92, .74), (-.55, .86, 1.16, .73), (-.12, .86, 1.36, .66), (.75, .86, 1.40, .65), (1.3, .86, 1.24, .68), (1.75, .86, .97, .72)], carglass, 2, .86); loft([(-.05, 1.29, 1.345, .50), (.35, 1.31, 1.40, .53), (.8, 1.31, 1.40, .52), (1.1, 1.24, 1.325, .50)], paint, 2, .9)
for s in (-1, 1):
    for y in (-1.38, 1.40): turned(s * .80, y, .33, [(0, s * .145), (.05, s * .15), (.07, s * .12), (.21, s * .135), (.235, s * .15), (.32, s * .14), (.335, s * .08), (.335, -s * .10)], rubber, 22, (0, rad(90), 0)); [box(s * .945, y + .13 * math.cos(q * TAU / 5), .33 + .13 * math.sin(q * TAU / 5), .012, .17, .045, chrome, 0, (q * TAU / 5, 0, 0)) for q in range(5)]; turned(s * .90, y, .33, [(.345, 0), (.40, 0), (.40, s * .03), (.345, s * .03)], black, 22, (0, rad(90), 0))
    box(s * .60, -2.13, .60, .42, .12, .075, light('head', (.82, .92, 1), 9), .02, (0, 0, s * -.28)); box(s * .62, 2.155, .72, .42, .10, .07, light('tail', (1, .012, .010), 4), .02, (0, 0, s * .2)); box(s * .98, -.62, .98, .17, .1, .1, paint, .03); box(s * .952, .15, .74, .012, .16, .03, chrome, 0)
box(0, 2.2, .72, .85, .04, .025, light('tailbar', (1, .012, .010), 3), 0); box(0, 2.21, .52, .5, .02, .12, cream, 0); box(0, -2.22, .42, 1.1, .05, .14, black, .02); box(0, -2.225, .56, .7, .03, .02, light('nose', (.82, .92, 1), 3), 0)
# ---------- the street's own light on all of them ----------
cur = None
for i in range(7):
    x = i * 40; mesh('ground', [(x - 16, -14, 0), (x + 16, -14, 0), (x + 16, 5, 0), (x - 16, 5, 0)], [(0, 1, 2, 3)], plain('wet ground', (.05, .05, .06), .25))
    for dx, c, p in ((-10, (.30, .48, 1), 1500), (10, (1, .30, .58), 1150)): lamp(x + dx, -9, 7, 5, c, p, (rad(62), 0, rad(-dx * 4.6)))
    if i == 6: lamp(x, 0, 6, 6, (.7, .8, 1), 420); lamp(x, 7, 3, 4, (1, .4, .6), 160, (rad(-75), 0, 0))
wd = bpy.data.worlds.new('w'); scene.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes['Background']; bg.inputs[0].default_value = (.035, .040, .085, 1); bg.inputs[1].default_value = 1.4
