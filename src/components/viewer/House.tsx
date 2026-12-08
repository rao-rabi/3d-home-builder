"use client";

import { useEffect, useMemo } from "react";
import { MeshStandardMaterial } from "three";
import type { BoxElement, HouseConfig, MaterialId } from "@/types/house.types";
import { generateHouse } from "@/engine/generators/house";
import { buildingMaterials } from "@/engine/materials/building";

interface HouseProps {
  config: HouseConfig;
  /**
   * Cutaway view: show storeys up to this index and hide everything above,
   * including this storey's ceiling slab, so its rooms can be seen from above.
   * null shows the whole house.
   */
  cutStorey: number | null;
}

function isVisible(el: BoxElement, cutStorey: number | null): boolean {
  if (cutStorey === null || el.storey === undefined) return true;
  if (el.storey < cutStorey) return true;
  return el.storey === cutStorey && el.kind !== "slab";
}

/** Draws the generated house. The engine decides what to build; this only renders it. */
export function House({ config, cutStorey }: HouseProps) {
  const model = useMemo(() => generateHouse(config), [config]);

  // One shared material per type, instead of one per mesh.
  const materials = useMemo(() => {
    const entries = Object.entries(buildingMaterials).map(
      ([id, spec]) => [id, new MeshStandardMaterial(spec)] as const,
    );
    return Object.fromEntries(entries) as Record<MaterialId, MeshStandardMaterial>;
  }, []);
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials]);

  return (
    <group name="house">
      {model.elements
        .filter((el) => isVisible(el, cutStorey))
        .map((el) => (
          <mesh
            key={el.id}
            name={el.id}
            position={el.center}
            material={materials[el.material]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={el.size} />
          </mesh>
        ))}
    </group>
  );
}
