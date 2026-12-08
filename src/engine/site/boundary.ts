import type { Bounds2D } from "@/types/geometry.types";
import type { HouseDesign } from "@/types/design.types";
import type { BoxElement, OpeningModel } from "@/types/model.types";
import { near } from "@/engine/geometry/bounds";
import { getPlotBounds } from "@/engine/geometry/plot";
import { boxElement } from "@/engine/construction/box";
import { COPING, paint } from "@/engine/surfaces";
import { cutIntervals, mergeIntervals, type Interval } from "./intervals";

const THICKNESS = 0.2;
const FRONT_HEIGHT = 1.4;
const BACK_HEIGHT = 1.8;
const GATE_HEIGHT = 1.6;

/**
 * The wall around the plot. The front wall, on the street, has a gate wherever a path or
 * driveway meets it. Along a side where the house is built on the boundary, the house wall
 * takes its place.
 */
export function boundaryWall(design: HouseDesign, house: Bounds2D, gates: Interval[]) {
  const b = getPlotBounds(design.plot);
  const faces = { py: COPING };
  const surface = paint(design.exteriorPaint);
  const elements: BoxElement[] = [];
  const add = (plan: Bounds2D, height: number) =>
    elements.push(boxElement(`boundary-${elements.length}`, "boundary", surface, plan, 0, height, { faces }));

  const frontZ: Interval = [b.maxZ - THICKNESS, b.maxZ];
  const merged = mergeIntervals(gates);
  for (const [x0, x1] of cutIntervals(b.minX, b.maxX, merged)) {
    add({ minX: x0, maxX: x1, minZ: frontZ[0], maxZ: frontZ[1] }, FRONT_HEIGHT);
  }
  add({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.minZ + THICKNESS }, BACK_HEIGHT);

  const houseZ: Interval[] = [[house.minZ, house.maxZ]];
  const sides: [number, boolean][] = [
    [b.minX, near(house.minX, b.minX)],
    [b.maxX - THICKNESS, near(house.maxX, b.maxX)],
  ];
  for (const [x, againstHouse] of sides) {
    for (const [z0, z1] of cutIntervals(b.minZ + THICKNESS, b.maxZ - THICKNESS, againstHouse ? houseZ : [])) {
      add({ minX: x, maxX: x + THICKNESS, minZ: z0, maxZ: z1 }, BACK_HEIGHT);
    }
  }

  const openings: OpeningModel[] = merged.map(([x0, x1], i) => ({
    id: `gate-${i}`,
    type: "gate",
    storey: 0,
    exterior: true,
    axis: "x",
    center: [(x0 + x1) / 2, GATE_HEIGHT / 2, (frontZ[0] + frontZ[1]) / 2],
    width: x1 - x0,
    height: GATE_HEIGHT,
    thickness: THICKNESS,
    roomIds: [],
    swing: -1,
  }));
  return { elements, openings };
}
