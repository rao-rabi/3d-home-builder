import type { HouseConfig } from "@/types/house.types";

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
    { name: "Ground floor", height: 3.2 },
    { name: "First floor", height: 3.2 },
  ],

  structure: {
    plinthHeight: 0.45,
    foundationDepth: 0.6,
    slabThickness: 0.15,
    floorFinishThickness: 0.05,
    columnSize: 0.23,
    maxColumnSpacing: 4.5,
    exteriorWallThickness: 0.23,
  },
};
