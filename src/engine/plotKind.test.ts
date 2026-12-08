import { describe, expect, it } from "vitest";
import type { PlotKind } from "@/types/design.types";
import { defaultDesign } from "@/state/defaults";
import { sampleRooms } from "@/state/sample";
import { generateHouse } from "./house";

function designFor(kind: PlotKind, houseWidth: number) {
  const base = defaultDesign();
  const setbacks = { ...base.plot.setbacks, left: 0, right: 0 };
  return {
    ...base,
    plot: { ...base.plot, kind, setbacks },
    footprint: { ...base.footprint, width: houseWidth },
    rooms: sampleRooms(),
  };
}

/** World x of the side windows (windows in walls running front-to-back) for a plot type. */
function sideWindowXs(kind: PlotKind, houseWidth = 12): number[] {
  const { model, issues } = generateHouse(designFor(kind, houseWidth));
  expect(issues.filter((i) => i.severity === "error")).toEqual([]);
  return model.openings.filter((o) => o.type === "window" && o.exterior && o.axis === "z").map((o) => o.center[0]);
}

describe("plot type", () => {
  const detached = sideWindowXs("detached");

  it("gives a detached house windows on both sides", () => {
    expect(detached.some((x) => x < 0)).toBe(true);
    expect(detached.some((x) => x > 0)).toBe(true);
  });

  it("keeps windows off both shared walls of a row house", () => {
    expect(sideWindowXs("row", 20)).toEqual([]);
  });

  it("warns when a row house leaves a gap to a neighbour, and allows windows there", () => {
    const { issues } = generateHouse(designFor("row", 12));
    expect(issues.some((i) => i.message.includes("neighbour's wall"))).toBe(true);
    expect(sideWindowXs("row", 12).every((x) => x > 0)).toBe(true);
  });

  it("keeps windows only on the street side of a corner house", () => {
    const left = sideWindowXs("corner-left");
    expect(left.length).toBeGreaterThan(0);
    expect(left.every((x) => x < 0)).toBe(true);
    const right = sideWindowXs("corner-right");
    expect(right.length).toBeGreaterThan(0);
    expect(right.every((x) => x > 0)).toBe(true);
  });
});
