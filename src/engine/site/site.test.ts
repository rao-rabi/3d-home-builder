import { describe, expect, it } from "vitest";
import type { HouseDesign } from "@/types/design.types";
import { defaultDesign } from "@/state/defaults";
import { sampleRooms } from "@/state/sample";
import { generateHouse } from "@/engine/house";
import { cutIntervals, mergeIntervals } from "./intervals";

const sample = (patch: Partial<HouseDesign> = {}): HouseDesign => ({ ...defaultDesign(), rooms: sampleRooms(), ...patch });

describe("site", () => {
  const { model, issues } = generateHouse(sample());
  const door = model.openings.find((o) => o.main)!;
  const gates = model.openings.filter((o) => o.type === "gate");

  it("puts a gate in the boundary wall in line with the front door", () => {
    expect(issues).toEqual([]);
    expect(door.exterior).toBe(true);
    expect(gates.some((g) => Math.abs(g.center[0] - door.center[0]) < g.width / 2)).toBe(true);
  });

  it("builds steps up to the door, a path and a driveway with its own gate", () => {
    const kinds = model.elements.map((e) => e.kind);
    expect(kinds.filter((k) => k === "step").length).toBeGreaterThan(1);
    expect(model.elements.some((e) => e.id === "front-path")).toBe(true);
    const drive = model.elements.find((e) => e.id === "driveway")!;
    expect(drive.center[0]).toBeLessThan(door.center[0]);
    expect(gates.some((g) => Math.abs(g.center[0] - drive.center[0]) < 0.01)).toBe(true);
  });

  it("starts the walkthrough on the street, facing the front door", () => {
    const { position, lookAt } = model.walk.start;
    expect(position[2]).toBeGreaterThan(sample().plot.depth / 2);
    expect(lookAt[0]).toBeCloseTo(door.center[0]);
  });

  it("leaves out the wall and parking when not wanted, and warns about a short front yard", () => {
    const base = sample();
    const bare = generateHouse({ ...base, site: { boundaryWall: false, parking: "none" } }).model;
    expect(bare.elements.some((e) => e.kind === "boundary" || e.id === "driveway")).toBe(false);
    const setbacks = { ...base.plot.setbacks, front: 3 };
    const tight = generateHouse({ ...base, plot: { ...base.plot, setbacks } });
    expect(tight.issues.some((i) => i.message.includes("too short to park a car"))).toBe(true);
  });
});

describe("intervals", () => {
  it("merges and cuts", () => {
    expect(mergeIntervals([[3, 5], [0, 1], [4, 6]])).toEqual([[0, 1], [3, 6]]);
    expect(cutIntervals(0, 10, [[2, 3], [9, 12]])).toEqual([[0, 2], [3, 9]]);
  });
});
