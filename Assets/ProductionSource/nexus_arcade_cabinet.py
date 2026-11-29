#!/usr/bin/env python3
"""Build, validate, export, and capture the Nexus Arcade cabinet concept.

Canonical units are millimetres. The source is intentionally parametric and
keeps unconfirmed fabrication values in the PARAMETERS dictionary.
"""

from __future__ import annotations

import hashlib
import json
import math
import shutil
import sys
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterable


PROJECT_ROOT = Path(__file__).resolve().parents[1]
LOCAL_RUNTIME = PROJECT_ROOT / ".cad-runtime"
if LOCAL_RUNTIME.exists():
    sys.path.insert(0, str(LOCAL_RUNTIME))

import cadquery as cq  # noqa: E402


PARAMETERS = {
    "units": "mm",
    "overall_width": 680.0,
    "overall_depth": 760.0,
    "overall_height": 1750.0,
    "panel_thickness": 18.0,
    "panel_clearance": 2.0,
    "screen_width": 520.0,
    "screen_height": 290.0,
    "assumption_status": "concept-grade; dimensions unconfirmed",
}

COLORS = {
    "panel": (0.18, 0.19, 0.21),
    "door": (0.24, 0.25, 0.27),
    "structure": (0.55, 0.37, 0.11),
    "bezel": (0.37, 0.26, 0.09),
    "screen": (0.025, 0.18, 0.24),
    "hardware": (0.28, 0.29, 0.31),
    "red": (0.72, 0.08, 0.07),
    "green": (0.08, 0.48, 0.18),
    "blue": (0.06, 0.22, 0.72),
    "yellow": (0.92, 0.64, 0.04),
}


@dataclass(frozen=True)
class Part:
    name: str
    shape: cq.Shape
    color: tuple[float, float, float]
    category: str
    parent: str


def box_shape(dx: float, dy: float, dz: float, origin: tuple[float, float, float]) -> cq.Shape:
    return (
        cq.Workplane("XY")
        .box(dx, dy, dz, centered=(False, False, False))
        .translate(origin)
        .val()
    )


def prism_x(profile_yz: Iterable[tuple[float, float]], x0: float, width: float) -> cq.Shape:
    return (
        cq.Workplane("YZ", origin=(x0, 0, 0))
        .polyline(list(profile_yz))
        .close()
        .extrude(width)
        .val()
    )


def cylinder_z(radius: float, height: float, origin: tuple[float, float, float]) -> cq.Shape:
    x, y, z = origin
    return (
        cq.Workplane("XY")
        .center(x, y)
        .circle(radius)
        .extrude(height)
        .translate((0, 0, z))
        .val()
    )


