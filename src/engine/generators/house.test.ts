import { describe, expect, it } from "vitest";
import type { BoxElement, OpeningModel } from "@/types/house.types";
import { houseConfig } from "@/config/house.config";
import { generateHouse } from "./house";

const EPS = 1e-6;

/** True if the element's box and the opening's hole share any volume. */
function intrudes(el: BoxElement, o: OpeningModel): boolean {
  const holeSize = o.axis === "x" ? [o.width, o.height, o.thickness] : [o.thickness, o.height, o.width];
  return [0, 1, 2].every(
    (k) => Math.abs(el.center[k] - o.center[k]) < (el.size[k] + holeSize[k]) / 2 - EPS,
  );
}

describe("generateHouse with the default config", () => {
  const house = generateHouse(houseConfig);
  const walls = house.elements.filter((e) => e.kind === "wall");
  const columns = house.elements.filter((e) => e.kind === "column");

  it("has the expected openings", () => {
    const count = (type: string) => house.openings.filter((o) => o.type === type).length;
    expect(count("door")).toBe(5);
    expect(count("window")).toBe(13);
    expect(count("passage")).toBe(2);
  });

  it("leaves every opening clear of walls and columns", () => {
    for (const o of house.openings) {
      const blocking = [...walls, ...columns].filter((e) => intrudes(e, o));
      expect(blocking.map((e) => e.id), o.id).toEqual([]);
    }
  });

  it("closes the wall above every opening up to the slab", () => {
    for (const o of house.openings) {
      const top = o.center[1] + o.height / 2;
      const above = walls.find(
        (w) =>
          w.storey === o.storey &&
          Math.abs(w.center[0] - o.center[0]) < EPS &&
          Math.abs(w.center[2] - o.center[2]) < EPS &&
          Math.abs(w.center[1] - w.size[1] / 2 - top) < EPS,
      );
      expect(above, o.id).toBeDefined();
    }
  });

  it("puts a column at every interior wall end", () => {
    const { minX, minZ } = house.footprint;
    const half = houseConfig.structure.columnSize / 2;
    const { width: W, depth: D } = houseConfig.footprint;
    const clamp = (v: number, max: number) => Math.min(Math.max(v, half), max - half);

    for (const storey of houseConfig.storeys) {
      for (const wall of storey.interiorWalls) {
        for (const [x, z] of [wall.from, wall.to]) {
          const target = [minX + clamp(x, W), minZ + clamp(z, D)];
          const found = columns.some(
            (c) => Math.abs(c.center[0] - target[0]) < EPS && Math.abs(c.center[2] - target[1]) < EPS,
          );
          expect(found, `${wall.id} end (${x}, ${z})`).toBe(true);
        }
      }
    }
  });

  it("stacks the same columns on every storey", () => {
    const perStorey = houseConfig.storeys.map((_, i) =>
      columns.filter((c) => c.storey === i).map((c) => `${c.center[0].toFixed(3)},${c.center[2].toFixed(3)}`),
    );
    expect(perStorey[1]).toEqual(perStorey[0]);
  });
});
