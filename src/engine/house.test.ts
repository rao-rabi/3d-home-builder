import { describe, expect, it } from "vitest";
import type { BoxElement, OpeningModel } from "@/types/model.types";
import { defaultDesign } from "@/state/defaults";
import { sampleRooms } from "@/state/sample";
import { generateHouse } from "./house";
import { step, WALKER } from "./walk/navigation";

const EPS = 1e-6;
const design = { ...defaultDesign(), rooms: sampleRooms() };
const { model, issues } = generateHouse(design);

/** True if the element's box and the opening's hole share any volume. */
function intrudes(el: BoxElement, o: OpeningModel): boolean {
  const hole = o.axis === "x" ? [o.width, o.height, o.thickness] : [o.thickness, o.height, o.width];
  return [0, 1, 2].every((k) => Math.abs(el.center[k] - o.center[k]) < (el.size[k] + hole[k]) / 2 - EPS);
}

/** Rooms reachable from `start` through doors and passages on one floor. */
function reachable(start: string, openings: OpeningModel[]): Set<string> {
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length) {
    const room = queue.pop()!;
    for (const o of openings) {
      if (o.type === "window" || o.roomIds.length !== 2 || !o.roomIds.includes(room)) continue;
      const other = o.roomIds.find((id) => id !== room)!;
      if (!seen.has(other)) {
        seen.add(other);
        queue.push(other);
      }
    }
  }
  return seen;
}

describe("generateHouse with the sample layout", () => {
  it("builds without errors", () => {
    expect(issues.filter((i) => i.severity === "error")).toEqual([]);
  });

  it("has a main entrance into the entrance hall", () => {
    const entrance = model.openings.filter((o) => o.exterior && o.type === "door");
    expect(entrance).toHaveLength(1);
    expect(entrance[0].roomIds).toEqual(["g-hall"]);
  });

  it("leaves every opening clear of walls and columns", () => {
    const solids = model.elements.filter((e) => e.kind === "wall" || e.kind === "column");
    for (const o of model.openings) {
      expect(solids.filter((e) => intrudes(e, o)).map((e) => e.id), o.id).toEqual([]);
    }
  });

  it("connects every ground-floor room to the entrance hall", () => {
    const ground = design.rooms.filter((r) => r.storey === 0).map((r) => r.id);
    const seen = reachable("g-hall", model.openings.filter((o) => o.storey === 0));
    expect([...seen].sort()).toEqual([...ground].sort());
  });

  it("connects every first-floor room to the landing at the top of the stairs", () => {
    const first = design.rooms.filter((r) => r.storey === 1).map((r) => r.id);
    const seen = reachable("f-landing", model.openings.filter((o) => o.storey === 1));
    expect([...seen].sort()).toEqual([...first].sort());
  });

  it("enters the stairs only at the foot of the flight", () => {
    const stairOpenings = model.openings.filter((o) => o.roomIds.includes("g-stairs") && o.type !== "window");
    expect(stairOpenings.map((o) => o.roomIds.find((id) => id !== "g-stairs"))).toEqual(["g-hall"]);
  });

  it("gives each side of a shared wall its own room's paint", () => {
    const wall = model.elements.find((e) => e.kind === "wall" && e.faces?.nz === "paint:sage" && e.faces?.pz);
    expect(wall?.faces?.pz).toBe("paint:white"); // bedroom (sage) | first-floor washroom (white)
  });

  it("lets a walker go from the street through the gate and front door, and up the stairs", () => {
    const { surfaces, colliders, start } = model.walk;
    let state = { x: start.position[0], z: start.position[2], feet: start.position[1] };
    const walk = (dx: number, dz: number, metres: number) => {
      const n = Math.ceil(metres / 0.05);
      for (let i = 0; i < n; i++) state = step(state, (dx * metres) / n, (dz * metres) / n, surfaces, colliders);
    };

    walk(0, -1, 10); // from the street, through the gate, up the front steps, into the hall
    expect(state.feet).toBeCloseTo(model.levels[0].floorLevel, 5);

    const stairs = design.rooms.find((r) => r.id === "g-stairs")!;
    const stairX = model.footprint.minX + stairs.x + stairs.width / 2;
    walk(Math.sign(stairX - state.x), 0, Math.abs(stairX - state.x)); // across to the stair foot
    walk(0, -1, 11); // up the flight and onto the landing
    expect(state.feet).toBeCloseTo(model.levels[1].floorLevel, 5);
    expect(WALKER.eyeHeight).toBeGreaterThan(1);
  });
});
