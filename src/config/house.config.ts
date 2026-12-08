import type { ExteriorSide, HouseConfig, OpeningConfig } from "@/types/house.types";

// ---- Opening presets --------------------------------------------------------
// `at` is the opening's centre along its wall, in footprint coordinates
// (origin at the rear-left corner; x left → right, z rear → front; the front wall is at z = 14).

const door = (at: number, width = 0.9): OpeningConfig => ({
  type: "door",
  at,
  width,
  height: 2.1,
  sill: 0,
});

/** An open doorway between rooms, with no door. */
const passage = (at: number, width = 1.5): OpeningConfig => ({
  type: "passage",
  at,
  width,
  height: 2.4,
  sill: 0,
});

const win = (at: number, width = 1.5, height = 1.2, sill = 0.9): OpeningConfig => ({
  type: "window",
  at,
  width,
  height,
  sill,
});

const on = (side: ExteriorSide, opening: OpeningConfig) => ({ side, ...opening });

// ---- House -------------------------------------------------------------------

export const houseConfig: HouseConfig = {
  plot: {
    width: 20,
    depth: 30,
    setbacks: {
      front: 5,
      rear: 4,
      left: 2,
      right: 2,
    },
  },

  footprint: {
    width: 12,
    depth: 14,
    offsetX: 0,
    offsetZ: 0,
  },

  storeys: [
    {
      // Living room front-left, kitchen/dining behind it,
      // entrance hall front-right (stairs later), guest bedroom rear-right.
      name: "Ground floor",
      height: 3.2,
      exteriorOpenings: [
        on("front", { ...door(9.5, 1.2), height: 2.4 }), // main entrance
        on("front", win(3.5, 2.4, 1.5, 0.6)), // living room
        on("left", win(10.5, 1.8)), // living room
        on("left", win(3.5, 1.2)), // kitchen
        on("rear", win(3.5)), // kitchen
        on("rear", win(9.5)), // bedroom
        on("right", win(2.5)), // bedroom
      ],
      interiorWalls: [
        { id: "living-kitchen", from: [0, 7], to: [7, 7], openings: [passage(3.5, 1.6)] },
        { id: "spine", from: [7, 0], to: [7, 14], openings: [passage(11, 1.5)] },
        { id: "hall-bedroom", from: [7, 8], to: [12, 8], openings: [door(9.5)] },
      ],
    },
    {
      // Two bedrooms on the left, landing front-right, bathroom rear-right.
      name: "First floor",
      height: 3.2,
      exteriorOpenings: [
        on("front", win(3.5, 2.0)), // front bedroom
        on("front", win(9.5, 1.8)), // landing
        on("left", win(10.5)), // front bedroom
        on("left", win(3.5)), // rear bedroom
        on("rear", win(3.5)), // rear bedroom
        on("rear", win(9.5, 0.6, 0.6, 1.5)), // bathroom, high and small
        on("right", win(9, 1.2)), // landing
      ],
      interiorWalls: [
        { id: "bedrooms", from: [0, 7], to: [7, 7] },
        { id: "spine", from: [7, 0], to: [7, 14], openings: [door(9), door(5.5)] },
        { id: "bathroom", from: [7, 4], to: [12, 4], openings: [door(9.5, 0.8)] },
      ],
    },
  ],

  structure: {
    plinthHeight: 0.45,
    foundationDepth: 0.6,
    slabThickness: 0.15,
    floorFinishThickness: 0.05,
    columnSize: 0.23,
    maxColumnSpacing: 4.5,
    exteriorWallThickness: 0.23,
    interiorWallThickness: 0.115,
    plasterThickness: 0.012,
  },
};
