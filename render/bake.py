# Saves the ramen shop for the live city: a light mesh, its baked light, its relief and its shine.
# blender -b --factory-startup -P render/bake.py -- render/street outdir size samples kumo|shops|roofs|hall [mesh|look]
import sys, os, json, struct, time
import numpy as np
argv = sys.argv[sys.argv.index('--') + 1:]; DIR0, OUT0, SIZE, SPP = argv[0], argv[1], int(argv[2]), int(argv[3]); SET = argv[4]; ONLY = argv[5] if len(argv) > 5 else ''; KUMO = SET == 'kumo'; HALL = SET == 'hall'; ROOFS = SET in ('roofs', 'hall')
os.makedirs(OUT0, exist_ok=True); src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'street.py')).read()
def cut(a, b):
    global src; i, j = src.index(a), src.index(b); src = src[:i] + src[j:]
if KUMO:
    cut('# ---------- cars', '# ---------- rain, haze, sky'); cut("cur = None; k = N('rain')", "wd = bpy.data.worlds.new"); cut('# the order, passing by', '# ---------- camera and render'); src = src[:src.index('r.filepath = OUT')]
    src = src.replace('# ---------- camera and render', "eye = at3(*plan['eye']); look = (at3(*plan['target']) - eye).normalized() #")
else:
    SHOPS_ = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shops.py')).read(); setup = src[src.index("scene.render.engine = 'CYCLES'"):src.index('r.filepath = OUT')]; src = src[:src.index('# ---------- the ramen shop')] + src[src.index('def crate('):src.index('crate(10.2')] + (SHOPS_ if not ROOFS else SHOPS_[SHOPS_.index('def bush('):SHOPS_.index('def table(')] + open(os.path.join(os.path.dirname(os.path.abspath(__file__)), f'{SET}.py')).read()) + setup
# patterns must follow each part after everything is joined into one mesh
src = src.replace("def pos(s): return s.n('TexCoord').outputs['Object']", "def pos(s): return s.n('Attribute', {'attribute_name': 'loc'}).outputs['Vector']")
src = src.replace("m.segments = 2; m.harden", "m.segments = 1; m.harden")
src = src.replace('for i in range(41)]', 'for i in range(0, 41, 2)]').replace('+ .008 * math.cos(TAU * i / 4)', '').replace('prof, paper, 40', 'prof, paper, 20').replace('Coat_Weight=.6), 14)', 'Coat_Weight=.6), 8)').replace('warm, 14)', 'warm, 8)').replace('def turned(x, y, z, prof, mat, n=28', 'def turned(x, y, z, prof, mat, n=16')
# the glass and the ordering screen are drawn live
src = src.replace("    wide(c, .16, (lo + hi) / 2, w, hi - lo, glass)\n", "").replace("wide(0, -.155, 3.3, 6.26, 4, picture('menu', 'menu.png', .42))", "menu_glow = wide(0, -.155, 3.3, 6.26, 4, picture('menu', 'menu.png', .42))")
sys.argv = ['x', '--', DIR0, 'x', '64', '64', str(SPP)]; exec(compile(src, 'street.py', 'exec'), globals())
def tag(me):
    a = me.attributes.new('loc', 'FLOAT_VECTOR', 'POINT'); co = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', co); a.data.foreach_set('vector', co)
if ONLY == 'look':
    [tag(m) for m in bpy.data.meshes]
    cy.samples = SPP; r.resolution_x, r.resolution_y = 1000, 440; scene.view_settings.exposure = .6; r.filepath = ''
    cd = bpy.data.cameras.new('c2'); co = bpy.data.objects.new('c2', cd); scene.collection.objects.link(co); scene.camera = co; cd.angle = rad(52)
    for i in range(len(KINDS)): e = Vector((i * 40 - 4, -13, 8 if i < 3 else 6)) if ROOFS else Vector((i * 40 - 3, -13 if i < 6 else -6, 3.2 if i < 6 else 2.2)); co.location = e; co.rotation_euler = (Vector((i * 40, 0, 3.0 if i < 6 else .6)) - e).to_track_quat('-Z', 'Y').to_euler(); r.filepath = f'{OUT0}/look{i}.png'; bpy.ops.render.render(write_still=True)
    sys.exit()
