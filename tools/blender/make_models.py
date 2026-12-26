"""M1-R Experiment C: custom hero-building models authored in Blender 5.0.

Run headless:  blender -b --python tools/blender/make_models.py
Exports public/models/bell_pavilion.glb and public/models/inn.glb (glTF binary,
+Y up after export, metres, origin at ground centre, front facing -Y in Blender
which becomes +Z in glTF).
"""
import bpy
import bmesh
import math
import os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "public", "models")
os.makedirs(OUT, exist_ok=True)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mat(name, color=(0.8, 0.8, 0.8)):
    m = bpy.data.materials.get(name)
    if m is None:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        bsdf = m.node_tree.nodes.get("Principled BSDF")
        if bsdf:
            bsdf.inputs["Base Color"].default_value = (*color, 1.0)
            bsdf.inputs["Roughness"].default_value = 0.9
    return m


def add_box(name, size, loc, rot=(0, 0, 0), material=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if material:
        o.data.materials.append(material)
    return o


def add_cyl(name, radius, depth, loc, rot=(0, 0, 0), verts=12, material=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    if material:
        o.data.materials.append(material)
    return o


def add_cone(name, r1, r2, depth, loc, rot=(0, 0, 0), verts=12, material=None):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    if material:
        o.data.materials.append(material)
    return o


def add_sphere(name, radius, loc, material=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=radius, location=loc)
    o = bpy.context.active_object
    o.name = name
    if material:
        o.data.materials.append(material)
    return o


def add_torus(name, major, minor, loc, rot=(0, 0, 0), material=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=12, minor_segments=6, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    if material:
        o.data.materials.append(material)
    return o


def add_mesh(name, verts, faces, material=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    o = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(o)
    if material:
        o.data.materials.append(material)
    return o


def lathe(name, profile, loc, segments=16, material=None):
    """Revolve a (radius, z) profile around the Z axis."""
    bm = bmesh.new()
    verts = []
    for (r, z) in profile:
        ring = []
        for i in range(segments):
            a = 2 * math.pi * i / segments
            ring.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)))
        verts.append(ring)
    for k in range(len(verts) - 1):
        for i in range(segments):
            j = (i + 1) % segments
            bm.faces.new((verts[k][i], verts[k][j], verts[k + 1][j], verts[k + 1][i]))
    bm.normal_update()
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    o = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(o)
    o.location = loc
    if material:
        o.data.materials.append(material)
    return o


def join(objs, name):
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
    print("exported", path, "tris", sum(len(p.vertices) - 2 for p in obj.data.polygons))


# ── Bell pavilion ────────────────────────────────────────────────────────────

def build_bell_pavilion():
    reset()
    stone = mat("stone", (0.78, 0.70, 0.54))
    timber = mat("timber", (0.42, 0.30, 0.21))
    teal = mat("teal_roof", (0.18, 0.43, 0.43))
    gold = mat("gold", (0.95, 0.76, 0.31))
    iron = mat("iron", (0.29, 0.31, 0.35))
    wood = mat("wood", (0.54, 0.42, 0.27))
    red = mat("cloth_red", (0.71, 0.33, 0.24))
    parts = []

    # stone plinth: three steps
    parts.append(add_box("plinth1", (3.8, 2.4, 0.2), (0, 0, 0.1), material=stone))
    parts.append(add_box("plinth2", (3.2, 2.0, 0.2), (0, 0, 0.3), material=stone))
    parts.append(add_box("plinth3", (2.6, 1.6, 0.2), (0, 0, 0.5), material=stone))
    # posts
    for sx in (-1, 1):
        for sy in (-1, 1):
            parts.append(add_box("post", (0.18, 0.18, 2.7), (sx * 1.1, sy * 0.6, 1.95), material=timber))
            parts.append(add_box("postbase", (0.34, 0.34, 0.24), (sx * 1.1, sy * 0.6, 0.72), material=stone))
            parts.append(add_box("capital", (0.3, 0.3, 0.14), (sx * 1.1, sy * 0.6, 3.26), material=timber))
    # top beams
    parts.append(add_box("beam_f", (2.7, 0.16, 0.2), (0, -0.6, 3.36), material=timber))
    parts.append(add_box("beam_b", (2.7, 0.16, 0.2), (0, 0.6, 3.36), material=timber))
    parts.append(add_box("beam_l", (0.16, 1.4, 0.2), (-1.1, 0, 3.36), material=timber))
    parts.append(add_box("beam_r", (0.16, 1.4, 0.2), (1.1, 0, 3.36), material=timber))
    # back plank panel
    parts.append(add_box("backpanel", (2.0, 0.08, 2.0), (0, 0.5, 2.1), material=wood))
    # bell: lathe profile, crown loop, clapper
    profile = [(0.44, 0.0), (0.42, 0.05), (0.38, 0.12), (0.34, 0.28), (0.30, 0.46), (0.24, 0.62), (0.15, 0.74), (0.08, 0.82), (0.05, 0.86)]
    parts.append(lathe("bell", profile, (0, 0, 2.05), 16, gold))
    parts.append(add_torus("crown", 0.1, 0.035, (0, 0, 2.95), material=gold))
    parts.append(add_cyl("clapper_rod", 0.03, 0.5, (0, 0, 1.95), material=iron))
    parts.append(add_sphere("clapper", 0.1, (0, 0, 1.72), material=iron))
    parts.append(add_cyl("hanger", 0.035, 0.5, (0, 0, 3.1), material=iron))
    # roof: hip roof with upturned eaves (custom mesh)
    eave_z = 3.5
    ridge_z = 4.75
    verts = [
        (-1.9, -1.25, eave_z), (1.9, -1.25, eave_z), (1.9, 1.25, eave_z), (-1.9, 1.25, eave_z),
        (-1.9, -1.25, eave_z + 0.22), (1.9, -1.25, eave_z + 0.22), (1.9, 1.25, eave_z + 0.22), (-1.9, 1.25, eave_z + 0.22),
        (-0.9, 0, ridge_z), (0.9, 0, ridge_z), (-0.9, 0, ridge_z - 0.16), (0.9, 0, ridge_z - 0.16),
    ]
    faces = [
        (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7),
        (4, 5, 9, 8), (6, 7, 10, 11), (5, 6, 11, 9), (7, 4, 8, 10),
        (0, 3, 2, 1), (8, 9, 11, 10),
    ]
    parts.append(add_mesh("roof", verts, faces, teal))
    parts.append(add_box("ridge", (2.0, 0.16, 0.14), (0, 0, ridge_z + 0.02), material=teal))
    for fx in (-0.95, 0.95):
        parts.append(add_sphere("finial", 0.11, (fx, 0, ridge_z + 0.14), material=gold))
    parts.append(add_cyl("spire", 0.035, 0.5, (0, 0, ridge_z + 0.3), material=gold))
    parts.append(add_sphere("spireball", 0.1, (0, 0, ridge_z + 0.18), material=gold))
    # banners on the front posts
    for sx in (-1, 1):
        parts.append(add_box("banner", (0.42, 0.04, 1.25), (sx * 1.1, -0.74, 2.55), material=red))
        parts.append(add_box("banner_trim", (0.42, 0.05, 0.12), (sx * 1.1, -0.74, 1.9), material=gold))
    # lanterns
    for sx in (-1, 1):
        parts.append(add_box("lantern", (0.2, 0.2, 0.3), (sx * 1.55, -0.7, 3.2), material=gold))
    obj = join(parts, "bell_pavilion")
    export(obj, "bell_pavilion.glb")


# ── Inn ──────────────────────────────────────────────────────────────────────

def build_inn():
    reset()
    stone = mat("stone", (0.78, 0.70, 0.54))
    plaster = mat("plaster", (0.96, 0.90, 0.78))
    timber = mat("timber", (0.42, 0.30, 0.21))
    teal = mat("teal_roof", (0.18, 0.43, 0.43))
    terra = mat("terracotta", (0.71, 0.33, 0.24))
    glow = mat("window_glow", (1.0, 0.78, 0.34))
    wood = mat("wood", (0.54, 0.42, 0.27))
    gold = mat("gold", (0.95, 0.76, 0.31))
    iron = mat("iron", (0.29, 0.31, 0.35))
    parts = []

    W, D = 8.0, 5.0
    # stone ground floor
    parts.append(add_box("ground", (W, D, 2.6), (0, 0, 1.3), material=stone))
    # jettied upper floor
    parts.append(add_box("upper", (W + 0.5, D + 0.5, 2.4), (0, 0, 3.8), material=plaster))
    # timber frame on the front face (y = -(D+0.5)/2 - 0.02)
    fy = -(D + 0.5) / 2 - 0.03
    for x in (-4.1, -2.4, -0.7, 1.0, 2.7, 4.1):
        parts.append(add_box("post", (0.2, 0.12, 2.4), (x, fy, 3.8), material=timber))
    for z in (2.66, 4.94):
        parts.append(add_box("rail", (W + 0.5, 0.12, 0.2), (0, fy, z), material=timber))
    # diagonal braces
    for x, ang in ((-3.25, 0.72), (3.4, -0.72)):
        parts.append(add_box("brace", (0.16, 0.1, 1.9), (x, fy, 3.8), rot=(0, ang, 0), material=timber))
    # side timber posts
    for sx in (-1, 1):
        for z in (2.66, 4.94):
            parts.append(add_box("side_rail", (0.12, D + 0.5, 0.2), (sx * (W + 0.5) / 2, 0, z), material=timber))
    # roof: gable with ridge along X
    ez, rz = 5.05, 7.6
    hw = (W + 1.0) / 2
    hd = (D + 1.1) / 2
    verts = [
        (-hw, -hd, ez), (hw, -hd, ez), (hw, hd, ez), (-hw, hd, ez),
        (-hw, 0, rz), (hw, 0, rz),
        (-hw, -hd, ez - 0.16), (hw, -hd, ez - 0.16), (hw, hd, ez - 0.16), (-hw, hd, ez - 0.16),
    ]
    faces = [
        (0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5),
        (6, 7, 1, 0), (8, 9, 3, 2), (7, 8, 2, 1), (9, 6, 0, 3),
    ]
    parts.append(add_mesh("roof", verts, faces, teal))
    parts.append(add_box("ridge", (W + 1.0, 0.22, 0.18), (0, 0, rz + 0.02), material=teal))
    for fx in (-hw + 0.1, hw - 0.1):
        parts.append(add_sphere("finial", 0.14, (fx, 0, rz + 0.16), material=gold))
    # dormers on the front slope
    for dx in (-1.9, 1.9):
        parts.append(add_box("dormer", (1.3, 1.2, 1.1), (dx, -hd + 1.0, ez + 0.85), material=plaster))
        parts.append(add_box("dormer_win", (0.7, 0.08, 0.6), (dx, -hd + 0.38, ez + 0.9), material=glow))
        parts.append(add_box("dormer_roof", (1.6, 1.5, 0.16), (dx, -hd + 1.0, ez + 1.48), rot=(0.42, 0, 0), material=teal))
    # chimney
    parts.append(add_box("chimney", (0.75, 0.75, 2.4), (2.9, 0.9, 6.9), material=stone))
    parts.append(add_box("chimney_cap", (0.95, 0.95, 0.18), (2.9, 0.9, 8.15), material=stone))
    # door + porch
    parts.append(add_box("door", (1.5, 0.14, 2.2), (0, -D / 2 - 0.06, 1.1), material=wood))
    parts.append(add_box("door_frame", (1.9, 0.1, 2.5), (0, -D / 2 - 0.02, 1.25), material=stone))
    parts.append(add_box("porch_roof", (2.4, 1.0, 0.14), (0, -D / 2 - 0.5, 2.55), rot=(0.35, 0, 0), material=terra))
    # ground-floor windows
    for wx in (-2.9, 2.9):
        parts.append(add_box("win_g", (1.1, 0.1, 1.1), (wx, -D / 2 - 0.04, 1.55), material=glow))
        parts.append(add_box("win_g_frame", (1.35, 0.08, 1.35), (wx, -D / 2 - 0.01, 1.55), material=timber))
    # upper windows
    for wx in (-3.3, -1.55, 0.15, 1.85, 3.4):
        parts.append(add_box("win_u", (0.85, 0.1, 0.95), (wx, fy - 0.02, 3.85), material=glow))
        parts.append(add_box("win_u_frame", (1.05, 0.08, 1.15), (wx, fy + 0.01, 3.85), material=timber))
    # balcony
    parts.append(add_box("balcony", (4.4, 1.0, 0.14), (0, -D / 2 - 0.6, 3.05), material=wood))
    for bx in (-2.1, -1.4, -0.7, 0.0, 0.7, 1.4, 2.1):
        parts.append(add_box("baluster", (0.1, 0.1, 0.75), (bx, -D / 2 - 1.05, 3.5), material=wood))
    parts.append(add_box("balcony_rail", (4.4, 0.12, 0.12), (0, -D / 2 - 1.05, 3.9), material=wood))
    # left cross-gable wing
    parts.append(add_box("wing", (2.4, 4.2, 2.5), (-4.9, 0.3, 1.25), material=plaster))
    parts.append(add_box("wing_base", (2.4, 4.2, 0.9), (-4.9, 0.3, 0.45), material=stone))
    wv = [
        (-6.3, -1.9, 2.5), (-3.5, -1.9, 2.5), (-6.3, 2.5, 2.5), (-3.5, 2.5, 2.5),
        (-4.9, -1.9, 4.1), (-4.9, 2.5, 4.1),
        (-6.3, -1.9, 2.36), (-3.5, -1.9, 2.36), (-6.3, 2.5, 2.36), (-3.5, 2.5, 2.36),
    ]
    wf = [(0, 1, 4), (2, 5, 3), (0, 4, 5, 2), (1, 3, 5, 4), (6, 7, 1, 0), (8, 9, 3, 2), (7, 8, 2, 1), (9, 6, 0, 3)]
    parts.append(add_mesh("wing_roof", wv, wf, terra))
    parts.append(add_box("wing_win", (0.9, 0.1, 1.0), (-4.9, -1.84, 1.5), material=glow))
    # hanging sign
    parts.append(add_box("sign_arm", (0.9, 0.08, 0.08), (4.6, -D / 2 - 0.3, 3.2), material=iron))
    parts.append(add_box("sign", (0.7, 0.06, 0.7), (4.9, -D / 2 - 0.3, 2.75), material=wood))
    parts.append(add_box("sign_icon", (0.3, 0.08, 0.3), (4.9, -D / 2 - 0.33, 2.75), material=gold))
    obj = join(parts, "inn")
    export(obj, "inn.glb")


build_bell_pavilion()
build_inn()
