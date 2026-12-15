# Blender (4.2 LTS) side of the baked-lighting pipeline. Run by scripts/bake/run.mjs.
#
# Input : the room exported from the site (GLB). Mesh names carry a role:
#   bk_*  static surfaces to bake      em_sky_* / em_cove_* / em_bulb_*  light emitters
#   oc_*  occluders only               anything else (expanded instances): occluders
# Output: room.glb (baked meshes with bevels + lightmap UV as TEXCOORD_1),
#         room-light.webp (bounced light, sRGB), room-ao.webp (ambient occlusion).
import argparse
import json
import math
import os
import sys

import bpy
import numpy as np

p = argparse.ArgumentParser()
p.add_argument('--in', dest='src', required=True)
p.add_argument('--out', required=True)
p.add_argument('--assets', required=True)
p.add_argument('--work', required=True)
p.add_argument('--samples', type=int, default=256)
p.add_argument('--size', type=int, default=2048)
args = p.parse_args(sys.argv[sys.argv.index('--') + 1:])
SIZE = args.size


def log(*a):
    print('[bake]', *a, flush=True)


bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=args.src)
sc = bpy.context.scene


# the site's simple furniture (groups named fx_*) is replaced by the Blender furniture
def under_fx(o):
    while o:
        if o.name.startswith('fx_'):
            return True
        o = o.parent
    return False


for o in [o for o in sc.objects if under_fx(o)]:
    bpy.data.objects.remove(o)
meshes = [o for o in sc.objects if o.type == 'MESH']
bake = [o for o in meshes if o.name.startswith('bk_')]
emit = [o for o in meshes if o.name.startswith('em_')]
log(f'{len(bake)} to bake, {len(emit)} emitters, {len(meshes) - len(bake) - len(emit)} occluders')

# ── render settings ─────────────────────────────────────────────
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = args.samples
sc.cycles.use_denoising = False
sc.cycles.max_bounces = 6
sc.cycles.diffuse_bounces = 4
sc.cycles.glossy_bounces = 2
sc.cycles.transmission_bounces = 2
sc.cycles.sample_clamp_indirect = 8

world = bpy.data.worlds.new('dusk-void')
sc.world = world
world.use_nodes = True
bg = world.node_tree.nodes['Background']
bg.inputs[0].default_value = (0.03, 0.05, 0.045, 1)
bg.inputs[1].default_value = 1.0
world.light_settings.distance = 0.9  # AO reach (m)


def emission(name, rgb, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs[0].default_value = (*rgb, 1)
    e.inputs[1].default_value = strength
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(e.outputs[0], o.inputs[0])
    return m


EMIT = {
    'sky': emission('sky', (1.0, 0.93, 0.82), 5.0),
    'cove': emission('cove', (1.0, 0.76, 0.48), 1.6),
    'bulb': emission('bulb', (1.0, 0.8, 0.55), 1.5),
}
for o in emit:
    if o.name.startswith('fu_'):
        continue
    kind = o.name.split('_')[1]
    o.data.materials.clear()
    o.data.materials.append(EMIT[kind])


# three.js (x, y, z) → Blender (x, -z, y)
def b(x, y, z):
    return (x, -z, y)


RW, RD, RH = 12, 14, 4.4
RIGHT, BACK = RW / 2, -RD / 2

sun = bpy.data.lights.new('sun', 'SUN')
sun.energy = 5.0
sun.angle = math.radians(2.5)
sun.color = (1.0, 0.89, 0.72)
sun_o = bpy.data.objects.new('sun', sun)
sc.collection.objects.link(sun_o)
from mathutils import Vector  # noqa: E402

d = Vector(b(-1, 0, 0)) - Vector(b(RIGHT + 6, 7, 1))
sun_o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


def point(name, pos, power, color, radius=0.15):
    L = bpy.data.lights.new(name, 'POINT')
    L.energy = power
    L.color = color
    L.shadow_soft_size = radius
    ob = bpy.data.objects.new(name, L)
    ob.location = b(*pos)
    sc.collection.objects.link(ob)


point('fill', (0, 3.6, 0), 120, (1.0, 0.84, 0.63), 0.6)
point('backGlow', (0, 2.2, BACK + 1.2), 160, (1.0, 0.85, 0.66), 0.5)

# ── geometry clean-up and craft details ─────────────────────────
for o in sc.objects:
    o.select_set(False)
for o in bake:
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=0.0001)
    bpy.ops.object.mode_set(mode='OBJECT')
    if o.data.has_custom_normals:
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
    dims = [v for v in o.dimensions if v > 1e-3]
    # soft rounded edges on furniture and small pieces (not on walls, floor, ceiling)
    if dims and max(dims) < 3.2 and len(o.data.vertices) < 6000:
        w = min(0.012, min(dims) * 0.12)
        if w > 0.0015:
            bv = o.modifiers.new('bevel', 'BEVEL')
            bv.width = w
            bv.segments = 3
            bv.limit_method = 'ANGLE'
            bv.angle_limit = math.radians(40)
            bv.harden_normals = True
            bpy.ops.object.modifier_apply(modifier=bv.name)
    o.select_set(False)

