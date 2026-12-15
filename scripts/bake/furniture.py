# Furniture for the home 3D room, built in Blender (imported by bake.py).
#
# Custom pieces are modelled here to match MWM's style (soft upholstery from
# bevel + subdivision): a curved bouclé sofa with real cushions, two velvet tub
# chairs on brass legs and a gold ring LED chandelier. Real-world pieces come
# from Poly Haven (CC0): marble coffee table, potted plants, ceramic and brass vases.
#
# Every object is named fu_* and placed in the site's coordinates. Material names
# that match the site's own materials (boucle, velvet, brass, walnut, led…) are
# swapped for them on the site, so textures and sheen stay consistent.
import math
import os

import bmesh
import bpy
from mathutils import Matrix, Vector

RH = 4.4
BACK = -7.0


def tb(x, y, z):
    """three.js (Y up) → Blender (Z up)."""
    return Vector((x, -z, y))


def material(name, color, rough=0.8, metal=0.0, emit=None):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*emit[0], 1)
        b.inputs['Emission Strength'].default_value = emit[1]
    return m


def mats():
    return {
        'boucle': material('boucle', (0.86, 0.81, 0.72), 0.95),
        'velvet': material('velvet', (0.02, 0.16, 0.10), 0.8),
        'pillowGold': material('pillowGold', (0.62, 0.42, 0.16), 0.75),
        'brass': material('brass', (0.85, 0.62, 0.35), 0.28, 1.0),
        'walnut': material('walnut', (0.16, 0.09, 0.05), 0.55),
        'led': material('led', (1.0, 0.86, 0.62), 0.3, 0.0, ((1.0, 0.78, 0.5), 3.0)),
    }


def new_object(name, bm, mat):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def soften(ob, bevel=0.04, segments=2, subsurf=1, angle=35):
    """Upholstery look: bevel the edges, then subdivide, then apply."""
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.scene.objects:
        o.select_set(o is ob)
    if bevel:
        bv = ob.modifiers.new('bevel', 'BEVEL')
        bv.width = bevel
        bv.segments = segments
        bv.limit_method = 'ANGLE'
        bv.angle_limit = math.radians(angle)
        bpy.ops.object.modifier_apply(modifier=bv.name)
    if subsurf:
        ss = ob.modifiers.new('subsurf', 'SUBSURF')
        ss.levels = subsurf
        ss.render_levels = subsurf
        bpy.ops.object.modifier_apply(modifier=ss.name)
    bpy.ops.object.shade_smooth()
    return ob


