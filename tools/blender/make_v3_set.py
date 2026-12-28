"""M1-V3 handcrafted 3D set for the village green (Art-First HD-2D hybrid).

Run headless:  blender -b --python tools/blender/make_v2_set.py
Exports GLB models to public/models/v3/ (glTF binary, +Y up, metres, origin at
ground centre, front facing -Y in Blender = +Z in glTF).

Every part is UV-mapped at world scale (1 UV unit = 2 m, matching the calm 64 px
v3 material textures at 32 px/m) so the authored textures tile on the geometry
instead of stretching across each face.
"""
import bpy
import bmesh
import math
import os
import random

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "public", "models", "v3")
os.makedirs(OUT, exist_ok=True)

MAT_COLORS = {
    "limestone": (0.78, 0.70, 0.54),
    "weathered_stone": (0.62, 0.58, 0.52),
    "mossy_stone": (0.45, 0.52, 0.38),
    "cliff_rock": (0.50, 0.44, 0.48),
    "plaster": (0.96, 0.90, 0.78),
    "timber": (0.42, 0.30, 0.21),
    "wood_planks": (0.54, 0.42, 0.27),
    "roof_terracotta": (0.71, 0.33, 0.24),
    "roof_teal": (0.18, 0.43, 0.43),
    "roof_thatch": (0.72, 0.58, 0.34),
    "grass": (0.42, 0.55, 0.28),
    "dirt_path": (0.55, 0.44, 0.32),
    "cobblestone": (0.62, 0.58, 0.52),
    "foliage": (0.30, 0.48, 0.26),
    "foliage_light": (0.48, 0.62, 0.30),
    "foliage_deep": (0.18, 0.32, 0.22),
    "bark": (0.36, 0.27, 0.20),
    "fabric_red": (0.71, 0.33, 0.24),
    "fabric_teal": (0.18, 0.43, 0.43),
    "fabric_cream": (0.92, 0.86, 0.72),
    "metal_iron": (0.29, 0.31, 0.35),
    "gold": (0.95, 0.76, 0.31),
    "parchment": (0.90, 0.82, 0.64),
    "window_glow": (1.0, 0.78, 0.34),
    "rune_stone": (0.40, 0.42, 0.50),
    "water": (0.30, 0.52, 0.60),
    "rune_glow": (0.50, 0.89, 0.88),
    "rune_plate": (0.40, 0.42, 0.50),
}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mat(name):
    m = bpy.data.materials.get(name)
    if m is None:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        bsdf = m.node_tree.nodes.get("Principled BSDF")
        if bsdf:
            bsdf.inputs["Base Color"].default_value = (*MAT_COLORS.get(name, (0.8, 0.8, 0.8)), 1.0)
            bsdf.inputs["Roughness"].default_value = 0.9
    return m


# ── UV helpers ───────────────────────────────────────────────────────────────

def ensure_uv(o):
    me = o.data
    if not me.uv_layers:
        me.uv_layers.new(name="UVMap")
    return me.uv_layers.active.data


def box_uv(o, tile=2.0):
    me = o.data
    uv = ensure_uv(o)
    for poly in me.polygons:
        n = poly.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            if ax == 0:
                u, v = co.y, co.z
            elif ax == 1:
                u, v = co.x, co.z
            else:
                u, v = co.x, co.y
            uv[li].uv = (u / tile, v / tile)


def cyl_uv(o, tile=2.0, radius=1.0):
    me = o.data
    uv = ensure_uv(o)
    reps = max(1, round(2 * math.pi * radius / tile))
    for poly in me.polygons:
        n = poly.normal
        if abs(n.z) > 0.72:
            for li in poly.loop_indices:
                co = me.vertices[me.loops[li].vertex_index].co
                uv[li].uv = (co.x / tile, co.y / tile)
        else:
            for li in poly.loop_indices:
                co = me.vertices[me.loops[li].vertex_index].co
                a = math.atan2(co.y, co.x)
                uv[li].uv = ((a / (2 * math.pi) + 0.5) * reps, co.z / tile)


def lathe_uv(o, tile=2.0, radius=1.0):
    me = o.data
    uv = ensure_uv(o)
    reps = max(1, round(2 * math.pi * radius / tile))
    for poly in me.polygons:
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            a = math.atan2(co.y, co.x)
            uv[li].uv = ((a / (2 * math.pi) + 0.5) * reps, co.z / tile)


def sphere_uv(o, tile=2.0, radius=1.0):
    me = o.data
    uv = ensure_uv(o)
    for poly in me.polygons:
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            a = math.atan2(co.y, co.x)
            b = math.acos(max(-1.0, min(1.0, co.z / max(1e-5, co.length))))
            uv[li].uv = (a * radius / tile, b * radius / tile)


# ── primitives ───────────────────────────────────────────────────────────────

def apply_mods(o):
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


def box(name, size, loc, rot=(0, 0, 0), material=None, bevel=0.035, uv=2.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel and bevel > 0:
        m = o.modifiers.new("bevel", "BEVEL")
        m.width = bevel
        m.segments = 1
        m.limit_method = "ANGLE"
        m.angle_limit = math.radians(40)
        apply_mods(o)
    if material:
        o.data.materials.append(material)
    box_uv(o, uv)
    return o


def cyl(name, r, depth, loc, rot=(0, 0, 0), verts=14, material=None, r2=None, uv=2.0):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if material:
        o.data.materials.append(material)
    cyl_uv(o, uv, max(r, r2 or 0))
    return o


def sphere(name, radius, loc, material=None, scale=(1, 1, 1), subdiv=1, uv=2.0):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=radius, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if material:
        o.data.materials.append(material)
    sphere_uv(o, uv, radius)
    return o


def torus(name, major, minor, loc, rot=(0, 0, 0), material=None, uv=2.0):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=16, minor_segments=6, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if material:
        o.data.materials.append(material)
    cyl_uv(o, uv, major)
    return o


def lathe(name, profile, loc, segments=18, material=None, uv=2.0):
    bm = bmesh.new()
    rings = []
    for (r, z) in profile:
        ring = []
        for i in range(segments):
            a = 2 * math.pi * i / segments
            ring.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)))
        rings.append(ring)
    for k in range(len(rings) - 1):
        for i in range(segments):
            j = (i + 1) % segments
            bm.faces.new((rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]))
    bm.normal_update()
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    o = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(o)
    o.location = loc
    if material:
        o.data.materials.append(material)
    lathe_uv(o, uv, max(r for r, _ in profile))
    return o


def grid(name, nu, nv, fn, material=None, uv_scale=(1.0, 1.0), tile=2.0, double=False):
    """Build a (nu+1)x(nv+1) grid surface from fn(u, v) -> (x, y, z)."""
    verts = []
    for j in range(nv + 1):
        v = j / nv
        for i in range(nu + 1):
            u = i / nu
            verts.append(fn(u, v))
    faces = []
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            b = a + 1
            c = a + nu + 2
            d = a + nu + 1
            faces.append((a, b, c, d))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    o = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(o)
    if material:
        o.data.materials.append(material)
    uv = ensure_uv(o)
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            vi = mesh.loops[li].vertex_index
            j = vi // (nu + 1)
            i = vi % (nu + 1)
            uv[li].uv = (i / nu * uv_scale[0] / tile, j / nv * uv_scale[1] / tile)
    return o


def join(objs, name):
    objs = [o for o in objs if o is not None]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o


def export(obj, filename):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    path = os.path.join(OUT, filename)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_yup=True)
    tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    print("exported", filename, "tris", tris)


# ── architectural helpers ────────────────────────────────────────────────────

def gable_roof(parts, w, d, eave_z, ridge_z, overhang, material, upturn=0.14, sag=0.1, nu=10, nv=6, thick=0.14, uv_tile=2.0):
    """Gable roof with ridge along X, curved eaves and a slight sag."""
    half_w = w / 2 + overhang
    half_d = d / 2 + overhang
    slope_len = math.hypot(half_d, ridge_z - eave_z)

    def z_at(v):
        return eave_z + (ridge_z - eave_z) * v + upturn * (1 - v) ** 3 - sag * math.sin(math.pi * v)

    def y_at(v):
        return half_d * (1 - v) ** 0.94

    for side in (-1, 1):
        def fn(u, v, side=side):
            return (-half_w + 2 * half_w * u, side * y_at(v), z_at(v))
        parts.append(grid("roof", nu, nv, fn, material, uv_scale=(2 * half_w, slope_len), tile=uv_tile))
        # underside shell for thickness
        def fn2(u, v, side=side):
            return (-half_w + 2 * half_w * u, side * y_at(v), z_at(v) - thick)
        parts.append(grid("roof_under", nu, nv, fn2, material, uv_scale=(2 * half_w, slope_len), tile=uv_tile))
        # eave fascia
        parts.append(box("fascia", (2 * half_w, 0.1, 0.16), (0, side * (half_d + 0.02), z_at(0) - thick * 0.5), material=material, bevel=0.02))
    # gable end barge boards following each slope
    for sx in (-1, 1):
        for side in (-1, 1):
            ang = math.atan2(ridge_z - eave_z, half_d)
            parts.append(
                box(
                    "barge",
                    (0.12, slope_len + 0.1, 0.2),
                    (sx * (half_w - 0.02), side * half_d / 2, (eave_z + ridge_z) / 2 - 0.02),
                    rot=(-side * ang, 0, 0),
                    material=mat("timber"),
                    bevel=0.02,
                )
            )
    # ridge cap
    parts.append(cyl("ridge", 0.13, 2 * half_w + 0.1, (0, 0, ridge_z + 0.02), rot=(0, math.pi / 2, 0), verts=10, material=material, uv=uv_tile))
    for sx in (-1, 1):
        parts.append(sphere("finial", 0.14, (sx * (half_w - 0.02), 0, ridge_z + 0.1), material=mat("gold")))
        parts.append(cyl("finial_spike", 0.04, 0.36, (sx * (half_w - 0.02), 0, ridge_z + 0.3), verts=8, material=mat("gold")))


def hip_roof(parts, w, d, eave_z, ridge_z, overhang, ridge_len, material, upturn=0.2, sag=0.08, nu=8, nv=6, thick=0.14, uv_tile=2.0):
    half_w = w / 2 + overhang
    half_d = d / 2 + overhang
    half_r = ridge_len / 2

    def z_at(v):
        return eave_z + (ridge_z - eave_z) * v + upturn * (1 - v) ** 3 - sag * math.sin(math.pi * v)

    # front and back trapezoids
    for side in (-1, 1):
        slope_len = math.hypot(half_d, ridge_z - eave_z)
        def fn(u, v, side=side):
            x = (-half_w + (half_w - half_r) * v) + 2 * (half_w - (half_w - half_r) * v) * u
            return (x, side * half_d * (1 - v) ** 0.94, z_at(v))
        parts.append(grid("hip", nu, nv, fn, material, uv_scale=(2 * half_w, slope_len), tile=uv_tile))
        def fn2(u, v, side=side):
            x = (-half_w + (half_w - half_r) * v) + 2 * (half_w - (half_w - half_r) * v) * u
            return (x, side * half_d * (1 - v) ** 0.94, z_at(v) - thick)
        parts.append(grid("hip_under", nu, nv, fn2, material, uv_scale=(2 * half_w, slope_len), tile=uv_tile))
        parts.append(box("fascia", (2 * half_w, 0.1, 0.16), (0, side * (half_d + 0.02), z_at(0) - thick * 0.5), material=material, bevel=0.02))
    # left and right hip triangles
    for sx in (-1, 1):
        slope_len = math.hypot(half_w - half_r, ridge_z - eave_z)
        def fn(u, v, sx=sx):
            x = sx * (half_w - (half_w - half_r) * v)
            y = half_d * (1 - v) * (2 * u - 1)
            return (x, y, z_at(v))
        parts.append(grid("hip_side", nu, nv, fn, material, uv_scale=(2 * half_d, slope_len), tile=uv_tile))
        def fn2(u, v, sx=sx):
            x = sx * (half_w - (half_w - half_r) * v)
            y = half_d * (1 - v) * (2 * u - 1)
            return (x, y, z_at(v) - thick)
        parts.append(grid("hip_side_under", nu, nv, fn2, material, uv_scale=(2 * half_d, slope_len), tile=uv_tile))
        # hip ridge caps along the four hip lines
        for side in (-1, 1):
            dx = sx * (half_r - half_w)
            dy = -side * half_d
            dz = ridge_z - eave_z
            hlen = math.hypot(dx, dy)
            yaw = math.atan2(dy, dx)
            pitch = math.atan2(dz, hlen)
            parts.append(
                box(
                    "hip_cap",
                    (math.hypot(hlen, dz) + 0.1, 0.16, 0.14),
                    (sx * (half_w + half_r) / 2, side * half_d / 2, (eave_z + ridge_z) / 2 + 0.06),
                    rot=(0, -pitch, yaw),
                    material=material,
                    bevel=0.03,
                )
            )
    parts.append(cyl("ridge", 0.13, ridge_len + 0.2, (0, 0, ridge_z + 0.02), rot=(0, math.pi / 2, 0), verts=10, material=material, uv=uv_tile))
    for sx in (-1, 1):
        parts.append(sphere("finial", 0.13, (sx * (half_r + 0.02), 0, ridge_z + 0.1), material=mat("gold")))
        parts.append(cyl("finial_spike", 0.035, 0.34, (sx * (half_r + 0.02), 0, ridge_z + 0.28), verts=8, material=mat("gold")))


def gable_wall(parts, x, half_d, eave_z, ridge_z, material, thick=0.24, uv_tile=2.0):
    """Triangular gable-end wall closing the space between the eave line and the ridge."""
    h = ridge_z - eave_z
    for sx in (-1, 1):
        def fn(u, v, sx=sx):
            return (x + sx * thick * 0.5, (2 * u - 1) * half_d * (1 - v), eave_z + h * v)
        parts.append(grid("gable", 1, 1, fn, material, uv_scale=(2 * half_d, h), tile=uv_tile))


def window(parts, x, y, z, w, h, facing="front", glow=True, frame="timber", shutters=None, sill=True, flowerbox=False):
    """Window with glowing pane, timber frame, mullions and optional shutters/flower box."""
    fm = mat(frame)
    gm = mat("window_glow")
    if facing == "front":
        parts.append(box("win_pane", (w, 0.08, h), (x, y - 0.02, z), material=gm, bevel=0.01))
        parts.append(box("win_top", (w + 0.24, 0.14, 0.14), (x, y - 0.04, z + h / 2 + 0.05), material=fm, bevel=0.02))
        parts.append(box("win_bot", (w + 0.24, 0.14, 0.14), (x, y - 0.04, z - h / 2 - 0.05), material=fm, bevel=0.02))
        parts.append(box("win_l", (0.14, 0.14, h + 0.1), (x - w / 2 - 0.05, y - 0.04, z), material=fm, bevel=0.02))
        parts.append(box("win_r", (0.14, 0.14, h + 0.1), (x + w / 2 + 0.05, y - 0.04, z), material=fm, bevel=0.02))
        parts.append(box("win_mv", (0.07, 0.12, h), (x, y - 0.05, z), material=fm, bevel=0.01))
        parts.append(box("win_mh", (w, 0.12, 0.07), (x, y - 0.05, z), material=fm, bevel=0.01))
        if sill:
            parts.append(box("win_sill", (w + 0.4, 0.26, 0.1), (x, y - 0.12, z - h / 2 - 0.16), material=mat("limestone"), bevel=0.02))
        if shutters:
            sm = mat(shutters)
            for sx in (-1, 1):
                parts.append(box("shutter", (w * 0.42, 0.07, h + 0.06), (x + sx * (w / 2 + w * 0.26 + 0.1), y - 0.07, z), material=sm, bevel=0.02))
        if flowerbox:
            parts.append(box("fbox", (w + 0.2, 0.28, 0.24), (x, y - 0.2, z - h / 2 - 0.36), material=mat("wood_planks"), bevel=0.03))
            rnd = random.Random(int(abs(x * 31 + z * 17)) + 7)
            for i in range(5):
                fx = x - w / 2 + 0.12 + i * (w - 0.24) / 4
                parts.append(sphere("fleaf", 0.13, (fx, y - 0.2, z - h / 2 - 0.22), material=mat("foliage"), scale=(1, 1, 0.8)))
                parts.append(sphere("fbloom", 0.07, (fx + rnd.uniform(-0.04, 0.04), y - 0.26, z - h / 2 - 0.14), material=mat(rnd.choice(["fabric_red", "fabric_cream", "gold"]))))
    elif facing == "left":
        parts.append(box("win_pane", (0.08, w, h), (x - 0.02, y, z), material=gm, bevel=0.01))
        parts.append(box("win_top", (0.14, w + 0.24, 0.14), (x - 0.04, y, z + h / 2 + 0.05), material=fm, bevel=0.02))
        parts.append(box("win_bot", (0.14, w + 0.24, 0.14), (x - 0.04, y, z - h / 2 - 0.05), material=fm, bevel=0.02))
        parts.append(box("win_l", (0.14, 0.14, h + 0.1), (x - 0.04, y - w / 2 - 0.05, z), material=fm, bevel=0.02))
        parts.append(box("win_r", (0.14, 0.14, h + 0.1), (x - 0.04, y + w / 2 + 0.05, z), material=fm, bevel=0.02))
        parts.append(box("win_mv", (0.12, 0.07, h), (x - 0.05, y, z), material=fm, bevel=0.01))
        parts.append(box("win_mh", (0.12, w, 0.07), (x - 0.05, y, z), material=fm, bevel=0.01))
        if sill:
            parts.append(box("win_sill", (0.26, w + 0.4, 0.1), (x - 0.12, y, z - h / 2 - 0.16), material=mat("limestone"), bevel=0.02))
    elif facing == "right":
        parts.append(box("win_pane", (0.08, w, h), (x + 0.02, y, z), material=gm, bevel=0.01))
        parts.append(box("win_top", (0.14, w + 0.24, 0.14), (x + 0.04, y, z + h / 2 + 0.05), material=fm, bevel=0.02))
        parts.append(box("win_bot", (0.14, w + 0.24, 0.14), (x + 0.04, y, z - h / 2 - 0.05), material=fm, bevel=0.02))
        parts.append(box("win_l", (0.14, 0.14, h + 0.1), (x + 0.04, y - w / 2 - 0.05, z), material=fm, bevel=0.02))
        parts.append(box("win_r", (0.14, 0.14, h + 0.1), (x + 0.04, y + w / 2 + 0.05, z), material=fm, bevel=0.02))
        parts.append(box("win_mv", (0.12, 0.07, h), (x + 0.05, y, z), material=fm, bevel=0.01))
        parts.append(box("win_mh", (0.12, w, 0.07), (x + 0.05, y, z), material=fm, bevel=0.01))
        if sill:
            parts.append(box("win_sill", (0.26, w + 0.4, 0.1), (x + 0.12, y, z - h / 2 - 0.16), material=mat("limestone"), bevel=0.02))