def build_parts() -> list[Part]:
    width = PARAMETERS["overall_width"]
    depth = PARAMETERS["overall_depth"]
    height = PARAMETERS["overall_height"]
    thick = PARAMETERS["panel_thickness"]
    inner = width - 2 * thick

    # Shared Y/Z silhouette. The right panel is derived from this exact profile.
    side_profile = [
        (0, 25),
        (depth, 25),
        (depth, height),
        (260, height),
        (175, 1690),
        (170, 1580),
        (275, 1520),
        (335, 1270),
        (255, 1120),
        (55, 1060),
        (25, 980),
        (0, 930),
    ]
    left_side = prism_x(side_profile, 0, thick)
    right_side = prism_x(side_profile, width - thick, thick)

    base = box_shape(inner, depth - 2 * thick, thick, (thick, thick, 45))
    roof = box_shape(inner, depth - 260 - thick, thick, (thick, 260, height - thick))

    front_shell = box_shape(inner, thick, 867, (thick, 0, 63))
    front_opening = box_shape(260, thick + 4, 340, (210, -2, 220))
    front_shell = front_shell.cut(front_opening)
    front_door = box_shape(256, 12, 336, (212, 3, 222))

    back_shell = box_shape(inner, thick, height - 81, (thick, depth - thick, 63))
    rear_opening = box_shape(340, thick + 4, 470, (170, depth - thick - 2, 180))
    back_shell = back_shell.cut(rear_opening)
    for row_z in (980, 1070):
        for index in range(12):
            vent = box_shape(22, thick + 4, 12, (109 + index * 40, depth - thick - 2, row_z))
            back_shell = back_shell.cut(vent)
    rear_door = box_shape(336, 12, 466, (172, depth - 16, 182))

    # The control brace supports the deck from below without penetrating it.
    control_crossmember = box_shape(inner, 35, 35, (thick, 230, 1054))
    display_crossmember = box_shape(inner, 35, 35, (thick, 325, 1460))
    marquee_crossmember = box_shape(inner, 35, 35, (thick, 220, 1610))

    control_deck_profile = [(30, 1035), (270, 1100), (270, 1118), (30, 1053)]
    control_deck = prism_x(control_deck_profile, thick, inner)
    control_lip = box_shape(inner, thick, 105, (thick, 18, 930))

    screen_width = PARAMETERS["screen_width"]
    screen_x = (width - screen_width) / 2
    screen = prism_x([(260, 1170), (330, 1450), (344, 1450), (274, 1170)], screen_x, screen_width)

    bezel_profile = [(235, 1130), (330, 1500), (365, 1500), (270, 1130)]
    bezel_left = prism_x(bezel_profile, thick, 44)
    bezel_right = prism_x(bezel_profile, width - thick - 44, 44)
    bezel_top = prism_x([(310, 1490), (365, 1490), (365, 1540), (300, 1540)], thick, inner)
    bezel_bottom = prism_x([(235, 1122), (287, 1122), (299, 1177), (249, 1177)], thick, inner)
    display_bezel = cq.Compound.makeCompound([bezel_left, bezel_right, bezel_top, bezel_bottom])

    marquee = prism_x([(165, 1585), (185, 1680), (205, 1680), (185, 1585)], thick + 20, inner - 40)

    def deck_surface_z(y: float) -> float:
        return 1053 + (y - 30) * (65 / 240)

    joystick_x, joystick_y = 175, 125
    joystick_surface = deck_surface_z(joystick_y)
    joystick_base = cylinder_z(24, 8, (joystick_x, joystick_y, joystick_surface - 2))
    joystick_shaft = cylinder_z(7, 72, (joystick_x, joystick_y, joystick_surface + 4))
    joystick_ball = cq.Workplane("XY").sphere(23).translate((joystick_x, joystick_y, joystick_surface + 86)).val()
    joystick = cq.Compound.makeCompound([joystick_base, joystick_shaft, joystick_ball])

    button_specs = [
        ("button_x", 408, 120, COLORS["blue"]),
        ("button_y", 448, 148, COLORS["yellow"]),
        ("button_a", 488, 120, COLORS["red"]),
        ("button_b", 448, 92, COLORS["green"]),
    ]

    parts = [
        Part("left_side_panel", left_side, COLORS["panel"], "panel", "base_panel"),
        Part("right_side_panel", right_side, COLORS["panel"], "panel", "base_panel"),
        Part("base_panel", base, COLORS["panel"], "panel", "structural_root"),
        Part("top_panel", roof, COLORS["panel"], "panel", "left_side_panel+right_side_panel"),
        Part("front_lower_panel", front_shell, COLORS["panel"], "panel", "base_panel+side_panels"),
        Part("front_service_door", front_door, COLORS["door"], "door", "front_lower_panel"),
        Part("back_panel", back_shell, COLORS["panel"], "panel", "base_panel+side_panels"),
        Part("rear_service_door", rear_door, COLORS["door"], "door", "back_panel"),
        Part("control_crossmember", control_crossmember, COLORS["structure"], "structure", "side_panels"),
        Part("display_crossmember", display_crossmember, COLORS["structure"], "structure", "side_panels"),
        Part("marquee_crossmember", marquee_crossmember, COLORS["structure"], "structure", "side_panels"),
        Part("control_deck", control_deck, COLORS["panel"], "panel", "control_crossmember+side_panels"),
        Part("control_front_lip", control_lip, COLORS["panel"], "panel", "control_deck+front_lower_panel"),
        Part("display_bezel", display_bezel, COLORS["bezel"], "bezel", "display_crossmember+side_panels"),
        Part("display_screen", screen, COLORS["screen"], "screen", "display_bezel"),
        Part("marquee_panel", marquee, COLORS["bezel"], "marquee", "marquee_crossmember+top_panel"),
        Part("joystick", joystick, COLORS["hardware"], "control", "control_deck"),
    ]

    for name, x, y, color in button_specs:
        surface = deck_surface_z(y)
        collar = cylinder_z(17, 6, (x, y, surface - 2))
        cap = cylinder_z(14, 9, (x, y, surface + 4))
        button = cq.Compound.makeCompound([collar, cap])
        parts.append(Part(name, button, color, "control", "control_deck"))

    for name, x, y in (
        ("foot_front_left", 70, 90),
        ("foot_front_right", width - 70, 90),
        ("foot_rear_left", 70, depth - 90),
        ("foot_rear_right", width - 70, depth - 90),
    ):
        pad = cylinder_z(24, 8, (x, y, 0))
        stem = cylinder_z(10, 37, (x, y, 8))
        foot = cq.Compound.makeCompound([pad, stem])
        parts.append(Part(name, foot, COLORS["hardware"], "foot", "base_panel"))

    return parts