def world_uv(ob, size=0.6):
    """UVs in world scale, so fabric textures keep the same weave size."""
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.scene.objects:
        o.select_set(o is ob)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.cube_project(cube_size=size, correct_aspect=True, clip_to_bounds=False, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')


def ring_box(name, cx, cz, r0, r1, a0, a1, y0, y1, mat, seg=None):
    """A box bent along an arc: P(r, θ, y) = (cx + r cosθ, y, cz + r sinθ) in three.js space."""
    seg = seg or max(4, int(abs(a1 - a0) / math.radians(5)))
    bm = bmesh.new()
    rings = []
    for i in range(seg + 1):
        t = a0 + (a1 - a0) * i / seg
        c, s = math.cos(t), math.sin(t)
        ring = [bm.verts.new(tb(cx + r * c, y, cz + r * s)) for r, y in ((r0, y0), (r1, y0), (r1, y1), (r0, y1))]
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for k in range(4):
            bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return new_object(name, bm, mat)


def box(name, center, size, mat, rot_y=0.0):
    """Axis box in three.js space (size = x, y, z), rotated about the vertical axis."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector((size[0], size[2], size[1])), verts=bm.verts)
    bmesh.ops.rotate(bm, verts=bm.verts, cent=Vector(), matrix=Matrix.Rotation(rot_y, 3, 'Z'))
    bmesh.ops.translate(bm, vec=tb(*center), verts=bm.verts)
    return new_object(name, bm, mat)


def cylinder(name, center, r_bottom, r_top, h, mat, segments=32):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segments, radius1=r_bottom, radius2=r_top, depth=h)
    bmesh.ops.translate(bm, vec=tb(center[0], center[1] + h / 2, center[2]), verts=bm.verts)
    return new_object(name, bm, mat)


def torus(name, center, R, r, mat, tilt=(0.0, 0.0), major=96, minor=12):
    bm = bmesh.new()
    verts = []
    for i in range(major):
        u = 2 * math.pi * i / major
        row = []
        for j in range(minor):
            v = 2 * math.pi * j / minor
            p = Vector(((R + r * math.cos(v)) * math.cos(u), (R + r * math.cos(v)) * math.sin(u), r * math.sin(v)))
            row.append(bm.verts.new(p))
        verts.append(row)
    for i in range(major):
        for j in range(minor):
            a, b = verts[i][j], verts[(i + 1) % major][j]
            c, d = verts[(i + 1) % major][(j + 1) % minor], verts[i][(j + 1) % minor]
            bm.faces.new((a, b, c, d))
    rot = Matrix.Rotation(tilt[0], 3, 'X') @ Matrix.Rotation(tilt[1], 3, 'Y')
    bmesh.ops.rotate(bm, verts=bm.verts, cent=Vector(), matrix=rot)
    bmesh.ops.translate(bm, vec=tb(*center), verts=bm.verts)
    ob = new_object(name, bm, mat)
    for poly in ob.data.polygons:
        poly.use_smooth = True
    return ob


# ── custom pieces ───────────────────────────────────────────────
def sofa(M, out):
    cx, cz = 0.0, 2.2
    a0, a1 = math.pi * 0.17, math.pi * 0.83
    # plinth (recessed, dark walnut) and upholstered base
    out.append(soften(ring_box('fu_sofa_plinth', cx, cz, 1.66, 2.38, a0 + 0.02, a1 - 0.02, 0.0, 0.07, M['walnut']), 0.01, 1, 0))
    out.append(soften(ring_box('fu_sofa_base', cx, cz, 1.55, 2.5, a0, a1, 0.07, 0.36, M['boucle']), 0.05, 2, 1))
    # continuous curved back with arms that wrap the ends
    out.append(soften(ring_box('fu_sofa_back', cx, cz, 2.24, 2.52, a0, a1, 0.36, 0.86, M['boucle']), 0.09, 3, 1))
    for i, (s, e) in enumerate(((a0, a0 + 0.07), (a1 - 0.07, a1))):
        out.append(soften(ring_box(f'fu_sofa_arm{i}', cx, cz, 1.55, 2.3, s, e, 0.36, 0.64, M['boucle']), 0.06, 3, 1))
    # seat and back cushions, three modules with a small gap
    span = (a1 - 0.075) - (a0 + 0.075)
    for k in range(3):
        s = a0 + 0.075 + span * k / 3 + 0.006
        e = a0 + 0.075 + span * (k + 1) / 3 - 0.006
        out.append(soften(ring_box(f'fu_sofa_seat{k}', cx, cz, 1.58, 2.25, s, e, 0.36, 0.53, M['boucle']), 0.07, 3, 1))
        out.append(soften(ring_box(f'fu_sofa_cush{k}', cx, cz, 2.04, 2.24, s, e, 0.53, 0.84, M['boucle']), 0.08, 3, 1))
    # throw pillows
    for k, (t, m) in enumerate(((0.36, 'pillowGold'), (0.5, 'velvet'), (0.64, 'pillowGold'))):
        ang = math.pi * t
        p = (cx + 1.98 * math.cos(ang), 0.72, cz + 1.98 * math.sin(ang))
        out.append(soften(box(f'fu_pillow{k}', p, (0.46, 0.42, 0.14), M[m], rot_y=-(math.pi / 2 + ang)), 0.06, 3, 1))


def tub_chair(M, out, tag, x, z, face):
    """Velvet tub chair facing direction `face` (radians in the three.js XZ plane)."""
    back = face + math.pi
    out.append(soften(ring_box(f'fu_{tag}_shell', x, z, 0.3, 0.44, back - 1.95, back + 1.95, 0.14, 0.74, M['velvet']), 0.07, 3, 1))
    out.append(soften(cylinder(f'fu_{tag}_base', (x, 0.14, z), 0.42, 0.42, 0.24, M['velvet'], 40), 0.05, 3, 1))
    out.append(soften(cylinder(f'fu_{tag}_seat', (x, 0.38, z), 0.33, 0.33, 0.13, M['velvet'], 40), 0.05, 3, 1))
    for k in range(4):
        a = back + math.pi / 4 + k * math.pi / 2
        out.append(cylinder(f'fu_{tag}_leg{k}', (x + 0.3 * math.cos(a), 0.0, z + 0.3 * math.sin(a)), 0.012, 0.02, 0.14, M['brass'], 12))


def chandelier(M, out, x, z):
    """Three interlocking gold rings with a warm LED line, hung from fine cables."""
    rings = [(0.78, 3.15, (0.10, 0.0)), (0.56, 2.98, (-0.08, 0.12)), (0.36, 2.84, (0.05, -0.1))]
    for k, (R, y, tilt) in enumerate(rings):
        out.append(torus(f'fu_ring{k}', (x, y, z), R, 0.024, M['brass'], tilt, 128, 12))
        led = torus(f'fu_led{k}', (x, y - 0.022, z), R, 0.011, M['led'], tilt, 128, 8)
        led['emit'] = True
        out.append(led)
        for c in range(2):
            a = c * math.pi + k * 0.9
            out.append(cylinder(f'fu_cable{k}{c}', (x + R * math.cos(a), y, z + R * math.sin(a)), 0.003, 0.003, RH - y, M['brass'], 6))
    out.append(cylinder('fu_canopy', (x, RH - 0.04, z), 0.14, 0.14, 0.04, M['brass'], 32))


# ── Poly Haven pieces ───────────────────────────────────────────
def import_asset(assets, asset_id, name, pos, height=None, width=None, rot_y=0.0, max_faces=8000, live=False):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(assets, asset_id, f'{asset_id}.gltf'))
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == 'MESH']
    # bake hierarchy into mesh data so each piece is a plain, placed object
    for o in meshes:
        mw = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = mw
    for o in new:
        if o.type != 'MESH':
            bpy.data.objects.remove(o)
    for o in bpy.context.scene.objects:
        o.select_set(o in meshes)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    lo = Vector((min(v[i] for o in meshes for v in [o.matrix_world @ w.co for w in o.data.vertices]) for i in range(3)))
    hi = Vector((max(v[i] for o in meshes for v in [o.matrix_world @ w.co for w in o.data.vertices]) for i in range(3)))
    size = hi - lo
    s = height / size.z if height else width / max(size.x, size.y)
    target = tb(*pos)
    for i, o in enumerate(meshes):
        me = o.data
        me.transform(Matrix.Translation(Vector((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z))))
        me.transform(Matrix.Rotation(rot_y, 4, 'Z') @ Matrix.Scale(s, 4))
        o.location = target
        o.name = f'fu_{name}{i}'
        if live:
            o['live'] = True
        if len(me.polygons) > max_faces:
            d = o.modifiers.new('decimate', 'DECIMATE')
            d.ratio = max_faces / len(me.polygons)
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.modifier_apply(modifier=d.name)
    bpy.ops.object.select_all(action='DESELECT')
    return meshes


def build(assets):
    """Create all furniture. Returns the fu_* objects."""
    M = mats()
    out = []
    sofa(M, out)
    table = (0.0, 0.35)
    for tag, (x, z) in (('chairL', (-1.95, -0.95)), ('chairR', (1.95, -0.95))):
        tub_chair(M, out, tag, x, z, math.atan2(table[1] - z, table[0] - x))
    chandelier(M, out, 0.0, 0.5)
    for o in out:
        if o.data.materials and o.data.materials[0].name in ('boucle', 'velvet', 'pillowGold'):
            world_uv(o)
    out += import_asset(assets, 'coffee_table_round_01', 'table', (0.0, 0.0, 0.35), width=1.15)
    out += import_asset(assets, 'ceramic_vase_01', 'vaseC', (0.2, 0.0, 0.25), height=0.3)  # y fixed below
    out += import_asset(assets, 'brass_vase_01', 'vaseB', (-3.85, 0.86, BACK + 0.55), height=0.34)
    out += import_asset(assets, 'potted_plant_02', 'plantA', (2.95, 0.0, 4.3), height=1.25, rot_y=0.6, max_faces=5000, live=True)
    out += import_asset(assets, 'potted_plant_01', 'plantB', (-2.9, 0.0, 4.5), height=1.05, rot_y=-0.4, max_faces=5000, live=True)
    # sit the ceramic vase on the table top
    top = max((o.matrix_world @ v.co).z for o in out if o.name.startswith('fu_table') for v in o.data.vertices)
    for o in out:
        if o.name.startswith('fu_vaseC'):
            o.location.z = top
    # downsize textures for the web
    for img in bpy.data.images:
        if img.size[0] > 512:
            img.scale(512, 512)
    return out