def barrel(parts, x, y, z=0.0, s=1.0):
    prof = [(0.28 * s, 0), (0.34 * s, 0.15 * s), (0.37 * s, 0.4 * s), (0.34 * s, 0.65 * s), (0.28 * s, 0.8 * s)]
    parts.append(lathe("barrel", prof, (x, y, z), 14, mat("wood_planks")))
    for hz in (0.14, 0.4, 0.66):
        r = 0.345 if hz != 0.4 else 0.375
        parts.append(torus("hoop", r * s, 0.022 * s, (x, y, z + hz * s), material=mat("metal_iron")))
    parts.append(cyl("barrel_top", 0.27 * s, 0.04, (x, y, z + 0.8 * s), verts=14, material=mat("wood_planks")))


def crate(parts, x, y, z, s=0.7):
    parts.append(box("crate", (s, s, s), (x, y, z + s / 2), material=mat("wood_planks"), bevel=0.03))
    for sx in (-1, 1):
        for sy in (-1, 1):
            parts.append(box("crate_post", (0.08, 0.08, s + 0.04), (x + sx * (s / 2 - 0.02), y + sy * (s / 2 - 0.02), z + s / 2), material=mat("timber"), bevel=0.015))
    for sz in (0.06, s - 0.06):
        parts.append(box("crate_band", (s + 0.04, 0.07, 0.08), (x, y - s / 2, z + sz), material=mat("timber"), bevel=0.015))


def lantern(parts, x, y, z, scale=1.0):
    s = scale
    parts.append(box("lantern_cap", (0.3 * s, 0.3 * s, 0.06 * s), (x, y, z + 0.18 * s), material=mat("metal_iron"), bevel=0.02))
    parts.append(box("lantern_glow", (0.2 * s, 0.2 * s, 0.28 * s), (x, y, z), material=mat("window_glow"), bevel=0.01))
    parts.append(box("lantern_base", (0.26 * s, 0.26 * s, 0.05 * s), (x, y, z - 0.17 * s), material=mat("metal_iron"), bevel=0.02))
    for sx in (-1, 1):
        for sy in (-1, 1):
            parts.append(box("lantern_bar", (0.03 * s, 0.03 * s, 0.3 * s), (x + sx * 0.11 * s, y + sy * 0.11 * s, z), material=mat("metal_iron"), bevel=0.008))
    parts.append(cyl("lantern_finial", 0.05 * s, 0.14 * s, (x, y, z + 0.28 * s), verts=8, material=mat("metal_iron"), r2=0.01))


# ── models ───────────────────────────────────────────────────────────────────

def build_bell_pavilion():
    reset()
    stone, timber, teal, gold, iron, wood, red, glow = mat("limestone"), mat("timber"), mat("roof_teal"), mat("gold"), mat("metal_iron"), mat("wood_planks"), mat("fabric_red"), mat("window_glow")
    p = []
    # three-step stone plinth
    p.append(box("plinth1", (4.0, 2.9, 0.18), (0, 0, 0.09), material=stone, bevel=0.05))
    p.append(box("plinth2", (3.4, 2.4, 0.18), (0, 0, 0.27), material=stone, bevel=0.05))
    p.append(box("plinth3", (2.8, 1.9, 0.18), (0, 0, 0.45), material=stone, bevel=0.05))
    # corner stones on the plinth
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.append(box("plinth_corner", (0.42, 0.42, 0.2), (sx * 1.85, sy * 1.3, 0.1), material=mat("weathered_stone"), bevel=0.04))
    # posts with stone bases, capitals and knee braces
    for sx in (-1, 1):
        for sy in (-1, 1):
            px, py = sx * 1.15, sy * 0.65
            p.append(box("postbase", (0.38, 0.38, 0.3), (px, py, 0.66), material=stone, bevel=0.04))
            p.append(box("post", (0.2, 0.2, 2.9), (px, py, 2.0), material=timber, bevel=0.03))
            p.append(box("capital", (0.34, 0.34, 0.16), (px, py, 3.42), material=timber, bevel=0.03))
            # knee braces toward the lintels
            p.append(box("brace_x", (0.1, 0.1, 0.72), (px - sx * 0.26, py, 3.14), rot=(0, sx * 0.78, 0), material=timber, bevel=0.02))
            p.append(box("brace_y", (0.1, 0.1, 0.72), (px, py - sy * 0.26, 3.14), rot=(sy * 0.78, 0, 0), material=timber, bevel=0.02))
    # lintels
    p.append(box("beam_f", (2.9, 0.18, 0.24), (0, -0.65, 3.52), material=timber, bevel=0.03))
    p.append(box("beam_b", (2.9, 0.18, 0.24), (0, 0.65, 3.52), material=timber, bevel=0.03))
    p.append(box("beam_l", (0.18, 1.5, 0.24), (-1.15, 0, 3.52), material=timber, bevel=0.03))
    p.append(box("beam_r", (0.18, 1.5, 0.24), (1.15, 0, 3.52), material=timber, bevel=0.03))
    p.append(box("tie", (2.9, 0.14, 0.16), (0, 0, 3.76), material=timber, bevel=0.03))
    # carved beam ends
    for sx in (-1, 1):
        p.append(box("beam_end", (0.16, 0.3, 0.3), (sx * 1.52, -0.65, 3.52), material=timber, bevel=0.04))
        p.append(box("beam_end", (0.16, 0.3, 0.3), (sx * 1.52, 0.65, 3.52), material=timber, bevel=0.04))
    # hanging beam + iron hanger + bell
    p.append(box("hanger_beam", (0.18, 0.18, 0.5), (0, 0, 3.56), material=timber, bevel=0.03))
    p.append(cyl("hanger_rod", 0.035, 0.36, (0, 0, 3.36), verts=8, material=iron))
    prof = [(0.68, 0.0), (0.7, 0.05), (0.66, 0.12), (0.58, 0.24), (0.52, 0.4), (0.48, 0.58), (0.46, 0.74), (0.44, 0.88), (0.4, 0.98), (0.32, 1.08), (0.22, 1.16), (0.12, 1.22), (0.06, 1.26)]
    bell_parts = []
    bell_parts.append(lathe("bell", prof, (0, 0, 1.98), 24, gold))
    bell_parts.append(torus("bell_rim", 0.69, 0.06, (0, 0, 2.0), material=iron))
    bell_parts.append(torus("bell_band", 0.5, 0.035, (0, 0, 2.42), material=iron))
    bell_parts.append(torus("bell_crown", 0.13, 0.045, (0, 0, 3.24), material=gold))
    bell_parts.append(cyl("bell_cavity", 0.6, 0.06, (0, 0, 2.02), verts=24, material=iron))
    bell_parts.append(cyl("clapper_rod", 0.04, 0.5, (0, 0, 1.9), verts=8, material=iron))
    bell_parts.append(sphere("clapper", 0.16, (0, 0, 1.66), material=iron))
    # rope from the bell to the front-right post
    p.append(cyl("rope", 0.022, 1.5, (0.5, -0.42, 1.9), rot=(0.25, 0.35, 0), verts=6, material=mat("parchment")))
    # back plank panel + carved rail
    p.append(box("backpanel", (2.2, 0.08, 2.1), (0, 0.56, 2.1), material=wood, bevel=0.02))
    p.append(box("backrail", (2.2, 0.1, 0.12), (0, 0.52, 3.1), material=timber, bevel=0.02))
    # side railings: one clean rail on two posts
    for sx in (-1, 1):
        p.append(box("side_rail", (0.08, 1.2, 0.1), (sx * 1.15, 0, 1.62), material=timber, bevel=0.02))
        for sy in (-1, 1):
            p.append(box("rail_post", (0.08, 0.08, 0.98), (sx * 1.15, sy * 0.52, 1.13), material=timber, bevel=0.02))
    # wavy banners hung from the outer ends of the front beam so the bell stays clear
    for sx in (-1, 1):
        bx, by, bz = sx * 1.4, -0.72, 2.76
        bw, bh = 0.36, 1.12
        def bfn(u, v, bx=bx, by=by, bz=bz, bw=bw, bh=bh):
            x = bx - bw / 2 + bw * u
            cut = 0.14 * max(0.0, (v - 0.76) / 0.24) * (1.0 - abs(2 * u - 1))
            z = bz + bh / 2 - bh * v + cut
            y = by + 0.06 * math.sin(u * 5.0 + v * 2.6) * (0.3 + 0.7 * v)
            return (x, y, z)
        p.append(grid("banner", 6, 8, bfn, red, uv_scale=(bw, bh), tile=2.0))
        def bfn2(u, v, bfn=bfn):
            x, y, z = bfn(u, v)
            return (x, y + 0.025, z)
        p.append(grid("banner_back", 6, 8, bfn2, red, uv_scale=(bw, bh), tile=2.0))
        def btrim(u, v, bfn=bfn):
            x, y, z = bfn(u, 0.93 + 0.07 * v)
            return (x, y - 0.012, z)
        p.append(grid("banner_trim", 6, 1, btrim, gold, uv_scale=(bw, 0.08), tile=2.0))
        p.append(box("banner_emblem", (0.16, 0.05, 0.16), (bx, by - 0.07, bz + 0.06), rot=(0, 0.78, 0), material=gold, bevel=0.01))
        p.append(box("banner_rod", (bw + 0.14, 0.06, 0.06), (bx, by, bz + bh / 2 + 0.04), material=iron, bevel=0.015))
    # hanging lanterns
    for sx in (-1, 1):
        p.append(cyl("lantern_rod", 0.02, 0.34, (sx * 1.62, -0.7, 3.42), verts=6, material=iron))
        lantern(p, sx * 1.62, -0.7, 3.08, 1.0)
    # stone lanterns at the front corners of the plinth
    for sx in (-1, 1):
        p.append(box("sl_base", (0.34, 0.34, 0.62), (sx * 1.78, -1.16, 0.31), material=stone, bevel=0.04))
        p.append(box("sl_glow", (0.22, 0.22, 0.24), (sx * 1.78, -1.16, 0.76), material=glow, bevel=0.01))
        p.append(box("sl_cap", (0.42, 0.42, 0.1), (sx * 1.78, -1.16, 0.94), material=mat("roof_teal"), bevel=0.03))
        p.append(sphere("sl_finial", 0.07, (sx * 1.78, -1.16, 1.04), material=gold))
    # hip roof
    hip_roof(p, 3.8, 2.8, 3.66, 5.05, 0.55, 1.5, teal, upturn=0.24, sag=0.1, uv_tile=2.0)
    p.append(cyl("spire", 0.05, 0.5, (0, 0, 5.32), verts=8, material=gold))
    p.append(sphere("spire_ball", 0.12, (0, 0, 5.16), material=gold))
    obj = join(p, "bell_pavilion")
    export(obj, "bell_pavilion.glb")
    # separate swinging bell, origin at the hanging pivot (z = 3.0)
    bell = join(bell_parts, "bell")
    for v in bell.data.vertices:
        v.co.z -= 3.2
    bell.data.update()
    export(bell, "bell.glb")


