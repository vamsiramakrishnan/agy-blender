import bpy
import bmesh
import math
import os
from mathutils import Vector, Matrix

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public", "models"))
os.makedirs(OUT_DIR, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_material(name, color, metallic=0.0, roughness=0.5, emission=None, emission_strength=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else None
    if emission is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_bevel(obj, width=0.02, segments=3):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(32.0)
    mod.use_clamp_overlap = True
    return mod


def set_smooth_by_angle(obj):
    mesh = obj.data
    for poly in mesh.polygons:
        poly.use_smooth = True


def create_box(name, size, location=(0, 0, 0), rotation=(0, 0, 0), mat=None, bevel=0.02, segments=3, parent=None):
    mesh = bpy.data.meshes.new(name + "_Mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)

    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()

    obj.location = Vector(location)
    obj.rotation_euler = rotation
    if mat:
        obj.data.materials.append(mat)
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=segments)
    set_smooth_by_angle(obj)
    if parent:
        obj.parent = parent
    return obj


def create_cylinder(name, radius, depth, vertices=32, location=(0, 0, 0), rotation=(0, 0, 0), mat=None, bevel=0.012, parent=None):
    mesh = bpy.data.meshes.new(name + "_Mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)

    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=vertices,
        radius1=radius,
        radius2=radius,
        depth=depth,
    )
    bm.to_mesh(mesh)
    bm.free()

    obj.location = Vector(location)
    obj.rotation_euler = rotation
    if mat:
        obj.data.materials.append(mat)
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=2)
    set_smooth_by_angle(obj)
    if parent:
        obj.parent = parent
    return obj


def create_ring(name, r_inner, r_outer, height, segments=48, location=(0, 0, 0), rotation=(0, 0, 0), mat=None, bevel=0.01, parent=None):
    mesh = bpy.data.meshes.new(name + "_Mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)

    bm = bmesh.new()
    half_h = height * 0.5
    top_outer = []
    top_inner = []
    bot_outer = []
    bot_inner = []

    for i in range(segments):
        a = (2.0 * math.pi * i) / segments
        ca, sa = math.cos(a), math.sin(a)
        top_outer.append(bm.verts.new((r_outer * ca, r_outer * sa, half_h)))
        top_inner.append(bm.verts.new((r_inner * ca, r_inner * sa, half_h)))
        bot_outer.append(bm.verts.new((r_outer * ca, r_outer * sa, -half_h)))
        bot_inner.append(bm.verts.new((r_inner * ca, r_inner * sa, -half_h)))

    for i in range(segments):
        ni = (i + 1) % segments
        bm.faces.new((top_inner[i], top_outer[i], top_outer[ni], top_inner[ni]))
        bm.faces.new((bot_outer[i], bot_inner[i], bot_inner[ni], bot_outer[ni]))
        bm.faces.new((bot_outer[i], bot_outer[ni], top_outer[ni], top_outer[i]))
        bm.faces.new((top_inner[i], top_inner[ni], bot_inner[ni], bot_inner[i]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj.location = Vector(location)
    obj.rotation_euler = rotation
    if mat:
        obj.data.materials.append(mat)
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=2)
    set_smooth_by_angle(obj)
    if parent:
        obj.parent = parent
    return obj


def create_empty(name, location=(0, 0, 0), parent=None):
    empty = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(empty)
    empty.location = Vector(location)
    if parent:
        empty.parent = parent
    return empty


def export_glb(filepath):
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        export_materials="EXPORT",
        export_apply=True,
    )
    size_kb = os.path.getsize(filepath) / 1024.0
    print(f"Exported {os.path.basename(filepath)} ({size_kb:.1f} KB)")


# =====================================================================
# 1. RESTRAINT CLASP — Precision mechanical caliper / evidence binder
# =====================================================================
def build_restraint_clasp():
    reset_scene()

    gunmetal = make_material("Gunmetal", (0.11, 0.13, 0.17), metallic=0.84, roughness=0.28)
    titanium = make_material("Titanium", (0.58, 0.61, 0.66), metallic=0.88, roughness=0.22)
    brass = make_material("Brass", (0.78, 0.59, 0.31), metallic=0.92, roughness=0.24)
    vermilion = make_material("Vermilion", (0.86, 0.28, 0.14), metallic=0.05, roughness=0.42, emission=(0.86, 0.28, 0.14), emission_strength=0.12)
    cobalt_glow = make_material("CobaltGlow", (0.20, 0.62, 0.96), metallic=0.1, roughness=0.2, emission=(0.20, 0.62, 0.96), emission_strength=1.4)

    root = create_empty("RestraintClaspRoot")

    # Guide rails spanning X
    for idx, z_pos in enumerate([0.78, -0.78]):
        create_cylinder(
            f"GuideRail_{idx}",
            radius=0.065,
            depth=3.3,
            vertices=28,
            location=(0, -0.18, z_pos),
            rotation=(0, math.pi * 0.5, 0),
            mat=titanium,
            bevel=0.01,
            parent=root,
        )
        # Brass end caps on rails
        for side in (-1, 1):
            create_cylinder(
                f"RailCap_{idx}_{side}",
                radius=0.095,
                depth=0.14,
                vertices=28,
                location=(side * 1.66, -0.18, z_pos),
                rotation=(0, math.pi * 0.5, 0),
                mat=brass,
                bevel=0.015,
                parent=root,
            )

    # Central precision datum bridge behind the rails
    create_box("CenterYoke", (1.2, 0.14, 1.88), location=(0, -0.34, 0), mat=gunmetal, bevel=0.03, parent=root)
    create_box("YokeBrassInlay", (0.94, 0.06, 0.08), location=(0, -0.27, 0.42), mat=brass, bevel=0.01, parent=root)
    create_box("YokeBrassInlay2", (0.94, 0.06, 0.08), location=(0, -0.27, -0.42), mat=brass, bevel=0.01, parent=root)

    # Two symmetric animated jaws: JawLeft (-X), JawRight (+X)
    for side, name in [(-1, "JawLeft"), (1, "JawRight")]:
        jaw = create_empty(name, location=(side * 0.72, 0, 0), parent=root)

        # Main vertical machined spine
        create_box(f"{name}_Spine", (0.42, 0.56, 2.02), location=(side * 0.24, 0.0, 0), mat=gunmetal, bevel=0.038, segments=3, parent=jaw)

        # Upper & lower caliper fingers reaching inward
        for z_dir in (-1, 1):
            create_box(
                f"{name}_Arm_{z_dir}",
                (0.76, 0.44, 0.32),
                location=(side * -0.16, 0.06, z_dir * 0.85),
                mat=gunmetal,
                bevel=0.03,
                parent=jaw,
            )
            # Brass locking collar where jaw rides the rail
            create_cylinder(
                f"{name}_Collar_{z_dir}",
                radius=0.135,
                depth=0.38,
                vertices=28,
                location=(side * 0.22, -0.18, z_dir * 0.78),
                rotation=(0, math.pi * 0.5, 0),
                mat=brass,
                bevel=0.015,
                parent=jaw,
            )
            # Titanium tension bolt on front face
            create_cylinder(
                f"{name}_Bolt_{z_dir}",
                radius=0.065,
                depth=0.12,
                vertices=6,
                location=(side * 0.24, 0.28, z_dir * 0.72),
                rotation=(math.pi * 0.5, 0, 0),
                mat=titanium,
                bevel=0.008,
                parent=jaw,
            )

        # Inner vermilion containment bumper pad
        create_box(
            f"{name}_Liner",
            (0.08, 0.42, 1.32),
            location=(side * 0.01, 0.04, 0),
            mat=vermilion,
            bevel=0.015,
            parent=jaw,
        )

        # Outer machined flutes (5 tactile grip ribs)
        for f_idx in range(-2, 3):
            create_box(
                f"{name}_Flute_{f_idx}",
                (0.06, 0.34, 0.09),
                location=(side * 0.46, 0.02, f_idx * 0.22),
                mat=brass if f_idx == 0 else titanium,
                bevel=0.01,
                parent=jaw,
            )

        # Precision cobalt optical status bar recessed in jaw front
        create_box(
            f"{name}_StatusBar",
            (0.045, 0.05, 0.86),
            location=(side * 0.14, 0.28, 0),
            mat=cobalt_glow,
            bevel=0.006,
            parent=jaw,
        )

    export_glb(os.path.join(OUT_DIR, "restraint_clasp.glb"))


# =====================================================================
# 2. VAULT CABINET — Durable local artifact store with specimen drawers
# =====================================================================
def build_vault_cabinet():
    reset_scene()

    slate = make_material("VaultSlate", (0.10, 0.12, 0.16), metallic=0.45, roughness=0.42)
    face_metal = make_material("DrawerFace", (0.16, 0.19, 0.24), metallic=0.72, roughness=0.32)
    brass = make_material("VaultBrass", (0.80, 0.61, 0.32), metallic=0.92, roughness=0.22)
    glass_strip = make_material("FrostedGlass", (0.45, 0.66, 0.85), metallic=0.1, roughness=0.15, emission=(0.18, 0.44, 0.72), emission_strength=0.35)
    pip_blue = make_material("StatusPip", (0.22, 0.74, 0.98), metallic=0.0, roughness=0.2, emission=(0.22, 0.74, 0.98), emission_strength=1.8)
    amber_glow = make_material("ActiveAmber", (0.94, 0.46, 0.16), metallic=0.1, roughness=0.22, emission=(0.94, 0.46, 0.16), emission_strength=1.6)

    root = create_empty("VaultCabinetRoot")

    # Outer architectural cabinet shell (built from thick beveled walls so drawers sit in real recesses)
    W, D, H = 3.4, 1.9, 3.8
    t = 0.18
    # Back, Top, Bottom, Left, Right walls
    create_box("VaultBack", (W, t, H), location=(0, -D * 0.5 + t * 0.5, 0), mat=slate, bevel=0.02, parent=root)
    create_box("VaultTop", (W, D, t), location=(0, 0, H * 0.5 - t * 0.5), mat=slate, bevel=0.03, parent=root)
    create_box("VaultBottom", (W, D, t), location=(0, 0, -H * 0.5 + t * 0.5), mat=slate, bevel=0.03, parent=root)
    create_box("VaultLeft", (t, D, H - 2 * t), location=(-W * 0.5 + t * 0.5, 0, 0), mat=slate, bevel=0.025, parent=root)
    create_box("VaultRight", (t, D, H - 2 * t), location=(W * 0.5 - t * 0.5, 0, 0), mat=slate, bevel=0.025, parent=root)

    # Plinth base with brass trim
    create_box("VaultPlinth", (W + 0.16, D + 0.12, 0.24), location=(0, 0, -H * 0.5 - 0.12), mat=slate, bevel=0.02, parent=root)
    create_box("VaultCrownTrim", (W + 0.08, 0.08, 0.08), location=(0, D * 0.5, H * 0.5 - 0.06), mat=brass, bevel=0.01, parent=root)
    create_box("VaultBaseTrim", (W + 0.08, 0.08, 0.08), location=(0, D * 0.5, -H * 0.5 + 0.06), mat=brass, bevel=0.01, parent=root)

    # Vertical & horizontal interior shelves/dividers
    cols, rows = 3, 4
    inner_w = W - 2 * t
    inner_h = H - 2 * t
    cell_w = inner_w / cols
    cell_h = inner_h / rows

    for c in range(1, cols):
        x = -inner_w * 0.5 + c * cell_w
        create_box(f"DivV_{c}", (0.05, D - 0.16, inner_h), location=(x, -0.04, 0), mat=slate, bevel=0.008, parent=root)
    for r in range(1, rows):
        z = -inner_h * 0.5 + r * cell_h
        create_box(f"DivH_{r}", (inner_w, D - 0.16, 0.05), location=(0, -0.04, z), mat=slate, bevel=0.008, parent=root)

    # 12 individual named specimen drawers
    idx = 0
    for r in range(rows):
        for c in range(cols):
            cx = -inner_w * 0.5 + (c + 0.5) * cell_w
            cz = inner_h * 0.5 - (r + 0.5) * cell_h
            drawer = create_empty(f"Drawer_{idx}", location=(cx, 0.0, cz), parent=root)

            dw = cell_w - 0.09
            dh = cell_h - 0.09
            dd = D - 0.24

            # Drawer tray box
            create_box(f"DrawerTray_{idx}", (dw - 0.04, dd, dh * 0.72), location=(0, -0.06, -dh * 0.08), mat=slate, bevel=0.012, parent=drawer)
            # Machined front faceplate
            create_box(f"DrawerFace_{idx}", (dw, 0.10, dh), location=(0, dd * 0.5 + 0.02, 0), mat=face_metal, bevel=0.018, parent=drawer)
            # Frosted specimen window strip
            strip_mat = amber_glow if idx == 4 else glass_strip
            create_box(f"DrawerWindow_{idx}", (dw * 0.66, 0.04, dh * 0.18), location=(-dw * 0.06, dd * 0.5 + 0.065, dh * 0.18), mat=strip_mat, bevel=0.005, parent=drawer)
            # Brass pull handle bar
            create_box(f"DrawerHandle_{idx}", (dw * 0.44, 0.07, 0.045), location=(0, dd * 0.5 + 0.10, -dh * 0.18), mat=brass, bevel=0.008, parent=drawer)
            for s in (-1, 1):
                create_box(f"DrawerStandoff_{idx}_{s}", (0.04, 0.06, 0.045), location=(s * dw * 0.18, dd * 0.5 + 0.07, -dh * 0.18), mat=brass, bevel=0.004, parent=drawer)
            # Corner address pip
            create_cylinder(
                f"DrawerPip_{idx}",
                radius=0.032,
                depth=0.04,
                vertices=16,
                location=(dw * 0.35, dd * 0.5 + 0.065, dh * 0.22),
                rotation=(math.pi * 0.5, 0, 0),
                mat=amber_glow if idx == 4 else pip_blue,
                bevel=0.004,
                parent=drawer,
            )
            idx += 1

    export_glb(os.path.join(OUT_DIR, "vault_cabinet.glb"))


# =====================================================================
# 3. MAGNETIC TAG — Precision keyed content-anchor prism (@07407f1c)
# =====================================================================
def build_magnetic_tag():
    reset_scene()

    titanium = make_material("TagTitanium", (0.22, 0.26, 0.32), metallic=0.86, roughness=0.25)
    brass = make_material("TagBrass", (0.82, 0.63, 0.33), metallic=0.92, roughness=0.22)
    steel = make_material("TagSteel", (0.72, 0.75, 0.80), metallic=0.90, roughness=0.18)
    status_mat = make_material("AnchorStatusGlow", (0.18, 0.68, 0.98), metallic=0.1, roughness=0.2, emission=(0.18, 0.68, 0.98), emission_strength=1.9)

    root = create_empty("MagneticTagRoot")

    # Main chamfered hexagonal-feeling machined body
    create_box("TagBody", (1.28, 0.42, 0.68), location=(0, 0, 0), mat=titanium, bevel=0.045, segments=3, parent=root)

    # Brass rail carriage shoe on the right side (+X)
    create_box("RailShoe", (0.36, 0.56, 0.84), location=(0.68, 0, 0), mat=brass, bevel=0.03, parent=root)
    create_cylinder("RailBearingTop", radius=0.09, depth=0.62, vertices=24, location=(0.70, 0, 0.28), rotation=(math.pi * 0.5, 0, 0), mat=steel, bevel=0.01, parent=root)
    create_cylinder("RailBearingBot", radius=0.09, depth=0.62, vertices=24, location=(0.70, 0, -0.28), rotation=(math.pi * 0.5, 0, 0), mat=steel, bevel=0.01, parent=root)

    # Wraparound luminous status collar (material swapped/animated in Three.js)
    create_box("StatusRing", (0.14, 0.48, 0.74), location=(0.34, 0, 0), mat=status_mat, bevel=0.018, parent=root)

    # Precision machined key-teeth along the left mating face (-X) encoding hash fingerprint
    tooth_depths = [0.22, 0.14, 0.26, 0.18, 0.28, 0.15]
    for i, depth in enumerate(tooth_depths):
        z = -0.25 + i * 0.10
        create_box(
            f"KeyTooth_{i}",
            (depth, 0.22, 0.068),
            location=(-0.64 - depth * 0.42, 0, z),
            mat=steel if i % 2 == 0 else brass,
            bevel=0.01,
            parent=root,
        )

    # Recessed front & back hash inspection plates
    for y_dir in (-1, 1):
        create_box(
            f"HashPlate_{y_dir}",
            (0.66, 0.04, 0.34),
            location=(-0.14, y_dir * 0.21, 0),
            mat=brass,
            bevel=0.008,
            parent=root,
        )
        # 4 micro-pin hash dots
        for p in range(4):
            create_cylinder(
                f"HashPin_{y_dir}_{p}",
                radius=0.032,
                depth=0.05,
                vertices=16,
                location=(-0.36 + p * 0.145, y_dir * 0.23, 0),
                rotation=(math.pi * 0.5, 0, 0),
                mat=status_mat,
                bevel=0.004,
                parent=root,
            )

    export_glb(os.path.join(OUT_DIR, "magnetic_tag.glb"))


# =====================================================================
# 4. LEDGER HUB — Append-only radial Task Ledger + Steward Escapement
# =====================================================================
def build_ledger_hub():
    reset_scene()

    obsidian = make_material("HubObsidian", (0.10, 0.12, 0.16), metallic=0.70, roughness=0.30)
    steel = make_material("HubSteel", (0.64, 0.68, 0.74), metallic=0.88, roughness=0.22)
    brass = make_material("HubBrass", (0.83, 0.63, 0.32), metallic=0.93, roughness=0.21)
    amber_emit = make_material("HubAmberEmit", (0.94, 0.45, 0.16), metallic=0.1, roughness=0.2, emission=(0.94, 0.45, 0.16), emission_strength=1.7)
    cyan_emit = make_material("HubCyanEmit", (0.22, 0.72, 0.98), metallic=0.1, roughness=0.2, emission=(0.22, 0.72, 0.98), emission_strength=1.5)

    root = create_empty("LedgerHubRoot")

    # Central core column: 6 stacked append-only JSONL ledger discs
    core = create_empty("LedgerCore", parent=root)
    create_cylinder("CoreSpindle", radius=0.42, depth=2.1, vertices=36, location=(0, 0, 0), mat=steel, bevel=0.02, parent=core)

    for layer in range(6):
        z = -0.68 + layer * 0.27
        r = 1.08 - (0.04 if layer % 2 == 1 else 0.0)
        create_ring(f"LedgerRowDisc_{layer}", r_inner=0.45, r_outer=r, height=0.19, segments=48, location=(0, 0, z), mat=obsidian, bevel=0.015, parent=core)
        # Thin glowing seam between append-only rows
        if layer < 5:
            create_ring(
                f"LedgerSeam_{layer}",
                r_inner=0.96,
                r_outer=1.06,
                height=0.032,
                segments=48,
                location=(0, 0, z + 0.135),
                mat=amber_emit if layer in (1, 3) else cyan_emit,
                bevel=0.004,
                parent=core,
            )

    # Crown and base machined brass plates
    create_ring("TopCrown", r_inner=0.28, r_outer=1.18, height=0.14, segments=48, location=(0, 0, 0.94), mat=brass, bevel=0.018, parent=core)
    create_ring("BotBase", r_inner=0.28, r_outer=1.24, height=0.18, segments=48, location=(0, 0, -0.96), mat=brass, bevel=0.018, parent=core)

    # 7 radial harness dock ports around the hub circumference
    for i in range(7):
        ang = (2.0 * math.pi * i) / 7.0
        ca, sa = math.cos(ang), math.sin(ang)
        dock = create_empty(f"Dock_{i}", location=(ca * 1.18, sa * 1.18, 0.0), parent=core)
        dock.rotation_euler = (0, 0, ang)

        create_box(f"DockHousing_{i}", (0.34, 0.34, 0.54), location=(0.08, 0, 0), mat=obsidian, bevel=0.02, parent=dock)
        create_cylinder(
            f"DockCollar_{i}",
            radius=0.135,
            depth=0.14,
            vertices=24,
            location=(0.24, 0, 0),
            rotation=(0, math.pi * 0.5, 0),
            mat=brass,
            bevel=0.012,
            parent=dock,
        )
        create_cylinder(
            f"DockLens_{i}",
            radius=0.075,
            depth=0.06,
            vertices=20,
            location=(0.30, 0, 0),
            rotation=(0, math.pi * 0.5, 0),
            mat=cyan_emit,
            bevel=0.006,
            parent=dock,
        )

    # Outer Deterministic Steward Escapement Ring (independent animated assembly)
    steward = create_empty("StewardRing", location=(0, 0, 0), parent=root)
    create_ring("EscapementMain", r_inner=1.52, r_outer=1.74, height=0.20, segments=56, location=(0, 0, 0), mat=brass, bevel=0.015, parent=steward)
    create_ring("EscapementTrack", r_inner=1.74, r_outer=1.82, height=0.09, segments=56, location=(0, 0, 0), mat=obsidian, bevel=0.008, parent=steward)

    # 28 crisp machined escapement teeth
    num_teeth = 28
    for t_idx in range(num_teeth):
        a = (2.0 * math.pi * t_idx) / num_teeth
        ca, sa = math.cos(a), math.sin(a)
        create_box(
            f"EscapementTooth_{t_idx}",
            (0.16, 0.075, 0.16),
            location=(ca * 1.86, sa * 1.86, 0),
            rotation=(0, 0, a),
            mat=brass,
            bevel=0.01,
            parent=steward,
        )

    # 4 cardinal Steward decision gate paddles (retry / escalate / replan / stop)
    for g_idx in range(4):
        a = (math.pi * 0.5) * g_idx + math.pi * 0.25
        ca, sa = math.cos(a), math.sin(a)
        create_box(
            f"StewardGate_{g_idx}",
            (0.28, 0.36, 0.34),
            location=(ca * 1.63, sa * 1.63, 0.16),
            rotation=(0, 0, a),
            mat=obsidian,
            bevel=0.02,
            parent=steward,
        )
        create_box(
            f"StewardGateCap_{g_idx}",
            (0.12, 0.26, 0.06),
            location=(ca * 1.63, sa * 1.63, 0.34),
            rotation=(0, 0, a),
            mat=amber_emit,
            bevel=0.006,
            parent=steward,
        )

    export_glb(os.path.join(OUT_DIR, "ledger_hub.glb"))


if __name__ == "__main__":
    build_restraint_clasp()
    build_vault_cabinet()
    build_magnetic_tag()
    build_ledger_hub()
    print("All 4 Blender models built successfully.")
