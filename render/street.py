# One test picture of the ramen shop and its street, built for Cycles. 1 unit = 1 m, same places and camera as the site.
# blender -b --factory-startup -P render/street.py -- workdir out.png width height samples
import bpy, math, random, sys, json
from mathutils import Vector, Matrix
argv = sys.argv[sys.argv.index('--') + 1:]; DIR, OUT, W, H, SAMPLES = argv[0], argv[1], int(argv[2]), int(argv[3]), int(argv[4])
random.seed(7); TAU = math.tau; rad = math.radians; R = random.Random(11); plan = json.load(open(f'{DIR}/plan.json'))
bpy.ops.wm.read_factory_settings(use_empty=True); scene = bpy.context.scene; cur = None
class N:
    """Small helper around a node tree."""
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.out = s.t.nodes.new('ShaderNodeOutputMaterial')
    def n(s, kind, props=None, **inp):
        o = s.t.nodes.new('ShaderNode' + kind)
        for k, v in (props or {}).items(): setattr(o, k, v)
        for k, v in inp.items(): s.set(o, int(k[1:]) if k[0] == 'i' and k[1:].isdigit() else k.replace('_', ' '), v)
        return o
    def set(s, o, k, v):
        i = o.inputs[k]
        if hasattr(v, 'outputs'): v = v.outputs[0]
        if hasattr(v, 'is_output'): s.t.links.new(v, i)
        else: i.default_value = (*v, 1) if isinstance(v, tuple) and len(v) == 3 and i.type == 'RGBA' else v
    def math(s, op, a, b=0.0, c=0.0): return s.n('Math', {'operation': op}, i0=a, i1=b, i2=c)
    def vec(s, op, a, b=(0, 0, 0)):
        o = s.n('VectorMath', {'operation': op}, i0=a)
        if op == 'SCALE': s.set(o, 'Scale', b)
        else: s.set(o, 1, b)
        return o
    def pos(s): return s.n('TexCoord').outputs['Object']
    def world(s, v): return s.n('VectorTransform', {'vector_type': 'VECTOR', 'convert_from': 'OBJECT', 'convert_to': 'WORLD'}, i0=v)
    def noise(s, scale, detail=3, vec=None): return s.n('TexNoise', None, Vector=vec if vec is not None else s.pos(), Scale=scale, Detail=detail).outputs[0]
    def ramp(s, v, a, b, lo=0.0, hi=1.0): return s.n('MapRange', None, i0=v, i1=a, i2=b, i3=lo, i4=hi)
    def done(s, sh): s.t.links.new(sh.outputs[0], s.out.inputs[0]); return s.m

def at3(x, y, z): return Vector((x, -z, y))  # from the site's axes

# ---------- materials ----------
def plain(name, col, rough=.5, metal=0.0, **kw):
    k = N(name); return k.done(k.n('BsdfPrincipled', None, Base_Color=col, Roughness=rough, Metallic=metal, **kw))
def light(name, col, power):
    k = N(name); return k.done(k.n('Emission', None, Color=col, Strength=power))
def picture(name, file, power, coat=False):
    k = N(name); t = k.n('TexImage', None, Vector=k.n('TexCoord').outputs['UV']); t.image = bpy.data.images.load(f'{DIR}/{file}')
    return k.done(k.n('BsdfPrincipled', None, Base_Color=(.01, .01, .01), Roughness=.12, Emission_Color=t.outputs[0], Emission_Strength=power))
def worn(name, a, b, scale=1.5, rough=(.35, .75), bump=.02, stretch=(1, 1, 1), wet=.0, metal=0.0):
    """Two tones with streaks of dirt, uneven shine and a rough face."""
    k = N(name); q = k.n('Mapping', None, Vector=k.pos(), Scale=stretch); big = k.noise(scale, 6, q); fine = k.noise(scale * 14, 5, q)
    streak = k.noise(1.0, 5, k.n('Mapping', None, Vector=k.pos(), Scale=(3.5, 3.5, .22)))
    tone = k.math('ADD', k.math('MULTIPLY', k.ramp(big, .3, .7), .6), k.math('MULTIPLY', k.ramp(streak, .35, .7), .4))
    return k.done(k.n('BsdfPrincipled', None, Base_Color=k.n('MixRGB', None, i0=tone, i1=a, i2=b), Metallic=metal, Roughness=k.ramp(k.math('ADD', k.math('MULTIPLY', big, .5), k.math('MULTIPLY', streak, .5)), .35, .65, *rough), Coat_Weight=wet, Coat_Roughness=.08, Normal=k.n('Bump', None, Height=k.math('ADD', fine, k.math('MULTIPLY', big, 1.5)), Distance=bump, Strength=.8)))
def grid(name, a, b, joint, size, rough, gap=.03, stretch=(1, 1, 1), axes='xz', bump=.02, coat=0.0):
    """Tiles, bricks or slabs; every one a little different."""
    k = N(name); x = k.n('SeparateXYZ', None, i0=k.pos()); c = {'x': x.outputs[0], 'y': x.outputs[1], 'z': x.outputs[2]}; q = k.n('CombineXYZ', None, X=k.math('ADD', c[axes[0]], k.math('MULTIPLY', c['y'], 1.0)) if axes == 'xz' else c[axes[0]], Y=c[axes[1]])
    t = k.n('TexBrick', {'offset': .5}, Vector=q, Color1=a, Color2=b, Mortar=joint, Scale=1.0, Mortar_Size=gap, Mortar_Smooth=.3, Bias=0.0, Brick_Width=size[0], Row_Height=size[1]); n = k.noise(2.2, 6); f = k.noise(38, 4)
    col = k.n('MixRGB', {'blend_type': 'MULTIPLY'}, i0=.65, i1=t.outputs[0], i2=k.n('MixRGB', None, i0=k.ramp(n, .3, .7), i1=(.35, .35, .38), i2=(1, 1, 1)))
    h = k.math('ADD', k.math('MULTIPLY', t.outputs[1], -1.0), k.math('MULTIPLY', f, .12))
    return k.done(k.n('BsdfPrincipled', None, Base_Color=col, Roughness=k.math('ADD', k.ramp(n, .35, .65, *rough), k.math('MULTIPLY', t.outputs[1], .25)), Coat_Weight=coat, Coat_Roughness=.05, Normal=k.n('Bump', None, Height=h, Distance=bump, Strength=1.0)))