def build_inn():
    reset()
    stone, plaster, timber, teal, terra, glow, wood, gold, iron = mat("limestone"), mat("plaster"), mat("timber"), mat("roof_teal"), mat("roof_terracotta"), mat("window_glow"), mat("wood_planks"), mat("gold"), mat("metal_iron")
    p = []
    W, D = 8.6, 5.2
    p.append(box("base", (W + 0.4, D + 0.4, 0.35), (0, 0, 0.175), material=stone, bevel=0.06))
    p.append(box("ground", (W, D, 2.7), (0, 0, 1.7), material=stone, bevel=0.05))
    p.append(box("upper", (W + 0.6, D + 0.6, 2.5), (0, 0, 4.3), material=plaster, bevel=0.05))
    # jetty brackets under the overhang
    for x in (-4.0, -2.4, -0.8, 0.8, 2.4, 4.0):
        p.append(box("jetty", (0.16, 0.5, 0.2), (x, -D / 2 - 0.2, 3.0), material=timber, bevel=0.03))
    # front timber frame
    fy = -(D + 0.6) / 2 - 0.03
    for x in (-4.4, -2.95, -1.5, -0.05, 1.4, 2.85, 4.4):
        p.append(box("post", (0.22, 0.14, 2.5), (x, fy, 4.3), material=timber, bevel=0.03))
    for z in (3.1, 5.5):
        p.append(box("rail", (W + 0.6, 0.14, 0.22), (0, fy, z), material=timber, bevel=0.03))
    for x, ang in ((-3.68, 0.72), (3.63, -0.72)):
        p.append(box("brace", (0.16, 0.1, 2.0), (x, fy, 4.3), rot=(0, ang, 0), material=timber, bevel=0.02))
    # side timber frames
    for sx in (-1, 1):
        for z in (3.1, 5.5):
            p.append(box("side_rail", (0.14, D + 0.6, 0.22), (sx * (W + 0.6) / 2, 0, z), material=timber, bevel=0.03))
        for y in (-2.2, 0, 2.2):
            p.append(box("side_post", (0.14, 0.22, 2.5), (sx * (W + 0.6) / 2, y, 4.3), material=timber, bevel=0.03))
    # roof
    gable_roof(p, W + 0.6, D + 0.6, 5.6, 8.3, 0.6, teal, upturn=0.18, sag=0.12, uv_tile=2.0)
    # closed gable-end walls + timber framing + attic windows
    for sx in (-1, 1):
        gx = sx * (W + 0.6) / 2
        gable_wall(p, gx, (D + 0.6) / 2, 5.6, 8.3, plaster)
        fx = gx + sx * 0.14
        p.append(box("gable_post", (0.14, 0.2, 2.5), (fx, 0, 6.9), material=timber, bevel=0.03))
        p.append(box("gable_collar", (0.14, 3.4, 0.2), (fx, 0, 6.35), material=timber, bevel=0.03))
        for sy in (-1, 1):
            p.append(box("gable_brace", (0.14, 0.16, 1.7), (fx, sy * 1.25, 6.9), rot=(sy * 0.62, 0, 0), material=timber, bevel=0.02))
        window(p, gx + sx * 0.12, 0, 7.15, 0.72, 0.72, "right" if sx > 0 else "left", frame="timber", sill=False)
    # dormers
    for dx in (-2.2, 2.2):
        p.append(box("dormer", (1.5, 1.4, 1.2), (dx, -1.95, 6.55), material=plaster, bevel=0.04))
        window(p, dx, -2.66, 6.6, 0.8, 0.7, "front", frame="timber", sill=False)
        for sy in (-1, 1):
            p.append(box("dormer_roof", (1.9, 1.15, 0.12), (dx, -1.95 + sy * 0.42, 7.22), rot=(-sy * 0.72, 0, 0), material=teal, bevel=0.03))
        p.append(box("dormer_ridge", (1.96, 0.14, 0.14), (dx, -1.95, 7.56), material=teal, bevel=0.03))
        p.append(sphere("dormer_finial", 0.09, (dx, -1.95, 7.66), material=gold))
    # chimney
    p.append(box("chimney", (0.8, 0.8, 2.8), (3.2, 0.9, 7.4), material=stone, bevel=0.05))
    p.append(box("chimney_cap", (1.0, 1.0, 0.2), (3.2, 0.9, 8.85), material=stone, bevel=0.04))
    for cx in (3.0, 3.4):
        p.append(cyl("chimney_pot", 0.11, 0.36, (cx, 0.9, 9.1), verts=10, material=terra))
    # door + stone surround + steps
    p.append(box("door_frame", (2.1, 0.14, 2.7), (0, -D / 2 - 0.06, 1.4), material=stone, bevel=0.04))
    p.append(box("door", (1.6, 0.16, 2.3), (0, -D / 2 - 0.12, 1.2), material=wood, bevel=0.03))
    p.append(box("door_arch", (2.3, 0.22, 0.3), (0, -D / 2 - 0.1, 2.72), material=stone, bevel=0.05))
    p.append(box("door_handle", (0.08, 0.1, 0.26), (0.55, -D / 2 - 0.22, 1.2), material=iron, bevel=0.02))
    for hz in (0.7, 1.7):
        p.append(box("hinge", (0.5, 0.06, 0.08), (-0.5, -D / 2 - 0.21, hz), material=iron, bevel=0.015))
    p.append(box("step1", (2.6, 0.7, 0.16), (0, -D / 2 - 0.55, 0.08), material=stone, bevel=0.04))
    p.append(box("step2", (2.2, 0.45, 0.16), (0, -D / 2 - 0.3, 0.24), material=stone, bevel=0.04))
    # ground-floor windows with flower boxes
    for wx in (-3.0, 3.0):
        window(p, wx, -D / 2, 1.75, 1.2, 1.2, "front", frame="timber", flowerbox=True)
    # upper windows
    for wx in (-3.45, -1.75, 0.0, 1.75, 3.45):
        window(p, wx, fy, 4.35, 0.9, 1.0, "front", frame="timber")
    # side windows
    window(p, -(W + 0.6) / 2, 0.0, 4.35, 0.9, 1.0, "left", frame="timber")
    window(p, (W + 0.6) / 2, 0.0, 4.35, 0.9, 1.0, "right", frame="timber")
    window(p, (W + 0.6) / 2, -1.4, 1.75, 1.0, 1.0, "right", frame="timber")
    # balcony
    p.append(box("balcony", (5.0, 1.15, 0.16), (0, -D / 2 - 0.85, 3.2), material=wood, bevel=0.03))
    for bx in (-2.3, -1.72, -1.15, -0.57, 0.0, 0.57, 1.15, 1.72, 2.3):
        p.append(box("baluster", (0.09, 0.09, 0.82), (bx, -D / 2 - 1.36, 3.68), material=wood, bevel=0.02))
    p.append(box("balcony_rail", (5.0, 0.12, 0.12), (0, -D / 2 - 1.36, 4.12), material=wood, bevel=0.03))
    for bx in (-2.2, 2.2):
        p.append(box("balcony_bracket", (0.14, 0.9, 0.14), (bx, -D / 2 - 0.55, 2.85), rot=(0.6, 0, 0), material=timber, bevel=0.03))
    # hanging sign
    p.append(box("sign_arm", (1.1, 0.08, 0.08), (4.75, -D / 2 - 0.35, 3.35), material=iron, bevel=0.02))
    p.append(box("sign_board", (0.85, 0.08, 0.85), (5.05, -D / 2 - 0.35, 2.82), material=wood, bevel=0.03))
    p.append(box("sign_icon", (0.36, 0.1, 0.36), (5.05, -D / 2 - 0.4, 2.82), rot=(0, 0.78, 0), material=gold, bevel=0.02))
    for cx in (4.75, 5.35):
        p.append(cyl("sign_chain", 0.02, 0.3, (cx, -D / 2 - 0.35, 3.2), verts=6, material=iron))
    # wall lanterns by the door
    for sx in (-1, 1):
        p.append(box("wl_arm", (0.06, 0.34, 0.06), (sx * 1.45, -D / 2 - 0.2, 2.55), material=iron, bevel=0.015))
        lantern(p, sx * 1.45, -D / 2 - 0.38, 2.32, 0.9)
    # left cross-gable wing
    p.append(box("wing_base", (2.6, 4.6, 0.9), (-5.3, 0.4, 0.45), material=stone, bevel=0.05))
    p.append(box("wing", (2.6, 4.6, 1.9), (-5.3, 0.4, 1.85), material=plaster, bevel=0.05))
    for sy in (-1, 1):
        def fn(u, v, sy=sy):
            return (-5.3 - sy * (2 * u - 1) * 1.3 * (1 - v), 0.4 + sy * 2.3, 2.8 + 1.75 * v)
        p.append(grid("wing_gable", 1, 1, fn, plaster, uv_scale=(2.6, 1.75), tile=2.0))
    # wing roof: ridge along Y
    for side in (-1, 1):
        def fn(u, v, side=side):
            return (-5.3 + side * (1.7) * (1 - v) ** 0.94, 0.4 - 2.9 + 5.8 * u, 2.8 + 1.75 * v + 0.14 * (1 - v) ** 3 - 0.08 * math.sin(math.pi * v))
        p.append(grid("wing_roof", 6, 6, fn, terra, uv_scale=(5.8, 2.5), tile=2.0))
        def fn2(u, v, side=side):
            return (-5.3 + side * (1.7) * (1 - v) ** 0.94, 0.4 - 2.9 + 5.8 * u, 2.8 + 1.75 * v + 0.14 * (1 - v) ** 3 - 0.08 * math.sin(math.pi * v) - 0.14)
        p.append(grid("wing_roof_under", 6, 6, fn2, terra, uv_scale=(5.8, 2.5), tile=2.0))
    p.append(cyl("wing_ridge", 0.12, 6.0, (-5.3, 0.4, 4.57), rot=(math.pi / 2, 0, 0), verts=10, material=terra))
    p.append(sphere("wing_finial", 0.13, (-5.3, -2.5, 4.66), material=gold))
    window(p, -5.3, -1.94, 1.75, 0.95, 1.05, "front", frame="timber", shutters="fabric_teal")
    window(p, -6.63, 0.4, 2.2, 0.8, 0.9, "left", frame="timber")
    # barrels and crates by the door
    barrel(p, 2.5, -3.35, 0.0, 1.0)
    barrel(p, 3.15, -3.15, 0.0, 0.92)
    crate(p, 3.85, -3.25, 0.0, 0.7)
    crate(p, 3.85, -3.25, 0.7, 0.5)
    obj = join(p, "inn")
    export(obj, "inn.glb")


def build_elders_house():
    reset()
    stone, timber, thatch, terra, glow, wood, gold, iron, plaster = mat("weathered_stone"), mat("timber"), mat("roof_thatch"), mat("roof_terracotta"), mat("window_glow"), mat("wood_planks"), mat("gold"), mat("metal_iron"), mat("plaster")
    p = []
    W, D = 6.0, 4.4
    p.append(box("base", (W + 0.3, D + 0.3, 0.3), (0, 0, 0.15), material=mat("limestone"), bevel=0.05))
    p.append(box("walls", (W, D, 2.6), (0, 0, 1.6), material=stone, bevel=0.06))
    # corner quoins
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.append(box("quoin", (0.42, 0.42, 2.66), (sx * (W / 2 - 0.08), sy * (D / 2 - 0.08), 1.6), material=mat("limestone"), bevel=0.05))
    # terracotta tile roof: gently sagging, big overhang, with a front dormer
    gable_roof(p, W, D, 2.9, 4.85, 0.62, terra, upturn=0.06, sag=0.2, thick=0.24, uv_tile=2.0)
    p.append(cyl("roof_ridge", 0.2, W + 1.4, (0, 0, 4.86), rot=(0, math.pi / 2, 0), verts=12, material=terra))
    p.append(box("dormer", (1.3, 1.2, 1.0), (-1.2, -1.5, 3.95), material=plaster, bevel=0.04))
    window(p, -1.2, -2.12, 4.0, 0.68, 0.6, "front", frame="timber", sill=False)
    for sy in (-1, 1):
        p.append(box("dormer_roof", (1.66, 1.0, 0.1), (-1.2, -1.5 + sy * 0.36, 4.56), rot=(-sy * 0.72, 0, 0), material=terra, bevel=0.03))
    p.append(box("dormer_ridge", (1.72, 0.12, 0.12), (-1.2, -1.5, 4.86), material=terra, bevel=0.03))
    for sx in (-1, 1):
        gx = sx * W / 2
        gable_wall(p, gx, D / 2, 2.9, 4.85, plaster)
        fx = gx + sx * 0.14
        p.append(box("gable_post", (0.14, 0.2, 1.7), (fx, 0, 3.75), material=timber, bevel=0.03))
        p.append(box("gable_collar", (0.14, 2.6, 0.18), (fx, 0, 3.5), material=timber, bevel=0.03))
        window(p, gx + sx * 0.12, 0, 3.95, 0.58, 0.58, "right" if sx > 0 else "left", frame="timber", sill=False)
    # chimney
    p.append(box("chimney", (0.75, 0.75, 2.0), (-1.7, 0.7, 4.2), material=stone, bevel=0.05))
    p.append(box("chimney_cap", (0.95, 0.95, 0.18), (-1.7, 0.7, 5.25), material=mat("limestone"), bevel=0.04))
    p.append(cyl("chimney_pot", 0.12, 0.34, (-1.7, 0.7, 5.5), verts=10, material=terra))
    # door + porch
    p.append(box("door_frame", (1.6, 0.12, 2.3), (0.9, -D / 2 - 0.04, 1.15), material=timber, bevel=0.03))
    p.append(box("door", (1.2, 0.14, 2.0), (0.9, -D / 2 - 0.1, 1.0), material=wood, bevel=0.03))
    p.append(box("door_handle", (0.07, 0.1, 0.22), (1.35, -D / 2 - 0.19, 1.0), material=iron, bevel=0.02))
    p.append(box("porch_roof", (2.1, 1.1, 0.14), (0.9, -D / 2 - 0.6, 2.42), rot=(0.32, 0, 0), material=terra, bevel=0.03))
    for px in (0.0, 1.8):
        p.append(box("porch_post", (0.12, 0.12, 2.1), (px, -D / 2 - 1.05, 1.05), material=timber, bevel=0.03))
    p.append(box("step", (1.8, 0.6, 0.16), (0.9, -D / 2 - 0.5, 0.08), material=mat("limestone"), bevel=0.04))
    # windows
    window(p, -1.6, -D / 2, 1.65, 1.05, 1.05, "front", frame="timber", shutters="fabric_teal", flowerbox=True)
    window(p, -(W / 2), 0.0, 1.65, 0.95, 1.0, "left", frame="timber", shutters="fabric_teal")
    window(p, (W / 2), 0.2, 1.65, 0.95, 1.0, "right", frame="timber", shutters="fabric_teal")
    # bench under the window
    p.append(box("bench_seat", (1.7, 0.48, 0.08), (-1.6, -D / 2 - 0.42, 0.48), material=wood, bevel=0.03))
    p.append(box("bench_back", (1.7, 0.08, 0.42), (-1.6, -D / 2 - 0.2, 0.86), material=wood, bevel=0.03))
    for bx in (-2.3, -0.9):
        p.append(box("bench_leg", (0.08, 0.44, 0.48), (bx, -D / 2 - 0.42, 0.24), material=timber, bevel=0.02))
    # flower bed in front
    for fx in (-2.6, 2.5):
        p.append(box("bed_border", (1.1, 0.5, 0.18), (fx, -D / 2 - 0.5, 0.09), material=mat("limestone"), bevel=0.04))
        rnd = random.Random(int(fx * 13) + 5)
        for i in range(4):
            p.append(sphere("bed_leaf", 0.17, (fx - 0.36 + i * 0.24, -D / 2 - 0.5, 0.26), material=mat("foliage"), scale=(1, 1, 0.8)))
            p.append(sphere("bed_bloom", 0.08, (fx - 0.36 + i * 0.24 + rnd.uniform(-0.04, 0.04), -D / 2 - 0.56, 0.36), material=mat(rnd.choice(["fabric_red", "fabric_cream", "gold"]))))
    # wall lantern
    p.append(box("wl_arm", (0.06, 0.3, 0.06), (1.75, -D / 2 - 0.18, 2.3), material=iron, bevel=0.015))
    lantern(p, 1.75, -D / 2 - 0.34, 2.08, 0.85)
    obj = join(p, "elders_house")
    export(obj, "elders_house.glb")


def build_stone_tower():
    reset()
    stone, teal, gold, wood, glow, iron, trim = mat("limestone"), mat("roof_teal"), mat("gold"), mat("wood_planks"), mat("window_glow"), mat("metal_iron"), mat("weathered_stone")
    p = []
    p.append(lathe("base", [(1.85, 0.0), (1.8, 0.5), (1.6, 1.1)], (0, 0, 0), 20, stone))
    p.append(lathe("shaft", [(1.58, 1.1), (1.52, 4.2), (1.42, 8.6)], (0, 0, 0), 20, stone))
    p.append(torus("band1", 1.55, 0.09, (0, 0, 4.2), material=trim))
    p.append(torus("band2", 1.46, 0.09, (0, 0, 8.4), material=trim))
    # wooden balcony ring at z = 6.4
    for i in range(8):
        a = 2 * math.pi * i / 8 + 0.2
        p.append(box("corbel", (0.18, 0.62, 0.2), (math.cos(a) * 1.66, math.sin(a) * 1.66, 6.22), rot=(0, 0, a), material=trim, bevel=0.03))
    p.append(lathe("deck", [(1.42, 6.36), (2.02, 6.4), (2.02, 6.56), (1.42, 6.6)], (0, 0, 0), 20, wood))
    p.append(torus("rail_top", 1.98, 0.06, (0, 0, 7.32), material=wood))
    p.append(torus("rail_mid", 1.98, 0.045, (0, 0, 6.9), material=wood))
    for i in range(12):
        a = 2 * math.pi * i / 12
        p.append(box("baluster", (0.09, 0.09, 0.78), (math.cos(a) * 1.98, math.sin(a) * 1.98, 6.95), rot=(0, 0, a), material=wood, bevel=0.02))
    # corbelled parapet + crenellations
    p.append(lathe("parapet", [(1.42, 8.6), (1.72, 8.92), (1.72, 9.2), (1.46, 9.2)], (0, 0, 0), 20, stone))
    for i in range(6):
        a = 2 * math.pi * i / 6
        p.append(box("crenel", (0.56, 0.34, 0.44), (math.cos(a) * 1.58, math.sin(a) * 1.58, 9.42), rot=(0, 0, a + math.pi / 2), material=stone, bevel=0.04))
    # conical roof
    p.append(lathe("roof", [(1.8, 9.2), (1.58, 9.62), (1.02, 10.5), (0.42, 11.3), (0.06, 11.78)], (0, 0, 0), 20, teal))
    p.append(cyl("spire", 0.04, 0.62, (0, 0, 12.05), verts=8, material=gold))
    p.append(sphere("spire_ball", 0.13, (0, 0, 11.88), material=gold))
    # arrow-slit windows
    for a, z in ((0.0, 5.2), (2.1, 5.9), (4.2, 4.8), (1.0, 3.2), (3.3, 3.7), (5.2, 7.8)):
        r = 1.5
        p.append(box("slit", (0.2, 0.12, 0.78), (math.sin(a) * (r - 0.02), -math.cos(a) * (r - 0.02), z), rot=(0, 0, a), material=glow, bevel=0.01))
        p.append(box("slit_frame", (0.36, 0.1, 0.94), (math.sin(a) * (r - 0.05), -math.cos(a) * (r - 0.05), z), rot=(0, 0, a), material=trim, bevel=0.02))
    # door
    p.append(box("door_frame", (1.3, 0.3, 2.1), (0, -1.78, 1.05), material=trim, bevel=0.05))
    p.append(box("door", (0.95, 0.2, 1.8), (0, -1.86, 0.95), material=wood, bevel=0.03))
    p.append(box("door_arch", (1.5, 0.34, 0.3), (0, -1.78, 2.2), material=trim, bevel=0.05))
    p.append(box("door_handle", (0.07, 0.1, 0.22), (0.32, -1.98, 0.95), material=iron, bevel=0.02))
    p.append(box("step", (1.6, 0.6, 0.16), (0, -2.1, 0.08), material=stone, bevel=0.04))
    obj = join(p, "stone_tower")
    export(obj, "stone_tower.glb")


def build_well():
    reset()
    stone, timber, teal, wood, iron, water, gold = mat("limestone"), mat("timber"), mat("roof_teal"), mat("wood_planks"), mat("metal_iron"), mat("water"), mat("gold")
    p = []
    p.append(lathe("ring", [(0.98, 0.0), (0.98, 0.82), (0.72, 0.82), (0.72, 0.12)], (0, 0, 0), 18, stone))
    p.append(cyl("water", 0.73, 0.06, (0, 0, 0.4), verts=18, material=water))
    # rim stones
    for i in range(8):
        a = 2 * math.pi * i / 8
        p.append(box("rim", (0.34, 0.3, 0.14), (math.cos(a) * 0.85, math.sin(a) * 0.85, 0.88), rot=(0, 0, a + math.pi / 2), material=mat("weathered_stone"), bevel=0.04))
    # posts, axle, roof
    for sx in (-1, 1):
        p.append(box("post", (0.16, 0.16, 2.3), (sx * 0.86, 0, 1.15), material=timber, bevel=0.03))
        p.append(box("post_base", (0.3, 0.3, 0.2), (sx * 0.86, 0, 0.1), material=stone, bevel=0.04))
    p.append(box("crossbeam", (2.1, 0.14, 0.14), (0, 0, 2.22), material=timber, bevel=0.03))
    p.append(cyl("axle", 0.07, 1.7, (0, 0, 1.92), rot=(0, math.pi / 2, 0), verts=10, material=timber))
    p.append(cyl("rope", 0.025, 0.72, (0, 0, 1.52), verts=6, material=mat("parchment")))
    p.append(lathe("bucket", [(0.15, 0.0), (0.18, 0.26)], (0, 0, 1.02), 12, wood))
    p.append(torus("bucket_hoop", 0.175, 0.02, (0, 0, 1.22), material=iron))
    p.append(cyl("crank", 0.03, 0.3, (0.98, 0, 1.92), rot=(0, math.pi / 2, 0), verts=8, material=iron))
    p.append(box("crank_handle", (0.06, 0.06, 0.34), (1.12, 0, 1.78), material=iron, bevel=0.02))
    hip_roof(p, 2.1, 1.5, 2.3, 3.18, 0.36, 0.5, teal, upturn=0.24, sag=0.08, nu=8, nv=5, thick=0.12, uv_tile=2.0)
    obj = join(p, "well")
    export(obj, "well.glb")


