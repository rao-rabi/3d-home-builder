import { describe, expect, it } from "vitest";
import type { RoomType } from "@/catalog/rooms";
import type { OpeningModel } from "@/types/model.types";
import { defaultDesign } from "@/state/defaults";
import { createRoom } from "@/state/room-factory";
import { planStairs } from "@/engine/construction/stairs";
import { IssueLog } from "@/engine/issues";
import { generateHouse } from "@/engine/house";

type Box = [type: RoomType, x: number, z: number, width: number, depth: number, storey?: number];

function design(boxes: Box[], storeys = 1) {
  const base = defaultDesign();
  const rooms = boxes.map(([type, x, z, width, depth, storey = 0], i) => ({
    ...createRoom({ type, storey, x, z, width, depth }, []),
    id: `r${i}`,
    name: `${type} ${i}`,
  }));
  return { ...base, storeys: base.storeys.slice(0, storeys), rooms };
}

function reachable(start: string, openings: OpeningModel[]): Set<string> {
  const seen = new Set([start]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const o of openings) {
      if (o.type === "window" || o.roomIds.length !== 2) continue;
      const [a, b] = o.roomIds;
      if (seen.has(a) !== seen.has(b)) {
        seen.add(seen.has(a) ? b : a);
        grew = true;
      }
    }
  }
  return seen;
}

describe("door planning", () => {
  it("reaches a corridor behind the kitchen and both bedrooms off it", () => {
    const d = design([
      ["hallway", 0, 9, 12, 5],
      ["kitchen", 0, 5, 12, 4],
      ["hallway", 0, 3, 12, 2],
      ["bedroom", 0, 0, 6, 3],
      ["bedroom", 6, 0, 6, 3],
    ]);
    const { model, issues } = generateHouse(d);
    expect(issues).toEqual([]);
    expect([...reachable("r0", model.openings)].sort()).toEqual(["r0", "r1", "r2", "r3", "r4"]);
    const bedToBed = model.openings.filter((o) => o.roomIds.includes("r3") && o.roomIds.includes("r4"));
    expect(bedToBed).toEqual([]);
  });

  it("never walks through one bedroom into another, and says which room is cut off", () => {
    const d = design([
      ["hallway", 0, 9, 12, 5],
      ["bedroom", 0, 4, 12, 5],
      ["bedroom", 0, 0, 12, 4],
    ]);
    const { model, issues } = generateHouse(d);
    expect(model.openings.some((o) => o.roomIds.includes("r1") && o.roomIds.includes("r2"))).toBe(false);
    expect(issues.map((i) => i.roomId)).toEqual(["r2"]);
    expect(issues[0].message).toContain("can't be reached from the front door");
  });

  it("reports a house with no room on the front wall", () => {
    const { issues } = generateHouse(design([["living", 0, 0, 12, 6]]));
    expect(issues.some((i) => i.severity === "error" && i.message.includes("no front door"))).toBe(true);
  });
});

describe("stair direction", () => {
  const boxes: Box[] = [
    ["hallway", 7, 0, 5, 3],
    ["stairs", 7, 3, 2.2, 6],
    ["hallway", 7, 9, 5, 5, 1],
  ];

  it("puts the foot by the hallway below and the top by the landing above", () => {
    const d = design(boxes, 2);
    const [flight] = planStairs(d.rooms, d, new IssueLog());
    expect(flight.entry).toEqual({ axis: "x", line: 3 });
    expect(flight.arrival).toEqual({ axis: "x", line: 9 });
    expect(flight.arrivalRooms.map((r) => r.id)).toEqual(["r2"]);
  });

  it("asks for a landing when nothing upstairs meets the top step", () => {
    const d = design(boxes.slice(0, 2), 2);
    const log = new IssueLog();
    planStairs(d.rooms, d, log);
    expect(log.items[0].message).toContain("Nothing is drawn upstairs at the top of");
  });
});
