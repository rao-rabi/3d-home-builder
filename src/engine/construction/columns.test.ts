import { describe, expect, it } from "vitest";
import { layoutColumns, type ColumnLayoutInput } from "./columns";

const base: ColumnLayoutInput = {
  width: 4,
  depth: 4,
  columnSize: 0.2,
  maxSpacing: 4.5,
  anchors: [],
  openings: [],
};

const sorted = (points: [number, number][]) =>
  points.map(([x, z]) => [+x.toFixed(3), +z.toFixed(3)]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);

describe("layoutColumns", () => {
  it("puts one column in each corner of a small footprint", () => {
    expect(sorted(layoutColumns(base))).toEqual([
      [0.1, 0.1],
      [0.1, 3.9],
      [3.9, 0.1],
      [3.9, 3.9],
    ]);
  });

  it("adds evenly spaced columns where a wall is longer than the spacing", () => {
    const columns = layoutColumns({ ...base, width: 10 });
    const front = columns.filter(([, z]) => Math.abs(z - 3.9) < 1e-9).map(([x]) => +x.toFixed(3));
    expect(front.sort((a, b) => a - b)).toEqual([0.1, 3.367, 6.633, 9.9]);
  });

  it("pulls an anchor on the edge inside the footprint", () => {
    const columns = layoutColumns({ ...base, anchors: [[2, 0]] });
    expect(sorted(columns)).toContainEqual([2, 0.1]);
  });

  it("slides a column out of an opening to the nearer side", () => {
    const columns = layoutColumns({
      ...base,
      anchors: [[2, 0]],
      openings: [{ axis: "x", line: 0.1, from: 1.7, to: 2.5, thickness: 0.2 }],
    });
    expect(sorted(columns)).toContainEqual([1.6, 0.1]);
  });

  it("merges columns that would overlap", () => {
    const columns = layoutColumns({ ...base, anchors: [[0.05, 0.05]] });
    expect(columns).toHaveLength(4);
  });
});
