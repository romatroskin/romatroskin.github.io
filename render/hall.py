# The data hall inside the big tower, in pieces 40 m apart: a bay of cabinets with walkways, wall panels above it,
# a free-standing cabinet tower for each step of the order, and the floor. Run through bake.py like shops.py.
KINDS = ['BAY', 'PANEL', 'NODE', 'FLOOR']
BAY = 8.4; LEVEL = 3.3; CY, MINT, VIO, ROSE = (.10, .75, 1), (.35, 1, .75), (.38, .25, 1), (1, .15, .45)
frame_m = worn('frame', (.014, .017, .024), (.05, .056, .07), 2, (.25, .5), .003, metal=.6); clad = worn('cladding', (.030, .036, .052), (.075, .085, .11), .7, (.3, .6), .006, metal=.4); grate = worn('grate', (.10, .11, .13), (.22, .23, .26), 2, (.3, .5), .003, metal=.8)
def leds(name, seed, cell, share, colors, base, row=.09, vents=False):
    """A server face: rows with slots, and small lamps, some of them on."""
    k = N(name); x = k.n('SeparateXYZ', None, i0=k.pos()); q = k.n('CombineXYZ', None, X=k.math('ADD', x.outputs[0], seed * 3.7), Y=k.math('ADD', x.outputs[2], seed * 1.9), Z=seed)
    c = k.vec('FLOOR', k.vec('MULTIPLY', q, (1 / cell, 1 / row, 1))); f = k.n('SeparateXYZ', None, i0=k.vec('FRACTION', k.vec('MULTIPLY', q, (1 / cell, 1 / row, 1)))); r_ = k.n('TexWhiteNoise', {'noise_dimensions': '3D'}, Vector=c)
    dot = k.math('MULTIPLY', k.math('LESS_THAN', k.math('ABSOLUTE', k.math('SUBTRACT', f.outputs[0], .5)), .019 / cell), k.math('LESS_THAN', k.math('ABSOLUTE', k.math('SUBTRACT', f.outputs[1], .5)), .014 / row)); on = k.math('MULTIPLY', dot, k.math('LESS_THAN', r_.outputs[0], share))
    hue = k.n('SeparateXYZ', None, i0=r_.outputs[1]).outputs[1]; col = k.n('MixRGB', None, i0=k.math('GREATER_THAN', hue, .55), i1=colors[0], i2=k.n('MixRGB', None, i0=k.math('GREATER_THAN', hue, .93), i1=colors[1], i2=colors[2]))
    slot = k.math('GREATER_THAN', k.math('ABSOLUTE', k.math('SUBTRACT', f.outputs[1], .5)), .40); stripe = k.math('LESS_THAN', k.math('FRACT', k.math('MULTIPLY', x.outputs[0], 26.0)), .45) if vents else 0.0
    dark_ = k.math('MULTIPLY', k.math('SUBTRACT', 1.0, k.math('MULTIPLY', slot, .85)), k.math('SUBTRACT', 1.0, k.math('MULTIPLY', stripe, .7) if vents else 0.0))
    return k.done(k.n('BsdfPrincipled', None, Base_Color=k.n('MixRGB', None, i0=dark_, i1=(.004, .005, .007), i2=base), Metallic=.3, Roughness=.38, Emission_Color=col, Emission_Strength=k.math('MULTIPLY', on, 2.1)))
faces = [leds('blade', 1, .11, .30, ((.05, .55, 1), MINT, ROSE), (.045, .052, .068)), leds('drives', 2, .075, .20, ((.15, .9, .6), CY, ROSE), (.08, .088, .10), .13), leds('switch', 3, .05, .26, (MINT, CY, VIO), (.028, .034, .046), .07), leds('fans', 4, .40, .35, (CY, VIO, ROSE), (.06, .066, .08), .22, True), leds('store', 5, .16, .5, (CY, CY, MINT), (.032, .037, .05), .17)]
cables = [plain(f'cable{i}', c, .5) for i, c in enumerate([(.02, .16, .30), (.30, .31, .34), (.10, .05, .30), (.02, .02, .025)])]; doorglass = plain('door', (.010, .014, .020), .08)
def cabinet(x, z, w, h, y=.0, deep=1.0):
    """Open or with a glass door: a stack of servers in a steel frame."""
    for s in (-1, 1): box(x + s * (w / 2 - .03), y, z + h / 2, .06, .10, h, frame_m, 0)
    box(x, y, z + h - .05, w, .10, .10, frame_m, 0); box(x, y, z + .05, w, .10, .10, frame_m, 0); q = z + .10
    while q < z + h - .16:
        t = min(R.choice([.18, .27, .27, .36, .54, .72]), z + h - .10 - q); m = R.choice(faces) if R.random() > .08 else frame_m; box(x, y + .06 + R.uniform(0, .03), q + t / 2, w - .12, .06, t - .012, m, 0); q += t
    if R.random() < .3: k0 = R.uniform(.3, .7) * h; [tube([(x - w * .3 + i * .05, y - .02, z + h - .1), (x - w * .3 + i * .05 + R.uniform(-.03, .03), y - .07, z + h * .6), (x + R.uniform(-.2, .2), y - .03, z + k0)], .011, R.choice(cables[:3])) for i in range(4)]
