# Rooms and wall pieces for the towers, saved as picture sheets. The site draws the light, the depth and the balconies live.
# blender -b --factory-startup -P render/towers.py -- render/street outdir size samples rooms|walls
import sys, os
argv = sys.argv[sys.argv.index('--') + 1:]; DIR0, OUT0, SIZE, SPP, SET = argv[0], argv[1], int(argv[2]), int(argv[3]), argv[4]
os.makedirs(OUT0, exist_ok=True); here = os.path.dirname(os.path.abspath(__file__)); src = open(f'{here}/street.py').read(); shops = open(f'{here}/shops.py').read()
setup = src[src.index("scene.render.engine = 'CYCLES'"):src.index('r.filepath = OUT')]
src = src[:src.index('# ---------- the ramen shop')] + shops[shops.index('def rows('):shops.index('def table(')] + setup
sys.argv = ['x', '--', DIR0, 'x', str(SIZE), str(SIZE), str(SPP)]; exec(compile(src, 'street.py', 'exec'), globals())
cy.use_adaptive_sampling = True; scene.view_settings.view_transform = 'Standard'; scene.view_settings.look = 'None'; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
wd = bpy.data.worlds.new('w'); scene.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[1].default_value = 0
cd = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cd); scene.collection.objects.link(co); scene.camera = co; co.rotation_euler = (rad(90), 0, 0); cd.clip_end = 100
def shoot(name): r.filepath = f'{OUT0}/{name}.png'; bpy.ops.render.render(write_still=True)
def strip(x, y, z, w, d, tone, power, rot=(0, 0, 0)): l = lamp(x, y, z, 1, tone, power, rot); l.data.shape = 'RECTANGLE'; l.data.size = w; l.data.size_y = d; return l
WARM, AMBER, WHITE, COOL, BLUE = (1, .66, .36), (1, .50, .20), (1, .88, .74), (.78, .90, 1), (.25, .45, 1)