def build_lamp_post():
    reset()
    stone, timber, iron, glow, gold = mat("limestone"), mat("timber"), mat("metal_iron"), mat("window_glow"), mat("gold")
    p = []
    p.append(box("base", (0.36, 0.36, 0.3), (0, 0, 0.15), material=stone, bevel=0.05))
    p.append(box("post", (0.14, 0.14, 1.95), (0, 0, 1.25), material=timber, bevel=0.03))
    p.append(box("collar", (0.2, 0.2, 0.09), (0, 0, 2.2), material=iron, bevel=0.03))
    p.append(box("arm", (0.5, 0.06, 0.06), (0.22, 0, 2.2), material=iron, bevel=0.02))
    p.append(box("arm_brace", (0.06, 0.06, 0.42), (0.16, 0, 2.03), rot=(0, 0.7, 0), material=iron, bevel=0.02))
    p.append(cyl("hook", 0.02, 0.16, (0.44, 0, 2.1), verts=6, material=iron))
    lantern(p, 0.44, 0, 1.9, 0.82)
    p.append(sphere("top_finial", 0.06, (0, 0, 2.28), material=gold))
    obj = join(p, "lamp_post")
    export(obj, "lamp_post.glb")


def build_banner(variant):
    reset()
    timber, cloth, gold, stone, iron = mat("timber"), mat("fabric_red" if variant == "red" else "fabric_teal"), mat("gold"), mat("limestone"), mat("metal_iron")
    p = []
    p.append(box("base", (0.34, 0.34, 0.24), (0, 0, 0.12), material=stone, bevel=0.05))
    p.append(cyl("pole", 0.06, 3.5, (0, 0, 1.75), verts=10, material=timber))
    p.append(sphere("pole_finial", 0.1, (0, 0, 3.56), material=gold))
    p.append(box("crossbar", (0.98, 0.07, 0.07), (0, 0, 3.24), material=timber, bevel=0.02))
    for sx in (-1, 1):
        p.append(sphere("bar_finial", 0.06, (sx * 0.5, 0, 3.24), material=gold))
    # hanging cloth with deeper folds and a wavy swallowtail hem
    def fn(u, v):
        x = -0.42 + 0.84 * u
        notch = 0.3 * max(0.0, (v - 0.74) / 0.26) * (1.0 - abs(2 * u - 1))
        z = 3.2 - 1.6 * v + notch
        y = 0.16 * math.sin(u * 7.0 + v * 2.2) * (0.3 + 0.7 * v) + 0.05 * math.sin(u * 13.0 - v * 3.0) * v
        return (x, y, z)
    p.append(grid("cloth", 10, 12, fn, cloth, uv_scale=(0.84, 1.6), tile=2.0))
    def fn2(u, v):
        x, y, z = fn(u, v)
        return (x, y + 0.025, z)
    p.append(grid("cloth_back", 10, 12, fn2, cloth, uv_scale=(0.84, 1.6), tile=2.0))
    def fn_trim(u, v):
        x, y, z = fn(u, 0.93 + 0.07 * v)
        return (x, y - 0.012, z)
    p.append(grid("trim", 10, 1, fn_trim, gold, uv_scale=(0.84, 0.1), tile=2.0))
    ey = 0.16 * math.sin(0.5 * 7.0 + 0.375 * 2.2) * (0.3 + 0.7 * 0.375) + 0.05 * math.sin(0.5 * 13.0 - 0.375 * 3.0) * 0.375 - 0.05
    p.append(box("emblem", (0.24, 0.06, 0.24), (0, ey, 2.6), rot=(0, 0.78, 0), material=gold, bevel=0.02))
    for sx in (-1, 1):
        p.append(cyl("ring", 0.03, 0.08, (sx * 0.42, 0, 3.2), rot=(0, math.pi / 2, 0), verts=8, material=iron))
    obj = join(p, f"banner_{variant}")
    export(obj, f"banner_{variant}.glb")


def build_signpost():
    reset()
    timber, wood, parchment, stone, iron, gold = mat("timber"), mat("wood_planks"), mat("parchment"), mat("limestone"), mat("metal_iron"), mat("gold")
    p = []
    p.append(box("base", (0.44, 0.44, 0.24), (0, 0, 0.12), material=stone, bevel=0.05))
    p.append(box("post", (0.14, 0.14, 2.6), (0, 0, 1.3), material=timber, bevel=0.03))
    p.append(cyl("cap", 0.24, 0.24, (0, 0, 2.72), verts=4, material=timber, r2=0.02))
    p.append(sphere("cap_ball", 0.07, (0, 0, 2.88), material=gold))
    for i, (z, dirn, w) in enumerate(((2.3, 1, 0.95), (1.92, -1, 0.88), (1.54, 1, 0.8))):
        cx = dirn * (0.09 + w / 2)
        p.append(box("board", (w, 0.07, 0.26), (cx, -0.06, z), material=wood, bevel=0.03))
        p.append(cyl("tip", 0.2, 0.3, (dirn * (0.09 + w + 0.14), -0.06, z), rot=(0, dirn * math.pi / 2, 0), verts=4, material=wood, r2=0.0))
        p.append(box("label", (w * 0.62, 0.08, 0.12), (cx + dirn * 0.04, -0.1, z), material=parchment, bevel=0.01))
        p.append(box("nail", (0.06, 0.1, 0.06), (dirn * 0.1, -0.1, z), material=iron, bevel=0.01))
    obj = join(p, "signpost")
    export(obj, "signpost.glb")


def build_bench():
    reset()
    wood, timber = mat("wood_planks"), mat("timber")
    p = []
    # seat: three thick slats on a timber frame
    for i in range(3):
        p.append(box("slat", (1.72, 0.17, 0.08), (0, -0.19 + i * 0.19, 0.46), material=wood, bevel=0.025))
    p.append(box("seat_frame", (1.8, 0.56, 0.07), (0, 0, 0.39), material=timber, bevel=0.02))
    # backrest: two wide planks held by two timber stiles
    for i in range(2):
        p.append(box("back_slat", (1.72, 0.07, 0.2), (0, 0.3, 0.72 + i * 0.24), material=wood, bevel=0.025))
    for sx in (-1, 1):
        p.append(box("stile", (0.1, 0.1, 0.86), (sx * 0.8, 0.3, 0.72), material=timber, bevel=0.025))
        p.append(box("leg", (0.1, 0.56, 0.4), (sx * 0.8, 0.02, 0.2), material=timber, bevel=0.025))
        p.append(box("arm", (0.1, 0.6, 0.08), (sx * 0.8, 0.02, 0.66), material=timber, bevel=0.025))
        p.append(box("arm_post", (0.09, 0.09, 0.24), (sx * 0.8, -0.24, 0.56), material=timber, bevel=0.02))
    obj = join(p, "bench")
    export(obj, "bench.glb")


def build_barrels():
    reset()
    p = []
    barrel(p, 0.0, 0.0, 0.0, 1.0)
    barrel(p, 0.74, 0.12, 0.0, 0.94)
    crate(p, 0.3, -0.72, 0.0, 0.72)
    crate(p, 0.3, -0.72, 0.72, 0.52)
    obj = join(p, "barrels_crates")
    export(obj, "barrels_crates.glb")


def build_flowerbed():
    reset()
    stone, soil, leaf, red, cream, gold = mat("limestone"), mat("dirt_path"), mat("foliage"), mat("fabric_red"), mat("fabric_cream"), mat("gold")
    p = []
    p.append(box("border_f", (1.7, 0.14, 0.2), (0, -0.42, 0.1), material=stone, bevel=0.04))
    p.append(box("border_b", (1.7, 0.14, 0.2), (0, 0.42, 0.1), material=stone, bevel=0.04))
    p.append(box("border_l", (0.14, 0.98, 0.2), (-0.78, 0, 0.1), material=stone, bevel=0.04))
    p.append(box("border_r", (0.14, 0.98, 0.2), (0.78, 0, 0.1), material=stone, bevel=0.04))
    p.append(box("soil", (1.44, 0.72, 0.14), (0, 0, 0.1), material=soil, bevel=0.02))
    rnd = random.Random(77)
    for i in range(5):
        fx = -0.56 + i * 0.28
        p.append(sphere("leaf", 0.21, (fx, rnd.uniform(-0.1, 0.1), 0.28), material=leaf, scale=(1, 1, 0.8)))
        for k in range(2):
            p.append(sphere("bloom", 0.08, (fx + rnd.uniform(-0.08, 0.08), rnd.uniform(-0.2, 0.2), 0.42), material=rnd.choice([red, cream, gold])))
    obj = join(p, "flowerbed")
    export(obj, "flowerbed.glb")


def build_fence():
    reset()
    timber = mat("timber")
    p = []
    for sx in (-1, 1):
        p.append(box("post", (0.14, 0.14, 1.15), (sx * 1.15, 0, 0.575), material=timber, bevel=0.03))
        p.append(sphere("post_cap", 0.09, (sx * 1.15, 0, 1.2), material=timber))
    for z in (0.42, 0.86):
        p.append(box("rail", (2.5, 0.08, 0.11), (0, 0, z), material=timber, bevel=0.025))
    for i in range(6):
        p.append(box("picket", (0.09, 0.05, 0.95), (-0.85 + i * 0.34, -0.05, 0.52), material=timber, bevel=0.02))
    obj = join(p, "fence")
    export(obj, "fence.glb")


def build_chest():
    reset()
    wood, iron, gold = mat("wood_planks"), mat("metal_iron"), mat("gold")
    p = []
    p.append(box("body", (1.0, 0.62, 0.5), (0, 0, 0.3), material=wood, bevel=0.04))
    # curved lid: half cylinder along X
    p.append(cyl("lid", 0.31, 1.0, (0, 0, 0.55), rot=(0, math.pi / 2, 0), verts=14, material=wood))
    for bx in (-0.36, 0.0, 0.36):
        p.append(box("band", (0.09, 0.66, 0.54), (bx, 0, 0.3), material=iron, bevel=0.02))
        p.append(torus("lid_band", 0.315, 0.03, (bx, 0, 0.55), rot=(0, math.pi / 2, 0), material=iron))
    p.append(box("lock", (0.18, 0.09, 0.2), (0, -0.33, 0.5), material=gold, bevel=0.03))
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.append(box("foot", (0.14, 0.14, 0.1), (sx * 0.4, sy * 0.24, 0.05), material=iron, bevel=0.02))
    obj = join(p, "chest")
    export(obj, "chest.glb")


def build_runestone():
    reset()
    stone, gold, rock = mat("rune_stone"), mat("gold"), mat("cliff_rock")
    p = []
    p.append(box("slab", (0.72, 0.3, 1.9), (0, 0, 0.95), rot=(0, 0.06, 0.04), material=stone, bevel=0.09))
    p.append(box("cap", (0.5, 0.26, 0.22), (0.02, 0, 1.95), rot=(0, 0.06, 0.04), material=stone, bevel=0.07))
    # glowing runes on the front face
    for i, (rx, rz, rot) in enumerate(((-0.14, 1.5, 0.3), (0.12, 1.28, -0.4), (-0.1, 1.02, 0.5), (0.14, 0.78, -0.2), (0.0, 1.72, 0.0))):
        p.append(box("rune", (0.07, 0.05, 0.2), (rx, -0.17, rz), rot=(0, rot, 0), material=gold, bevel=0.01))
    for i, (rx, ry, rz, s) in enumerate(((-0.42, -0.1, 0.12, 0.3), (0.44, 0.06, 0.1, 0.26), (0.1, -0.34, 0.08, 0.22))):
        p.append(sphere("base_rock", s, (rx, ry, rz), material=rock, scale=(1.2, 1, 0.7)))
    obj = join(p, "runestone")
    export(obj, "runestone.glb")


def build_tree_broad():
    reset()
    bark, leaf, leaf_l, leaf_d = mat("bark"), mat("foliage"), mat("foliage_light"), mat("foliage_deep")
    p = []
    p.append(lathe("trunk", [(0.36, 0.0), (0.28, 0.5), (0.23, 1.6), (0.19, 2.5), (0.13, 3.2)], (0, 0, 0), 12, bark))
    for i in range(4):
        a = 2 * math.pi * i / 4 + 0.4
        p.append(cyl("root", 0.14, 0.7, (math.cos(a) * 0.32, math.sin(a) * 0.32, 0.16), rot=(math.sin(a) * 1.1, -math.cos(a) * 1.1, 0), verts=8, material=bark, r2=0.04))
    for i in range(3):
        a = 2 * math.pi * i / 3 + 0.2
        p.append(cyl("branch", 0.11, 1.5, (math.cos(a) * 0.5, math.sin(a) * 0.5, 3.1), rot=(math.sin(a) * 0.7, -math.cos(a) * 0.7, 0), verts=8, material=bark, r2=0.05))
    clusters = [
        (0.0, 0.0, 4.5, 1.8, leaf),
        (-1.25, 0.25, 3.95, 1.4, leaf),
        (1.3, -0.2, 4.05, 1.45, leaf),
        (0.25, 1.25, 4.15, 1.35, leaf_l),
        (-0.2, -1.3, 4.0, 1.3, leaf_d),
        (0.6, 0.4, 5.45, 1.3, leaf_l),
        (-0.8, -0.45, 5.15, 1.25, leaf_l),
        (0.1, 0.1, 3.6, 1.35, leaf_d),
    ]
    for (x, y, z, r, m) in clusters:
        p.append(sphere("canopy", r, (x, y, z), material=m, scale=(1.05, 1.05, 0.82), subdiv=2))
    obj = join(p, "tree_broad")
    export(obj, "tree_broad.glb")


def build_tree_pine():
    reset()
    bark, leaf, leaf_d = mat("bark"), mat("foliage"), mat("foliage_deep")
    p = []
    p.append(lathe("trunk", [(0.3, 0.0), (0.22, 1.0), (0.15, 2.2)], (0, 0, 0), 10, bark))
    tiers = [(1.55, 1.9, 2.3, leaf_d), (1.3, 1.8, 3.35, leaf), (1.05, 1.7, 4.35, leaf_d), (0.8, 1.55, 5.3, leaf), (0.5, 1.4, 6.15, leaf)]
    for (r, h, z, m) in tiers:
        p.append(cyl("tier", r, h, (0, 0, z), verts=16, material=m, r2=0.04))
    obj = join(p, "tree_pine")
    export(obj, "tree_pine.glb")


def build_rock():
    reset()
    rock = mat("cliff_rock")
    p = []
    rnd = random.Random(11)
    for (x, y, z, r, sx, sy, sz) in ((0, 0, 0.3, 0.7, 1.25, 0.95, 0.75), (0.55, 0.2, 0.16, 0.38, 1.1, 0.9, 0.7), (-0.5, -0.15, 0.14, 0.32, 1.0, 1.1, 0.75)):
        o = sphere("rock", r, (x, y, z), material=rock, scale=(sx, sy, sz), subdiv=2)
        for v in o.data.vertices:
            v.co.x += rnd.uniform(-0.05, 0.05)
            v.co.y += rnd.uniform(-0.05, 0.05)
            v.co.z += rnd.uniform(-0.04, 0.04)
        p.append(o)
    obj = join(p, "rock")
    export(obj, "rock.glb")


def build_cart():
    reset()
    wood, timber, iron, gold = mat("wood_planks"), mat("timber"), mat("metal_iron"), mat("gold")
    p = []
    p.append(box("bed", (2.0, 1.1, 0.14), (0, 0, 0.72), material=wood, bevel=0.03))
    for sy in (-1, 1):
        p.append(box("side", (2.0, 0.08, 0.42), (0, sy * 0.55, 0.98), material=wood, bevel=0.03))
    p.append(box("front", (0.08, 1.1, 0.42), (-1.0, 0, 0.98), material=wood, bevel=0.03))
    for sx in (-0.55, 0.55):
        p.append(cyl("wheel", 0.46, 0.12, (sx, -0.62, 0.46), rot=(math.pi / 2, 0, 0), verts=14, material=timber))
        p.append(cyl("hub", 0.12, 0.16, (sx, -0.62, 0.46), rot=(math.pi / 2, 0, 0), verts=10, material=iron))
        p.append(torus("tyre", 0.46, 0.04, (sx, -0.62, 0.46), rot=(math.pi / 2, 0, 0), material=iron))
    p.append(box("axle", (1.5, 0.08, 0.08), (0, -0.62, 0.46), material=timber, bevel=0.02))
    for sx in (-1, 1):
        p.append(box("shaft", (1.3, 0.08, 0.08), (sx * 1.55, -0.3, 0.62), rot=(0, 0, sx * 0.12), material=timber, bevel=0.02))
    crate(p, 0.2, 0.0, 0.79, 0.62)
    barrel(p, -0.55, 0.05, 0.79, 0.62)
    obj = join(p, "cart")
    export(obj, "cart.glb")



