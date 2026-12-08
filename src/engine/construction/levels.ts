import type { HouseDesign } from "@/types/design.types";

/** Key heights (m above ground) for one storey. */
export interface StoreyDatum {
  index: number;
  name: string;
  /** Top of the structure the storey stands on (plinth or slab below). */
  base: number;
  /** Finished floor level: top of the floor finish. */
  floorLevel: number;
  /** Underside of the slab above: where the walls stop. */
  ceiling: number;
  /** Top of the slab above. */
  top: number;
}

export function storeyDatums(design: HouseDesign): StoreyDatum[] {
  const s = design.structure;
  let base = s.plinthHeight;
  return design.storeys.map((storey, index) => {
    const top = base + storey.height;
    const datum = {
      index,
      name: storey.name,
      base,
      floorLevel: base + s.floorFinishThickness,
      ceiling: top - s.slabThickness,
      top,
    };
    base = top;
    return datum;
  });
}