wood = worn('wood', (.018, .010, .007), (.075, .040, .024), 2.2, (.28, .6), .012, (9, 9, .7), .25)
plaster = worn('plaster', (.045, .040, .046), (.14, .125, .125), .55, (.45, .85), .02)
concrete = worn('concrete', (.05, .052, .06), (.13, .13, .14), .8, (.35, .8), .015, wet=.15)
dark = worn('dark metal', (.012, .013, .016), (.04, .042, .05), 3, (.25, .5), .004, metal=.7)
steel = worn('steel', (.16, .17, .18), (.42, .42, .42), 3, (.25, .5), .004, metal=1.0)
tile = grid('tiles', (.022, .045, .052), (.035, .070, .078), (.02, .02, .02), (.3, .1), (.08, .3), .006, coat=.5, bump=.006)
paving = grid('paving', (.07, .07, .078), (.11, .108, .112), (.012, .012, .014), (.9, .6), (.08, .5), .014, axes='xy', bump=.02)
brick = grid('brick', (.075, .030, .024), (.12, .052, .040), (.045, .042, .04), (.25, .085), (.4, .8), .009, bump=.012)
roomwall = worn('room wall', (.30, .15, .065), (.42, .24, .11), 1.2, (.5, .8), .004, (6, 6, .8)); roomwood = worn('room wood', (.16, .070, .028), (.30, .14, .06), 3, (.3, .5), .004, (.7, 6, 6))
skin, black = plain('skin', (.42, .22, .14), .5), plain('black', (.012, .012, .014), .45)
def cloth(name, a, wet=.3):
    k = N(name); return k.done(k.n('BsdfPrincipled', None, Base_Color=k.n('MixRGB', None, i0=k.ramp(k.noise(1.1, 5), .3, .7), i1=tuple(v * .45 for v in a), i2=a), Roughness=.55, Sheen_Weight=.3, Coat_Weight=wet, Coat_Roughness=.25, Transmission_Weight=.0, Normal=k.n('Bump', None, Height=k.noise(90, 2), Distance=.002, Strength=.6)))
red = cloth('awning', (.36, .018, .010)); noren = cloth('noren', (.42, .022, .012), 0); cream = plain('cream', (.8, .7, .52), .7)
k = N('paper'); ridge = k.ramp(k.math('SINE', k.math('MULTIPLY', k.n('SeparateXYZ', None, i0=k.pos()).outputs[2], 62)), -.95, -.4); z = k.n('SeparateXYZ', None, i0=k.pos()).outputs[2]
glowing = k.math('MULTIPLY', k.math('MULTIPLY', ridge, k.ramp(k.math('ABSOLUTE', z), 0, .5, 1.0, .35)), k.ramp(k.noise(3, 4), .2, .8, .75, 1.1)); paper = k.done(k.n('BsdfPrincipled', None, Base_Color=(.45, .03, .015), Roughness=.6, Emission_Color=(1, .060, .012), Emission_Strength=k.math('MULTIPLY', glowing, 1.5)))
k = N('glass'); glass = k.done(k.n('MixShader', None, i0=k.math('MULTIPLY', k.n('Fresnel', None, IOR=1.5), .9), i1=k.n('BsdfTransparent', None, Color=(.93, .96, .95)), i2=k.n('BsdfGlossy', None, Color=(1, 1, 1), Roughness=.02)))
k = N('leaf'); leaf = k.done(k.n('BsdfPrincipled', None, Base_Color=k.n('MixRGB', None, i0=k.noise(3), i1=(.012, .05, .014), i2=(.05, .13, .03)), Roughness=.32, Coat_Weight=.4))
# wet asphalt: puddles lie flat and mirror, the rest is grain with a film of water
k = N('asphalt'); p = k.pos(); water = k.ramp(k.math('ADD', k.noise(.16, 4), k.math('MULTIPLY', k.noise(.9, 4), .22)), .56, .66); g1 = k.noise(26, 3); g2 = k.n('TexVoronoi', None, Vector=p, Scale=42).outputs[0]; dry = k.math('SUBTRACT', 1, water)
rip = k.n('TexVoronoi', None, Vector=p, Scale=1.7).outputs[0]; ring = k.math('MULTIPLY', k.math('SINE', k.math('MULTIPLY', rip, 60)), k.ramp(rip, .02, .32, 1, 0)); grain = k.math('MULTIPLY', k.math('ADD', g1, k.math('MULTIPLY', g2, -.8)), dry)
asphalt = k.done(k.n('BsdfPrincipled', None, Base_Color=k.n('MixRGB', None, i0=k.math('MULTIPLY', g1, dry), i1=(.007, .007, .009), i2=(.05, .05, .055)), Roughness=k.math('ADD', k.math('MULTIPLY', dry, k.ramp(k.noise(.7, 5), .3, .7, .16, .40)), .015), IOR=1.45, Coat_Weight=.9, Coat_Roughness=k.math('ADD', .01, k.math('MULTIPLY', dry, .16)), Normal=k.n('Bump', None, Height=k.math('ADD', grain, k.math('MULTIPLY', ring, .05)), Distance=.012, Strength=.9), Coat_Normal=k.n('Bump', None, Height=k.math('ADD', k.math('MULTIPLY', grain, .4), k.math('MULTIPLY', ring, .06)), Distance=.01, Strength=.8)))
k = N('paint'); carpaint = {}
for nm, c in (('a', (.012, .016, .028)), ('b', (.10, .008, .010))): carpaint[nm] = plain('car ' + nm, c, .22, .6, Coat_Weight=1.0, Coat_Roughness=.02)

# ---------- shapes ----------
def mesh(name, verts, faces, mat, uv=None):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.materials.append(mat)
    if uv:
        l = me.uv_layers.new()
        for i, c in enumerate(uv): l.data[i].uv = c
    o = bpy.data.objects.new(name, me); scene.collection.objects.link(o); o.parent = cur; return o