# ── furniture (scripts/bake/furniture.py) ───────────────────────
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import furniture  # noqa: E402

furn = furniture.build(args.assets)
leds = [o for o in furn if o.get('emit')]
furn_bake = [o for o in furn if not o.get('emit')]
emit += leds
_f = os.environ.get('FURN', '')
bake += [o for o in furn_bake if not _f or any(o.name.startswith('fu_' + k) for k in _f.split(','))]
log(f'furniture: {len(furn_bake)} pieces, {len(leds)} LED rings')

# ── lightmap UVs (second UV set, one shared atlas) ──────────────
for o in sc.objects:
    o.select_set(False)
for o in bake:
    uv = o.data.uv_layers.new(name='lightmap')
    o.data.uv_layers.active = uv
    o.select_set(True)
bpy.context.view_layer.objects.active = bake[0]
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.average_islands_scale()
bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=0.004)
bpy.ops.object.mode_set(mode='OBJECT')
log('lightmap UVs packed')
for _o in bake[:3] + bake[-3:]:
    _l = _o.data.uv_layers['lightmap'].data
    _u = np.empty(len(_l) * 2, np.float32); _l.foreach_get('uv', _u)
    log('DBGUV', _o.name, _o.data.uv_layers.active.name, len(_l), float(_u.min()) if len(_u) else None, float(_u.max()) if len(_u) else None)

# ── bake ────────────────────────────────────────────────────────
light = bpy.data.images.new('light', SIZE, SIZE, alpha=False, float_buffer=True)
sunb = bpy.data.images.new('sunbounce', SIZE, SIZE, alpha=False, float_buffer=True)
ao = bpy.data.images.new('ao', SIZE, SIZE, alpha=False, float_buffer=True)
light.pixels.foreach_set(np.tile(np.array([-1, -1, -1, 1], np.float32), SIZE * SIZE))  # -1 = not covered
ao.pixels.foreach_set(np.ones(SIZE * SIZE * 4, np.float32))

nodes = []
for m in {s.material for o in bake for s in o.material_slots if s.material}:
    m.use_nodes = True
    n = m.node_tree.nodes.new('ShaderNodeTexImage')
    m.node_tree.nodes.active = n
    nodes.append(n)


def run_bake(img, kind, **kw):
    for n in nodes:
        n.image = img
    for o in sc.objects:
        o.select_set(o in bake)
    bpy.context.view_layer.objects.active = bake[0]
    sc.render.bake.margin = 6
    sc.render.bake.margin_type = 'EXTEND'
    bpy.ops.object.bake(type=kind, margin=6, use_clear=False, **kw)
    log(kind, 'baked')