def walkway(z, x0, x1, y0=-1.25):
    m = (x0 + x1) / 2; w = x1 - x0; box(m, y0 / 2, z, w, -y0, .07, grate, 0); box(m, y0, z - .06, w, .08, .20, frame_m, 0)
    for h in (.5, 1.0): box(m, y0 + .04, z + h, w, .035, .035, grate, 0)
    for k in range(5): box(x0 + w * k / 4 + (.02 if k == 0 else -.02 if k == 4 else 0), y0 + .04, z + .5, .04, .04, 1.0, grate, 0)
    box(m, y0 + .16, z - .06, w, .05, .03, light('strip', (.62, .86, 1), 5), 0); l = lamp(m, y0 + .2, z - .10, 1, (.55, .80, 1), 62, (rad(32), 0, 0)); l.data.shape = 'RECTANGLE'; l.data.size = w; l.data.size_y = .1

group(0, 0, 0, 0)
for lv in range(4):
    z = lv * LEVEL
    for c in range(9): cabinet(-BAY / 2 + .45 + .3 + c * .845, z + .08, .82, 2.75, .0 if lv < 3 else .02)
    box(0, .10, z + 3.06, BAY, .3, .46, frame_m, 0)
    # cable tray under the next level
    box(0, -.20, z + 2.95, BAY, .34, .03, grate, 0); [tube([(-BAY / 2, -.10 - .045 * i, z + 3.0 + .02 * (i % 2)), (-1, -.10 - .045 * i, z + 2.995), (BAY / 2, -.10 - .045 * i, z + 3.0 + .02 * (i % 2))], .021, cables[i % 4]) for i in range(5)]
    if lv: walkway(z, -BAY / 2, BAY / 2)
box(-BAY / 2 + .15, -.12, LEVEL * 2, .30, .55, LEVEL * 4, clad, 0); box(-BAY / 2 + .15, -.405, LEVEL * 2, .05, .02, LEVEL * 4, light('edge', CY, 2.2), 0); box(BAY / 2 - .06, .0, LEVEL * 2, .12, .2, LEVEL * 4, frame_m, 0)
person(1.4, -.62, LEVEL + .92, (.05, .09, .16)); [tube([(1.4 + s * .09, -.62, LEVEL + .95), (1.4 + s * .11, -.60, LEVEL + .08)], .075, plain('trousers', (.02, .022, .03), .8)) for s in (-1, 1)]
l = lamp(0, -5, .4, 1, (.25, .55, 1), 140, (rad(100), 0, 0)); l.data.shape = 'RECTANGLE'; l.data.size = BAY; l.data.size_y = .5

group(40, 0, 0, 0); H_ = 14.0; box(0, .3, H_ / 2, BAY, .1, H_, clad, 0)  # panels, ribs, ducts and a light line
for i in range(4):
    for j in range(5): box(-BAY / 2 + BAY / 4 * (i + .5), .18, H_ / 5 * (j + .5), BAY / 4 - .06, .12, H_ / 5 - .06, clad if (i * 3 + j) % 4 else frame_m, .02)