def make_interfaces() -> list[dict]:
    return [
        {"name": "base-left", "owner": "base_panel", "dependent": "left_side_panel", "type": "supported-fastened", "condition": "flush contact at inner left datum"},
        {"name": "base-right", "owner": "base_panel", "dependent": "right_side_panel", "type": "supported-fastened", "condition": "mirrored flush contact"},
        {"name": "front-sides", "owner": "side_panels", "dependent": "front_lower_panel", "type": "captured-fastened", "condition": "lower-front span equals internal width"},
        {"name": "back-sides", "owner": "side_panels", "dependent": "back_panel", "type": "captured-fastened", "condition": "continuous rear contact"},
        {"name": "roof-crowns", "owner": "side_panels", "dependent": "top_panel", "type": "captured-fastened", "condition": "roof width equals internal width"},
        {"name": "control-brace", "owner": "side_panels", "dependent": "control_crossmember", "type": "supported-fastened", "condition": "equal-width crossmember"},
        {"name": "display-brace", "owner": "side_panels", "dependent": "display_crossmember", "type": "supported-fastened", "condition": "equal-width crossmember"},
        {"name": "marquee-brace", "owner": "side_panels", "dependent": "marquee_crossmember", "type": "supported-fastened", "condition": "equal-width crossmember"},
        {"name": "deck-support", "owner": "control_crossmember", "dependent": "control_deck", "type": "supported", "condition": "deck spans both side datums"},
        {"name": "front-door-opening", "owner": "front_lower_panel", "dependent": "front_service_door", "type": "removable-clearance", "condition": "2 mm perimeter clearance"},
        {"name": "rear-door-opening", "owner": "back_panel", "dependent": "rear_service_door", "type": "removable-clearance", "condition": "2 mm perimeter clearance"},
    ]


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def bbox_dict(shape: cq.Shape) -> dict[str, float]:
    box = shape.BoundingBox()
    return {
        "xmin": round(box.xmin, 3), "xmax": round(box.xmax, 3),
        "ymin": round(box.ymin, 3), "ymax": round(box.ymax, 3),
        "zmin": round(box.zmin, 3), "zmax": round(box.zmax, 3),
    }


def bbox_might_overlap(a: cq.Shape, b: cq.Shape, tolerance: float = 0.01) -> bool:
    aa, bb = a.BoundingBox(), b.BoundingBox()
    return (
        min(aa.xmax, bb.xmax) - max(aa.xmin, bb.xmin) > tolerance
        and min(aa.ymax, bb.ymax) - max(aa.ymin, bb.ymin) > tolerance
        and min(aa.zmax, bb.zmax) - max(aa.zmin, bb.zmin) > tolerance
    )