def box(x, y, z, w, d, h, mat, bev=.012, rot=(0, 0, 0)):
    a, b, c = w / 2, d / 2, h / 2; v = [(sx * a, sy * b, sz * c) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    o = mesh('box', v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat); o.location = (x, y, z); o.rotation_euler = rot
    if bev: m = o.modifiers.new('b', 'BEVEL'); m.width = min(bev, min(w, d, h) * .3); m.segments = 2; m.harden_normals = True; o.data.shade_smooth(); 
    return o
def wide(x, y, z, w, h, mat): return moved(mesh('plane', [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [(0, 1, 2, 3)], mat, [(0, 0), (1, 0), (1, 1), (0, 1)]), x, y, z)
def moved(o, x, y, z, rot=None):
    o.location = (x, y, z)
    if rot: o.rotation_euler = rot
    return o
def turned(x, y, z, prof, mat, n=28, rot=(0, 0, 0)):
    v = [(r * math.cos(TAU * i / n), r * math.sin(TAU * i / n), h) for r, h in prof for i in range(n)]
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)]
    o = mesh('turned', v, f, mat); o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=rad(40)); return moved(o, x, y, z, rot)
def tube(points, r, mat):
    cu = bpy.data.curves.new('tube', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 4; s = cu.splines.new('POLY'); s.points.add(len(points) - 1)
    for i, q in enumerate(points): s.points[i].co = (*q, 1)
    cu.materials.append(mat); o = bpy.data.objects.new('tube', cu); scene.collection.objects.link(o); o.parent = cur; return o
def hang(a, b, drop, r=.012, mat=None): tube([tuple(a[i] + (b[i] - a[i]) * t / 16 - (drop * 4 * t / 16 * (1 - t / 16) if i == 2 else 0) for i in range(3)) for t in range(17)], r, mat or black)
FONT = bpy.data.fonts.load(f'{DIR}/../../public/fonts/unbounded-latin-wght-normal.woff2')
def words(text, x, y, z, size, mats, depth=.06, width=None, line=None, bevel=0):
    cu = bpy.data.curves.new(text, 'FONT'); cu.body = text; cu.size = size; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = depth
    if FONT: cu.font = FONT
    if line: cu.space_line = line
    o = bpy.data.objects.new(text, cu); scene.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o); bpy.data.objects.remove(o); o = bpy.data.objects.new(text, me); me.materials.clear(); [me.materials.append(m) for m in mats]
    for p in me.polygons: p.material_index = 0 if p.normal.z > .9 else min(1, len(mats) - 1)
    scene.collection.objects.link(o); o.parent = cur; o.location = (x, y, z); o.rotation_euler = (rad(90), 0, 0)
    if width: o.scale = (width / max(.01, o.dimensions.x),) * 3
    return o
def lamp(x, y, z, size, col, power, rot=(0, 0, 0), kind='AREA'):
    l = bpy.data.lights.new('l', kind); l.color = col; l.energy = power
    if kind == 'AREA': l.size = size
    else: l.shadow_soft_size = size
    o = bpy.data.objects.new('l', l); scene.collection.objects.link(o); o.parent = cur; o.visible_glossy = False; return moved(o, x, y, z, rot)
def group(x, y, z, turn):
    global cur
    e = bpy.data.objects.new('g', None); scene.collection.objects.link(e); e.location = (x, y, z); e.rotation_euler = (0, 0, turn); cur = e; return e
def ball(x, y, z, a, b, c, mat, rot=(0, 0, 0)):
    o = turned(x, y, z, [(math.sin(math.pi * i / 10), -math.cos(math.pi * i / 10)) for i in range(11)], mat, 14, rot); o.scale = (a, b, c); return o
def person(x, y, z, coat, cook=False):
    """Seen from behind, leaning a little towards the counter or the shelves."""
    m = plain('coat', coat, .8); lean = R.uniform(.02, .09); tilt = R.uniform(-.12, .12)
    ball(x, y, z + .20, .185, .135, .30, m); ball(x, y + lean * .6, z + .44, .235, .125, .15, m)  # back and shoulders
    for s in (-1, 1): tube([(x + s * .20, y + lean * .6, z + .47), (x + s * .27, y + .08, z + .26), (x + s * .17, y + .32, z + (.5 if cook else .22))], .052, m)
    turned(x, y + lean, z + .52, [(.055, 0), (.05, .13)], skin, 12); ball(x + tilt * .1, y + lean + .02, z + .73, .083, .098, .115, skin, (0, tilt, 0)); ball(x + tilt * .1, y + lean + .002, z + .755, .094, .104, .112, black, (rad(-14), tilt, 0))
    if cook: turned(x + tilt * .1, y + lean + .01, z + .79, [(.1, 0), (.1, .05)], cream, 16, (rad(-8), tilt, 0))

# ---------- the ramen shop: x along the wall, y into the building, z up ----------
group(12.4, 60, 0, rad(-90))
holes = [(-10.4, 2.1), (-7.4, 2.1), (-4.9, 2.1)]; lo, hi = .95, 4.15
def boards(x0, x1, z0, z1):
    n = max(1, round((x1 - x0) / .19)); w = (x1 - x0) / n
    for i in range(n): box(x0 + (i + .5) * w, .09 + R.uniform(-.008, .008), (z0 + z1) / 2, w - .012, .05, z1 - z0, wood, .006)