for x in (-BAY / 2 + .2, 0): box(x, -.05, H_ / 2, .34, .5, H_, frame_m, .02)
box(-BAY / 2 + .2, -.31, H_ / 2, .06, .02, H_, light('edge', CY, 2.0), 0); [tube([(1.6 + q * .34, -.05, 0), (1.6 + q * .34, -.05, H_)], .11, grate) for q in range(3)]; [box(1.95, -.05, H_ / 5 * j + .1, 1.2, .3, .08, frame_m, 0) for j in range(5)]
for j in (1, 3): box(-2.1, .08, H_ / 5 * (j + .5), 1.3, .06, .34, light('port', (.60, .84, 1), 2.4), 0); l = lamp(-2.1, -.3, H_ / 5 * (j + .5), 1, (.55, .8, 1), 55, (rad(-90), 0, 0)); l.data.shape = 'RECTANGLE'; l.data.size = 1.3; l.data.size_y = .4; l = lamp(-2.1, -1.4, H_ / 5 * (j + .5), 1.2, (.5, .75, 1), 40, (rad(90), 0, 0))

group(80, 0, 0, 0); NW, ND = 3.8, 3.0  # stands on its own, seen from the front and both sides; its front at y = 0
for lv in range(3):
    z = .15 + lv * 2.95
    for c in range(4): cabinet(-1.41 + c * .94, z, .92, 2.72)
    for s in (-1, 1):
        for c in range(3): box(s * 1.86, .55 + c * .95, z + 1.36, .06, .90, 2.68, clad, .015); box(s * 1.90, .55 + c * .95, z + 1.36, .02, .5, 1.9, faces[3], 0)
    box(0, 1.5, z + 2.83, NW + .16, ND + .16, .20, frame_m, .02); box(0, -.10, z + 2.83, NW, .02, .035, light('strip', (.62, .86, 1), 4), 0); l = lamp(0, -.45, z + 2.8, 1, (.55, .80, 1), 30, (rad(22), 0, 0)); l.data.shape = 'RECTANGLE'; l.data.size = NW; l.data.size_y = .2
box(0, 1.5, .08, NW + .3, ND + .3, .16, frame_m, .02); box(0, 1.5, 9.05, NW, ND, .1, clad, 0); box(0, .10, 9.75, 4.9, .22, 1.15, frame_m, .03); [box(s * 2.0, .3, 9.2, .1, .1, .5, grate, 0) for s in (-1, 1)]; [tube([(x, 1.2 + .2 * i, 9.1), (x + .1, 1.3 + .2 * i, 9.8), (x + .5, 1.8 + .2 * i, 9.12)], .05, cables[i % 4]) for i, x in enumerate((-1.2, -.6, .2, .7, 1.1))]
[lamp(s * 6, 1, 5, 3, c, 130, (rad(90), 0, rad(90 * s))) for s, c in ((-1, (.35, .5, 1)), (1, (.25, .75, 1)))]

group(120, 0, 0, 0); tile_m = worn('floor tile', (.040, .046, .058), (.085, .094, .115), 1.3, (.12, .4), .002, wet=.3); lit_m = light('under', (.25, .75, 1), 1.1)  # 21 by 8.4 m of raised floor
for i in range(-9, 9):
    for j in range(7):
        x, y = (i + .5) * 1.2, (j - 3) * 1.2; hot = i in (-7, 6) or (i in (-2, 1) and j % 3 == 1)
        if hot: box(x, y, -.05, 1.18, 1.18, .02, lit_m, 0); [box(x, y - .55 + q * .11, -.01, 1.16, .05, .02, grate, 0) for q in range(11)]
        else: box(x, y, -.02, 1.185, 1.185, .04, tile_m, 0)
        if hot and j % 2: lamp(x, y, .02, .9, (.25, .72, 1), 5, (rad(180), 0, 0))
box(0, 0, -.12, 21.8, 8.6, .02, black, 0)
for s in (-1, 1): l = lamp(s * 10.2, 0, 3.2, 1, (.55, .8, 1), 190, (0, rad(35 * s), 0)); l.data.shape = 'RECTANGLE'; l.data.size = .3; l.data.size_y = BAY
cur = None
for i in range(4): x = i * 40; lamp(x, -12, 14, 8, (.45, .50, .95), 1500 if i < 3 else 500, (rad(52), 0, 0)); lamp(x + 7, -9, 5, 4, (.55, .30, 1), 240, (rad(75), 0, rad(38)))
wd = bpy.data.worlds.new('w'); scene.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes['Background']; bg.inputs[0].default_value = (.030, .040, .075, 1); bg.inputs[1].default_value = 1.0
