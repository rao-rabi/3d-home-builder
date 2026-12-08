import type { Bounds2D, Vec3 } from "@/types/geometry.types";
import type { HouseDesign } from "@/types/design.types";
import type { BoxElement, OpeningModel, WalkSurface } from "@/types/model.types";
import { boundsCenter } from "@/engine/geometry/bounds";
import { getPlotBounds } from "@/engine/geometry/plot";
import { boxElement } from "@/engine/construction/box";
import type { IssueLog } from "@/engine/issues";
import { DRIVEWAY, PAVING } from "@/engine/surfaces";
import { boundaryWall } from "./boundary";
import type { Interval } from "./intervals";

const PATH_WIDTH = 1.5;
const PARKING_WIDTH = 3.2;
const CAR_LENGTH = 5;
const LANDING_DEPTH = 1.0;
const STEP_GOING = 0.32;
const MAX_STEP_RISE = 0.17;
const PAVING_TOP = 0.02;
/** How far outside the gate the walkthrough begins (m). */
const START_DISTANCE = 3;
const EYE_HEIGHT = 1.6;

export interface SiteInput {
  design: HouseDesign;
  /** The house outline, world coordinates. */
  house: Bounds2D;
  entrance: OpeningModel | undefined;
  /** Finished ground-floor level (m). */
  floorLevel: number;
  log: IssueLog;
}

const flat = (rect: Bounds2D, height: number): WalkSurface => ({ rect, axis: "x", low: height, high: height });

/** The car's parking strip in front of the house, beside the front path. */
function parking(input: SiteInput, plot: Bounds2D, path: Interval): Bounds2D | null {
  const { design, house, log } = input;
  if (design.site.parking === "none") return null;
  const room = plot.maxZ - house.maxZ;
  if (room < CAR_LENGTH) {
    log.warn(`The front setback (${room.toFixed(1)} m) is too short to park a car; it needs ${CAR_LENGTH} m.`);
    return null;
  }
  const left = design.site.parking === "left";
  let x0 = left ? path[0] - 0.3 - PARKING_WIDTH : path[1] + 0.3;
  x0 = Math.min(Math.max(x0, plot.minX + 0.3), plot.maxX - 0.3 - PARKING_WIDTH);
  return { minX: x0, maxX: x0 + PARKING_WIDTH, minZ: house.maxZ, maxZ: plot.maxZ };
}

/**
 * Everything outside the house: a landing and steps up to the front door, a path from the
 * street, a driveway, the boundary wall with its gates, and where the walkthrough begins.
 */
export function siteLayout(input: SiteInput) {
  const { design, house, entrance, floorLevel } = input;
  const plot = getPlotBounds(design.plot);
  const elements: BoxElement[] = [];
  const surfaces: WalkSurface[] = [];
  const doorX = entrance ? entrance.center[0] : boundsCenter(house).x;
  const width = Math.max(PATH_WIDTH, (entrance?.width ?? 0) + 0.8);
  const path: Interval = [doorX - width / 2, doorX + width / 2];
  const strip = (z0: number, z1: number): Bounds2D => ({ minX: path[0], maxX: path[1], minZ: z0, maxZ: z1 });

  let z = house.maxZ + design.structure.plasterThickness;
  if (entrance) {
    const steps = Math.ceil(floorLevel / MAX_STEP_RISE - 1e-9);
    const rise = floorLevel / steps;
    for (let k = 0; k < steps; k++) {
      const depth = k === 0 ? LANDING_DEPTH : STEP_GOING;
      const plan = strip(z, z + depth);
      const top = floorLevel - k * rise;
      elements.push(boxElement(`entry-step-${k}`, "step", PAVING, plan, 0, top));
      surfaces.push(flat(plan, top));
      z += depth;
    }
  }
  if (z < plot.maxZ) elements.push(boxElement("front-path", "paving", PAVING, strip(z, plot.maxZ), 0, PAVING_TOP));

  const car = parking(input, plot, path);
  if (car) elements.push(boxElement("driveway", "paving", DRIVEWAY, car, 0, PAVING_TOP));

  const gates: Interval[] = [path, ...(car ? [[car.minX, car.maxX] as Interval] : [])];
  const wall = design.site.boundaryWall ? boundaryWall(design, house, gates) : { elements: [], openings: [] };
  elements.push(...wall.elements);

  const start: { position: Vec3; lookAt: Vec3 } = {
    position: [doorX, 0, plot.maxZ + START_DISTANCE],
    lookAt: [doorX, floorLevel + EYE_HEIGHT - 0.3, house.maxZ],
  };
  return { elements, openings: wall.openings, surfaces, start };
}
