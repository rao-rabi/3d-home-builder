import {
  CanvasTexture,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
} from "three";
import {
  FLOOR_FINISHES,
  PAINTS,
  STRUCTURE_SURFACES,
  type FloorFinishId,
  type FloorFinishSpec,
  type PaintId,
  type StructureSurfaceId,
} from "@/catalog/finishes";
import type { SurfaceId } from "@/types/model.types";
import { PAINTERS, PATTERN_PX, seededRandom } from "./patterns";

const seedOf = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);

/** A seamless floor texture that repeats every `patternSize` metres (geometry UVs are in metres). */
function floorTexture(id: FloorFinishId, spec: FloorFinishSpec): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = PATTERN_PX;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = spec.color;
  ctx.fillRect(0, 0, PATTERN_PX, PATTERN_PX);
  PAINTERS[spec.pattern](ctx, spec, seededRandom(seedOf(id)));

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(1 / spec.patternSize, 1 / spec.patternSize);
  texture.anisotropy = 8;
  return texture;
}

function createMaterial(id: SurfaceId): MeshStandardMaterial {
  const [kind, name] = id.split(":") as [string, string];
  if (kind === "paint") {
    return new MeshStandardMaterial({ color: PAINTS[name as PaintId].color, roughness: 0.92 });
  }
  if (kind === "floor") {
    const spec = FLOOR_FINISHES[name as FloorFinishId];
    return new MeshStandardMaterial({ map: floorTexture(name as FloorFinishId, spec), roughness: spec.roughness });
  }
  const spec = STRUCTURE_SURFACES[name as StructureSurfaceId];
  return new MeshStandardMaterial({ color: spec.color, roughness: spec.roughness });
}

/** Creates each surface's material once and shares it between all meshes that use it. */
export class SurfaceLibrary {
  private readonly materials = new Map<SurfaceId, MeshStandardMaterial>();

  get(id: SurfaceId): MeshStandardMaterial {
    let material = this.materials.get(id);
    if (!material) {
      material = createMaterial(id);
      this.materials.set(id, material);
    }
    return material;
  }

  dispose() {
    for (const material of this.materials.values()) {
      material.map?.dispose();
      material.dispose();
    }
    this.materials.clear();
  }
}