# A: the room's static light (fill, back glow, windows, coves, bulbs): direct + bounced.
#    On the site these lights are switched off once the bake has loaded.
sun_o.hide_render = True
run_bake(light, 'DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})
_px = np.empty(SIZE * SIZE * 4, np.float32); light.pixels.foreach_get(_px)
log('coverage', float((_px[0::4] >= 0).mean()))
log('DBG', light.name, float(_px.min()), float(_px.max()), [i.name for i in bpy.data.images if i.is_dirty][:20], len(nodes))
# B: the sun stays live on the site (moving shadows), so only its bounce is baked.
sun_o.hide_render = False
for ob in sc.objects:
    if ob.type == 'LIGHT' and ob is not sun_o:
        ob.hide_render = True
for ob in emit:
    ob.hide_render = True
sc.cycles.samples = max(32, args.samples // 2)
run_bake(sunb, 'DIFFUSE', pass_filter={'INDIRECT'})
sc.cycles.samples = max(64, args.samples)
run_bake(ao, 'AO')


def pixels(img):
    a = np.empty(SIZE * SIZE * 4, np.float32)
    img.pixels.foreach_get(a)
    return a.reshape(SIZE, SIZE, 4)[..., :3]


def blur(a, r):
    # separable box blur ×2 ≈ gaussian
    for _ in range(2):
        for ax in (0, 1):
            c = np.cumsum(np.pad(a, [(r + 1, r) if i == ax else (0, 0) for i in range(a.ndim)], mode='edge'), axis=ax)
            hi = np.take(c, range(2 * r + 1, c.shape[ax]), axis=ax)
            lo = np.take(c, range(0, c.shape[ax] - 2 * r - 1), axis=ax)
            a = (hi - lo) / (2 * r + 1)
    return a


L = pixels(light)
mask = (L[..., :1] >= 0).astype(np.float32)
L = np.maximum(L, 0) + np.maximum(pixels(sunb), 0)
# light denoise: normalised blur inside the covered texels only (no bleeding into gaps)
L = blur(L * mask, 2) / np.maximum(blur(mask, 2), 1e-4) * mask
A = pixels(ao)[..., :1]
A = np.where(mask > 0, blur(A * mask, 1) / np.maximum(blur(mask, 1), 1e-4), 1.0)

covered = L[mask[..., 0] > 0]
# typical surfaces at ~0.5; highlights rolled off softly instead of clipping
scale = 0.5 / max(np.percentile(covered.max(axis=1), 85), 1e-4)
L = L * scale
L = np.where(L > 0.7, 0.7 + 0.3 * (1 - np.exp(-(L - 0.7) / 0.3)), L)
fill = covered.mean(axis=0) * scale  # uncovered texels: average light (meshes without uv1 sample 0,0)
L = np.where(mask > 0, L, fill)
log('light scale', scale)


def srgb(x):
    return np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.power(x, 1 / 2.4) - 0.055)


def save(name, rgb):
    img = bpy.data.images.new(name, SIZE, SIZE, alpha=False, float_buffer=False)
    img.colorspace_settings.name = 'Non-Color'
    px = np.concatenate([rgb, np.ones((SIZE, SIZE, 1), np.float32)], axis=2).astype(np.float32)
    img.pixels.foreach_set(px.ravel())
    img.file_format = 'WEBP'
    path = os.path.join(args.out, name)
    img.filepath_raw = path
    img.save(filepath=path, quality=88)
    log('saved', path)


save('room-light.webp', srgb(L).astype(np.float32))
save('room-ao.webp', np.repeat(np.clip(A, 0, 1), 3, axis=2))

# ── export: baked room meshes (geometry only) + furniture (with materials) ──
for n in nodes:
    n.id_data.nodes.remove(n)
for o in bake:
    if o.name.startswith('bk_'):
        o.data.materials.clear()
for o in sc.objects:
    o.select_set(o in bake or o in leds)
bpy.ops.export_scene.gltf(
    filepath=os.path.join(args.out, 'room.glb'), export_format='GLB', use_selection=True,
    export_materials='EXPORT', export_image_format='WEBP', export_image_quality=80,
    export_texcoords=True, export_normals=True, export_apply=True,
    export_yup=True, export_extras=False, export_animations=False, export_skins=False, export_morph=False,
)
with open(os.path.join(args.out, 'room-bake.json'), 'w') as f:
    json.dump({'scale': float(scale), 'objects': len(bake)}, f)
log('exported room.glb')
