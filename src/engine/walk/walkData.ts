import type { Bounds2D, Point2 } from "@/types/geometry.types";
import type { BoxElement, Collider, OpeningModel, WalkData, WalkSurface } from "@/types/model.types";
import { boundsCenter } from "@/engine/geometry/bounds";
import { subtractRects } from "@/engine/geometry/rects";
import type { StoreyDatum } from "@/engine/construction/levels";
import { stairHoles } from "@/engine/construction/frame";
import { stairRamp, type StairFlight } from "@/engine/construction/stairs";

const GROUND: Bounds2D = { minX: -1000, maxX: 1000, minZ: -1000, maxZ: 1000 };
/** How far in front of the entrance the walkthrough starts (m). */
const START_DISTANCE = 5;

const flat = (rect: Bounds2D, height: number): WalkSurface => ({ rect, axis: "x", low: height, high: height });

function toCollider({ center, size }: BoxElement): Collider {
  const [cx, cy, cz] = center;
  const [hx, hy, hz] = [size[0] / 2, size[1] / 2, size[2] / 2];
  return { min: [cx - hx, cy - hy, cz - hz], max: [cx + hx, cy + hy, cz + hz] };
}

export interface WalkInput {
  elements: BoxElement[];
  datums: StoreyDatum[];
  footprint: Bounds2D;
  origin: Point2;
  flights: StairFlight[];
  storeyHeights: number[];
  entrance: OpeningModel | undefined;
}

/**
 * What the walkthrough needs: the surfaces to stand on (the ground, every floor minus its stair
 * openings, every flight), the solids to bump into (walls and columns), and a starting point
 * in front of the main entrance.
 */
export function walkData(input: WalkInput): WalkData {
  const { elements, datums, footprint, origin, flights, storeyHeights, entrance } = input;

  const surfaces: WalkSurface[] = [flat(GROUND, 0)];
  for (const d of datums) {
    const holes = stairHoles(flights, d.index - 1, origin);
    subtractRects(footprint, holes).forEach((rect) => surfaces.push(flat(rect, d.floorLevel)));
  }
  for (const f of flights) {
    surfaces.push(stairRamp(f, datums[f.storey], storeyHeights[f.storey], origin));
  }

  const colliders = elements.filter((e) => e.kind === "wall" || e.kind === "column").map(toCollider);

  const target = entrance
    ? { x: entrance.center[0], z: entrance.center[2] }
    : { x: boundsCenter(footprint).x, z: footprint.maxZ };
  const eye = datums[0]?.floorLevel ?? 0;

  return {
    surfaces,
    colliders,
    start: {
      position: [target.x, 0, target.z + START_DISTANCE],
      lookAt: [target.x, eye + 1.2, target.z],
    },
  };
}