edges = [-13.5] + [v for c, w in holes for v in (c - w / 2, c + w / 2)] + [5.0]
for i in range(0, len(edges), 2): box((edges[i] + edges[i + 1]) / 2, .2, 3, edges[i + 1] - edges[i], .16, 6, black, 0); boards(edges[i], edges[i + 1], .95, 4.75)
for c, w in holes: box(c, .2, 5.1, w, .16, 1.9, black, 0); box(c, .2, .47, w, .16, .95, black, 0); boards(c - w / 2, c + w / 2, 4.15, 4.75)
box(-4.25, .06, .47, 18.5, .12, .96, tile, .01); box(-4.25, .02, .97, 18.5, .22, .07, concrete)
box(8.25, .2, 5.4, 6.5, .2, 1.3, black, 0); box(10.6, .12, 2.4, 1.8, .24, 4.8, brick, .01); box(-1, .18, 7.6, 25, .3, 5.4, plaster, .02); box(-1, .05, 4.86, 25, .2, .24, dark)
box(-1, .02, 10.2, 25.4, .8, .22, concrete, .03); box(11.38, 3.1, 5, .24, 5.9, 10, concrete, .02); box(-13.4, 3.1, 5, .2, 5.9, 10, concrete); box(-1, 3.3, 9.9, 25, 6, .2, concrete)
# rooms behind the glass
box(-7.6, 3.3, .9, 11.6, 6, .1, roomwood, 0); box(-7.6, 4.2, 3, 11.6, .1, 5, roomwall, 0); box(-7.6, 2.3, 4.7, 11.6, 4.2, .1, roomwood, 0); box(-3.3, 2.3, 3, .1, 4.2, 5, roomwall, 0); box(-13.2, 2.3, 3, .1, 4.2, 5, roomwall, 0)
for z in (2.55, 3.15, 3.75):
    box(-7.6, 3.95, z, 11, .34, .05, roomwood)
    x = -13
    while x < -3.6:
        r = R.uniform(.045, .08); h = R.uniform(.2, .4); c = R.choice([(.03, .08, .03), (.22, .07, .02), (.5, .42, .3), (.02, .03, .05), (.3, .02, .015), (.45, .3, .1)])
        if R.random() < .82: turned(x, 3.92, z + .02, [(0, 0), (r, 0), (r, h * .62), (r * .35, h * .82), (r * .35, h), (0, h)], plain('bottle', c, .12, Coat_Weight=.6), 14)
        x += r * 2 + R.uniform(.03, .12)
box(-7.6, 1.75, 1.45, 10.8, .7, .09, roomwood, .02); box(-7.6, 1.95, 1.0, 10.6, .3, .9, roomwall)
warm = light('bulb', (1, .50, .16), 14)
for x in [-12.4 + i * 1.18 for i in range(8)]:
    tube([(x, 1.6, 4.7), (x, 1.6, 3.55)], .01, black); turned(x, 1.6, 3.28, [(.24, 0), (.2, .1), (.06, .24), (.03, .3), (0, .3)], black); turned(x, 1.6, 3.27, [(0, 0), (.07, .02), (.07, .08), (0, .12)], warm, 14); lamp(x, 1.6, 3.2, .1, (1, .60, .28), 230, kind='POINT')
for x, c in ((-11.0, (.012, .018, .045)), (-10.05, (.07, .012, .012)), (-7.85, (.022, .022, .025)), (-7.0, (.06, .042, .022)), (-5.35, (.010, .032, .034)), (-4.45, (.045, .045, .05))): person(x, 1.05, 1.0, c); turned(x + .05, 1.6, 1.5, [(0, 0), (.06, 0), (.14, .09), (.135, .09), (0, .05)], cream, 20)
person(-9.1, 2.9, 1.15, (.32, .31, .29), True); person(-6.0, 3.0, 1.15, (.32, .31, .29), True)
for c, w in holes:
    wide(c, .16, (lo + hi) / 2, w, hi - lo, glass)
    for x in (c - w / 2, c, c + w / 2): box(x, .1, (lo + hi) / 2, .07, .14, hi - lo, wood, .008)
    for z in (lo, 1.9, hi): box(c, .1, z, w, .13, .07, wood, .008)
    for j in range(4):  # cloth over the top of each window
        cw = w / 4 - .02; x0 = c - w / 2 + j * w / 4 + .01; nx, nz = 14, 12; ph = R.random() * 6
        v = [(x0 + cw * a / nx, -.03 - .035 * math.sin(a / nx * 9 + ph) * (.2 + b / nz) - .03 * b / nz, hi - .02 - .62 * b / nz) for b in range(nz + 1) for a in range(nx + 1)]
        o = mesh('noren', v, [(b * (nx + 1) + a, (b + 1) * (nx + 1) + a, (b + 1) * (nx + 1) + a + 1, b * (nx + 1) + a + 1) for b in range(nz) for a in range(nx)], noren); o.data.shade_smooth()
        moved(turned(0, 0, 0, [(.10, 0), (.10, .012), (.14, .012), (.14, 0)], cream, 30, (rad(90), 0, 0)), x0 + cw / 2, -.085, hi - .34)
    tube([(c - w / 2 - .1, -.03, hi), (c + w / 2 + .1, -.03, hi)], .022, steel)
# the ordering screen, in a steel housing
box(0, .0, 3.3, 6.75, .3, 4.5, dark, .05); wide(0, -.155, 3.3, 6.26, 4, picture('menu', 'menu.png', .42)); box(0, -.12, .98, 6.6, .06, .05, light('pink', (1, .03, .22), 1.3), 0)
# door, and a drinks machine by the corner
box(8.3, .2, 2.4, 2.9, .16, 4.8, black, 0); boards(6.86, 9.7, .15, 4.75); box(5.95, .2, 4.65, 1.9, .16, .3, wood)
box(5.95, .16, 2.35, 1.75, .12, 4.3, dark, .02); box(5.95, .07, 2.3, 1.45, .06, 3.7, wood, .02); wide(5.95, .03, 2.95, 1.0, 1.9, light('door glass', (1, .42, .12), 1.0)); box(6.45, -.02, 2.0, .04, .08, .7, steel)
for x in (5.62, 5.95, 6.28): box(x, .01, 2.95, .03, .04, 1.9, wood, 0)
box(8.6, -.38, 1.25, 1.35, .85, 2.3, plain('machine', (.62, .66, .68), .3, Coat_Weight=.5), .05); wide(8.6, -.812, 1.62, 1.15, 1.25, light('machine light', (.62, .88, 1), 2.6))
for z in (1.12, 1.52, 1.92):
    for i in range(7): turned(8.12 + i * .16, -.86, z, [(0, 0), (.05, 0), (.05, .24), (.02, .3), (0, .3)], plain('can', R.choice([(.5, .02, .02), (.02, .2, .4), (.5, .35, .03), (.03, .3, .12), (.6, .6, .6)]), .25), 14)
    box(8.6, -.85, z - .02, 1.15, .1, .03, steel, 0)
