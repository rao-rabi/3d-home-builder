"use client";

import { useEffect, useMemo } from "react";
import type { OpeningModel } from "@/types/model.types";
import { Fitting } from "./Fitting";
import { createFittingMaterials, disposeFittingMaterials } from "./materials";

interface FittingsProps {
  openings: OpeningModel[];
  /** Hide fittings above this storey, matching the house cutaway. null shows all. */
  cutStorey: number | null;
}

/** Doors, windows and gates for every opening the engine left in a wall. */
export function Fittings({ openings, cutStorey }: FittingsProps) {
  const materials = useMemo(() => createFittingMaterials(), []);
  useEffect(() => () => disposeFittingMaterials(materials), [materials]);
  const visible = openings.filter((o) => cutStorey === null || o.storey <= cutStorey);

  return (
    <group name="fittings">
      {visible.map((o) => (
        <Fitting key={o.id} o={o} m={materials} />
      ))}
    </group>
  );
}
