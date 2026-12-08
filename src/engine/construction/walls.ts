import type {
  Axis,
  BoxElement,
  ExteriorSide,
  HouseConfig,
  OpeningConfig,
  OpeningModel,
  Point2,
} from "@/types/house.types";
import type { StoreyDatum } from "./levels";

/** Narrowest strip of wall allowed between two openings, or an opening and a wall end (m). */
export const MIN_PIER = 0.1;

/**
 * One straight wall, in footprint coordinates. It runs along `axis`; `line` is its centreline
 * on the other axis. `start`/`end` are the solid extent along the axis, `clearStart`/`clearEnd`
 * the part where openings may go (inside the walls it butts against).
 */
export interface WallSpec {
  id: string;
  exterior: boolean;
  axis: Axis;
  line: number;
  start: number;
  end: number;
  clearStart: number;
  clearEnd: number;
  /** Finished thickness, plaster included. */
  thickness: number;
  openings: OpeningConfig[];
}

/**
 * The four exterior walls. Front and rear run the full width and cover the corners;
 * the side walls fit between them. Each sits on the outer strip of the footprint,
 * with its plaster standing just proud of the structure.
 */
function exteriorWalls(config: HouseConfig, storeyIndex: number): WallSpec[] {
  const { width: W, depth: D } = config.footprint;
  const { exteriorWallThickness: t, plasterThickness: p } = config.structure;
  const openings = config.storeys[storeyIndex].exteriorOpenings;
  const on = (side: ExteriorSide) => openings.filter((o) => o.side === side);
  const thickness = t + 2 * p;

  const alongX = { axis: "x" as const, start: -p, end: W + p, clearStart: t, clearEnd: W - t };
  const alongZ = { axis: "z" as const, start: t + p, end: D - t - p, clearStart: t, clearEnd: D - t };

  return [
    { id: "front", exterior: true, line: D - t / 2, thickness, openings: on("front"), ...alongX },
    { id: "rear", exterior: true, line: t / 2, thickness, openings: on("rear"), ...alongX },
    { id: "left", exterior: true, line: t / 2, thickness, openings: on("left"), ...alongZ },
    { id: "right", exterior: true, line: W - t / 2, thickness, openings: on("right"), ...alongZ },
  ];
}

function interiorWalls(config: HouseConfig, storeyIndex: number): WallSpec[] {
  const { width: W, depth: D } = config.footprint;
  const s = config.structure;
  const storey = config.storeys[storeyIndex];

  return storey.interiorWalls.map((wall) => {
    const [x0, z0] = wall.from;
    const [x1, z1] = wall.to;
    const where = `Interior wall "${wall.id}" on ${storey.name}`;

    for (const [x, z] of [wall.from, wall.to]) {
      if (x < 0 || x > W || z < 0 || z > D) throw new Error(`${where} goes outside the footprint.`);
    }

    let axis: Axis, line: number, a: number, b: number;
    if (z0 === z1 && x0 !== x1) {
      [axis, line, a, b] = ["x", z0, x0, x1];
    } else if (x0 === x1 && z0 !== z1) {
      [axis, line, a, b] = ["z", x0, z0, z1];
    } else {
      throw new Error(`${where} must run straight along X or Z.`);
    }

    const start = Math.min(a, b);
    const end = Math.max(a, b);
    // Openings must stay inside the room, not in the part of the wall within an exterior wall.
    const t = s.exteriorWallThickness;
    const roomEnd = axis === "x" ? W - t : D - t;
    return {
      id: wall.id,
      exterior: false,
      axis,
      line,
      start,
      end,
      clearStart: Math.max(start, t),
      clearEnd: Math.min(end, roomEnd),
      thickness: s.interiorWallThickness + 2 * s.plasterThickness,
      openings: wall.openings ?? [],
    };
  });
}

function validateOpenings(wall: WallSpec, datum: StoreyDatum) {
  const clearHeight = datum.ceiling - datum.floorLevel;
  const sorted = [...wall.openings].sort((p, q) => p.at - q.at);
  let previousEnd = wall.clearStart;

  for (const o of sorted) {
    const where = `${o.type} at ${o.at} m in wall "${wall.id}" on ${datum.name}`;
    if (o.width <= 0 || o.height <= 0 || o.sill < 0) {
      throw new Error(`The ${where} needs a positive width and height and a sill of 0 or more.`);
    }
    if (o.sill + o.height > clearHeight + 1e-6) {
      throw new Error(`The ${where} is taller than the ${clearHeight.toFixed(2)} m floor-to-ceiling height.`);
    }
    const a = o.at - o.width / 2;
    const b = o.at + o.width / 2;
    if (a < previousEnd + MIN_PIER - 1e-6) {
      throw new Error(`The ${where} is too close to the wall end or to another opening.`);
    }
    previousEnd = b;
  }
  if (previousEnd > wall.clearEnd - MIN_PIER + 1e-6) {
    throw new Error(`An opening in wall "${wall.id}" on ${datum.name} is too close to the wall end.`);
  }
}

/** All walls of one storey, validated. */
export function storeyWalls(config: HouseConfig, datum: StoreyDatum): WallSpec[] {
  const walls = [...exteriorWalls(config, datum.index), ...interiorWalls(config, datum.index)];
  walls.forEach((w) => validateOpenings(w, datum));
  return walls;
}

/**
 * Splits a wall into solid boxes around its openings:
 * full-height piers between openings, the wall below each sill, and the wall above each
 * opening up to the slab. Returns the boxes and the openings, in world coordinates.
 */
export function buildWall(
  wall: WallSpec,
  datum: StoreyDatum,
  origin: Point2,
): { elements: BoxElement[]; openings: OpeningModel[] } {
  const [ox, oz] = origin;
  const material = wall.exterior ? "exteriorWall" : "interiorWall";
  const prefix = `wall-${datum.index}-${wall.id}`;
  const elements: BoxElement[] = [];
  const openings: OpeningModel[] = [];

  const center = (u: number, y: number): [number, number, number] =>
    wall.axis === "x" ? [ox + u, y, oz + wall.line] : [ox + wall.line, y, oz + u];

  const piece = (u0: number, u1: number, y0: number, y1: number) => {
    if (u1 - u0 < 1e-6 || y1 - y0 < 1e-6) return;
    const length = u1 - u0;
    elements.push({
      id: `${prefix}-${elements.length}`,
      kind: "wall",
      material,
      storey: datum.index,
      center: center((u0 + u1) / 2, (y0 + y1) / 2),
      size:
        wall.axis === "x"
          ? [length, y1 - y0, wall.thickness]
          : [wall.thickness, y1 - y0, length],
    });
  };

  const { base, floorLevel, ceiling } = datum;
  let cursor = wall.start;

  [...wall.openings]
    .sort((p, q) => p.at - q.at)
    .forEach((o, i) => {
      const a = o.at - o.width / 2;
      const b = o.at + o.width / 2;
      const bottom = floorLevel + o.sill;
      const top = bottom + o.height;

      piece(cursor, a, base, ceiling); // pier before the opening
      piece(a, b, base, bottom); // below the sill (just the floor-finish strip for doors)
      piece(a, b, top, ceiling); // above the opening
      cursor = b;

      openings.push({
        id: `${prefix}-${o.type}-${i}`,
        type: o.type,
        storey: datum.index,
        wallId: wall.id,
        exterior: wall.exterior,
        axis: wall.axis,
        center: center(o.at, (bottom + top) / 2),
        width: o.width,
        height: o.height,
        thickness: wall.thickness,
      });
    });
  piece(cursor, wall.end, base, ceiling);

  return { elements, openings };
}