box(8.6, -.82, .55, 1.0, .03, .28, black)
# awning: cloth over a frame, hanging a little between the ribs
nx, ny = 120, 10; v = []
for b in range(ny + 1):
    for a in range(nx + 1):
        x = -13 + 24 * a / nx; t = b / ny; sagz = .07 * abs(math.sin(math.pi * (x + 13) / 2)) * math.sin(math.pi * min(1, t * 1.02)); v.append((x, .05 - 1.95 * t, 6.45 - .85 * t - sagz))
last = len(v) - nx - 1
for a in range(nx + 1): x = -13 + 24 * a / nx; v.append((x, -1.93 - .02 * math.sin(x * 5), 5.6 - .30 - .05 * abs(math.sin(math.pi * x / .5))))
o = mesh('awning', v, [(b * (nx + 1) + a, (b + 1) * (nx + 1) + a, (b + 1) * (nx + 1) + a + 1, b * (nx + 1) + a + 1) for b in range(ny + 1) for a in range(nx)], red); o.data.shade_smooth(); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .012
for x in range(-13, 12, 2): tube([(x, .05, 6.42), (x, -1.9, 5.57), (x, .05, 5.3)], .022, dark)
tube([(-13, -1.9, 5.57), (11, -1.9, 5.57)], .028, dark)
# name in lights, standing off the wall
box(0, -.02, 7.75, 9.6, .1, 1.75, dark, .04)
for z in (7.45, 8.05): tube([(-4.6, -.12, z), (4.6, -.12, z)], .02, steel)
words('KUMO RAMEN', 0, -.2, 7.75, 1, [light('neon', (1, .16, .13), 6), dark], .07, 8.6); lamp(0, -.7, 7.75, 1, (1, .2, .16), 160, (rad(90), 0, 0)).data.shape = 'RECTANGLE'; bpy.data.lights[-1].size = 9; bpy.data.lights[-1].size_y = 1
# lanterns
tube([(-13, -1.35, 5.72), (11, -1.35, 5.72)], .012, black)
for x in (-11.4, -8.9, -6.2, -3.8, 4.1, 6.4, 9.0):
    prof = [(.15 + .25 * math.sin(math.pi * (i / 40 * .9 + .05)) + .008 * math.cos(TAU * i / 4), -.45 + .9 * i / 40) for i in range(41)]
    turned(x, -1.35, 4.78, prof, paper, 40)
    for z in (-.47, .43): turned(x, -1.35, 4.78 + z, [(0, 0), (.17, 0), (.17, .06), (0, .06)], black)
    tube([(x, -1.35, 5.25), (x, -1.35, 5.72)], .01, black); lamp(x, -1.35, 4.78, .36, (1, .20, .07), 170, kind='POINT')
# pipes, cables, a cooling unit, planters, crates
for x, r in ((11.0, .07), (-13.2, .06)): tube([(x, -.1, .1), (x, -.1, 10)], r, dark); [box(x, -.05, z, .22, .16, .05, steel) for z in (1.5, 4, 7, 9)]
hang((-13.5, -.1, 9.2), (11.4, -.1, 8.95), .35); hang((-6, -.1, 8.9), (11.4, -.1, 9.35), .5, .016); tube([(9.7, -.06, 8.9), (9.7, -.06, 6.6)], .02, black); box(9.7, -.12, 7.1, .5, .22, .7, steel, .02)
box(-10.5, -.4, 8.1, 1.5, .7, 1.1, plain('unit', (.42, .42, .40), .5), .04); turned(-10.65, -.76, 8.1, [(.0, 0), (.42, 0), (.44, .02), (.44, -.03)], black, 40, (rad(90), 0, 0)); [box(-10.65, -.79, 8.1 + i * .085, .84 * math.cos(i * .19), .015, .012, steel, 0) for i in range(-5, 6)]
def plant(x, y, h, n):
    turned(x, y, .15, [(0, 0), (.2, 0), (.27, .4), (.25, .42), (0, .38)], concrete)
    for i in range(n):
        a = R.uniform(0, TAU); l = h * R.uniform(.6, 1); s = R.uniform(.25, .6); pts = [(x + math.cos(a) * s * t * t, y + math.sin(a) * s * t * t, .55 + l * (t - .35 * t * t * t)) for t in [j / 7 for j in range(8)]]; w = [.012 + .05 * math.sin(math.pi * min(1, j / 7 + .08)) for j in range(8)]
        px, py = -math.sin(a), math.cos(a); mesh('leaf', [(q[0] + px * w[j] * sd, q[1] + py * w[j] * sd, q[2]) for j, q in enumerate(pts) for sd in (-1, 1)], [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(7)], leaf).data.shade_smooth()
plant(4.0, -.5, 1.3, 46); plant(7.35, -.45, 1.0, 40); plant(-12.7, -.5, 1.2, 40); plant(-3.6, -.45, .9, 34)
def crate(x, y, z, c, turn):
    m = plain('crate', c, .45)
    for q in (-.22, .22): box(x - math.sin(turn) * q, y + math.cos(turn) * q, z + .17, .62, .03, .30, m, .01, (0, 0, turn)); box(x + math.cos(turn) * q * 1.4, y + math.sin(turn) * q * 1.4, z + .17, .03, .46, .30, m, .01, (0, 0, turn))
