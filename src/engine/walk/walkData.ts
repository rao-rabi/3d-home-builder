import type { Bounds2D, Point2 } from "@/types/geometry.types";
import type { BoxElement, Collider, ElementKind, WalkData, WalkSurface } from "@/types/model.types";
import { subtractRects } from "@/engine/geometry/rects";
import type { StoreyDatum } from "@/engine/construction/levels";
import { stairHoles } from "@/engine/construction/frame";
import { stairRamp, type StairFlight } from "@/engine/construction/stairs";

const GROUND: Bounds2D = { minX: -1000, maxX: 1000, minZ: -1000, maxZ: 1000 };
const SOLID: ElementKind[] = ["wall", "column", "boundary", "parapet"];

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
  /** Outside surfaces above the ground, such as the steps up to the front door. */
  siteSurfaces: WalkSurface[];
  start: WalkData["start"];
}

/**
 * What the walkthrough needs: the surfaces to stand on (the ground, every floor minus its stair
 * openings, every flight, the front steps), the solids to bump into (walls, columns, the
 * boundary wall) and where to begin.
 */
export function walkData(input: WalkInput): WalkData {
  const { elements, datums, footprint, origin, flights, storeyHeights, siteSurfaces, start } = input;

  const surfaces: WalkSurface[] = [flat(GROUND, 0), ...siteSurfaces];
  for (const d of datums) {
    const holes = stairHoles(flights, d.index - 1, origin);
    subtractRects(footprint, holes).forEach((rect) => surfaces.push(flat(rect, d.floorLevel)));
  }
  for (const f of flights) {
    surfaces.push(stairRamp(f, datums[f.storey], storeyHeights[f.storey], origin));
  }

  const colliders = elements.filter((e) => SOLID.includes(e.kind)).map(toCollider);
  return { surfaces, colliders, start };
}
