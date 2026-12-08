/** Procedural pattern used to draw a floor finish. */
export type FloorPattern = "marble" | "terrazzo" | "wood" | "tile" | "polished";

export interface FloorFinishSpec {
  label: string;
  /** Main colour. */
  color: string;
  /** Second colour: marble veins, terrazzo chips, wood grain, tile grout. */
  accent: string;
  roughness: number;
  pattern: FloorPattern;
  /** Real-world size (m) covered by one repeat of the pattern. */
  patternSize: number;
}

export const FLOOR_FINISHES = {
  "marble-white": {
    label: "White marble",
    color: "#ece9e3",
    accent: "#8f8a82",
    roughness: 0.2,
    pattern: "marble",
    patternSize: 1.2,
  },
  "marble-beige": {
    label: "Beige marble",
    color: "#e0cfb2",
    accent: "#9c7f58",
    roughness: 0.22,
    pattern: "marble",
    patternSize: 1.2,
  },
  "terrazzo-light": {
    label: "Terrazzo, light (chips)",
    color: "#dcd6cb",
    accent: "#56524b",
    roughness: 0.28,
    pattern: "terrazzo",
    patternSize: 0.8,
  },
  "terrazzo-dark": {
    label: "Terrazzo, dark (chips)",
    color: "#76716a",
    accent: "#eeeae3",
    roughness: 0.28,
    pattern: "terrazzo",
    patternSize: 0.8,
  },
  "wood-oak": {
    label: "Oak planks",
    color: "#b98b5c",
    accent: "#7a5332",
    roughness: 0.55,
    pattern: "wood",
    patternSize: 1.8,
  },
  "wood-walnut": {
    label: "Walnut planks",
    color: "#6f4b33",
    accent: "#3c2718",
    roughness: 0.5,
    pattern: "wood",
    patternSize: 1.8,
  },
  "tile-white": {
    label: "White ceramic tiles",
    color: "#efeeea",
    accent: "#c4c0b8",
    roughness: 0.2,
    pattern: "tile",
    patternSize: 0.6,
  },
  "tile-slate": {
    label: "Slate tiles",
    color: "#6c7176",
    accent: "#45494d",
    roughness: 0.6,
    pattern: "tile",
    patternSize: 0.6,
  },
  "concrete-polished": {
    label: "Polished concrete",
    color: "#a8a6a1",
    accent: "#8b8984",
    roughness: 0.35,
    pattern: "polished",
    patternSize: 2,
  },
} as const satisfies Record<string, FloorFinishSpec>;

export type FloorFinishId = keyof typeof FLOOR_FINISHES;

export interface PaintSpec {
  label: string;
  color: string;
}

export const PAINTS = {
  white: { label: "Pure white", color: "#f5f4f0" },
  ivory: { label: "Ivory", color: "#efe6d4" },
  sand: { label: "Sand", color: "#e0d0b4" },
  sage: { label: "Sage", color: "#b7c3ab" },
  mint: { label: "Mint", color: "#cde2d4" },
  sky: { label: "Sky", color: "#c7d9e7" },
  lavender: { label: "Lavender", color: "#d6cee3" },
  blush: { label: "Blush", color: "#ebd0c9" },
  terracotta: { label: "Terracotta", color: "#c77a5c" },
  charcoal: { label: "Charcoal", color: "#4a4c4f" },
} as const satisfies Record<string, PaintSpec>;

export type PaintId = keyof typeof PAINTS;

/** Bare structural surfaces, not chosen by the user. */
export const STRUCTURE_SURFACES = {
  concrete: { label: "Concrete", color: "#bdb9b0", roughness: 0.88 },
  plinth: { label: "Plinth concrete", color: "#8e8a82", roughness: 0.95 },
  paving: { label: "Stone paving", color: "#b9b1a3", roughness: 0.9 },
  driveway: { label: "Driveway concrete", color: "#8d8f91", roughness: 0.95 },
  coping: { label: "Wall coping", color: "#6f6a62", roughness: 0.85 },
} as const;

export type StructureSurfaceId = keyof typeof STRUCTURE_SURFACES;

export const FLOOR_FINISH_IDS = Object.keys(FLOOR_FINISHES) as FloorFinishId[];
export const PAINT_IDS = Object.keys(PAINTS) as PaintId[];
