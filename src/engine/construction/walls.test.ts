import { describe, expect, it } from "vitest";
import type { HouseConfig } from "@/types/house.types";
import { houseConfig } from "@/config/house.config";
import { buildWall, storeyWalls, type WallSpec } from "./walls";
import type { StoreyDatum } from "./levels";

const datum: StoreyDatum = {
  index: 0,
  name: "Test floor",
  base: 0.45,
  floorLevel: 0.5,
  ceiling: 3.5,
  top: 3.65,
};

const wall = (openings: WallSpec["openings"]): WallSpec => ({
  id: "w",
  exterior: true,
  axis: "x",
  line: 0,
  start: 0,
  end: 6,
  clearStart: 0,
  clearEnd: 6,
  thickness: 0.25,
  openings,
});

describe("buildWall", () => {
  it("is one solid box without openings", () => {
    const { elements, openings } = buildWall(wall([]), datum, [0, 0]);
    expect(openings).toHaveLength(0);
    expect(elements).toHaveLength(1);
    expect(elements[0].size).toEqual([6, 3.05, 0.25]);
  });

  it("splits around a window into pier, sill wall, wall above and pier", () => {
    const window = { type: "window" as const, at: 3, width: 2, height: 1.2, sill: 0.9 };
    const { elements, openings } = buildWall(wall([window]), datum, [0, 0]);

    const sizes = elements.map((e) => e.size.map((n) => +n.toFixed(3)));
    expect(sizes).toEqual([
      [2, 3.05, 0.25], // pier 0 → 2
      [2, 0.95, 0.25], // below the sill: 0.45 → 1.4
      [2, 0.9, 0.25], // above the window: 2.6 → 3.5
      [2, 3.05, 0.25], // pier 4 → 6
    ]);
    const [x, y, z] = openings[0].center;
    expect([x, y, z].map((n) => +n.toFixed(6))).toEqual([3, 2, 0]);
  });

  it("places walls along Z, offset by the footprint origin", () => {
    const along = { ...wall([]), axis: "z" as const, line: 1 };
    const { elements } = buildWall(along, datum, [10, 20]);
    expect(elements[0].center[0]).toBe(11);
    expect(elements[0].center[2]).toBe(23);
    expect(elements[0].size[2]).toBe(6);
  });
});

describe("storeyWalls validation", () => {
  const withGroundFloor = (patch: Partial<HouseConfig["storeys"][0]>): HouseConfig => ({
    ...houseConfig,
    storeys: [{ ...houseConfig.storeys[0], ...patch }],
  });

  it("rejects a diagonal interior wall", () => {
    const config = withGroundFloor({ interiorWalls: [{ id: "d", from: [1, 1], to: [3, 3] }] });
    expect(() => storeyWalls(config, datum)).toThrow(/straight along X or Z/);
  });

  it("rejects an opening taller than the room", () => {
    const config = withGroundFloor({
      exteriorOpenings: [{ side: "front", type: "door", at: 5, width: 1, height: 3.5, sill: 0 }],
    });
    expect(() => storeyWalls(config, datum)).toThrow(/taller than/);
  });

  it("rejects overlapping openings", () => {
    const config = withGroundFloor({
      exteriorOpenings: [
        { side: "front", type: "window", at: 5, width: 2, height: 1, sill: 1 },
        { side: "front", type: "window", at: 6, width: 2, height: 1, sill: 1 },
      ],
    });
    expect(() => storeyWalls(config, datum)).toThrow(/too close/);
  });

  it("rejects an opening inside the corner", () => {
    const config = withGroundFloor({
      exteriorOpenings: [{ side: "front", type: "window", at: 0.5, width: 0.8, height: 1, sill: 1 }],
    });
    expect(() => storeyWalls(config, datum)).toThrow(/too close/);
  });
});