crate(10.2, -.45, .15, (.45, .30, .02), .1); crate(10.25, -.42, .5, (.03, .12, .32), -.08); crate(10.2, -.45, .85, (.45, .30, .02), .05)
# a painted wall round the corner
k = N('mural'); t = k.n('TexImage', None, Vector=k.n('TexCoord').outputs['UV']); t.image = bpy.data.images.load(f'{DIR}/poster.png'); wear = k.ramp(k.math('ADD', k.noise(1.2, 8), k.math('MULTIPLY', k.noise(14, 5), .25)), .66, .76)
mural = k.done(k.n('BsdfPrincipled', None, Base_Color=k.n('MixRGB', None, i0=k.math('MULTIPLY', wear, .85), i1=t.outputs[0], i2=(.10, .10, .11)), Roughness=.6, Coat_Weight=.15, Normal=k.n('Bump', None, Height=k.noise(22, 5), Distance=.01, Strength=.7)))
moved(wide(0, 0, 0, 5.4, 7.56, mural), 11.515, 3.15, 5, (0, 0, rad(90)))
for y in (1.6, 4.7): tube([(11.5, y, 9.7), (12.3, y, 9.75)], .03, dark); turned(12.3, y, 9.55, [(.2, 0), (.16, .12), (.05, .2), (0, .2)], dark); lamp(12.3, y, 9.5, .25, (1, .74, .48), 150, (0, rad(24), 0))

# ---------- road and pavement ----------
cur = None
mesh('road', [(-10.2, -60, 0), (9.6, -60, 0), (9.6, 190, 0), (-10.2, 190, 0)], [(0, 1, 2, 3)], asphalt)
for x, w in ((12.5, 5.8), (-13.1, 5.8)): box(x, 65, .065, w, 250, .16, paving, .03)
mesh('ground', [(-300, -100, -.02), (300, -100, -.02), (300, 400, -.02), (-300, 400, -.02)], [(0, 1, 2, 3)], concrete)
line = worn('line', (.10, .10, .10), (.40, .39, .36), 3, (.15, .5), .003)
for y in range(-20, 150, 5): box(0, y, .004, .14, 2.4, .005, line, 0)
for x in (9.1, -9.7): box(x, 65, .004, .1, 250, .005, line, 0)
for x, y in ((3.4, 42), (-2.5, 63), (6.6, 72)): turned(x, y, .003, [(0, 0), (.42, 0), (.42, .006), (.46, .006), (.46, 0)], dark, 48)
# ---------- the shops further on ----------
def shop(yc, name, tone, sign, h, items):
    group(13.05, yc, 0, rad(-90)); wall = R.choice([brick, concrete, plaster]); w = 14.6
    box(0, 2.6, h - (h - 4.1) / 2, w, 5, h - 4.1, wall, .03); box(-6.9, .15, 2.1, .8, .3, 4.2, wall); box(6.9, .15, 2.1, .8, .3, 4.2, wall); box(3.0, .15, 2.1, .4, .3, 4.2, wall); box(-1.9, .12, .4, 9.4, .24, .8, tile); box(0, 0, h, w + .2, .5, .16, concrete)
    room = plain('room', tuple(.25 + .5 * v for v in tone), .6); box(0, 4.4, 2, 14, .1, 4, room, 0); box(0, 2.4, 4.0, 14, 4.2, .1, room, 0); box(0, 2.4, .1, 14, 4.2, .1, room, 0)
    for x in (-5, -2, 1, 5): box(x, 1.8, 3.9, 1.3, .3, .06, light('tube', tone, 14), 0)
    lamp(0, 1.9, 3.8, 1, tone, 420).data.shape = 'RECTANGLE'; bpy.data.lights[-1].size = 12; bpy.data.lights[-1].size_y = 2; lamp(0, -.3, 3.6, 1, tone, 60, (rad(-35), 0, 0))
    for z in (1.0, 1.75, 2.5):
        box(-1.9, 1.4, z, 9.2, .4, .05, steel, 0); x = -6.4
        while x < 2.5: iw = R.uniform(*items[0]); ih = R.uniform(*items[1]); box(x + iw / 2, 1.35, z + ih / 2 + .03, iw * .92, .28, ih, plain('item', R.choice(items[2]), .5), .01); x += iw + R.choice([0, 0, .04, .3])
    wide(-1.9, .1, 2.45, 9.4, 3.3, glass); [box(x, .06, 2.45, .08, .12, 3.3, dark) for x in (-6.5, -3.4, -.3, 2.75)]; box(-1.9, .06, 4.1, 9.4, .12, .08, dark)
    box(4.9, .1, 2, 1.7, .1, 3.9, dark); wide(4.9, .03, 2.1, 1.35, 3.3, light('d', tone, 1.0)); box(0, -.7, 4.25, w, 1.5, .1, dark, .02); box(-1.5, -.04, 5.0, 7, .12, .9, dark)
    words(name, -1.5, -.14, 5.0, .55, [light('s', sign, 9), dark], .04, 1.0 * len(name) * .52); box(0, -.3, h + .16, w, .05, .06, light('edge', sign, 18), 0)
    box(6.4, -1.0, 6.3, .2, .95, 4.4, dark, .03)
    for s in (-1, 1):
        for i, ch in enumerate(name): o = words(ch, 6.4 + s * .13, -1.0, 8.1 - i * 3.9 / (len(name)) - .1, .45, [light('s', sign, 9)], .01); o.rotation_euler = (rad(90), 0, rad(90 * s))
    lamp(6.4 + .6, -1.0, 6.3, 1, sign, 60, (0, rad(-90), 0)); box(-5.5, 1.5, h + .5, 1.8, 1.4, 1, steel, .03); box(3, 2, h + .35, 1, 1, .7, dark, .03); tube([(-7.1, -.08, 0), (-7.1, -.08, h)], .06, dark)