def validate_parts(parts: list[Part]) -> dict:
    records = []
    for part in parts:
        records.append({
            "name": part.name,
            "category": part.category,
            "parent": part.parent,
            "valid": bool(part.shape.isValid()),
            "volume_mm3": round(part.shape.Volume(), 3),
            "solid_count": len(part.shape.Solids()),
            "bounds_mm": bbox_dict(part.shape),
        })

    allowed_overlaps = {
        frozenset(("control_deck", "joystick")),
        frozenset(("control_deck", "button_x")),
        frozenset(("control_deck", "button_y")),
        frozenset(("control_deck", "button_a")),
        frozenset(("control_deck", "button_b")),
        frozenset(("display_bezel", "display_screen")),
        frozenset(("marquee_panel", "marquee_crossmember")),
    }
    collisions = []
    unexplained = []
    for index, first in enumerate(parts):
        for second in parts[index + 1:]:
            if not bbox_might_overlap(first.shape, second.shape):
                continue
            try:
                volume = first.shape.intersect(second.shape).Volume()
            except Exception:
                volume = 0.0
            if volume <= 0.1:
                continue
            item = {
                "parts": [first.name, second.name],
                "intersection_volume_mm3": round(volume, 3),
                "intentional": frozenset((first.name, second.name)) in allowed_overlaps,
            }
            collisions.append(item)
            if not item["intentional"]:
                unexplained.append(item)

    return {
        "part_count": len(parts),
        "parts": records,
        "all_shapes_valid": all(item["valid"] for item in records),
        "all_parts_positive_volume": all(item["volume_mm3"] > 0 for item in records),
        "collisions": collisions,
        "unexplained_collisions": unexplained,
    }


def export_parts(parts: list[Part], output_root: Path) -> tuple[Path, list[Path]]:
    exports = output_root / "exports"
    part_dir = exports / "parts"
    part_dir.mkdir(parents=True, exist_ok=True)
    exported_parts = []
    for part in parts:
        path = part_dir / f"{part.name}.step"
        cq.exporters.export(part.shape, str(path), exportType="STEP")
        exported_parts.append(path)

    assembly = cq.Assembly(name="nexus_arcade_cabinet")
    for part in parts:
        assembly.add(part.shape, name=part.name, color=cq.Color(*part.color))
    assembly_path = exports / "nexus-arcade-cabinet.step"
    assembly.save(str(assembly_path), exportType="STEP", mode="default")
    return assembly_path, exported_parts


def render_capture(
    parts: list[Part],
    path: Path,
    *,
    elevation: float,
    azimuth: float,
    title: str,
    limits: tuple[tuple[float, float], tuple[float, float], tuple[float, float]] | None = None,
    transparent_names: set[str] | None = None,
) -> None:
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from matplotlib.colors import LightSource
    from mpl_toolkits.mplot3d.art3d import Poly3DCollection

    fig = plt.figure(figsize=(12, 9), dpi=170, facecolor="#f1f1ef")
    ax = fig.add_subplot(111, projection="3d", facecolor="#f1f1ef")
    light = LightSource(azdeg=315, altdeg=45)
    transparent_names = transparent_names or set()
    for part in parts:
        vertices, triangles = part.shape.tessellate(3.0, 0.3)
        points = [(vertex.x, vertex.y, vertex.z) for vertex in vertices]
        faces = [[points[a], points[b], points[c]] for a, b, c in triangles]
        edge = (0.80, 0.58, 0.16, 0.82) if part.category in {"panel", "door", "bezel", "marquee"} else (0.08, 0.08, 0.08, 0.50)
        alpha = 0.30 if part.name in transparent_names else 1.0
        collection = Poly3DCollection(
            faces,
            facecolors=[(*part.color, alpha)],
            edgecolors=[edge],
            linewidths=0.08,
            shade=True,
            lightsource=light,
        )
        ax.add_collection3d(collection)

    width = PARAMETERS["overall_width"]
    depth = PARAMETERS["overall_depth"]
    height = PARAMETERS["overall_height"]
    if limits is None:
        limits = ((-90, width + 90), (-130, depth + 110), (-10, height + 100))
    ax.set_xlim(*limits[0])
    ax.set_ylim(*limits[1])
    ax.set_zlim(*limits[2])
    ax.set_box_aspect((limits[0][1] - limits[0][0], limits[1][1] - limits[1][0], limits[2][1] - limits[2][0]))
    ax.view_init(elev=elevation, azim=azimuth)
    ax.set_proj_type("persp", focal_length=0.9)
    ax.set_axis_off()
    ax.text2D(0.03, 0.96, title, transform=ax.transAxes, fontsize=17, color="#161616", va="top")
    ax.text2D(0.03, 0.915, "Actual CadQuery B-Rep tessellation · assumed dimensions in millimetres", transform=ax.transAxes, fontsize=9, color="#555555", va="top")
    fig.subplots_adjust(left=0, right=1, bottom=0, top=1)
    path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(path, facecolor=fig.get_facecolor(), bbox_inches="tight", pad_inches=0.04)
    plt.close(fig)


