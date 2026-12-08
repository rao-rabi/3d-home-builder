import type { MaterialId } from "@/types/house.types";

export interface MaterialSpec {
  color: string;
  roughness: number;
  metalness: number;
}

/**
 * Physical surface settings for each building material.
 * Flat colours for now; image textures come in the materials milestone.
 */
export const buildingMaterials: Record<MaterialId, MaterialSpec> = {
  /** Plinth / foundation concrete, darker and rougher than the frame. */
  plinth: { color: "#8e8a82", roughness: 0.95, metalness: 0 },
  /** Cast-in-place concrete for columns and slabs. */
  concrete: { color: "#bdb9b0", roughness: 0.88, metalness: 0 },
  /** Light polished stone tile. */
  floorFinish: { color: "#e4ddd0", roughness: 0.35, metalness: 0 },
  /** Painted cement plaster, warm off-white. */
  exteriorWall: { color: "#ece5d8", roughness: 0.9, metalness: 0 },
  /** Painted interior plaster, near white. */
  interiorWall: { color: "#f5f3ef", roughness: 0.92, metalness: 0 },
};
