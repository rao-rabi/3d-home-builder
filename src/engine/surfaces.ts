import type { FloorFinishId, PaintId } from "@/catalog/finishes";
import type { SurfaceId } from "@/types/model.types";

export const paint = (id: PaintId): SurfaceId => `paint:${id}`;
export const floor = (id: FloorFinishId): SurfaceId => `floor:${id}`;

export const CONCRETE: SurfaceId = "structure:concrete";
export const PLINTH: SurfaceId = "structure:plinth";
export const PAVING: SurfaceId = "structure:paving";
export const DRIVEWAY: SurfaceId = "structure:driveway";
export const COPING: SurfaceId = "structure:coping";
/** Plastered and painted surfaces nobody chose a colour for: ceilings, reveals, columns. */
export const PLASTER: SurfaceId = "paint:white";
