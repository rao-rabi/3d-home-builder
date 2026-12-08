import { describe, expect, it } from "vitest";
import { generateHouse } from "@/engine/house";
import { IssueLog } from "@/engine/issues";
import { design, type Box } from "@/engine/testing/design";
import { step } from "@/engine/walk/navigation";
import { linkArrivals, planStairs } from "./stairs";

describe("stair direction", () => {
  it("puts the foot by the hallway below and the top by the hallway above", () => {
    const d = design(
      [
        ["hallway", 7, 0, 5, 3],
        ["stairs", 7, 3, 2.2, 6],
        ["bedroom", 7, 9, 5, 5],
        ["bedroom", 7, 0, 5, 3, 1],
        ["hallway", 7, 9, 5, 5, 1],
      ],
      2,
    );
    const [flight] = planStairs(d.rooms, d, new IssueLog());
    linkArrivals([flight], d.rooms, d, new IssueLog());
    expect(flight.landing).toBe(false);
    expect(flight.entry).toEqual({ axis: "x", line: 3 });
    expect(flight.arrival).toEqual({ axis: "x", line: 9 });
    expect(flight.arrivalRooms.map((r) => r.id)).toEqual(["r4"]);
  });

  it("reports stairs that lead nowhere", () => {
    const d = design([["hallway", 7, 0, 5, 3], ["stairs", 7, 3, 2.2, 6]], 2);
    const log = new IssueLog();
    linkArrivals(planStairs(d.rooms, d, log), d.rooms, d, log);
    expect(log.items.some((i) => i.message.includes("leads nowhere"))).toBe(true);
  });
});

describe("stairs against an outside wall", () => {
  const boxes: Box[] = [
    ["living", 0, 0, 6, 8],
    ["stairs", 6, 0, 1.6, 6],
    ["kitchen", 7.6, 0, 4.4, 5],
    ["bedroom", 0, 8, 12, 6, 1],
    ["bedroom", 0, 0, 5, 6, 1],
  ];
  const d = design(boxes, 2);
  const { model, issues } = generateHouse(d);

  it("end on a landing you step off sideways", () => {
    expect(issues.filter((i) => i.severity === "error")).toEqual([]);
    const [flight] = planStairs(d.rooms, d, new IssueLog());
    expect(flight.landing).toBe(true);
  });

  it("take a walker from the street up to the first floor", () => {
    const { surfaces, colliders, start } = model.walk;
    let s = { x: start.position[0], z: start.position[2], feet: start.position[1] };
    const go = (x: number, z: number) => {
      for (let i = 0; i < 400; i++) {
        const [dx, dz] = [x - s.x, z - s.z];
        const len = Math.hypot(dx, dz);
        if (len < 0.05) return;
        const k = Math.min(0.05, len) / len;
        s = step(s, dx * k, dz * k, surfaces, colliders);
      }
    };
    const [ox, oz] = [model.footprint.minX, model.footprint.minZ];
    go(s.x, oz + 10); // through the gate and front door into the entrance hall
    go(ox + 6.8, oz + 10); // across the hall to the foot of the stairs
    go(ox + 6.8, oz + 0.8); // up the flight onto the landing
    go(ox + 5.5, oz + 0.8); // step off the landing to the side
    expect(s.feet).toBeCloseTo(model.levels[1].floorLevel, 5);
  });
});
