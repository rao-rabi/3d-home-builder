import type { StructureMaterial } from "@/types/house.types";

export interface MaterialSpec {
  color: string;
  roughness: number;
  metalness: number;
}

/**
 * Physical surface settings for each structural material.
 * Flat colours for now; image textures come in the materials milestone.
 */
export const structureMaterials: Record<StructureMaterial, MaterialSpec> = {
  /** Plinth / foundation concrete, darker and rougher than the frame. */
  plinth: { color: "#8e8a82", roughness: 0.95, metalness: 0 },
  /** Cast-in-place concrete for columns and slabs. */
  concrete: { color: "#bdb9b0", roughness: 0.88, metalness: 0 },
  /** Light polished stone tile. */
  floorFinish: { color: "#e4ddd0", roughness: 0.35, metalness: 0 },
};