if SET == 'rooms':  # 3.6 wide, 3 high, 3.5 deep, with the window at y = 0; x runs from -1.8 to 1.8
    W, H, D = 3.6, 3.0, 3.5
    cream_w, sage, clay, grey, navy_w = plain('w1', (.55, .47, .36), .8), plain('w2', (.24, .30, .24), .8), plain('w3', (.42, .20, .13), .8), plain('w4', (.42, .44, .46), .8), plain('w5', (.09, .12, .22), .8)
    oak, lino, pale, sofa1, sofa2, linen, screen_off = worn('oak', (.12, .06, .03), (.24, .13, .07), 2, (.3, .5), .003), plain('lino', (.16, .17, .18), .5), plain('pale', (.7, .68, .62), .6), plain('s1', (.06, .12, .13), .9), plain('s2', (.28, .13, .07), .9), plain('linen', (.62, .55, .45), .9), plain('off', (.01, .01, .012), .2)
    books = [plain(f'b{i}', c, .7) for i, c in enumerate([(.35, .05, .04), (.05, .12, .22), (.45, .30, .10), (.08, .20, .13), (.5, .45, .36), (.12, .10, .10)])]
    def room(i, wall, floor=oak):
        group(i * 30, 0, 0, 0); box(0, D + .05, H / 2, W, .1, H, wall, 0); [box(s * (W / 2 + .05), D / 2, H / 2, .1, D, H, wall, 0) for s in (-1, 1)]; box(0, D / 2, -.05, W, D, .1, floor, 0); box(0, D / 2, H + .05, W, D, .1, pale, 0); box(0, D - .01, .06, W, .04, .12, pale, 0)
    def pend(x, y, z, tone, p, rad_=.2, shade=black): tube([(x, y, H), (x, y, z + .2)], .01, black); turned(x, y, z, [(rad_, 0), (rad_ * .8, .1), (.04, .2), (0, .21)], shade, 16); ball(x, y, z + .02, .06, .06, .06, light('bulb', tone, 14)); lamp(x, y, z - .06, .12, tone, p, kind='POINT')
    def floorlamp(x, y, tone, p): tube([(x, y, 0), (x, y, 1.45)], .015, dark); turned(x, y, 1.4, [(.2, 0), (.14, .28)], light('shade', tone, 2.6), 16); lamp(x, y, 1.55, .15, tone, p, kind='POINT')
    def frame(x, z, w, h, m): box(x, D - .02, z, w + .06, .04, h + .06, black, 0); box(x, D - .05, z, w, .02, h, m, 0)
    def couch(x, y, w, m): box(x, y, .25, w, .85, .3, m, .06); box(x, y + .36, .6, w, .2, .6, m, .08); [box(x + s * w / 2, y, .42, .18, .85, .5, m, .06) for s in (-1, 1)]; box(x - w * .3, y + .15, .55, .4, .15, .35, linen, .05, (.2, .1, 0))
    def desk(x, y, tone=COOL, on=True, m=pale): box(x, y, .74, 1.3, .7, .04, m, .005); [box(x + s * .6, y, .37, .04, .6, .72, dark, 0) for s in (-1, 1)]; box(x, y - .1, 1.12, .62, .03, .38, black, .005); box(x, y - .12, 1.12, .58, .01, .34, light('mon', tone, 1.3) if on else screen_off, 0); box(x, y - .1, .84, .06, .06, .2, dark, 0)
    def tubes(p, tone=COOL, n=2):
        for k in range(n): y = .7 + k * 1.6; box(0, y, H - .02, 1.5, .28, .03, light('strip', tone, 5), 0); strip(0, y, H - .06, 1.5, .28, tone, p)
    room(0, cream_w); couch(-.3, 2.6, 1.9, sofa1); floorlamp(1.35, 2.8, WARM, 42); frame(-.5, 1.75, .8, .55, books[2]); frame(.35, 1.7, .4, .5, books[1]); box(-.3, 1.4, .3, 1, .5, .05, oak, .01); bush(-1.5, 3, 0, 1.4, 26, leaf, .5)
    room(1, sage, lino); box(0, 3.1, .45, 3.5, .65, .9, pale, .01); box(0, 3.1, .92, 3.5, .68, .04, oak, 0); box(0, 3.3, 2.1, 3.5, .36, .7, pale, .01); [box(x, 3.11, 2.1, .01, .01, .7, dark, 0) for x in (-1.2, -.6, 0, .6, 1.2)]; strip(0, 3.1, 1.73, 3, .1, WARM, 9, (rad(-15), 0, 0)); box(1.35, 3.0, 1.0, .75, .8, 2.0, steel, .02); pend(-.2, 1.5, 1.9, WARM, 40); stands(-.5, 2.4, (.35, .08, .06)); box(-.9, 3.05, 1.05, .2, .2, .22, steel, .02)
    room(2, navy_w); box(.2, 2.6, .25, 2.0, 1.7, .4, linen, .08); box(.2, 3.4, .75, 2.1, .1, 1.1, oak, .02); [box(.2 + s * .5, 3.1, .55, .7, .4, .18, pale, .06) for s in (-1, 1)]; box(-1.4, 3.1, .3, .5, .5, .6, oak, .01); turned(-1.4, 3.1, .75, [(.17, 0), (.11, .24)], light('sh', AMBER, 3), 14); lamp(-1.4, 3, 1.1, .15, AMBER, 30, kind='POINT'); frame(.2, 2.05, 1.1, .6, books[0])
    room(3, grey); box(-.1, 3.2, .3, 2.2, .4, .5, black, .01); box(-.1, 3.25, 1.35, 1.9, .05, 1.1, light('tv', (.30, .52, 1), 2.4), 0); strip(-.1, 3.1, 1.35, 1.9, 1.1, BLUE, 40, (rad(-90), 0, 0)); person(-.55, 1.6, .55, (.05, .05, .06)); box(-.2, 1.35, .45, 2, .3, .8, sofa2, .08); rows(-1.75, -1.2, 3.3, (.5, .95, 1.4, 1.85), .25, (.03, .06), (.2, .3), books)
    room(4, clay); pend(0, 1.9, 1.75, AMBER, 58, .3, cream); box(0, 1.9, .74, 1.6, .9, .05, oak, .01); [box(s * .7, 1.9 + t * .35, .37, .06, .06, .74, oak, 0) for s in (-1, 1) for t in (-1, 1)]; sits(-.95, 1.9, (.06, .10, .18)); sits(1.0, 2.0, (.40, .33, .22)); frame(-.7, 1.8, .5, .7, pale); frame(.7, 1.8, .5, .7, pale); [ball(x, 1.8, .82, .06, .06, .05, cream) for x in (-.4, .1, .45)]
    room(5, cream_w); rows(-1.7, 1.0, 3.3, (.1, .5, .9, 1.3, 1.7, 2.1), .3, (.03, .07), (.2, .33), books, .02, .85, oak); pend(.9, 1.6, 2.1, WARM, 45, .25, cream); box(1.0, 2.4, .35, .8, .8, .35, sofa2, .08); box(1.0, 2.75, .75, .8, .2, .7, sofa2, .08); [bush(x, .5, .0, h, 22, leaf, .4) for x, h in ((-1.4, 1.3), (-.9, .8))]
    room(6, grey, lino); tubes(48); desk(-.9, 1.3); desk(.8, 1.3, (.9, .95, 1)); desk(-.8, 2.8, on=False); sits(.8, .75, (.12, .16, .24)); rows(-.2, 1.7, 3.3, (.1, .6, 1.1, 1.6), .3, (.05, .09), (.28, .34), [pale, grey, navy_w], .0, .9, pale)
    room(7, pale, lino); tubes(40, WHITE); box(0, 2, .74, 2.4, 1.0, .05, oak, .01); box(0, 2, .37, .5, .5, .7, dark, 0); [sits(x, 2.4, c, .5) for x, c in ((-.8, (.05, .06, .09)), (.1, (.35, .33, .3)), (.85, (.10, .14, .2)))]; frame(0, 1.75, 1.7, .95, light('slide', (.8, .92, 1), 1.3))
    room(8, grey, lino); tubes(20, COOL, 1); [box(x, 2.9, 1.1, .75, .9, 2.2, black, .01) for x in (-1.2, -.4, .4, 1.2)]; [box(x + R.uniform(-.3, .3), 2.44, z, .05, .01, .02, light('led', R.choice([(.2, 1, .5), (.2, .6, 1), (1, .5, .1)]), 9), 0) for x in (-1.2, -.4, .4, 1.2) for z in [.2 + .13 * k for k in range(15)]]; strip(0, 2.3, 1.2, 3, 2, BLUE, 8, (rad(-90), 0, 0))
    room(9, pale, lino); tubes(46); box(-.2, 2.2, .55, 2.6, .5, 1.1, navy_w, .02); box(-.2, 2.2, 1.12, 2.8, .65, .05, oak, .01); stands(.3, 2.75, (.05, .05, .07)); stands(1.35, 1.3, (.25, .10, .07)); bush(-1.5, 1, 0, 1.6, 30, leaf, .5); frame(-.3, 2.1, 1.4, .3, light('name', (.5, .8, 1), 1.6))
    room(10, cream_w, lino); desk(.6, 2.3, (1, .9, .75), m=oak); floorlamp(-1.4, 3, WARM, 30); pend(.5, 2.3, 1.9, WARM, 26); rows(-1.0, .2, 3.3, (.7, 1.1, 1.5, 1.9), .28, (.04, .08), (.25, .33), books, .02, .7, oak); sits(.6, 1.7, (.30, .26, .2)); frame(1.2, 1.8, .6, .8, books[1])
    room(11, grey, lino); tubes(26, (.85, .95, 1), 1); [box(-1.2 + k * .62, .8 + k * .45, .4, .58, .5, .8, R.choice([pale, clay, oak]), .01) for k in range(4)]; [box(.9, 2.9, .3 + k * .42, .9, .7, .4, R.choice([oak, clay]), .01) for k in range(5)]; box(-1.2, 3.1, 1, .8, .5, 2, steel, .02)
    # closed: these are looked at flat, like the glass itself
    def folds(x0, x1, m, y=.12, n=9): k = 60; mesh('folds', [(x0 + (x1 - x0) * a / k, y + .05 * math.sin(a / k * n * TAU + .7 * math.sin(a * .3)), z) for a in range(k + 1) for z in (.02, H - .02)], [(2 * a, 2 * a + 2, 2 * a + 3, 2 * a + 1) for a in range(k)], m).data.shade_smooth()
    def veil(name, col, through): k = N(name); return k.done(k.n('MixShader', None, i0=through, i1=k.n('BsdfDiffuse', None, Color=col), i2=k.n('BsdfTranslucent', None, Color=col)))
    room(12, cream_w); folds(-1.8, 1.8, veil('v1', (.62, .42, .26), .75), n=14); lamp(.5, 1.7, 1.8, .2, WARM, 90, kind='POINT'); lamp(-.4, -1.5, 2, 1, WHITE, 5, (rad(90), 0, 0))
    room(13, pale); [box(0, .1, .04 + k * .075, 3.6, .062, .006, pale, 0, (rad(38), 0, 0)) for k in range(40)]; [box(x, .06, 1.5, .02, .01, 3, dark, 0) for x in (-1.2, 0, 1.2)]; tubes(34, WHITE)
    room(14, sage); folds(-1.8, -.65, veil('v2', (.30, .34, .40), .6), n=5); folds(.85, 1.8, veil('v3', (.30, .34, .40), .6), n=4); floorlamp(.4, 2.9, AMBER, 48); couch(-.2, 2.7, 1.7, sofa2); frame(-.4, 1.8, .7, .5, pale)
    room(15, navy_w); folds(-1.8, 1.8, veil('v4', (.48, .52, .58), .8), n=17); lamp(-.7, 2.4, 1.3, .2, (.55, .70, 1), 60, kind='POINT'); stands(.7, .75, (.02, .02, .02))
    cd.type = 'PERSP'; cd.sensor_fit = 'HORIZONTAL'; cd.angle = 2 * math.atan(W / 2 / 6); r.resolution_x, r.resolution_y = int(SIZE * 1.2), SIZE; scene.view_settings.exposure = .3
    for i in range(16): co.location = (i * 30, -6, H / 2); shoot(f'room{i:02d}')