from mathutils.bvhtree import BVHTree
dg = bpy.context.evaluated_depsgraph_get(); roots = [o for o in scene.objects if o.type == 'EMPTY'][:1 if KUMO else None]; M = roots[0].matrix_world.copy(); Mi = M.inverted()
seen = set(); parts = []
for o in list(scene.objects):
    if o.type not in ('MESH', 'CURVE'): continue
    mine = o.parent in roots and o is not globals().get('menu_glow')
    if not mine:
        if o.type == 'MESH' and o.data.name not in seen: seen.add(o.data.name); tag(o.data)
        continue
    if o.type == 'CURVE': o.data.bevel_resolution = 1
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg) if o.type == 'MESH' else o); tag(me); lay = me.uv_layers.active
    if lay: lay.name = 'UVMap'
    else: me.uv_layers.new(name='UVMap')
    me.transform(Mi @ o.matrix_world); parts.append(me); bpy.data.objects.remove(o)
objs = [bpy.data.objects.new('p', me) for me in parts]; [scene.collection.objects.link(o) for o in objs]
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); S = bpy.context.view_layer.objects.active; S.matrix_world = M; me = S.data
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
# drop what the ride can never see, also not in the wet road's mirror
if KUMO: eyes = [Mi @ at3(*e) for e in json.load(open(f'{DIR0}/eyes.json'))]; eyes += [Vector((e.x, e.y, -e.z)) for e in eyes[::2]]
else:  # anywhere on the avenue, seen from each piece; cars also from behind
    ways = [(x, -d, z) for x, d, z in ((-60, 14, 3), (-25, 12, 6), (-10, 11, 3), (0, 11, 3), (0, 14, 12), (10, 11, 3), (25, 12, 6), (60, 14, 3), (-40, 13, 28), (40, 13, 28), (-14, 22, 4), (14, 22, 4), (5, 20, 2))]; ways += [(x, y, -z) for x, y, z in ways[::2]]
if ROOFS: ways = [(x, y, z) for x, y, z in ((-20, -20, 9), (20, -20, 9), (0, -26, 6), (-26, 0, 8), (26, 0, 8), (-14, 16, 12), (14, 16, 12), (0, 20, 10), (0, -12, 16), (-9, -9, 14), (9, -9, 14), (0, -40, 3))]
if HALL: ways = [(x, y, z) for x, y, z in ((-30, -9, 7), (-14, -9, 7), (0, -9, 7), (14, -9, 7), (30, -9, 7), (-12, -9, 16), (12, -9, 16), (0, -9, 22), (-20, -5, 25), (20, -5, 25), (-9, -22, 7), (9, -22, 7), (0, -30, 8), (12, -2, 7), (-12, -2, 7), (-14, 0, 20), (14, 0, 20))]
near = lambda m: eyes if KUMO else [Vector((round(m.x / 40) * 40 + x, y * s_, z)) for x, y, z in ways for s_ in ((1, -1) if m.x > 220 else (1,))]
vs = [v.co.copy() for v in me.vertices]; ps = [tuple(p.vertices) for p in me.polygons]; tree = BVHTree.FromPolygons(vs, ps); keep = np.zeros(len(ps), bool); t0 = time.time()
for i, p in enumerate(me.polygons):
    a, b, c = (vs[k] for k in ps[i]); m = (a + b + c) / 3; pts = [m, a.lerp(m, .1), b.lerp(m, .1), c.lerp(m, .1), a.lerp(b, .5).lerp(m, .1), b.lerp(c, .5).lerp(m, .1), a.lerp(c, .5).lerp(m, .1)] if p.area > .02 else [m, a.lerp(m, .15), c.lerp(m, .15)]
    for e in near(m):
        s = 1 if p.normal.dot(e - m) > 0 else -1
        if s < 0 and p.area > 1e-9 and me.materials[p.material_index].name.split('.')[0] not in ('awning', 'noren', 'leaf'): continue
        if any(tree.ray_cast(q + p.normal * .002 * s, (e - q).normalized(), 200)[0] is None for q in pts): keep[i] = True; break
print('FACES', len(ps), 'seen', keep.sum(), round(time.time() - t0, 1), 's', flush=True)
# how much of each big face shows: what only peeks through a gap needs few pixels
share = np.ones(len(ps)); rr = random.Random(3)
for i, p in enumerate(me.polygons):
    if not keep[i] or p.area < .15: continue
    a, b, c = (vs[k] for k in ps[i]); hit = 0
    for _ in range(40):
        u, v = rr.random(), rr.random()
        if u + v > 1: u, v = 1 - u, 1 - v
        q = a + (b - a) * u + (c - a) * v; hit += any((e - q).dot(p.normal) > 0 and tree.ray_cast(q + p.normal * .002, (e - q).normalized(), 200)[0] is None for e in rr.sample(near(q), 12))
    share[i] = hit / 40