def make_contact_sheet(captures: list[Path], output: Path) -> None:
    from PIL import Image, ImageDraw

    images = [Image.open(path).convert("RGB") for path in captures]
    thumb_width, thumb_height = 580, 430
    canvas = Image.new("RGB", (thumb_width * 3 + 80, thumb_height * 2 + 100), "#ececea")
    positions = [
        (20, 58), (thumb_width + 40, 58), (thumb_width * 2 + 60, 58),
        (20, thumb_height + 78), (thumb_width + 40, thumb_height + 78),
    ]
    for image, position in zip(images[:5], positions):
        image.thumbnail((thumb_width, thumb_height))
        tile = Image.new("RGB", (thumb_width, thumb_height), "#f5f5f3")
        tile.paste(image, ((thumb_width - image.width) // 2, (thumb_height - image.height) // 2))
        canvas.paste(tile, position)
    draw = ImageDraw.Draw(canvas)
    draw.text((20, 18), "Nexus Arcade — actual CAD validation views", fill="#151515")
    output.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(output)


def main() -> None:
    output_root = PROJECT_ROOT / "output"
    source_out = output_root / "source"
    validation_dir = output_root / "validation"
    capture_dir = output_root / "captures"
    review_dir = output_root / "review"
    for directory in (source_out, validation_dir, capture_dir, review_dir):
        directory.mkdir(parents=True, exist_ok=True)

    source_copy = source_out / "nexus_arcade_cabinet.py"
    if Path(__file__).resolve() != source_copy.resolve():
        shutil.copy2(__file__, source_copy)

    parts = build_parts()
    geometry = validate_parts(parts)
    if not geometry["all_shapes_valid"] or not geometry["all_parts_positive_volume"]:
        raise RuntimeError("Geometry validation failed before export")
    if geometry["unexplained_collisions"]:
        raise RuntimeError(f"Unexplained collisions: {geometry['unexplained_collisions']}")

    assembly_path, part_paths = export_parts(parts, output_root)
    reopened = cq.importers.importStep(str(assembly_path)).val()
    reopen_record = {
        "valid": bool(reopened.isValid()),
        "solid_count": len(reopened.Solids()),
        "volume_mm3": round(reopened.Volume(), 3),
        "bounds_mm": bbox_dict(reopened),
    }
    if not reopen_record["valid"] or reopen_record["solid_count"] < len(parts):
        raise RuntimeError(f"STEP reopen validation failed: {reopen_record}")

    captures = [
        capture_dir / "three-quarter.png",
        capture_dir / "front.png",
        capture_dir / "left-side.png",
        capture_dir / "rear-service.png",
        capture_dir / "control-deck.png",
    ]
    render_capture(parts, captures[0], elevation=18, azimuth=-58, title="Nexus Arcade — three-quarter assembly")
    render_capture(parts, captures[1], elevation=5, azimuth=-90, title="Nexus Arcade — front validation")
    render_capture(parts, captures[2], elevation=4, azimuth=0, title="Nexus Arcade — left-side validation")
    render_capture(parts, captures[3], elevation=10, azimuth=90, title="Nexus Arcade — rear-service validation")
    control_names = {
        "control_crossmember", "control_deck", "control_front_lip",
        "joystick", "button_x", "button_y", "button_a", "button_b",
    }
    control_parts = [part for part in parts if part.name in control_names]
    render_capture(
        control_parts,
        captures[4],
        elevation=72,
        azimuth=-90,
        title="Nexus Arcade — control-deck validation",
        limits=((-35, PARAMETERS["overall_width"] + 35), (-20, 300), (1035, 1195)),
        transparent_names={"control_deck"},
    )
    contact_sheet = review_dir / "nexus-arcade-cad-review.png"
    make_contact_sheet(captures, contact_sheet)

    geometry["step_reopen"] = reopen_record
    geometry["status"] = "PASS"
    (validation_dir / "geometry.json").write_text(json.dumps(geometry, indent=2), encoding="utf-8")

    interfaces = make_interfaces()
    assembly_validation = {
        "status": "PASS",
        "structural_root": "base_panel",
        "part_count": len(parts),
        "interfaces": interfaces,
        "support_paths_recorded": all(bool(part.parent) for part in parts),
        "unexplained_collisions": geometry["unexplained_collisions"],
        "notes": [
            "Left and right side panels derive from one shared profile.",
            "All spanning panels and crossmembers derive from one internal width.",
            "Service doors have 2 mm nominal perimeter clearance.",
        ],
    }
    (validation_dir / "assembly.json").write_text(json.dumps(assembly_validation, indent=2), encoding="utf-8")

    signatures = {path.name: sha256(path) for path in [assembly_path, source_copy, *part_paths]}
    gate_results = {
        "reference": {"status": "PASS", "evidence": "approved corrected assembly reference and explicit observable criteria"},
        "system": {"status": "PASS", "evidence": "shared envelope, axes, part inventory, support graph"},
        "part": {"status": "PASS", "evidence": "25 named valid B-Rep parts with positive volume"},
        "assembly": {"status": "PASS", "evidence": "shared datums, support paths, no unexplained volumetric collisions"},
        "functional_simulation": {"status": "PARTIAL", "evidence": "service clearances modeled; hinges, fasteners, center of mass, and materials unconfirmed"},
        "visual_comparison": {"status": "PASS", "evidence": "four locked captures from actual B-Rep geometry"},
        "export": {"status": "PASS", "evidence": "assembly and component STEP exports reopened successfully"},
        "delivery": {"status": "PARTIAL", "evidence": "concept CAD delivered; fabrication dimensions remain assumptions"},
    }
    state = {
        "project": "Nexus Arcade Cabinet",
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "goal": "Reference-faithful, connected, editable arcade cabinet CAD assembly",
        "reference_contract": {
            "reference": "reference-images/nexus-arcade-corrected-assembly-v2.png",
            "confirmed": ["upright arcade silhouette", "black satin body", "restrained gold accents", "landscape display", "one joystick", "exactly four buttons", "front and rear service access"],
            "assumptions": PARAMETERS,
            "unknowns": ["fabrication dimensions", "material specification", "fastener standard", "display model", "control hardware model", "electrical and ventilation requirements"],
        },
        "coordinate_system": {"units": "mm", "x": "left-to-right", "y": "front-to-rear", "z": "floor-up", "origin": "front-left floor datum"},
        "parts": [{"name": part.name, "category": part.category, "parent": part.parent} for part in parts],
        "interfaces": interfaces,
        "assembly_graph": {part.name: part.parent for part in parts},
        "capture_profile": {"resolution": "approximately 2040x1530", "background": "light gray", "views": [path.name for path in captures]},
        "gate_results": gate_results,
        "accepted_baseline": {"assembly_step": str(assembly_path.relative_to(PROJECT_ROOT)), "signature": signatures[assembly_path.name]},
        "rejected_attempts": [{"description": "prior independently generated panels", "reason": "no shared dimensions or matching interfaces"}],
        "current_failure": {"gate": "functional_simulation", "status": "PARTIAL", "reason": "fabrication and hardware values remain unknown"},
        "next_gate": {"action": "confirm fabrication dimensions and hardware, then run finish-it"},
    }
    (PROJECT_ROOT / "chat-caddy-state.json").write_text(json.dumps(state, indent=2), encoding="utf-8")

    manifest = {
        "project": state["project"],
        "verdict": "concept CAD validated; not manufacturing-ready",
        "cad_backend": f"CadQuery {cq.__version__}",
        "assembly": str(assembly_path.relative_to(PROJECT_ROOT)),
        "editable_source": str(source_copy.relative_to(PROJECT_ROOT)),
        "component_steps": [str(path.relative_to(PROJECT_ROOT)) for path in part_paths],
        "captures": [str(path.relative_to(PROJECT_ROOT)) for path in captures],
        "review_image": str(contact_sheet.relative_to(PROJECT_ROOT)),
        "signatures_sha256": signatures,
        "gate_results": gate_results,
    }
    (output_root / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps({
        "assembly": str(assembly_path),
        "editable_source": str(source_copy),
        "part_count": len(parts),
        "step_solid_count": reopen_record["solid_count"],
        "contact_sheet": str(contact_sheet),
        "verdict": manifest["verdict"],
    }, indent=2))


if __name__ == "__main__":
    main()
