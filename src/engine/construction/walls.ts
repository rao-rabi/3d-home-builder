import type { Bounds2D, Point2 } from "@/types/geometry.types";
import { ROOM_TYPES } from "@/catalog/rooms";
import type { HouseDesign } from "@/types/design.types";
import type { BoxElement, BoxFace, OpeningModel, SurfaceId } from "@/types/model.types";
import { near } from "@/engine/geometry/bounds";
import { isRoom, type Side, type WallSegment } from "@/engine/layout/segments";
import type { PlannedOpening } from "@/engine/layout/openings";
import { paint, PLASTER } from "@/engine/surfaces";
import type { PlanOpening } from "./columns";
import type { StoreyDatum } from "./levels";
import { boxElement } from "./box";

/** Where a segment's wall actually stands: centreline, solid extent and finished thickness. */
export interface WallGeometry {
  line: number;
  start: number;
  end: number;
  thickness: number;
}

/**
 * Exterior walls sit on the outline's outer strip. Front and rear walls run past the corners;
 * side walls fit between them. Interior walls stand on the room edges.
 */
export function wallGeometry(seg: WallSegment, design: HouseDesign): WallGeometry {
  const s = design.structure;
  const p = s.plasterThickness;
  if (!seg.exterior) {
    return { line: seg.line, start: seg.start, end: seg.end, thickness: s.interiorWallThickness + 2 * p };
  }
  const t = s.exteriorWallThickness;
  const length = seg.axis === "x" ? design.footprint.width : design.footprint.depth;
  const coversCorners = seg.axis === "x";
  return {
    line: near(seg.line, 0) ? t / 2 : seg.line - t / 2,
    start: near(seg.start, 0) ? (coversCorners ? -p : t + p) : seg.start,
    end: near(seg.end, length) ? (coversCorners ? length + p : length - t - p) : seg.end,
    thickness: t + 2 * p,
  };
}

/** The opening's plan footprint, for keeping columns out of it. */
export function planOpening(o: PlannedOpening, design: HouseDesign): PlanOpening {
  const g = wallGeometry(o.segment, design);
  return {
    axis: o.segment.axis,
    line: g.line,
    from: o.at - o.width / 2,
    to: o.at + o.width / 2,
    thickness: g.thickness,
  };
}

function faceSurface(side: Side, outside: boolean, design: HouseDesign): SurfaceId {
  if (outside) return paint(design.exteriorPaint);
  return isRoom(side) ? paint(side.wallPaint) : PLASTER;
}

/** Each long face of the wall takes the paint of the space it faces. */
function wallFaces(seg: WallSegment, design: HouseDesign): Partial<Record<BoxFace, SurfaceId>> {
  const span = seg.axis === "x" ? design.footprint.depth : design.footprint.width;
  const neg = faceSurface(seg.neg, seg.exterior && near(seg.line, 0), design);
  const pos = faceSurface(seg.pos, seg.exterior && near(seg.line, span), design);
  return seg.axis === "x" ? { nz: neg, pz: pos } : { nx: neg, px: pos };
}

/**
 * Doors open into the house from outside, and into the private room (bedroom, washroom…)
 * from a hallway or living room.
 */
function swingSide(seg: WallSegment): 1 | -1 {
  if (seg.exterior) return isRoom(seg.neg) ? -1 : 1;
  const privateRoom = (side: Side) => isRoom(side) && !ROOM_TYPES[side.type].circulation;
  return privateRoom(seg.neg) && !privateRoom(seg.pos) ? -1 : 1;
}

export interface WallContext {
  design: HouseDesign;
  datum: StoreyDatum;
  /** World position of the footprint's rear-left corner. */
  origin: Point2;
}

/**
 * Splits a wall into solid boxes around its openings: full-height piers between openings,
 * the wall below each sill and the wall above each opening up to the slab.
 */
export function buildWall(
  seg: WallSegment,
  planned: PlannedOpening[],
  ctx: WallContext,
): { elements: BoxElement[]; openings: OpeningModel[] } {
  const { design, datum, origin } = ctx;
  const g = wallGeometry(seg, design);
  const faces = wallFaces(seg, design);
  const prefix = `wall-${datum.index}-${seg.id}`;
  const elements: BoxElement[] = [];
  const openings: OpeningModel[] = [];

  const plan = (u0: number, u1: number): Bounds2D => {
    const [v0, v1] = [g.line - g.thickness / 2, g.line + g.thickness / 2];
    const [ox, oz] = origin;
    return seg.axis === "x"
      ? { minX: ox + u0, maxX: ox + u1, minZ: oz + v0, maxZ: oz + v1 }
      : { minX: ox + v0, maxX: ox + v1, minZ: oz + u0, maxZ: oz + u1 };
  };
  const piece = (u0: number, u1: number, y0: number, y1: number) => {
    if (u1 - u0 < 1e-6 || y1 - y0 < 1e-6) return;
    const id = `${prefix}-${elements.length}`;
    elements.push(boxElement(id, "wall", PLASTER, plan(u0, u1), y0, y1, { storey: datum.index, faces }));
  };

  let cursor = g.start;
  [...planned]
    .sort((a, b) => a.at - b.at)
    .forEach((o, i) => {
      const [a, b] = [o.at - o.width / 2, o.at + o.width / 2];
      const bottom = datum.floorLevel + o.sill;
      const top = bottom + o.height;
      piece(cursor, a, datum.base, datum.ceiling);
      piece(a, b, datum.base, bottom);
      piece(a, b, top, datum.ceiling);
      cursor = b;

      const hole = plan(a, b);
      openings.push({
        id: `${prefix}-${o.type}-${i}`,
        type: o.type,
        storey: datum.index,
        exterior: seg.exterior,
        axis: seg.axis,
        center: [(hole.minX + hole.maxX) / 2, (bottom + top) / 2, (hole.minZ + hole.maxZ) / 2],
        width: o.width,
        height: o.height,
        thickness: g.thickness,
        roomIds: [seg.neg, seg.pos].filter(isRoom).map((room) => room.id),
        swing: swingSide(seg),
        ...(o.main && { main: true }),
      });
    });
  piece(cursor, g.end, datum.base, datum.ceiling);

  return { elements, openings };
}