def build_bridge():
    """Low stone footbridge over the stream: gentle arch deck, low solid parapets, arch ring, end posts."""
    reset()
    stone, trim, moss = mat("limestone"), mat("weathered_stone"), mat("mossy_stone")
    p = []
    half = 3.3
    segs = 8
    width = 2.9

    def deck_z(y):
        t = min(1.0, abs(y) / half)
        return 0.86 - 0.66 * t * t

    for i in range(segs):
        y0 = -half + (2 * half) * i / segs
        y1 = -half + (2 * half) * (i + 1) / segs
        yc = (y0 + y1) / 2
        z0, z1 = deck_z(y0), deck_z(y1)
        zc = (z0 + z1) / 2
        ang = math.atan2(z1 - z0, y1 - y0)
        ln = math.hypot(y1 - y0, z1 - z0) + 0.05
        p.append(box("deck", (width, ln, 0.22), (0, yc, zc - 0.11), rot=(ang, 0, 0), material=stone, bevel=0.0))
        for sx in (-1, 1):
            p.append(box("parapet", (0.2, ln, 0.46), (sx * 1.34, yc, zc + 0.23), rot=(ang, 0, 0), material=stone, bevel=0.0))
            p.append(box("parapet_cap", (0.28, ln, 0.1), (sx * 1.34, yc, zc + 0.5), rot=(ang, 0, 0), material=trim, bevel=0.0))
    for sy in (-1, 1):
        for sx in (-1, 1):
            z = deck_z(sy * 3.15)
            p.append(box("end_post", (0.4, 0.4, 0.86), (sx * 1.34, sy * 3.15, z + 0.43), material=stone, bevel=0.03))
            p.append(box("end_cap", (0.48, 0.48, 0.1), (sx * 1.34, sy * 3.15, z + 0.9), material=trim, bevel=0.02))
            p.append(sphere("end_finial", 0.15, (sx * 1.34, sy * 3.15, z + 1.02), material=trim))
            p.append(sphere("bank_rock", 0.3, (sx * 1.75, sy * 3.35, 0.12), material=moss, scale=(1.2, 1.0, 0.7)))
    for sx in (-1, 1):
        for k in range(7):
            a0 = math.pi * k / 7
            a1 = math.pi * (k + 1) / 7
            am = (a0 + a1) / 2
            y = math.cos(am) * 2.6
            z = 0.05 + math.sin(am) * 0.57
            ln = 2.6 * (a1 - a0) + 0.08
            p.append(box("voussoir", (0.26, ln, 0.34), (sx * 1.2, y, z), rot=(am + math.pi / 2, 0, 0), material=trim, bevel=0.0))
    for k in range(6):
        a0 = math.pi * k / 6
        a1 = math.pi * (k + 1) / 6
        am = (a0 + a1) / 2
        y = math.cos(am) * 2.5
        z = 0.05 + math.sin(am) * 0.57
        ln = 2.5 * (a1 - a0) + 0.1
        p.append(box("arch", (width - 0.2, ln, 0.2), (0, y, z), rot=(am + math.pi / 2, 0, 0), material=stone, bevel=0.0))
    for sx in (-1, 1):
        p.append(box("keystone", (0.34, 0.34, 0.44), (sx * 1.2, 0, 0.68), material=stone, bevel=0.02))
    for sy in (-1, 1):
        p.append(box("abutment", (width + 0.3, 0.9, 0.9), (0, sy * 3.0, 0.25), material=trim, bevel=0.0))
    obj = join(p, "bridge")
    export(obj, "bridge.glb")


def build_sanctuary_altar():
    reset()
    stone, trim, plate = mat("limestone"), mat("weathered_stone"), mat("rune_plate")
    p = []
    p.append(lathe("dais1", [(2.7, 0.0), (2.7, 0.3), (2.5, 0.3)], (0, 0, 0), 20, trim))
    p.append(lathe("dais2", [(1.9, 0.3), (1.9, 0.6), (1.75, 0.6)], (0, 0, 0), 20, stone))
    p.append(box("pedestal", (0.95, 0.95, 1.0), (0, 0, 1.1), material=stone, bevel=0.06))
    p.append(box("pedestal_band", (1.08, 1.08, 0.16), (0, 0, 1.36), material=trim, bevel=0.04))
    p.append(box("top", (1.3, 1.3, 0.18), (0, 0, 1.68), material=stone, bevel=0.05))
    # carved top plate (the star glyph sits on it) and four rune panels on the pedestal sides
    p.append(box("top_plate", (0.74, 0.74, 0.1), (0, 0, 1.78), material=plate, bevel=0.0))
    for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        size_p = (0.1, 0.38, 0.38) if sx != 0 else (0.38, 0.1, 0.38)
        p.append(box("glyph_plate", size_p, (sx * 0.49, sy * 0.49, 1.1), material=plate, bevel=0.0))
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2
        p.append(box("corner", (0.34, 0.34, 0.5), (math.cos(a) * 2.2, math.sin(a) * 2.2, 0.55), rot=(0, 0, a), material=trim, bevel=0.05))
    obj = join(p, "sanctuary_altar")
    export(obj, "sanctuary_altar.glb")


def build_sanctuary_arch():
    reset()
    stone, trim, moss, plate = mat("limestone"), mat("weathered_stone"), mat("mossy_stone"), mat("rune_plate")
    p = []
    for sy in (-2.3, 2.3):
        p.append(box("pillar", (1.1, 1.1, 4.4), (0, sy, 2.2), material=stone, bevel=0.07))
        p.append(box("pillar_trim", (1.24, 0.16, 4.3), (0, sy, 2.2), material=trim, bevel=0.03))
        p.append(box("base", (1.5, 1.5, 0.3), (0, sy, 0.15), material=trim, bevel=0.06))
        p.append(box("cap", (1.36, 1.36, 0.26), (0, sy, 4.5), material=trim, bevel=0.05))
        gy = sy - 0.58 if sy < 0 else sy + 0.58
        # carved rune panel on the outer face of each pillar
        p.append(box("glyph_plate", (0.5, 0.1, 0.5), (0, gy, 2.6), material=plate, bevel=0.0))
    R = 2.3
    n = 9
    for i in range(n):
        a0 = math.pi * i / n
        a1 = math.pi * (i + 1) / n
        am = (a0 + a1) / 2
        y = math.cos(am) * R
        z = 4.5 + math.sin(am) * R
        ln = R * (a1 - a0) + 0.14
        p.append(box("arch", (0.84, ln, 0.84), (0, y, z), rot=(am + math.pi / 2, 0, 0), material=stone, bevel=0.05))
    p.append(box("keystone", (0.94, 0.62, 0.94), (0, 0, 4.5 + R + 0.12), material=trim, bevel=0.06))
    # keystone carved panel (south face)
    p.append(box("keystone_plate", (0.5, 0.1, 0.5), (0, -0.34, 4.5 + R + 0.12), material=plate, bevel=0.0))
    # six lintel marks carved into both faces of the arch ring (one per rune)
    for i in range(6):
        a = math.radians(20 + i * 28)
        y = math.cos(a) * R
        z = 4.5 + math.sin(a) * R
        for sx in (-1, 1):
            p.append(box("lintel_plate", (0.1, 0.44, 0.44), (sx * 0.44, y, z), rot=(a + math.pi / 2, 0, 0), material=plate, bevel=0.0))
    for (x, y, z, ry, s) in ((0.9, -3.1, 0.22, 0.4, 0.5), (-0.7, 3.2, 0.18, 1.1, 0.42), (0.5, 3.4, 0.14, 2.0, 0.34)):
        p.append(box("rubble", (s * 1.3, s, s * 0.8), (x, y, z), rot=(0, 0, ry), material=moss, bevel=0.05))
    obj = join(p, "sanctuary_arch")
    export(obj, "sanctuary_arch.glb")


def build_sanctuary_hut():
    reset()
    stone, trim, plaster, teal, timber, wood, glow, iron = mat("limestone"), mat("weathered_stone"), mat("plaster"), mat("roof_teal"), mat("timber"), mat("wood_planks"), mat("window_glow"), mat("metal_iron")
    p = []
    p.append(lathe("base", [(2.7, 0.0), (2.7, 0.5), (2.4, 0.5)], (0, 0, 0), 16, trim))
    p.append(lathe("wall", [(2.36, 0.5), (2.3, 3.3)], (0, 0, 0), 16, plaster))
    p.append(lathe("eave", [(3.2, 3.3), (3.15, 3.52), (2.3, 3.52)], (0, 0, 0), 16, teal))
    p.append(lathe("roof", [(3.15, 3.52), (2.6, 4.1), (1.5, 4.85), (0.5, 5.35), (0.08, 5.55)], (0, 0, 0), 16, teal))
    p.append(cyl("chimney", 0.16, 0.9, (0.9, 0.7, 5.0), verts=8, material=trim))
    p.append(cyl("chimney_cap", 0.24, 0.12, (0.9, 0.7, 5.5), verts=8, material=iron))
    p.append(box("door_frame", (1.16, 0.2, 2.1), (0, -2.32, 1.5), material=timber, bevel=0.04))
    p.append(box("door", (0.9, 0.16, 1.86), (0, -2.4, 1.43), material=wood, bevel=0.03))
    for k in range(3):
        p.append(box("door_plank", (0.04, 0.04, 1.8), (-0.22 + k * 0.22, -2.49, 1.43), material=timber, bevel=0.0))
    for hz in (0.85, 1.95):
        p.append(box("door_hinge", (0.5, 0.04, 0.08), (-0.18, -2.49, hz), material=iron, bevel=0.0))
    p.append(box("door_handle", (0.1, 0.06, 0.1), (0.28, -2.49, 1.4), material=iron, bevel=0.01))
    p.append(box("door_step", (1.4, 0.6, 0.16), (0, -2.7, 0.08), material=stone, bevel=0.04))
    for a in (-0.95, 0.95):
        wx, wy = math.sin(a) * 2.3, -math.cos(a) * 2.3
        p.append(box("win_frame", (0.86, 0.16, 0.86), (wx, wy, 2.1), rot=(0, 0, a), material=timber, bevel=0.03))
        p.append(box("win_glow", (0.66, 0.1, 0.66), (wx * 1.03, wy * 1.03, 2.1), rot=(0, 0, a), material=glow, bevel=0.01))
        p.append(box("win_mullion_v", (0.06, 0.08, 0.7), (wx * 1.045, wy * 1.045, 2.1), rot=(0, 0, a), material=timber, bevel=0.0))
        p.append(box("win_mullion_h", (0.7, 0.08, 0.06), (wx * 1.045, wy * 1.045, 2.1), rot=(0, 0, a), material=timber, bevel=0.0))
    obj = join(p, "sanctuary_hut")
    export(obj, "sanctuary_hut.glb")


def build_sanctuary_rune_stone(variant=0):
    reset()
    stone, trim, rock = mat("rune_stone"), mat("weathered_stone"), mat("cliff_rock")
    p = []

    def carve(zc, frame_w=0.74):
        # recessed glyph panel on both faces with a carved stone border
        for sy in (-1, 1):
            p.append(box("glyph_frame", (frame_w, 0.06, frame_w), (0, sy * 0.27, zc), material=trim, bevel=0.02))
            for dz in (-1, 1):
                p.append(box("glyph_border", (frame_w + 0.16, 0.05, 0.07), (0, sy * 0.275, zc + dz * (frame_w / 2 + 0.075)), material=stone, bevel=0.01))

    if variant == 0:
        p.append(box("slab", (1.0, 0.5, 2.3), (0, 0, 1.15), material=stone, bevel=0.08))
        p.append(box("cap", (0.8, 0.44, 0.24), (0, 0, 2.4), material=trim, bevel=0.06))
        p.append(box("base", (1.24, 0.72, 0.22), (0, 0, 0.11), material=trim, bevel=0.05))
        for sx in (-1, 1):
            p.append(box("edge", (0.1, 0.54, 2.1), (sx * 0.47, 0, 1.15), material=trim, bevel=0.03))
        carve(1.45)
        name = "sanctuary_rune_stone"
    elif variant == 1:
        p.append(box("slab_l", (0.46, 0.5, 2.15), (-0.3, 0, 1.08), rot=(0, 0.05, 0), material=stone, bevel=0.07))
        p.append(box("slab_r", (0.4, 0.5, 1.8), (0.32, 0, 0.9), rot=(0, -0.08, 0), material=stone, bevel=0.07))
        p.append(box("cap_l", (0.42, 0.44, 0.2), (-0.32, 0, 2.24), rot=(0, 0.05, 0), material=trim, bevel=0.05))
        p.append(box("cap_r", (0.36, 0.44, 0.18), (0.34, 0, 1.88), rot=(0, -0.08, 0), material=trim, bevel=0.05))
        p.append(box("base", (1.34, 0.72, 0.22), (0, 0, 0.11), material=trim, bevel=0.05))
        carve(1.35)
        name = "sanctuary_rune_stone_b"
    else:
        p.append(box("slab", (0.9, 0.5, 2.0), (0, 0, 1.0), material=stone, bevel=0.08))
        p.append(box("cap", (0.8, 0.44, 0.24), (0, 0, 2.12), material=trim, bevel=0.0))
        p.append(box("base", (1.2, 0.72, 0.22), (0, 0, 0.11), material=trim, bevel=0.05))
        for sx in (-1, 1):
            p.append(box("edge", (0.1, 0.54, 1.85), (sx * 0.42, 0, 1.0), material=trim, bevel=0.03))
        carve(1.4, 0.7)
        name = "sanctuary_rune_stone_c"
    for (x, y, z, s) in ((-0.62, -0.1, 0.16, 0.26), (0.64, 0.08, 0.14, 0.22), (0.1, 0.42, 0.12, 0.2)):
        p.append(sphere("base_rock", s, (x, y, z), material=rock, scale=(1.2, 1, 0.7)))
    obj = join(p, name)
    export(obj, name + ".glb")


def build_sanctuary_lantern():
    reset()
    stone, timber, iron, rune = mat("limestone"), mat("timber"), mat("metal_iron"), mat("rune_glow")
    p = []
    p.append(box("base", (0.44, 0.44, 0.3), (0, 0, 0.15), material=stone, bevel=0.05))
    p.append(box("post", (0.18, 0.18, 2.1), (0, 0, 1.35), material=timber, bevel=0.03))
    p.append(box("collar", (0.3, 0.3, 0.1), (0, 0, 2.42), material=iron, bevel=0.03))
    p.append(box("lamp", (0.34, 0.34, 0.4), (0, 0, 2.68), material=rune, bevel=0.02))
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.append(box("bar", (0.05, 0.05, 0.44), (sx * 0.19, sy * 0.19, 2.68), material=iron, bevel=0.01))
    p.append(box("lamp_cap", (0.46, 0.46, 0.1), (0, 0, 2.93), material=iron, bevel=0.03))
    p.append(cyl("finial", 0.06, 0.2, (0, 0, 3.08), verts=8, material=iron, r2=0.01))
    obj = join(p, "sanctuary_lantern")
    export(obj, "sanctuary_lantern.glb")


def build_sanctuary_spring():
    reset()
    stone, trim, moss = mat("limestone"), mat("weathered_stone"), mat("mossy_stone")
    p = []
    p.append(lathe("basin", [(1.5, 0.0), (1.56, 0.5), (1.34, 0.56), (1.26, 0.2), (1.1, 0.2)], (0, 0, 0), 18, trim))
    p.append(torus("rim", 1.42, 0.12, (0, 0, 0.56), material=stone))
    p.append(box("spout", (0.5, 0.5, 0.9), (0.9, -0.9, 0.45), rot=(0, 0, 0.78), material=stone, bevel=0.06))
    p.append(box("spout_top", (0.62, 0.62, 0.14), (0.9, -0.9, 0.95), rot=(0, 0, 0.78), material=trim, bevel=0.04))
    for (x, y, s) in ((-1.3, 0.6, 0.3), (1.2, 0.9, 0.26), (-0.4, -1.4, 0.24)):
        p.append(sphere("rock", s, (x, y, 0.14), material=moss, scale=(1.2, 1, 0.7)))
    obj = join(p, "sanctuary_spring")
    export(obj, "sanctuary_spring.glb")


def build_sanctuary_rim_stone():
    reset()
    stone, trim = mat("limestone"), mat("weathered_stone")
    p = []
    p.append(box("stone", (0.56, 1.5, 0.5), (0, 0, 0.25), material=stone, bevel=0.08))
    p.append(box("cap", (0.62, 1.56, 0.12), (0, 0, 0.52), material=trim, bevel=0.04))
    obj = join(p, "sanctuary_rim_stone")
    export(obj, "sanctuary_rim_stone.glb")