share = share[keep]
import bmesh
bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if not keep[f.index]], context='FACES'); bm.to_mesh(me); bm.free()
# the hidden faces still have to block light: a full copy stays for the light only
full = bpy.data.meshes.new('full'); full.from_pydata(vs, [], [ps[i] for i in np.nonzero(~keep)[0]]); full.materials.append(black); tag(full); fo = bpy.data.objects.new('full', full); scene.collection.objects.link(fo); fo.matrix_world = M
def pack(faces, uv, part):
    """Lays the pieces out in rows, as large as they fit. Blender's own packer collapses with thousands of small pieces."""
    root = {}
    def find(k):
        while root.setdefault(k, k) != k: root[k] = root[root[k]]; k = root[k]
        return k
    keys = [[(me.loops[l].vertex_index, round(float(uv[l][0]), 5), round(float(uv[l][1]), 5)) for l in p.loop_indices] for p in faces]
    for ks in keys: r0 = find(ks[0]); [root.__setitem__(find(k), r0) for k in ks[1:]]
    isl = {}
    for p, ks in zip(faces, keys): isl.setdefault(find(ks[0]), []).extend(p.loop_indices)
    items = []
    for ls in isl.values():
        P_ = uv[ls]; best = None
        for ang in np.linspace(0, math.pi / 2, 31)[:-1]:
            c, s_ = math.cos(ang), math.sin(ang); Q = P_ @ np.array([[c, -s_], [s_, c]]); lo2, hi2 = Q.min(0), Q.max(0); w_, h_ = hi2 - lo2
            if best is None or w_ * h_ < best[0] - 1e-12: best = (w_ * h_, Q - lo2, w_, h_)
        _, Q, w_, h_ = best
        if h_ > w_: Q = np.stack([h_ - Q[:, 1], Q[:, 0]], 1); w_, h_ = h_, w_
        items.append((h_, w_, ls, Q))
    items.sort(key=lambda t: -t[0]); H_ = np.array([t[0] for t in items]); W_ = np.array([t[1] for t in items]); gap = 3.0 / (SIZE if part == 'front' else SIZE // 2)
    def lay(k):
        """Skyline: each piece goes to the lowest place that is wide enough."""
        sky = [(0.0, 1.0, 0.0)]; out = []
        for h_, w_ in zip(H_ * k + gap, W_ * k + gap):
            if w_ > 1: return None
            best = None
            for i in range(len(sky)):
                x = sky[i][0]
                if x + w_ > 1: break
                y, j = 0.0, i
                while j < len(sky) and sky[j][0] < x + w_ - 1e-9: y = max(y, sky[j][2]); j += 1
                if best is None or y < best[0] - 1e-9: best = (y, x, i, j)
            if best is None or best[0] + h_ > 1: return None
            y, x, i, j = best; end = sky[j - 1][1]; new = [(x, x + w_, y + h_)]
            if end > x + w_ + 1e-9: new.append((x + w_, end, sky[j - 1][2]))
            sky[i:j] = new; out.append((x, y))
        return out
    lo_k, hi_k = 0.0, 3.0 / math.sqrt(float((H_ * W_).sum())); found = None
    for _ in range(11):
        k = (lo_k + hi_k) / 2; r_ = lay(k)
        if r_: found, lo_k = (k, r_), k
        else: hi_k = k
    k, places = found
    for (_, _, ls, Q), (x, y) in zip(items, places): uv[ls] = Q * k + (x + gap / 2, y + gap / 2)
    print('PACKED', len(items), 'pieces, filled', round(float((H_ * W_).sum()) * k * k, 2), flush=True)
# two atlases: the front, and the room behind the windows
inside = np.array([p.center.y > .32 and p.center.z < 4.7 and p.center.x < -3 if KUMO else p.center.y > .27 and p.center.z < 4.0 and p.center.x < 220 and not ROOFS for p in me.polygons]); at = me.uv_layers.new(name='atlas'); me.uv_layers.active = at; me.uv_layers['UVMap'].active_render = True
imgs = {}; idx = np.array([p.material_index for p in me.polygons]); base = list(me.materials); n = len(base)
for part, sel in (('front', ~inside), ('room', inside)):
    if not sel.any(): continue
    me.polygons.foreach_set('select', sel); me.update(); bpy.context.tool_settings.mesh_select_mode = (False, False, True)
    me.vertices.foreach_set('select', np.zeros(len(me.vertices), bool)); me.edges.foreach_set('select', np.zeros(len(me.edges), bool)); me.polygons.foreach_set('select', sel)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.smart_project(angle_limit=rad(66), island_margin=0, area_weight=0, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    # high and far-off parts get fewer pixels
    uv = np.empty(len(me.loops) * 2, 'f'); at = me.uv_layers['atlas']; at.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    for p in me.polygons:
        if sel[p.index]:
            f0 = 1 if share[p.index] > .3 else .35 if share[p.index] > .1 else .08
            if part == 'room':
                for l in p.loop_indices: uv[l] *= f0
                continue
            z, x = p.center.z, p.center.x if KUMO else 0; name = base[p.material_index].name.split('.')[0]; f = .8 if ROOFS and p.area > 4 else 1 if ROOFS else (1.15 if p.center.x > 220 else .4 if z > 5 and name not in ('s', 'edge', 'dark metal') else .3 if p.normal.y > -.2 and p.area > 2 else 1) if not KUMO else .1 if (name == 'dark metal' and abs(x) < 3.4 and 1 < z < 5.6 and p.area > 3) else .12 if p.normal.z > .7 and z > 9 else .45 if (z > 6.3 and x < 11.3 and name != 'neon') else .5 if x < -13.3 else .75 if x > 11.2 else .7 if name == 'awning' else 1
            for l in p.loop_indices: uv[l] *= f * f0
    T_ = uv[np.array([list(p.loop_indices) for p in me.polygons if sel[p.index]])]; e1, e2 = T_[:, 1] - T_[:, 0], T_[:, 2] - T_[:, 0]; area = float(np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum() / 2)
    # broken slivers would stretch the whole layout: flatten them to a point
    F_ = [p for p in me.polygons if sel[p.index]]; T_ = uv[np.array([list(p.loop_indices) for p in F_])]; ext = (T_.max(1) - T_.min(1)).max(1); el = np.array([max((me.vertices[p.vertices[k]].co - me.vertices[p.vertices[k - 1]].co).length for k in range(3)) for p in F_]); ratio = ext / np.maximum(el, 1e-6); bad = ratio > 2.5 * np.median(ratio)
    for p, x in zip(F_, bad):
        if x: uv[list(p.loop_indices)] = uv[p.loop_start]
    print('SLIVERS', part, bad.sum(), 'of', len(F_), 'worst', ratio.max() / np.median(ratio), 'longest', ext.max(), flush=True)
    pack(F_, uv, part); at.data.foreach_set('uv', uv.ravel()); me.update()
print('UV done', flush=True)
if ONLY == 'debug':
    uv = np.empty(len(me.loops) * 2, 'f'); me.uv_layers['atlas'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    for part, sel in (('front', ~inside), ('room', inside)):
        rows = []
        for p in me.polygons:
            if sel[p.index]: a, b, c = (uv[l] for l in p.loop_indices); d1 = b - a; d2 = c - a; rows.append((abs(float(d1[0] * d2[1] - d1[1] * d2[0])) / 2, p.area, base[p.material_index].name, tuple(round(v, 1) for v in p.center), tuple(round(v, 1) for v in p.normal), float(share[p.index])))
        rows.sort(reverse=True); print('TOTAL', part, sum(r[0] for r in rows)); [print('BIG', r) for r in rows[:14]]
    sys.exit()
def material_set(img):
    for i, m in enumerate(base):
        t = m.node_tree; nd = t.nodes.get('bake') or t.nodes.new('ShaderNodeTexImage'); nd.name = 'bake'; nd.image = img; t.nodes.active = nd
uv = np.empty(len(me.loops) * 2, 'f'); me.uv_layers['atlas'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
cos = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', cos); cos = cos.reshape(-1, 3); li = np.array([l.vertex_index for l in me.loops]); tri = np.array([list(p.loop_indices) for p in me.polygons])
# ---- mesh file: header, then positions (mm-ish, int16), uvs (uint16), indices ----
kindof = np.zeros(len(me.polygons), int) if KUMO else np.array([round(p.center.x / 40) for p in me.polygons]); names = [''] if KUMO else KINDS; cos = cos.copy()
if not KUMO: vk = np.zeros(len(cos), int); vk[li[tri]] = kindof[:, None]; cos[:, 0] -= vk * 40
lo_, hi_ = cos.min(0), cos.max(0); info = {'min': [float(lo_[0]), float(lo_[2]), float(-hi_[1])], 'max': [float(hi_[0]), float(hi_[2]), float(-lo_[1])], 'parts': {}}; blob = b''
for k_, name_ in enumerate(names):
    for part, sel in (('front', ~inside), ('room', inside)):
        sel = sel & (kindof == k_); key_ = part if KUMO else f'{name_}-{part}'
        if not sel.any(): continue
        L = tri[sel].ravel(); P_ = cos[li[L]]; P_ = np.stack([P_[:, 0], P_[:, 2], -P_[:, 1]], 1); a, b = np.array(info['min']), np.array(info['max']); q = np.round((P_ - a) / (b - a) * 65535).astype('<u2'); t = np.round(np.clip(uv[L], 0, 1) * 65535).astype('<u2')
        u, inv = np.unique(np.concatenate([q, t], 1), axis=0, return_inverse=True); inv = inv.ravel().reshape(-1, 3); assert len(u) < 65536, len(u); info['parts'][key_] = {'verts': len(u), 'index': int(inv.size)}
        pad = np.zeros((len(u), 4), '<u2'); pad[:, :3] = u[:, :3]; blob += pad.tobytes() + u[:, 3:].astype('<u2').tobytes() + inv.astype('<u2').tobytes(); blob += b'\0' * (-len(blob) % 4)
open(f'{OUT0}/shop.bin', 'wb').write(blob); json.dump(info, open(f'{OUT0}/shop.json', 'w')); print('MESH', info['parts'], len(blob) // 1024, 'KB', flush=True)
if ONLY == 'mesh': sys.exit()
bk = scene.render.bake; bk.margin = 5; bk.use_selected_to_active = False; bpy.ops.object.select_all(action='DESELECT'); S.select_set(True); bpy.context.view_layer.objects.active = S; cy.use_denoising = False
whole = me.copy()
def split():
    out = {}
    for part, drop in (('front', inside), ('room', ~inside)):
        if drop.all(): continue
        m2 = whole.copy(); bm = bmesh.new(); bm.from_mesh(m2); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if drop[f.index]], context='FACES'); bm.to_mesh(m2); bm.free(); o = bpy.data.objects.new(part, m2); scene.collection.objects.link(o); o.matrix_world = M; m2.uv_layers.active = m2.uv_layers['atlas']; m2.uv_layers['UVMap'].active_render = True; out[part] = o
    return out
two = split(); bpy.data.objects.remove(S)
for part, o in two.items():
    if ONLY and ONLY != part: continue
    size = SIZE if part == 'front' else SIZE // 2
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    for kind in ('COMBINED', 'NORMAL', 'ROUGHNESS') if part == 'front' and KUMO else ('COMBINED',):  # the room needs no relief, it is behind glass
        t0 = time.time(); img = bpy.data.images.new(f'{part}{kind}', size, size, float_buffer=True, alpha=False); img.colorspace_settings.name = 'Linear Rec.709' if kind == 'COMBINED' else 'Non-Color'; material_set(img); cy.samples = SPP if kind == 'COMBINED' else 8
        kw = dict(pass_filter={'EMIT', 'DIRECT', 'INDIRECT', 'DIFFUSE', 'GLOSSY'}) if kind == 'COMBINED' else {}
        bpy.ops.object.bake(type=kind, uv_layer='atlas', normal_space='OBJECT', use_clear=True, margin=5, **kw); px = np.empty(size * size * 4, 'f'); img.pixels.foreach_get(px); np.save(f'{OUT0}/{part}-{kind.lower()}.npy', px.reshape(size, size, 4)[..., :3].astype('f2'))
        if kind == 'COMBINED': scene.view_settings.exposure = (.8 if part == 'front' else -.7) if KUMO else (.9 if part == 'front' else .1); scene.render.image_settings.file_format = 'PNG'; img.save_render(f'{OUT0}/{part}-light.png', scene=scene)
        print('BAKED', part, kind, round(time.time() - t0, 1), 's', flush=True)