shop(86, 'LAUNDRY', (.72, .90, 1), (.35, .45, 1), 6.6, ((.62, .8), (.55, .62), [(.6, .65, .7), (.45, .5, .55), (.7, .72, .74)]))
shop(104, 'REPAIR', (.55, .85, 1), (.03, .75, 1), 7.4, ((.2, .6), (.2, .5), [(.02, .05, .08), (.05, .4, .5), (.5, .06, .25), (.3, .35, .4)]))
shop(122, 'COFFEE', (1, .66, .36), (1, .25, .45), 6.2, ((.1, .22), (.18, .42), [(.6, .45, .3), (.2, .08, .04), (.7, .62, .5)]))
# ---------- towers: real window openings, some of them lit ----------
cur = None
litm = [light('w' + str(i), c, p) for i, (c, p) in enumerate((((1, .62, .32), 2.2), ((1, .74, .48), 1.3), ((.55, .75, 1), 1.5), ((1, .5, .22), .7), ((.2, .85, .95), 1.4), ((1, .2, .5), 1.2)))]
offm = plain('dark window', (.008, .011, .018), .06, Coat_Weight=1.0); walls = [concrete, brick, worn('tower', (.035, .037, .05), (.08, .08, .10), .4, (.4, .8), .03)]
def facade(p, u, n, w, h, seed, wall):
    """A wall of recessed windows starting at p, running along u, facing n."""
    q = random.Random(seed); up = Vector((0, 0, 1)); pw, ph = 1.9, 3.1; nx = int(w / pw); nz = int(h / ph); mg = (w - nx * pw) / 2; F, G = [], []; V = []; mats = [wall, offm, dark] + litm
    def quad(a, b, c, d, m): i = len(V); V.extend([a, b, c, d]); F.append((i, i + 1, i + 2, i + 3)); G.append(m)
    def P(a, b, d=0): return p + u * a + up * b - n * d
    quad(P(0, 0), P(mg, 0), P(mg, h), P(0, h), 0); quad(P(w - mg, 0), P(w, 0), P(w, h), P(w - mg, h), 0); quad(P(mg, nz * ph), P(w - mg, nz * ph), P(w - mg, h), P(mg, h), 0)
    for i in range(nx):
        for j in range(nz):
            x0, z0 = mg + i * pw, j * ph; a, b, c, d = x0 + .32, x0 + pw - .32, z0 + .9, z0 + 2.65; x1, z1 = x0 + pw, z0 + ph; r = .28
            quad(P(x0, z0), P(x1, z0), P(x1, c), P(x0, c), 0); quad(P(x0, d), P(x1, d), P(x1, z1), P(x0, z1), 0); quad(P(x0, c), P(a, c), P(a, d), P(x0, d), 0); quad(P(b, c), P(x1, c), P(x1, d), P(b, d), 0)
            quad(P(a, c), P(b, c), P(b, c, r), P(a, c, r), 0); quad(P(a, d), P(a, d, r), P(b, d, r), P(b, d), 0); quad(P(a, c), P(a, c, r), P(a, d, r), P(a, d), 0); quad(P(b, c), P(b, d), P(b, d, r), P(b, c, r), 0)
            m = 3 + q.choices(range(6), (5, 4, 3, 5, 1, 1))[0] if q.random() < .30 else 1; quad(P(a, c, r), P(b, c, r), P(b, d, r), P(a, d, r), m); mid = (a + b) / 2; quad(P(mid - .03, c, r - .04), P(mid + .03, c, r - .04), P(mid + .03, d, r - .04), P(mid - .03, d, r - .04), 2); quad(P(a, c + 1.15, r - .04), P(b, c + 1.15, r - .04), P(b, c + 1.21, r - .04), P(a, c + 1.21, r - .04), 2)
            if m > 2 and q.random() < .45: s = q.uniform(.3, 1.1); quad(P(a, d - s, r - .02), P(b, d - s, r - .02), P(b, d, r - .02), P(a, d, r - .02), 0)
    me = bpy.data.meshes.new('facade'); me.from_pydata(V, [], F); [me.materials.append(m) for m in mats]; me.polygons.foreach_set('material_index', G); o = bpy.data.objects.new('facade', me); scene.collection.objects.link(o)
