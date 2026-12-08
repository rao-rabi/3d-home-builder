# Blender export checklist: doors and windows

The engine builds walls, floors, slabs and stairs itself. Blender assets are only for the parts
that fill an opening: door leaves and frames, window frames and glass. Because users **walk
through the house at eye level**, every asset is seen up close and from both sides.

## 1. Scene setup

- [ ] Units: Metric, Unit Scale 1.0. 1 Blender unit = 1 metre.
- [ ] Up axis: Z in Blender. The glTF exporter turns it into Y-up, which is what the engine uses.
- [ ] Apply all transforms before export (Ctrl+A → All Transforms). Scale must read 1, 1, 1.
- [ ] One asset per `.glb` file. File name = asset id, e.g. `door-panel-oak-090.glb`.

## 2. Size and origin (the engine places assets by these rules)

- [ ] Model to the **opening size** in the catalog: a 0.9 × 2.1 m door is exactly that,
      frame included. The engine cuts the wall hole to this size.
- [ ] Origin: **bottom centre of the opening**, in the middle of the wall's thickness.
- [ ] Facing: the outside or "front" face looks toward **−Y in Blender** (+Z in the engine).
- [ ] Frame depth matches the wall: 0.23 m for outside walls, 0.115 m for inside walls.
      Make a variant per wall type, or a frame that can stretch in depth without distorting.

## 3. Doors that open while walking

- [ ] The door **leaf is its own object**, separate from the frame.
- [ ] Leaf origin on the **hinge line**, so turning it around Z swings the door.
- [ ] Name the objects `Frame`, `Leaf` and `Handle`. The engine finds them by name.
- [ ] Closed position only. The engine animates the swing (about 0–100°).
- [ ] Hinge side in the name: `door-…-L` / `door-…-R`, or one asset the engine can mirror.
- [ ] Leave a 3–5 mm gap between leaf and frame so the swing never clips.
- [ ] Sliding doors: the panel is its own object, with its origin at the closed position.
      The engine slides it along X.

## 4. Windows

- [ ] Objects: `Frame`, `Glass`, plus `Sash` for openable parts (pivot on its hinge, like doors).
- [ ] Glass is one thin plane or a 6 mm box, with its own material named `Glass`.
      The engine swaps in a transparent, reflective glass material.
- [ ] Add a sill only if the design needs one. The engine already builds the wall below.

## 5. Close-up quality (the user stands 0.5–2 m away)

- [ ] Both faces are finished: inside rooms see the back of doors and frames.
- [ ] Bevel visible edges (2–5 mm, 2 segments). Sharp 90° edges look fake up close.
- [ ] Shade Auto Smooth / Weighted Normals so the bevels catch light.
- [ ] Polygon budget: door about 5k triangles, window about 3k, handle about 1k.
- [ ] No hidden faces inside the frame, no duplicate vertices, normals facing out.

## 6. Materials and textures (PBR, Principled BSDF only)

- [ ] Use Base Color, Metallic, Roughness, Normal and AO. Nothing else exports.
- [ ] Texture size: 2048 px for door leaves, 1024 px for frames and handles.
- [ ] Texel density about 1024 px per metre, so wood grain stays sharp at arm's length.
- [ ] Pack Metallic/Roughness/AO into one ORM texture (R = AO, G = Roughness, B = Metallic).
- [ ] Colour textures in sRGB, data textures (normal, ORM) Non-Color.
- [ ] Name materials by finish, e.g. `wood-oak`, `metal-brushed`, `paint-white`. The engine can
      recolour `paint-*` materials to match the room's wall paint.
- [ ] One UV map. A second map only if you bake AO.

## 7. Export settings (File → Export → glTF 2.0)

- [ ] Format: glTF Binary (`.glb`).
- [ ] Include: Selected Objects only. Custom Properties on.
- [ ] Transform: +Y Up **on**.
- [ ] Geometry: Apply Modifiers, UVs, Normals, Tangents **on**. Vertex colours off.
- [ ] Compression: Draco **on** (level 6) for meshes. Textures: WebP or JPEG, quality 85.
- [ ] Animation: off. The engine animates doors in code.
- [ ] File size target: under 1.5 MB per door, under 1 MB per window.

## 8. Before you hand it over

- [ ] Open it in https://gltf-viewer.donmccurdy.com and check scale, facing and the hinge.
- [ ] Rotate the `Leaf` 90° in the viewer: it must swing clear of the frame.
- [ ] Put it in `public/models/openings/` and add it to the catalog with its opening size.
