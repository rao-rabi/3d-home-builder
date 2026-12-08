import { describe, expect, it } from "vitest";
import { area } from "./bounds";
import { subtractRects, uniqueSorted } from "./rects";

const outer = { minX: 0, maxX: 10, minZ: 0, maxZ: 6 };

describe("subtractRects", () => {
  it("returns the rectangle untouched without holes", () => {
    expect(subtractRects(outer, [])).toEqual([outer]);
  });

  it("leaves a frame around a hole in the middle", () => {
    const pieces = subtractRects(outer, [{ minX: 4, maxX: 6, minZ: 2, maxZ: 4 }]);
    expect(pieces).toHaveLength(4);
    expect(pieces.reduce((sum, p) => sum + area(p), 0)).toBeCloseTo(60 - 4);
  });

  it("ignores the part of a hole outside the rectangle", () => {
    const pieces = subtractRects(outer, [{ minX: 8, maxX: 20, minZ: -5, maxZ: 20 }]);
    expect(pieces).toEqual([{ minX: 0, maxX: 8, minZ: 0, maxZ: 6 }]);
  });
});

describe("uniqueSorted", () => {
  it("sorts and drops near-duplicates", () => {
    expect(uniqueSorted([3, 1, 2, 1.0000000001, 3])).toEqual([1, 2, 3]);
  });
});