for i, t in enumerate(plan['towers']):
    if t['z'] > -30 or t['z'] < -190 or abs(t['x']) > 60: continue
    c = at3(t['x'], 0, t['z']); s = 1 if t['x'] > 0 else -1; wall = walls[i % 3]; hw, hd = t['w'] / 2, t['d'] / 2
    facade(c + Vector((-s * hw, hd * s, 0)), Vector((0, -s, 0)), Vector((-s, 0, 0)), t['d'], t['h'], i, wall); facade(c + Vector((-hw, -hd, 0)), Vector((1, 0, 0)), Vector((0, -1, 0)), t['w'], t['h'], i + 500, wall); box(c.x, c.y, t['h'] / 2, t['w'] - .7, t['d'] - .7, t['h'], dark, 0)
    if i % 3 == 0: box(c.x - s * (hw + .12), c.y - hd, t['h'] * .5 + 4, .14, .14, t['h'] * .8, light('strip', [(1, .05, .3), (0, .8, 1), (.3, .2, 1)][i // 3 % 3], 9), 0)
# the tower at the end, with its lit doorway
for x, w, z, h in ((0, 33, 60.5, 87), (-12.8, 8.4, 8.5, 17), (12.8, 8.4, 8.5, 17)): facade(Vector((x - w / 2, 150, z - h / 2)), Vector((1, 0, 0)), Vector((0, -1, 0)), w, h, int(x) + 900, walls[2])
cyan = light('cyan', (0, .8, 1), 14); [box(x, 149.8, 8.5, .3, .3, 17, cyan, 0) for x in (-8.6, 8.6)]; box(0, 149.8, 17, 17.4, .3, .3, cyan, 0); box(0, 200, 9, 17, .2, 18, light('inside', (.02, .10, .22), 1), 0)
racklight = [light('r' + str(i), c, 5) for i, c in enumerate(((0, .5, 1), (0, .9, .9), (1, .1, .4)))]
for s in (-1, 1):
    for y in range(156, 198, 7):
        box(s * 7, y, 5.5, 2.6, 5, 11, dark, .05)
        for i in range(70): box(s * 7 + R.uniform(-1.1, 1.1), y - 2.53, R.randint(1, 26) * .4, .12, .03, .06, R.choice(racklight), 0)
for y, z in ((84, 11.5), (96, 12.4), (109, 11.8), (121, 13)):
    hang((-18, y, z), (18, y, z), 2.2, .03); [turned(x, y, z - 2.2 * (1 - (x / 18) ** 2) - .3, [(0, 0), (.09, .04), (.11, .12), (.07, .22), (0, .24)], light('bulbs', (1, .75, .5), 14), 12) for x in range(-15, 16, 3)]
# ---------- cars ----------
def car(x, y, paint, turn=0):
    group(x, y, 0, turn)  # nose towards +y
    low = [(-2.2, .32), (-2.25, .62), (-2.18, .88), (-1.5, .95), (1.0, .90), (1.95, .74), (2.2, .60), (2.2, .32)]; top = [(-1.75, .92), (-1.05, 1.36), (.05, 1.40), (1.05, .90)]
    def slab(prof, w0, w1, mat, bev):
        n = len(prof); zmax = max(q[1] for q in prof); zmin = min(q[1] for q in prof); f = lambda z: w0 + (w1 - w0) * (z - zmin) / (zmax - zmin)
        o = mesh('body', [(s * f(z), yy, z) for s in (-1, 1) for yy, z in prof], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], mat); m = o.modifiers.new('b', 'BEVEL'); m.width = bev; m.segments = 5; m.limit_method = 'ANGLE'; m.angle_limit = rad(12); o.data.shade_smooth(); o.modifiers.new('n', 'WEIGHTED_NORMAL')
    slab(low, .93, .88, paint, .07); slab(top, .80, .60, offm, .06); box(0, -.5, 1.41, 1.12, 1.0, .03, paint, .012)
    for sx in (-1, 1):
        for yy in (-1.42, 1.38): turned(sx * .80, yy, .34, [(0, .13), (.20, .13), (.23, .10), (.25, .14), (.33, .13), (.34, .0), (.33, -.12)] if sx > 0 else [(.33, .12), (.34, 0), (.33, -.13), (.25, -.14), (.23, -.10), (.20, -.13), (0, -.13)], black, 36, (0, rad(90), 0))
        box(sx * .60, -2.225, .74, .50, .06, .10, light('tail', (1, .02, .015), 22), .01); box(sx * .66, 2.17, .62, .36, .08, .10, light('head', (.85, .92, 1), 60), .01); box(sx * .97, .72, .98, .16, .12, .11, paint, .03)
        lamp(sx * .6, 2.4, .62, .1, (.85, .92, 1), 260, (rad(80), 0, rad(180)), 'SPOT'); lamp(sx * .6, -2.5, .7, .2, (1, .03, .02), 14, kind='POINT')
    box(0, -2.23, .74, .75, .03, .03, light('tailbar', (1, .02, .015), 9), 0); box(0, -2.24, .5, .5, .02, .13, cream, .005)
car(4.6, 46, carpaint['a']); car(4.9, 60, carpaint['b'])
# ---------- rain, haze, sky ----------
cur = None; k = N('rain'); rain = k.done(k.n('MixShader', None, i0=.30, i1=k.n('BsdfTransparent'), i2=k.n('Emission', None, Color=(.55, .66, 1), Strength=.35))); eye = at3(*plan['eye']); look = (at3(*plan['target']) - eye).normalized(); v, f = [], []
side = look.cross(Vector((0, 0, 1))).normalized()
for i in range(2600):
    d = 3.5 + 45 * R.random() ** .8; q = eye + look * d + side * R.uniform(-.75, .75) * d + Vector((0, 0, R.uniform(-.5, .55) * d)); l = R.uniform(.35, .8); r = .0022 + d * .00014; j = len(v)
    if q.z < .1: continue
    for a in (0, 1, 2): o_ = Vector((math.cos(a * 2.094) * r, math.sin(a * 2.094) * r, 0)); v += [q + o_, q + o_ + Vector((.05 * l, 0, l))]
    f += [(j, j + 2, j + 3, j + 1), (j + 2, j + 4, j + 5, j + 3), (j + 4, j, j + 1, j + 5)]
mesh('rain', v, f, rain)
k = N('haze'); k.t.links.new(k.n('VolumeScatter', None, Color=(.75, .82, 1), Density=.0055, Anisotropy=.55).outputs[0], k.out.inputs['Volume']); box(0, 75, 24, 70, 200, 50, k.m, 0)
wd = bpy.data.worlds.new('w'); scene.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes['Background']; bg.inputs[0].default_value = (.020, .022, .060, 1); bg.inputs[1].default_value = 1.0
for y, c in ((40, (.35, .45, 1)), (100, (1, .3, .6))): lamp(-14, y, 26, 14, c, 2600, (0, rad(-55), 0))
# the order, passing by
up_ = side.cross(look); am = eye + look * 20 - side * 9.99 + up_ * .76; turned(*am, [(.30 * math.sin(math.pi * i / 16), -.30 * math.cos(math.pi * i / 16)) for i in range(17)], light('amber', (1, .36, .03), 5)); lamp(*am, .3, (1, .5, .1), 900, kind='POINT')

# ---------- camera and render ----------
cd = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cd); scene.collection.objects.link(co); scene.camera = co; co.location = eye; co.rotation_euler = look.to_track_quat('-Z', 'Y').to_euler(); cd.sensor_fit = 'VERTICAL'; cd.angle = rad(plan['fov']); cd.clip_start = .1; cd.clip_end = 900; cd.dof.use_dof = True; cd.dof.focus_distance = 22; cd.dof.aperture_fstop = 1.2
scene.render.engine = 'CYCLES'; cy = scene.cycles; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(d, 'use', d.type == 'METAL') for d in pr.devices]; cy.device = 'GPU'
cy.samples = SAMPLES; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .02; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.max_bounces = 8; cy.diffuse_bounces = 3; cy.glossy_bounces = 5; cy.transmission_bounces = 6; cy.transparent_max_bounces = 16; cy.volume_bounces = 0; cy.sample_clamp_indirect = 6; cy.use_light_tree = True; cy.caustics_reflective = False; cy.caustics_refractive = False
r = scene.render; r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, 100; scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = 'AgX - Medium High Contrast'; scene.view_settings.exposure = float(argv[5]) if len(argv) > 5 else 0.0
r.filepath = OUT; bpy.ops.render.render(write_still=True); print('DONE', len(bpy.data.objects), flush=True)