else:  # one bay by one floor, repeated around itself so the light at its edges is right
    SIZES = [(4.0, 3.0), (3.0, 3.4), (2.6, 3.1), (3.6, 3.3)]
    grey_p = worn('grey plaster', (.24, .24, .24), (.44, .44, .44), .8, (.5, .8), .01); cast = worn('cast', (.18, .18, .18), (.36, .36, .36), .7, (.5, .8), .02); panel = plain('panel', (.30, .30, .30), .35, .3); alu = plain('alu', (.38, .38, .38), .35, .6); unit = plain('unit', (.55, .55, .55), .5); bricks = grid('grey brick', (.20, .20, .20), (.38, .38, .38), (.13, .13, .13), (.21, .0775), (.5, .8), .009, bump=.012)
    k = N('hole'); hole = k.done(k.n('Holdout'))
    white = (1, 1, 1); street, sky, own = [], [], []
    def window(x, z, w, h, y=.22): wide(x, y, z, w, h, hole); own.append(strip(x, y - .02, z, w * .94, h * .94, white, 34 * w * h, (rad(-90), 0, 0)))
    def border(x, z, w, h, m, t=.06, d=.12, y=.14): [box(x + s * (w / 2 - t / 2), y, z, t, d, h, m, .006) for s in (-1, 1)]; [box(x, y, z + s * (h / 2 - t / 2), w, d, t, m, .006) for s in (-1, 1)]
    def solid(x0, x1, z0, z1, m, y=.0, d=.5): box((x0 + x1) / 2, y + d / 2, (z0 + z1) / 2, x1 - x0, d, z1 - z0, m, 0)
    def around(w, h, x, z, ow, oh, m): solid(-w / 2, x - ow / 2, 0, h, m); solid(x + ow / 2, w / 2, 0, h, m); solid(x - ow / 2, x + ow / 2, 0, z - oh / 2, m) if z - oh / 2 > .01 else None; solid(x - ow / 2, x + ow / 2, z + oh / 2, h, m)
    def hidden(o): o.visible_camera = False; return o
    def aircon(x, y, z): box(x, y, z, .82, .32, .58, unit, .03); turned(x - .1, y - .165, z, [(0, 0), (.22, 0), (.235, .012), (.24, -.02)], black, 20, (rad(90), 0, 0)); [box(x - .1, y - .18, z - .2 + k * .08, .44, .01, .012, unit, 0) for k in range(6)]; tube([(x + .35, y, z - .1), (x + .52, y + .1, z), (x + .52, y + .16, z + 1.2)], .02, unit)
    def bay(s, v):
        w, h = SIZES[s]
        if s == 0:
            x = -.35 if v % 2 else .3; around(w, h, x, 1.22, 2.6, 2.3, grey_p); window(x, 1.22, 2.6, 2.3); border(x, 1.22, 2.6, 2.3, alu); box(x, .12, 1.22, .07, .1, 2.3, alu, .005); hidden(box(0, -.65, .02, w, 1.3, .16, cast, 0)); box(w / 2, -.02, h / 2, .1, .1, h, cast, .01)
            side = -1 if x > 0 else 1
            if v in (0, 3): aircon(side * 1.45, -.25, .42)
            if v == 1: tube([(side * 1.75, -.08, 0), (side * 1.75, -.08, h)], .05, alu); box(side * 1.5, -.03, 2.1, .16, .1, .22, unit, .02)
            if v == 2: [box(-1.2 + q * .45, -.7, 1.75 - .12 * (q % 2), .36, .02, .55 + .24 * (q % 2), plain(f'wash{q}', (c, c, c), .8), 0) for q, c in enumerate((.6, .25, .5, .7, .16))]; tube([(-1.6, -.7, 2.08), (1.2, -.7, 2.08)], .012, dark)
            if v == 3: turned(side * 1.6, -.3, 0, [(.14, 0), (.18, .3)], cast, 12); bush(side * 1.6, -.3, .3, .8, 26, plain('plant', (.09, .09, .09), .5), .4)
        if s == 1:
            solid(-w / 2, w / 2, 0, .75, panel, .12); solid(-w / 2, w / 2, h - .12, h, panel, .1); window(0, 2.01, w, 2.52); [box(q * w / 2, .1, h / 2, .09, .2, h, alu, .008) for q in (-1, 1)]; box(0, .15, 2.01, .05, .1, 2.52, alu, .005); box(0, .13, .76, w, .16, .07, alu, .006); hidden(box(w / 2, -.22, h / 2, .1, .44, h, alu, 0))
            if v % 2: box(0, .15, 2.75, w, .08, .05, alu, .004)
            if v == 2: [box(0, .12, .14 + q * .1, w * .8, .05, .05, alu, 0, (rad(30), 0, 0)) for q in range(5)]
            if v == 3: box(0, .1, .4, 1.4, .06, .5, alu, .01)
        if s == 2:
            around(w, h, 0, 1.75, 1.35, 1.75, bricks); window(0, 1.75, 1.35, 1.75); border(0, 1.75, 1.35, 1.75, alu, .07); box(0, .12, 1.78, 1.3, .1, .06, alu, .006); box(0, -.05, .83, 1.65, .3, .1, cast, .012); box(0, -.03, 2.74, 1.7, .12, .24, cast, .012); box(0, -.02, .02, w, .1, .14, cast, .01)
            if v == 0: aircon(0, -.12, 1.17)
            if v == 1: tube([(1.12, -.08, 0), (1.12, -.08, h)], .055, dark); [box(1.12, -.05, z, .18, .1, .05, dark, 0) for z in (.6, 2.4)]
            if v == 2: box(0, -.2, 1.0, 1.5, .28, .22, cast, .01); [bush(q * .3, -.2, 1.08, .45, 14, plain('plant', (.10, .10, .10), .5), .25) for q in (-2, -1, 0, 1, 2)]
            if v == 3: box(0, .12, 1.78, .06, .1, 1.7, alu, .005); tube([(-1.1, -.03, 0), (-1.05, -.03, 1.4), (-1.1, -.03, h)], .015, black)
        if s == 3:
            solid(-w / 2, w / 2, 0, 1.0, cast); solid(-w / 2, w / 2, 2.85, h, cast); window(0, 1.92, w, 1.85, .3); [box(q * w / 4, .2, 1.92, .07 if q % 2 else .22, .12, 1.85, alu if q % 2 else cast, .008) for q in (-2, -1, 0, 1, 2)]; box(0, .18, 1.02, w, .2, .06, alu, .006); hidden(box(0, -.2, 3.0, w, .5, .16, cast, 0)); [box(q * w / 2, -.004, .5, .025, .02, 1, black, 0) for q in (-1, 1)]; [turned(q * w * .32, .005, .5, [(0, 0), (.03, 0)], black, 8, (rad(90), 0, 0)) for q in (-1, 1)]
            if v == 1: [box(-.9, .16, 1.15 + q * .08, w / 4 * .9, .05, .05, alu, 0, (rad(30), 0, 0)) for q in range(20)]
            if v == 2: aircon(.9, -.18, .52)
            if v == 3: tube([(-1.5, -.06, 0), (-1.5, -.06, h)], .045, alu)
    for s in range(4):
        w, h = SIZES[s]
        for v in range(4):
            for i in range(-2, 3):
                for j in (-1, 0, 1): seed = R.getstate(); R.seed(s * 9 + v); group((s * 4 + v) * 60 + i * w, 0, j * h, 0); bay(s, v); R.setstate(seed)
    group(0, 0, 0, 0)
    a = strip(0, -14, -16, 30, 10, white, 9000, (rad(150), 0, 0)); b = strip(0, -16, 26, 40, 20, white, 11000, (rad(38), 0, 0)); cd.type = 'ORTHO'; cd.sensor_fit = 'HORIZONTAL'
    for s in range(4):
        w, h = SIZES[s]; cd.ortho_scale = w; r.resolution_x, r.resolution_y = SIZE, round(SIZE * h / w)
        for v in range(4):
            x = (s * 4 + v) * 60; co.location = (x, -20, h / 2); a.location.x = b.location.x = x
            for name, on in (('street', [a]), ('sky', [b]), ('own', own)):
                for l in [a, b] + own: l.hide_render = l not in on
                shoot(f'wall{s * 4 + v:02d}-{name}')
print('SAVED', flush=True)
