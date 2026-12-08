import { describe, expect, it } from "vitest";
import type { RoomDesign } from "@/types/design.types";
import { wallSegments } from "./segments";

const room = (id: string, x: number, z: number, width: number, depth: number): RoomDesign => ({
  id,
  type: "bedroom",
  name: id,
  storey: 0,
  x,
  z,
  width,
  depth,
  floorFinish: "wood-oak",
  wallPaint: "sage",
});

const describeSeg = (s: ReturnType<typeof wallSegments>[number]) => ({
  axis: s.axis,
  line: s.line,
  start: s.start,
  end: s.end,
  neg: s.neg === null || s.neg === "void" ? s.neg : s.neg.id,
  pos: s.pos === null || s.pos === "void" ? s.pos : s.pos.id,
});

describe("wallSegments", () => {
  it("builds only the outline when there are no rooms", () => {
    const segs = wallSegments([], [], 10, 8).map(describeSeg);
    expect(segs).toHaveLength(4);
    expect(segs.every((s) => s.neg === null && s.pos === null)).toBe(true);
  });

  it("puts one wall between two neighbouring rooms, knowing each side", () => {
    const a = room("a", 0, 0, 4, 8);
    const b = room("b", 4, 0, 6, 8);
    const shared = wallSegments([a, b], [], 10, 8).map(describeSeg).filter((s) => s.axis === "z" && s.line === 4);
    expect(shared).toEqual([{ axis: "z", line: 4, start: 0, end: 8, neg: "a", pos: "b" }]);
  });

  it("splits the outline where the room behind it changes", () => {
    const front = wallSegments([room("a", 0, 0, 4, 8), room("b", 4, 0, 6, 8)], [], 10, 8)
      .map(describeSeg)
      .filter((s) => s.axis === "x" && s.line === 8);
    expect(front.map((s) => [s.start, s.end, s.neg])).toEqual([
      [0, 4, "a"],
      [4, 10, "b"],
    ]);
  });

  it("walls off a room from unassigned space", () => {
    const segs = wallSegments([room("a", 0, 0, 4, 4)], [], 10, 8).map(describeSeg);
    expect(segs).toContainEqual({ axis: "x", line: 4, start: 0, end: 4, neg: "a", pos: null });
  });

  it("leaves the arrival edge of a stair opening open", () => {
    const landing = room("landing", 0, 0, 4, 3);
    const voids = [{ rect: { minX: 0, maxX: 4, minZ: 3, maxZ: 8 }, arrival: { axis: "x" as const, line: 3 } }];
    const segs = wallSegments([landing], voids, 10, 8).map(describeSeg);
    expect(segs.some((s) => s.axis === "x" && s.line === 3)).toBe(false);
  });
});