def build_sanctuary_stair():
    """Spiral stone stair + bridge onto the terrace, in sanctuary-local coords (origin = plateau centre, z = height - 14.5)."""
    reset()
    stone, trim, moss = mat("limestone"), mat("weathered_stone"), mat("mossy_stone")
    p = []
    r = 17.0
    a0 = math.radians(125)
    a1 = math.radians(175)
    h0, h1 = 1.95, 14.45
    flat = math.radians(8)
    top_flat = math.radians(4)
    n = 8
    half = 1.9
    par = 1.74

    def arc_h(a):
        t = max(0.0, min(1.0, (a - a0 - flat) / (a1 - a0 - flat - top_flat)))
        return h0 + (h1 - h0) * t

    pts = []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        # Blender +Y maps to glTF -Z, so negate the world-Z component here.
        pts.append((math.cos(a) * r, -math.sin(a) * r, arc_h(a) - 14.5))
    pts.append((-12.4, -1.0, 0.02))
    pts.append((-9.2, -0.6, 0.06))
    pts.append((-8.2, -0.5, 0.06))
    terrain = [1.92, 1.85, 1.91, 2.06, 2.16, 2.08, 1.89, 1.69, 1.63, 2.0, 9.3, 14.5]

    def seg_box(center, yaw, pitch, along, lat, up, size, material, bevel=0.04):
        ex = (math.cos(yaw) * math.cos(pitch), math.sin(yaw) * math.cos(pitch), math.sin(pitch))
        ey = (-math.sin(yaw), math.cos(yaw), 0.0)
        ez = (-math.cos(yaw) * math.sin(pitch), -math.sin(yaw) * math.sin(pitch), math.cos(pitch))
        pos = tuple(center[k] + ex[k] * along + ey[k] * lat + ez[k] * up for k in range(3))
        return box("stair", size, pos, rot=(0, -pitch, yaw), material=material, bevel=bevel)

    # real stone steps along the arc: a limestone tread slab with a weathered riser under its downhill edge
    run = a1 - a0 - flat
    steps = 44
    for k in range(steps):
        a = a0 + flat + (k + 0.5) / steps * run
        x, y = math.cos(a) * r, -math.sin(a) * r
        z = arc_h(a) - 14.5
        yaw = math.atan2(-math.cos(a), -math.sin(a))
        p.append(box("tread", (0.66, half * 2 - 0.12, 0.32), (x, y, z - 0.12), rot=(0, 0, yaw), material=stone, bevel=0.025))

    for i in range(len(pts) - 1):
        ax, ay, az = pts[i]
        bx, by, bz = pts[i + 1]
        dx, dy, dz = bx - ax, by - ay, bz - az
        hlen = math.hypot(dx, dy)
        ln = math.hypot(hlen, dz) + 0.2
        yaw = math.atan2(dy, dx)
        pitch = math.atan2(dz, hlen)
        c = ((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2)
        is_bridge = i >= n
        # solid stringer body under the deck
        p.append(seg_box(c, yaw, pitch, 0, 0, -0.42, (ln, half * 2, 0.62), trim, 0.0))
        if is_bridge:
            # flush deck slab on the bridge segments
            p.append(seg_box(c, yaw, pitch, 0, 0, -0.11, (ln, half * 2, 0.22), stone, 0.0))
            sides = [(-par, 1.35), (par, 1.35)]
        else:
            sides = [(-par, 1.35), (par, 0.95)]
        nb = max(2, int(round(ln / 1.3)))
        for side, hgt in sides:
            if hgt > 1.0:
                # tall solid parapet on the drop side, built from stone blocks with a limestone cap
                for k in range(nb):
                    along = (k + 0.5) / nb * ln - ln / 2
                    p.append(seg_box(c, yaw, pitch, along, side, 0.5, (ln / nb - 0.05, 0.24, 1.0), trim, 0.0))
                p.append(seg_box(c, yaw, pitch, 0, side, 1.06, (ln, 0.36, 0.14), stone, 0.0))
            else:
                # low wall on the cliff side
                for k in range(nb):
                    along = (k + 0.5) / nb * ln - ln / 2
                    p.append(seg_box(c, yaw, pitch, along, side, 0.28, (ln / nb - 0.05, 0.24, 0.56), trim, 0.0))
                p.append(seg_box(c, yaw, pitch, 0, side, 0.6, (ln, 0.34, 0.12), stone, 0.0))
        # posts at the segment start
        for side, hgt in sides:
            p.append(seg_box((ax, ay, az), yaw, pitch, 0, side, hgt / 2 - 0.05, (0.4, 0.4, hgt + 0.1), trim, 0.0))
        # piers down to the terrain
        th = terrain[i]
        top = az - 0.62
        bot = th - 0.5
        if top - bot > 0.6:
            for side in (-1, 1):
                px = ax + (-math.sin(yaw)) * side * 1.15
                py = ay + math.cos(yaw) * side * 1.15
                p.append(box("pier", (0.95, 0.95, top - bot), (px, py, (top + bot) / 2), rot=(0, 0, yaw), material=trim, bevel=0.0))
    # landing at the stair foot (two steps down to the path)
    fx, fy, fz = pts[0]
    p.append(box("foot", (2.6, 3.8, 0.3), (fx + 0.6, fy + 0.5, fz - 0.15), rot=(0, 0, math.radians(125)), material=stone, bevel=0.05))
    p.append(box("foot_step", (2.6, 1.2, 0.18), (fx + 1.25, fy + 1.05, fz - 0.42), rot=(0, 0, math.radians(125)), material=trim, bevel=0.04))
    # threshold slab flush with the terrace at the bridge end
    p.append(box("threshold", (1.7, 3.3, 0.12), (-9.0, -0.55, 0.0), material=stone, bevel=0.03))
    obj = join(p, "sanctuary_stair")
    export(obj, "sanctuary_stair.glb")


# ── Project Kingdom models ───────────────────────────────────────────────────

def kwin(parts, x, y, z, w, h, facing="front", frame="timber"):
    """Compact glowing window (pane + frame + cross mullion) for the kingdom set."""
    fm = mat(frame)
    gm = mat("window_glow")
    if facing == "front":
        parts.append(box("win_pane", (w, 0.08, h), (x, y - 0.02, z), material=gm, bevel=0.0))
        parts.append(box("win_top", (w + 0.24, 0.14, 0.14), (x, y - 0.04, z + h / 2 + 0.05), material=fm, bevel=0.0))
        parts.append(box("win_bot", (w + 0.24, 0.14, 0.14), (x, y - 0.04, z - h / 2 - 0.05), material=fm, bevel=0.0))
        parts.append(box("win_l", (0.14, 0.14, h + 0.1), (x - w / 2 - 0.05, y - 0.04, z), material=fm, bevel=0.0))
        parts.append(box("win_r", (0.14, 0.14, h + 0.1), (x + w / 2 + 0.05, y - 0.04, z), material=fm, bevel=0.0))
        parts.append(box("win_mv", (0.07, 0.12, h), (x, y - 0.05, z), material=fm, bevel=0.0))
        parts.append(box("win_mh", (w, 0.12, 0.07), (x, y - 0.05, z), material=fm, bevel=0.0))
        parts.append(box("win_sill", (w + 0.4, 0.26, 0.1), (x, y - 0.12, z - h / 2 - 0.16), material=mat("limestone"), bevel=0.0))
    elif facing == "left":
        parts.append(box("win_pane", (0.08, w, h), (x - 0.02, y, z), material=gm, bevel=0.0))
        parts.append(box("win_top", (0.14, w + 0.24, 0.14), (x - 0.04, y, z + h / 2 + 0.05), material=fm, bevel=0.0))
        parts.append(box("win_bot", (0.14, w + 0.24, 0.14), (x - 0.04, y, z - h / 2 - 0.05), material=fm, bevel=0.0))
        parts.append(box("win_l", (0.14, 0.14, h + 0.1), (x - 0.04, y - w / 2 - 0.05, z), material=fm, bevel=0.0))
        parts.append(box("win_r", (0.14, 0.14, h + 0.1), (x - 0.04, y + w / 2 + 0.05, z), material=fm, bevel=0.0))
        parts.append(box("win_mv", (0.12, 0.07, h), (x - 0.05, y, z), material=fm, bevel=0.0))
        parts.append(box("win_mh", (0.12, w, 0.07), (x - 0.05, y, z), material=fm, bevel=0.0))
        parts.append(box("win_sill", (0.26, w + 0.4, 0.1), (x - 0.12, y, z - h / 2 - 0.16), material=mat("limestone"), bevel=0.0))
    else:
        parts.append(box("win_pane", (0.08, w, h), (x + 0.02, y, z), material=gm, bevel=0.0))
        parts.append(box("win_top", (0.14, w + 0.24, 0.14), (x + 0.04, y, z + h / 2 + 0.05), material=fm, bevel=0.0))
        parts.append(box("win_bot", (0.14, w + 0.24, 0.14), (x + 0.04, y, z - h / 2 - 0.05), material=fm, bevel=0.0))
        parts.append(box("win_l", (0.14, 0.14, h + 0.1), (x + 0.04, y - w / 2 - 0.05, z), material=fm, bevel=0.0))
        parts.append(box("win_r", (0.14, 0.14, h + 0.1), (x + 0.04, y + w / 2 + 0.05, z), material=fm, bevel=0.0))
        parts.append(box("win_mv", (0.12, 0.07, h), (x + 0.05, y, z), material=fm, bevel=0.0))
        parts.append(box("win_mh", (0.12, w, 0.07), (x + 0.05, y, z), material=fm, bevel=0.0))
        parts.append(box("win_sill", (0.26, w + 0.4, 0.1), (x + 0.12, y, z - h / 2 - 0.16), material=mat("limestone"), bevel=0.0))


def build_kingdom_gate():
    """Gatehouse: two roofed towers flanking a 3.0 m opening with a star medallion and raised portcullis."""
    reset()
    stone, trim, teal, gold, iron, glow = mat("limestone"), mat("weathered_stone"), mat("roof_teal"), mat("gold"), mat("metal_iron"), mat("window_glow")
    p = []
    for sx in (-1, 1):
        x = sx * 2.6
        p.append(box("tower_plinth", (2.5, 2.5, 0.7), (x, 0, 0.35), material=stone, bevel=0.05))
        p.append(box("tower_body", (2.1, 2.1, 4.6), (x, 0, 2.9), material=trim, bevel=0.04))
        p.append(box("tower_band", (2.3, 2.3, 0.22), (x, 0, 3.5), material=stone, bevel=0.03))
        p.append(box("tower_cornice", (2.42, 2.42, 0.22), (x, 0, 5.3), material=stone, bevel=0.03))
        p.append(cyl("tower_roof", 1.78, 2.3, (x, 0, 6.56), verts=12, material=teal, r2=0.06))
        p.append(cyl("tower_finial", 0.17, 0.36, (x, 0, 7.84), verts=8, material=gold, r2=0.03))
        p.append(cyl("tower_spike", 0.04, 0.5, (x, 0, 8.2), verts=6, material=gold))
        # arrow slit + torch bracket on the front face
        p.append(box("slit", (0.16, 0.1, 0.72), (x, -1.06, 2.7), material=iron, bevel=0.0))
        p.append(box("torch_arm", (0.1, 0.42, 0.1), (x, -1.26, 2.95), material=iron, bevel=0.0))
        p.append(cyl("torch_bowl", 0.2, 0.24, (x, -1.46, 3.08), verts=10, material=iron, r2=0.26))
        p.append(cyl("torch_coal", 0.2, 0.1, (x, -1.46, 3.22), verts=10, material=glow))
    # tall open archway: a top beam spanning the towers carries the star medallion
    p.append(box("arch_beam", (3.5, 1.0, 0.42), (0, 0, 5.5), material=trim, bevel=0.03))
    p.append(box("arch_cap", (3.7, 1.16, 0.14), (0, 0, 5.76), material=stone, bevel=0.02))
    # carved star medallion: stone drum, limestone rim, teal enamel field, eight gold rays, boss and glowing core
    p.append(box("med_back", (1.3, 0.12, 0.92), (0, -0.52, 5.5), material=stone, bevel=0.03))
    p.append(cyl("med_drum", 0.5, 0.14, (0, -0.57, 5.5), rot=(math.pi / 2, 0, 0), verts=24, material=trim))
    p.append(torus("med_rim", 0.44, 0.06, (0, -0.65, 5.5), rot=(math.pi / 2, 0, 0), material=stone))
    p.append(cyl("med_enamel", 0.37, 0.05, (0, -0.64, 5.5), rot=(math.pi / 2, 0, 0), verts=20, material=teal))
    for k in range(4):
        p.append(box("med_ray", (0.14, 0.09, 0.72), (0, -0.69, 5.5), rot=(0, k * math.pi / 2, 0), material=gold, bevel=0.02))
    for k in range(4):
        p.append(box("med_ray_s", (0.1, 0.09, 0.48), (0, -0.69, 5.5), rot=(0, k * math.pi / 2 + math.pi / 4, 0), material=gold, bevel=0.02))
    p.append(cyl("med_boss", 0.15, 0.13, (0, -0.74, 5.5), rot=(math.pi / 2, 0, 0), verts=12, material=gold))
    p.append(cyl("med_core", 0.075, 0.15, (0, -0.78, 5.5), rot=(math.pi / 2, 0, 0), verts=10, material=glow))
    for sx in (-1, 1):
        for sz in (-1, 1):
            p.append(sphere("med_rivet", 0.045, (sx * 0.52, -0.6, 5.5 + sz * 0.36), material=gold))
    # raised portcullis behind the doors
    for x in (-1.2, -0.6, 0.0, 0.6, 1.2):
        p.append(box("port_bar", (0.07, 0.07, 1.1), (x, 0.34, 4.6), material=iron, bevel=0.0))
    for z in (4.2, 4.9):
        p.append(box("port_rail", (3.0, 0.08, 0.08), (0, 0.34, z), material=iron, bevel=0.0))
    p.append(box("threshold", (3.4, 1.6, 0.12), (0, 0, 0.06), material=stone, bevel=0.02))
    obj = join(p, "kingdom_gate")
    export(obj, "kingdom_gate.glb")


def build_kingdom_door():
    """One great door leaf; origin at the hinge, extends +X, front faces -Y."""
    reset()
    wood, iron, gold = mat("wood_planks"), mat("metal_iron"), mat("gold")
    p = []
    for i in range(5):
        p.append(box("plank", (0.29, 0.14, 5.1), (0.15 + i * 0.295, 0, 2.55), material=wood, bevel=0.02))
    for z in (0.8, 2.55, 4.3):
        p.append(box("band", (1.48, 0.17, 0.16), (0.74, 0, z), material=iron, bevel=0.02))
        for x in (0.22, 0.74, 1.26):
            p.append(box("stud", (0.1, 0.2, 0.1), (x, 0, z), material=gold, bevel=0.0))
    p.append(torus("ring", 0.17, 0.04, (1.24, -0.11, 2.3), rot=(math.pi / 2, 0, 0), material=gold))
    p.append(box("ring_plate", (0.22, 0.06, 0.22), (1.24, -0.09, 2.47), material=gold, bevel=0.02))
    for z in (0.8, 2.55, 4.3):
        p.append(cyl("hinge", 0.055, 0.24, (0, 0, z), verts=8, material=iron))
    obj = join(p, "kingdom_door")
    export(obj, "kingdom_door.glb")


def build_kingdom_wall():
    """Curtain wall segment, 2.4 m long along X, 0.7 m thick, crenellated."""
    reset()
    stone, trim = mat("limestone"), mat("weathered_stone")
    p = []
    p.append(box("wall_base", (2.4, 0.8, 0.5), (0, 0, 0.25), material=stone, bevel=0.0))
    p.append(box("wall_body", (2.4, 0.66, 1.5), (0, 0, 1.25), material=trim, bevel=0.0))
    p.append(box("wall_cap", (2.46, 0.82, 0.16), (0, 0, 2.08), material=stone, bevel=0.02))
    for x in (-0.8, 0.0, 0.8):
        p.append(box("merlon", (0.5, 0.7, 0.5), (x, 0, 2.4), material=trim, bevel=0.0))
    obj = join(p, "kingdom_wall")
    export(obj, "kingdom_wall.glb")


def build_kingdom_tower():
    """Round corner tower with a teal conical roof."""
    reset()
    stone, trim, teal, gold, glow = mat("limestone"), mat("weathered_stone"), mat("roof_teal"), mat("gold"), mat("window_glow")
    p = []
    p.append(cyl("plinth", 1.78, 0.8, (0, 0, 0.4), verts=14, material=stone))
    p.append(cyl("body", 1.45, 5.2, (0, 0, 3.4), verts=14, material=trim))
    p.append(cyl("band", 1.62, 0.22, (0, 0, 5.2), verts=14, material=stone))
    p.append(cyl("cornice", 1.72, 0.26, (0, 0, 6.1), verts=14, material=stone))
    p.append(cyl("roof", 1.92, 2.6, (0, 0, 7.5), verts=14, material=teal, r2=0.06))
    p.append(cyl("finial", 0.18, 0.4, (0, 0, 8.96), verts=8, material=gold, r2=0.03))
    p.append(cyl("spike", 0.04, 0.5, (0, 0, 9.3), verts=6, material=gold))
    for a in (0.0, math.pi / 2, math.pi):
        x, y = math.sin(a) * 1.44, -math.cos(a) * 1.44
        p.append(box("slit", (0.16, 0.1, 0.72), (x, y, 3.7), rot=(0, 0, a), material=glow, bevel=0.0))
    obj = join(p, "kingdom_tower")
    export(obj, "kingdom_tower.glb")


def build_kingdom_parapet():
    """Low rim parapet segment, 2.4 m long along X."""
    reset()
    stone, trim = mat("limestone"), mat("weathered_stone")
    p = []
    p.append(box("par_body", (2.4, 0.36, 0.7), (0, 0, 0.35), material=trim, bevel=0.0))
    p.append(box("par_cap", (2.5, 0.5, 0.14), (0, 0, 0.77), material=stone, bevel=0.02))
    for x in (-1.1, 1.1):
        p.append(box("par_post", (0.34, 0.44, 0.95), (x, 0, 0.475), material=stone, bevel=0.0))
    obj = join(p, "kingdom_parapet")
    export(obj, "kingdom_parapet.glb")


def tri_wall(parts, half_w, eave_z, ridge_z, y, thick, material, name="gable_tri"):
    """Triangular gable wall in the XZ plane at y, thickness along Y."""
    verts = []
    for yy in (y - thick / 2, y + thick / 2):
        verts += [(-half_w, yy, eave_z), (half_w, yy, eave_z), (0.0, yy, ridge_z)]
    faces = [(0, 2, 1), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    o = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(o)
    if material:
        o.data.materials.append(material)
    box_uv(o, 2.0)
    parts.append(o)


def build_kingdom_hall():
    """Great hall on a stepped podium: stone base, half-timbered plaster walls, steep teal roof, front bay with a twelve-ray rose window and great doors."""
    reset()
    stone, trim, plaster, timber, teal, wood, gold, iron, glow = (
        mat("limestone"), mat("weathered_stone"), mat("plaster"), mat("timber"), mat("roof_teal"),
        mat("wood_planks"), mat("gold"), mat("metal_iron"), mat("window_glow"),
    )
    p = []
    W, D = 14.6, 8.0
    PZ = 1.1
    p.append(box("plinth", (W + 0.8, D + 0.8, 0.8), (0, 0, 0.4), material=stone, bevel=0.06))
    p.append(box("lower", (W + 0.2, D + 0.2, 1.6), (0, 0, 1.6), material=trim, bevel=0.05))
    p.append(box("upper", (W, D, 3.8), (0, 0, 4.3), material=plaster, bevel=0.05))
    # front timber frame
    fy = -D / 2 - 0.03
    for x in (-6.9, -4.6, -2.5, 2.5, 4.6, 6.9):
        p.append(box("post", (0.24, 0.16, 3.8), (x, fy, 4.3), material=timber, bevel=0.0))
    for z in (2.75, 4.5, 6.05):
        p.append(box("rail", (W, 0.16, 0.24), (0, fy, z), material=timber, bevel=0.0))
    for x, ang in ((-3.55, 0.62), (3.55, -0.62), (-5.75, 0.62), (5.75, -0.62)):
        p.append(box("brace", (0.16, 0.1, 1.9), (x, fy, 4.3), rot=(0, ang, 0), material=timber, bevel=0.0))
    # side timber frames
    for sx in (-1, 1):
        fx = sx * (W / 2 + 0.03)
        for y in (-3.2, -1.1, 1.1, 3.2):
            p.append(box("side_post", (0.16, 0.24, 3.8), (fx, y, 4.3), material=timber, bevel=0.0))
        for z in (2.75, 4.5, 6.05):
            p.append(box("side_rail", (0.16, D, 0.24), (fx, 0, z), material=timber, bevel=0.0))
    # roof + gable ends
    gable_roof(p, W, D, 6.2, 10.4, 0.75, teal, upturn=0.2, sag=0.1, nu=10, nv=5, thick=0.16, uv_tile=2.0)
    for sx in (-1, 1):
        gx = sx * W / 2
        gable_wall(p, gx, D / 2, 6.2, 10.4, plaster)
        p.append(box("gable_post", (0.16, 0.24, 3.4), (gx + sx * 0.14, 0, 8.0), material=timber, bevel=0.0))
        p.append(box("gable_ridge_post", (0.22, 0.22, 1.0), (gx + sx * 0.14, 0, 9.9), material=timber, bevel=0.0))
        p.append(box("gable_beam", (0.16, D - 0.4, 0.2), (gx + sx * 0.14, 0, 6.3), material=timber, bevel=0.0))
        kwin(p, gx + sx * 0.16, 0, 7.7, 1.0, 1.3, "right" if sx > 0 else "left")
    # front windows between the bay and the corner towers
    for x in (-4.55, -3.25, 3.25, 4.55):
        kwin(p, x, fy - 0.02, 4.35, 0.95, 1.9, "front")
    # side windows
    for sx in (-1, 1):
        for y in (-1.7, 1.7):
            kwin(p, sx * (W / 2 + 0.04), y, 4.35, 1.0, 1.9, "right" if sx > 0 else "left")
    # front corner towers
    for sx in (-1, 1):
        x = sx * 6.6
        p.append(box("corner_tower", (2.0, 2.0, 7.4), (x, -3.4, 3.7), material=trim, bevel=0.05))
        p.append(box("corner_band", (2.2, 2.2, 0.24), (x, -3.4, 5.6), material=stone, bevel=0.03))
        p.append(box("corner_band2", (2.2, 2.2, 0.2), (x, -3.4, 2.4), material=stone, bevel=0.03))
        p.append(cyl("corner_roof", 1.55, 2.4, (x, -3.4, 8.6), verts=12, material=teal, r2=0.06))
        p.append(cyl("corner_finial", 0.16, 0.34, (x, -3.4, 9.94), verts=8, material=gold, r2=0.03))
        p.append(cyl("corner_spike", 0.04, 0.44, (x, -3.4, 10.2), verts=6, material=gold))
    # central projecting bay with rose window and great doors
    p.append(box("bay_lower", (5.0, 1.4, 2.4), (0, -4.6, 1.2), material=trim, bevel=0.05))
    p.append(box("bay_upper", (4.8, 1.3, 4.0), (0, -4.65, 4.4), material=plaster, bevel=0.04))
    for x in (-2.3, 2.3):
        p.append(box("bay_post", (0.24, 0.16, 4.0), (x, -5.33, 4.4), material=timber, bevel=0.0))
    p.append(box("bay_rail", (4.8, 0.16, 0.24), (0, -5.33, 6.2), material=timber, bevel=0.0))
    p.append(box("bay_rail_low", (4.9, 0.2, 0.26), (0, -5.3, 2.5), material=stone, bevel=0.03))
    gable_roof(p, 4.8, 1.3, 6.4, 9.8, 0.45, teal, upturn=0.16, sag=0.08, nu=8, nv=5, thick=0.14, uv_tile=2.0)
    for sx in (-1, 1):
        gable_wall(p, sx * 2.4, 0.65, 6.4, 9.8, plaster)
    # front gable wall of the bay (the rose window is set into it)
    tri_wall(p, 2.4, 6.35, 9.75, -5.28, 0.16, plaster, name="bay_gable_front")
    p.append(box("bay_gable_post", (0.22, 0.2, 1.9), (0, -5.36, 8.5), material=timber, bevel=0.0))
    p.append(box("bay_gable_trim", (4.6, 0.2, 0.22), (0, -5.34, 6.5), material=timber, bevel=0.0))
    # rose window: twelve rays, petal panes and a gold boss on glowing glass
    rcz = 8.05
    ry = -5.42
    p.append(cyl("rose_frame_back", 1.46, 0.16, (0, ry + 0.12, rcz), rot=(math.pi / 2, 0, 0), verts=20, material=trim))
    p.append(torus("rose_outer", 1.38, 0.1, (0, ry + 0.04, rcz), rot=(math.pi / 2, 0, 0), material=stone))
    p.append(cyl("rose_glass", 1.06, 0.1, (0, ry + 0.03, rcz), rot=(math.pi / 2, 0, 0), verts=24, material=glow))
    p.append(torus("rose_frame", 1.1, 0.12, (0, ry - 0.04, rcz), rot=(math.pi / 2, 0, 0), material=stone))
    for k in range(12):
        a = k * math.pi / 6
        p.append(box("rose_spoke", (0.09, 0.12, 0.68), (math.sin(a) * 0.72, ry - 0.06, rcz + math.cos(a) * 0.72), rot=(0, a, 0), material=gold, bevel=0.0))
    for k in range(12):
        a = (k + 0.5) * math.pi / 6
        px, pz = math.sin(a) * 0.72, math.cos(a) * 0.72
        p.append(torus("rose_petal", 0.12, 0.05, (px, ry - 0.05, rcz + pz), rot=(math.pi / 2, 0, 0), material=gold))
        p.append(cyl("rose_petal_glass", 0.1, 0.07, (px, ry - 0.02, rcz + pz), rot=(math.pi / 2, 0, 0), verts=10, material=glow))
    p.append(torus("rose_hub", 0.34, 0.07, (0, ry - 0.07, rcz), rot=(math.pi / 2, 0, 0), material=gold))
    p.append(cyl("rose_boss", 0.24, 0.18, (0, ry - 0.1, rcz), rot=(math.pi / 2, 0, 0), verts=12, material=gold))
    p.append(cyl("rose_core", 0.1, 0.22, (0, ry - 0.12, rcz), rot=(math.pi / 2, 0, 0), verts=10, material=glow))
    # great doors
    dy = -5.32
    for sx in (-1, 1):
        p.append(box("door_leaf", (1.02, 0.12, 2.9), (sx * 0.54, dy, 1.55), material=wood, bevel=0.03))
        for z in (0.65, 1.55, 2.45):
            p.append(box("door_band", (1.02, 0.06, 0.12), (sx * 0.54, dy - 0.08, z), material=iron, bevel=0.0))
        p.append(box("door_stud", (0.1, 0.08, 0.1), (sx * 0.3, dy - 0.1, 1.55), material=gold, bevel=0.0))
    p.append(box("door_post_l", (0.32, 0.34, 3.3), (-1.3, dy - 0.04, 1.65), material=stone, bevel=0.03))
    p.append(box("door_post_r", (0.32, 0.34, 3.3), (1.3, dy - 0.04, 1.65), material=stone, bevel=0.03))
    p.append(box("door_lintel", (2.9, 0.4, 0.4), (0, dy - 0.04, 3.42), material=stone, bevel=0.04))
    p.append(box("door_arch", (3.3, 0.46, 0.3), (0, dy - 0.06, 3.78), material=trim, bevel=0.04))
    # chimney
    p.append(box("chimney", (1.0, 1.0, 2.8), (-4.2, 1.2, 10.3), material=trim, bevel=0.03))
    p.append(box("chimney_cap", (1.24, 1.24, 0.22), (-4.2, 1.2, 11.75), material=stone, bevel=0.03))
    # lift the whole hall onto its podium
    for o in p:
        o.location.z += PZ
    # stepped podium, mouldings and the front flight
    q = []
    q.append(box("podium_base", (W + 2.1, D + 2.3, 0.26), (0, 0, 0.13), material=stone, bevel=0.04))
    q.append(box("podium", (W + 1.6, D + 1.8, PZ - 0.26), (0, 0, 0.13 + (PZ - 0.26) / 2), material=trim, bevel=0.04))
    q.append(box("podium_cap", (W + 1.9, D + 2.1, 0.2), (0, 0, PZ - 0.1), material=stone, bevel=0.04))
    for k, (top, yy) in enumerate(((PZ * 0.78, -5.62), (PZ * 0.54, -6.04), (PZ * 0.3, -6.46))):
        q.append(box("step", (6.4 + k * 0.36, 0.46, top), (0, yy, top / 2), material=stone, bevel=0.03))
    for sx in (-1, 1):
        q.append(box("step_cheek", (0.52, 2.0, PZ * 0.86), (sx * 3.62, -6.1, PZ * 0.43), material=trim, bevel=0.04))
        q.append(box("step_cheek_cap", (0.64, 2.06, 0.18), (sx * 3.62, -6.1, PZ * 0.86 + 0.05), material=stone, bevel=0.03))
        q.append(sphere("step_orb", 0.19, (sx * 3.62, -7.08, PZ * 0.86 + 0.16), material=gold))
    obj = join(p + q, "kingdom_hall")
    export(obj, "kingdom_hall.glb")


def build_kingdom_pavilion():
    """Open pop-up diorama pavilion: stone base, four posts, teal hip roof, side plaque and a dressed interior."""
    reset()
    stone, trim, plaster, timber, teal, wood, gold = mat("limestone"), mat("weathered_stone"), mat("plaster"), mat("timber"), mat("roof_teal"), mat("wood_planks"), mat("gold")
    p = []
    p.append(box("base", (4.4, 3.6, 0.32), (0, 0, 0.16), material=stone, bevel=0.04))
    p.append(box("step", (2.2, 0.5, 0.16), (0, -2.0, 0.08), material=trim, bevel=0.0))
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.append(box("post", (0.2, 0.2, 2.7), (sx * 1.9, sy * 1.45, 1.55), material=timber, bevel=0.0))
    p.append(box("back_wall", (3.8, 0.16, 2.3), (0, 1.5, 1.55), material=plaster, bevel=0.0))
    for z in (0.55, 2.55):
        p.append(box("back_rail", (3.8, 0.14, 0.18), (0, 1.42, z), material=timber, bevel=0.0))
    # interior dressing: wainscot boards, posts, a shelf of folios, a hanging pennant and a peg rail
    p.append(box("wainscot", (3.6, 0.1, 0.62), (0, 1.39, 0.92), material=wood, bevel=0.0))
    for i in range(8):
        p.append(box("wainscot_gap", (0.04, 0.12, 0.62), (-1.58 + i * 0.45, 1.38, 0.92), material=timber, bevel=0.0))
    p.append(box("wains_rail", (3.7, 0.14, 0.1), (0, 1.37, 1.27), material=timber, bevel=0.0))
    for x in (-1.32, -0.44, 0.44, 1.32):
        p.append(box("wall_post", (0.12, 0.1, 1.28), (x, 1.4, 1.93), material=timber, bevel=0.0))
    for x, w, h, mat_n in ((-0.86, 0.24, 0.34, "wood_planks"), (-0.58, 0.2, 0.3, "roof_teal"), (-0.32, 0.26, 0.36, "roof_terracotta")):
        p.append(box("folio", (w, 0.14, h), (x, 1.36, 1.62), material=mat(mat_n), bevel=0.02))
    p.append(box("shelf", (0.92, 0.2, 0.08), (-0.6, 1.32, 1.44), material=timber, bevel=0.02))
    p.append(box("peg_rail", (0.9, 0.12, 0.08), (0.78, 1.38, 2.15), material=timber, bevel=0.0))
    for x in (0.5, 0.78, 1.06):
        p.append(box("peg", (0.06, 0.16, 0.06), (x, 1.3, 2.12), material=wood, bevel=0.0))
    p.append(box("pen_fall", (0.22, 0.06, 0.5), (0.78, 1.28, 1.86), material=mat("fabric_teal"), bevel=0.0))
    p.append(box("pen_cross", (0.36, 0.07, 0.07), (0.78, 1.26, 2.12), material=timber, bevel=0.0))
    p.append(box("pen_star", (0.09, 0.08, 0.09), (0.78, 1.26, 1.9), material=gold, bevel=0.0))
    for sx in (-1, 1):
        p.append(box("side_low", (0.12, 2.7, 0.7), (sx * 1.9, 0, 0.67), material=plaster, bevel=0.0))
        p.append(box("side_cap", (0.2, 2.8, 0.12), (sx * 1.9, 0, 1.06), material=timber, bevel=0.0))
    hip_roof(p, 4.4, 3.6, 2.85, 3.95, 0.45, 1.6, teal, upturn=0.2, sag=0.08, nu=6, nv=4, thick=0.14, uv_tile=2.0)
    # vertical plaque with a gold star hung on the side wall, clear of the diorama opening
    p.append(box("sign", (0.1, 0.5, 0.86), (2.0, 0.2, 1.8), material=wood, bevel=0.02))
    p.append(box("sign_frame", (0.08, 0.62, 0.98), (1.97, 0.2, 1.8), material=timber, bevel=0.0))
    p.append(cyl("sign_star", 0.15, 0.08, (2.07, 0.2, 1.8), rot=(0, 0, math.pi / 2), verts=8, material=gold))
    # pedestal for the diorama
    p.append(box("pedestal", (1.5, 0.9, 0.5), (0, 0.75, 0.57), material=stone, bevel=0.0))
    p.append(box("pedestal_top", (1.7, 1.1, 0.1), (0, 0.75, 0.87), material=trim, bevel=0.0))
    obj = join(p, "kingdom_pavilion")
    export(obj, "kingdom_pavilion.glb")


def build_kingdom_lookout():
    """Octagonal lookout dais with a parapet, brazier, bench and a brass telescope facing -Y (glTF +Z)."""
    reset()
    stone, trim, iron, gold, glow, wood = mat("limestone"), mat("weathered_stone"), mat("metal_iron"), mat("gold"), mat("window_glow"), mat("wood_planks")
    p = []
    p.append(cyl("dais", 2.6, 0.22, (0, 0, 0.11), verts=8, material=stone))
    p.append(cyl("dais_top", 2.42, 0.08, (0, 0, 0.26), verts=8, material=trim))
    for a_deg in (-64, -32, 0, 32, 64):
        a = math.radians(a_deg)
        x, y = math.sin(a) * 2.28, -math.cos(a) * 2.28
        p.append(box("par", (0.98, 0.32, 0.6), (x, y, 0.6), rot=(0, 0, a), material=stone, bevel=0.03))
        p.append(box("par_cap", (1.04, 0.42, 0.1), (x, y, 0.95), rot=(0, 0, a), material=trim, bevel=0.02))
    # brazier at the back
    p.append(box("brazier_base", (0.56, 0.56, 0.9), (0, 1.55, 0.45), material=stone, bevel=0.04))
    p.append(cyl("brazier_bowl", 0.42, 0.3, (0, 1.55, 1.05), verts=10, material=iron, r2=0.3))
    p.append(cyl("brazier_coal", 0.3, 0.1, (0, 1.55, 1.2), verts=10, material=glow))
    # telescope on a tripod
    for a_deg in (0, 120, 240):
        a = math.radians(a_deg)
        p.append(box("leg", (0.07, 0.07, 1.15), (math.sin(a) * 0.22, math.cos(a) * 0.22, 0.55), rot=(math.cos(a) * 0.28, math.sin(a) * 0.28, 0), material=iron, bevel=0.0))
    p.append(sphere("mount", 0.17, (0, 0, 1.18), material=iron))
    p.append(cyl("tube", 0.11, 1.55, (0, -0.5, 1.42), rot=(math.radians(78), 0, 0), verts=10, material=gold, r2=0.15))
    p.append(cyl("lens", 0.13, 0.06, (0, -1.22, 1.58), rot=(math.radians(78), 0, 0), verts=10, material=glow))
    # bench
    p.append(box("bench", (1.3, 0.4, 0.12), (-1.25, 0.95, 0.62), material=wood, bevel=0.03))
    for sx in (-0.5, 0.5):
        p.append(box("bench_leg", (0.14, 0.34, 0.34), (-1.25 + sx, 0.95, 0.42), material=trim, bevel=0.0))
    obj = join(p, "kingdom_lookout")
    export(obj, "kingdom_lookout.glb")


def build_kingdom_banner_pole():
    """Banner pole: stone base, timber pole, gold collar, crossbar along +X and finial."""
    reset()
    stone, timber, gold = mat("limestone"), mat("timber"), mat("gold")
    p = []
    p.append(box("base", (0.62, 0.62, 0.42), (0, 0, 0.21), material=stone, bevel=0.0))
    p.append(cyl("pole", 0.075, 4.9, (0, 0, 2.65), verts=6, material=timber))
    p.append(cyl("collar", 0.11, 0.14, (0, 0, 4.75), verts=6, material=gold))
    p.append(box("crossbar", (1.5, 0.09, 0.09), (0.62, 0, 4.86), material=timber, bevel=0.0))
    p.append(cyl("finial", 0.11, 0.26, (0, 0, 5.12), verts=6, material=gold, r2=0.02))
    p.append(cyl("spike", 0.03, 0.34, (0, 0, 5.38), verts=6, material=gold))
    obj = join(p, "kingdom_banner_pole")
    export(obj, "kingdom_banner_pole.glb")


def build_kingdom_standard():
    """Tall central banner standard with a stone plinth and a wide crossbar."""
    reset()
    stone, trim, timber, gold = mat("limestone"), mat("weathered_stone"), mat("timber"), mat("gold")
    p = []
    p.append(box("plinth", (1.3, 1.3, 0.5), (0, 0, 0.25), material=stone, bevel=0.05))
    p.append(box("plinth2", (0.95, 0.95, 0.36), (0, 0, 0.68), material=trim, bevel=0.0))
    p.append(cyl("pole", 0.11, 8.4, (0, 0, 5.0), verts=8, material=timber))
    for z in (1.2, 4.2, 7.4):
        p.append(cyl("collar", 0.16, 0.16, (0, 0, z), verts=8, material=gold))
    p.append(box("crossbar", (2.5, 0.12, 0.12), (1.1, 0, 8.5), material=timber, bevel=0.0))
    p.append(cyl("finial", 0.2, 0.42, (0, 0, 9.24), verts=8, material=gold, r2=0.03))
    p.append(cyl("spike", 0.04, 0.6, (0, 0, 9.7), verts=6, material=gold))
    obj = join(p, "kingdom_standard")
    export(obj, "kingdom_standard.glb")


def build_kingdom_torch():
    """Free-standing torch standard: stepped base, turned shaft with a gold collar, flared iron basket and glowing coals."""
    reset()
    stone, trim, iron, glow, gold = mat("limestone"), mat("weathered_stone"), mat("metal_iron"), mat("window_glow"), mat("gold")
    p = []
    p.append(box("base", (0.5, 0.5, 0.22), (0, 0, 0.11), material=stone, bevel=0.03))
    p.append(box("base2", (0.36, 0.36, 0.16), (0, 0, 0.26), material=trim, bevel=0.02))
    p.append(cyl("shaft_low", 0.13, 0.52, (0, 0, 0.58), verts=8, material=trim, r2=0.1))
    p.append(cyl("collar", 0.16, 0.1, (0, 0, 0.88), verts=8, material=gold))
    p.append(cyl("shaft_hi", 0.1, 0.62, (0, 0, 1.22), verts=8, material=trim, r2=0.085))
    p.append(cyl("basket", 0.28, 0.28, (0, 0, 1.66), verts=10, material=iron, r2=0.4))
    p.append(cyl("basket_rim", 0.42, 0.07, (0, 0, 1.82), verts=10, material=iron))
    p.append(cyl("coal", 0.33, 0.1, (0, 0, 1.85), verts=10, material=glow))
    for k in range(4):
        a = k * math.pi / 2 + 0.4
        p.append(box("prong", (0.06, 0.06, 0.26), (math.sin(a) * 0.4, math.cos(a) * 0.4, 1.92), rot=(math.cos(a) * 0.22, -math.sin(a) * 0.22, 0), material=iron, bevel=0.0))
    obj = join(p, "kingdom_torch")
    export(obj, "kingdom_torch.glb")


def build_journey_tower():
    """Journey Tower: rock spire + tall lighthouse-like tower with a lantern room, teal dome and gold finial."""
    reset()
    rock, stone, trim, teal, terra, gold, iron, glow = (
        mat("cliff_rock"), mat("limestone"), mat("weathered_stone"), mat("roof_teal"), mat("roof_terracotta"),
        mat("gold"), mat("metal_iron"), mat("window_glow"),
    )
    p = []
    p.append(lathe("spire", [(6.0, -3.0), (5.4, 2.0), (4.6, 9.0), (4.0, 17.0), (3.7, 23.0), (3.9, 26.6), (3.5, 27.0)], (0, 0, 0), 12, rock))
    for a_deg, r, z, s in ((20, 4.6, 6.0, 1.3), (140, 4.2, 12.0, 1.1), (260, 4.0, 18.0, 1.0), (80, 3.8, 22.0, 0.9)):
        a = math.radians(a_deg)
        p.append(sphere("chunk", s, (math.cos(a) * r, math.sin(a) * r, z), material=rock, scale=(1.1, 1.0, 0.8)))
    p.append(cyl("plinth", 3.4, 1.2, (0, 0, 27.6), verts=14, material=stone, r2=3.0))
    p.append(lathe("shaft", [(2.9, 28.2), (2.7, 34.0), (2.4, 40.0), (2.1, 45.2)], (0, 0, 0), 14, trim))
    p.append(lathe("band1", [(2.92, 31.0), (2.86, 32.2)], (0, 0, 0), 14, terra))
    p.append(lathe("band2", [(2.74, 36.0), (2.68, 37.2)], (0, 0, 0), 14, terra))
    p.append(lathe("band3", [(2.52, 41.0), (2.46, 42.2)], (0, 0, 0), 14, terra))
    p.append(cyl("gallery", 3.0, 0.3, (0, 0, 45.35), verts=14, material=stone))
    for i in range(10):
        a = 2 * math.pi * i / 10
        p.append(box("rail_post", (0.08, 0.08, 0.7), (math.cos(a) * 2.85, math.sin(a) * 2.85, 45.85), material=iron, bevel=0.0))
    p.append(torus("rail_ring", 2.85, 0.05, (0, 0, 46.2), material=iron))
    p.append(cyl("lantern", 1.7, 2.4, (0, 0, 46.9), verts=12, material=glow))
    for i in range(6):
        a = 2 * math.pi * i / 6
        p.append(box("mullion", (0.1, 0.1, 2.4), (math.cos(a) * 1.72, math.sin(a) * 1.72, 46.9), material=iron, bevel=0.0))
    p.append(cyl("lantern_cap", 1.98, 0.26, (0, 0, 48.2), verts=12, material=stone))
    p.append(lathe("dome", [(2.0, 48.3), (1.8, 49.2), (1.2, 50.0), (0.4, 50.5), (0.05, 50.7)], (0, 0, 0), 12, teal))
    p.append(sphere("finial", 0.16, (0, 0, 50.9), material=gold))
    p.append(cyl("spike", 0.05, 1.2, (0, 0, 51.5), verts=8, material=gold))
    obj = join(p, "journey_tower")
    export(obj, "journey_tower.glb")


def build_kingdom_terrace():
    """Raised banner terrace in front of the great hall: stone platform, three front steps, corner posts with lanterns."""
    reset()
    stone, trim, gold, glow = mat("limestone"), mat("weathered_stone"), mat("gold"), mat("window_glow")
    p = []
    W, D = 16.4, 6.0
    p.append(box("plat", (W, D, 0.36), (0, 0, 0.18), material=trim, bevel=0.0))
    p.append(box("plat_top", (W + 0.3, D + 0.3, 0.12), (0, 0, 0.36), material=stone, bevel=0.03))
    nb = 10
    bw = (W - 1.2) / nb
    for k in range(3):
        zc = -(D / 2 + 0.15 + k * 0.3)
        h = 0.42 * (1 - (k + 1) / 4.0)
        for i in range(nb):
            x = -(W - 1.2) / 2 + bw * (i + 0.5)
            p.append(box("step", (bw - 0.05, 0.34, h), (x, zc, h / 2), material=trim, bevel=0.02))
    for sx in (-1, 1):
        x = sx * (W / 2 - 0.35)
        y = -(D / 2 - 0.35)
        p.append(box("post", (0.56, 0.56, 1.5), (x, y, 0.75), material=trim, bevel=0.03))
        p.append(box("post_cap", (0.7, 0.7, 0.14), (x, y, 1.56), material=stone, bevel=0.02))
        p.append(box("lantern", (0.3, 0.3, 0.36), (x, y, 1.84), material=glow, bevel=0.0))
        p.append(box("lantern_cap", (0.42, 0.42, 0.1), (x, y, 2.07), material=gold, bevel=0.02))
    obj = join(p, "kingdom_terrace")
    export(obj, "kingdom_terrace.glb")


def build_kingdom_bridge():
    """Stone arch bridge over the gorge: origin at the sanctuary end, deck rises along -Y (glTF -Z)."""
    reset()
    stone, trim, moss = mat("limestone"), mat("weathered_stone"), mat("mossy_stone")
    gold_m = mat("gold")
    p = []
    L = 13.47
    half = 1.55
    n = 20

    def prof(t):
        return 6.5 * (0.5 - 0.5 * math.cos(math.pi * t))

    def soffit_z(t):
        if t <= 0.18 or t >= 0.82:
            return 0.0
        u = (t - 0.18) / 0.64
        return max(0.0, min(2.4 * math.sin(math.pi * u), prof(t) - 0.55))

    def spandrel_z(t, v):
        lo = soffit_z(t)
        hi = max(prof(t) - 0.34, lo + 0.04)
        return lo + (hi - lo) * v

    # deck: continuous curved ribbon (top, underside, both sides)
    p.append(grid("deck_top", 2, n, lambda u, v: ((u - 0.5) * (half * 2 - 0.16), -(1 - v) * L, prof(1 - v) + 0.04), stone, uv_scale=(half * 2, L), tile=2.0))
    p.append(grid("deck_bot", 1, n, lambda u, v: ((u - 0.5) * (half * 2 - 0.3), -v * L, prof(v) - 0.3), trim, uv_scale=(half * 2, L), tile=2.0))
    p.append(grid("deck_side_p", 1, n, lambda u, v: (half - 0.08, -L + u * L, prof(1 - u) - 0.3 + v * 0.34), trim, uv_scale=(0.34, L), tile=2.0))
    p.append(grid("deck_side_n", 1, n, lambda u, v: (-(half - 0.08), -L + v * L, prof(1 - v) - 0.3 + u * 0.34), trim, uv_scale=(0.34, L), tile=2.0))

    # parapets: outer face, inner face and limestone cap following the curve, with pilasters
    for sx in (-1, 1):
        xo, xi = sx * (half - 0.05), sx * (half - 0.36)
        if sx > 0:
            p.append(grid("par_out", 1, n, lambda u, v: (xo, -L + u * L, prof(1 - u) + 0.04 + v * 0.82), trim, uv_scale=(0.82, L), tile=2.0))
            p.append(grid("par_in", 1, n, lambda u, v: (xi, -L + v * L, prof(1 - v) + 0.04 + u * 0.82), trim, uv_scale=(0.82, L), tile=2.0))
        else:
            p.append(grid("par_out", 1, n, lambda u, v: (xo, -L + v * L, prof(1 - v) + 0.04 + u * 0.82), trim, uv_scale=(0.82, L), tile=2.0))
            p.append(grid("par_in", 1, n, lambda u, v: (xi, -L + u * L, prof(1 - u) + 0.04 + v * 0.82), trim, uv_scale=(0.82, L), tile=2.0))
        x0, x1 = min(xi, xo) - 0.06, max(xi, xo) + 0.06
        p.append(grid("par_cap", 1, n, lambda u, v: (x0 + (x1 - x0) * u, -L + v * L, prof(1 - v) + 0.86), stone, uv_scale=(0.4, L), tile=2.0))
        for t in (0.1, 0.3, 0.5, 0.7, 0.9):
            slope = math.atan2(prof(t + 0.02) - prof(t - 0.02), 0.04 * L)
            p.append(box("par_post", (0.36, 0.5, 1.0), (sx * (half - 0.2), -t * L, prof(t) + 0.55), rot=(-slope, 0, 0), material=stone, bevel=0.02))
            p.append(box("par_post_cap", (0.44, 0.56, 0.1), (sx * (half - 0.2), -t * L, prof(t) + 1.08), rot=(-slope, 0, 0), material=trim, bevel=0.02))
            p.append(box("par_post_base", (0.42, 0.54, 0.12), (sx * (half - 0.2), -t * L, prof(t) + 0.1), rot=(-slope, 0, 0), material=trim, bevel=0.02))
    # end posts with finials
    for t in (0.0, 1.0):
        for sx in (-1, 1):
            p.append(box("post", (0.46, 0.46, 1.55), (sx * (half - 0.18), -t * L, prof(t) + 0.78), material=trim, bevel=0.02))
            p.append(box("post_cap", (0.58, 0.58, 0.14), (sx * (half - 0.18), -t * L, prof(t) + 1.6), material=stone, bevel=0.02))
            p.append(cyl("post_finial", 0.14, 0.26, (sx * (half - 0.18), -t * L, prof(t) + 1.8), verts=6, material=stone, r2=0.02))
            p.append(sphere("post_orb", 0.11, (sx * (half - 0.18), -t * L, prof(t) + 1.98), material=gold_m))

    # arch spandrel walls on both sides, mossy intrados (soffit), stone voussoirs and buttress ribs
    p.append(grid("spandrel_p", 20, 5, lambda u, v: (half - 0.1, -L + u * L, spandrel_z(1 - u, v)), trim, uv_scale=(L, 3.0), tile=2.0))
    p.append(grid("spandrel_n", 20, 5, lambda u, v: (-(half - 0.1), -L + v * L, spandrel_z(1 - v, u)), trim, uv_scale=(L, 3.0), tile=2.0))
    p.append(grid("soffit", 1, 16, lambda u, v: ((u - 0.5) * (half * 2 - 0.2), -(0.18 + v * 0.64) * L, soffit_z(0.18 + v * 0.64) - 0.02), moss, uv_scale=(half * 2, 8.0), tile=2.0))
    for sx in (-1, 1):
        for k in range(14):
            t = 0.2 + (k + 0.5) * (0.6 / 14)
            s0 = soffit_z(t)
            if s0 < 0.25:
                continue
            slope = (soffit_z(t + 0.01) - soffit_z(t - 0.01)) / (0.02 * L)
            p.append(box("voussoir", (0.3, 0.44, 0.34), (sx * (half - 0.02), -t * L, s0 + 0.14), rot=(math.atan(slope), 0, 0), material=stone, bevel=0.02))
        for t in (0.32, 0.5, 0.68):
            lo, hi = soffit_z(t), prof(t) - 0.34
            if hi - lo < 0.4:
                continue
            p.append(box("rib", (0.24, 0.34, hi - lo), (sx * (half - 0.04), -t * L, (lo + hi) / 2), material=stone, bevel=0.03))
    # threshold slabs at both ends
    p.append(box("thresh_a", (3.5, 1.0, 0.18), (0, 0.45, 0.0), material=stone, bevel=0.02))
    p.append(box("thresh_b", (3.5, 1.0, 0.18), (0, -L - 0.45, 6.52), material=stone, bevel=0.02))
    obj = join(p, "kingdom_bridge")
    export(obj, "kingdom_bridge.glb")


if __name__ == "__main__":
    build_bell_pavilion()
    build_inn()
    build_elders_house()
    build_stone_tower()
    build_well()
    build_lamp_post()
    build_banner("red")
    build_banner("teal")
    build_signpost()
    build_bench()
    build_barrels()
    build_flowerbed()
    build_fence()
    build_chest()
    build_runestone()
    build_rock()
    build_cart()
    build_bridge()
    build_sanctuary_altar()
    build_sanctuary_arch()
    build_sanctuary_hut()
    build_sanctuary_rune_stone(0)
    build_sanctuary_rune_stone(1)
    build_sanctuary_rune_stone(2)
    build_sanctuary_lantern()
    build_sanctuary_spring()
    build_sanctuary_rim_stone()
    build_sanctuary_stair()
    build_kingdom_gate()
    build_kingdom_door()
    build_kingdom_wall()
    build_kingdom_tower()
    build_kingdom_parapet()
    build_kingdom_hall()
    build_kingdom_pavilion()
    build_kingdom_lookout()
    build_kingdom_banner_pole()
    build_kingdom_standard()
    build_kingdom_torch()
    build_journey_tower()
    build_kingdom_terrace()
    build_kingdom_bridge()
    print("done")
