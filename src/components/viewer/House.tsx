"use client";

import { useEffect, useMemo } from "react";
import { MeshStandardMaterial } from "three";
import type { HouseConfig, StructureMaterial } from "@/types/house.types";
import { generateStructure } from "@/engine/generators/structure";
import { structureMaterials } from "@/engine/materials/structure";

interface HouseProps {
  config: HouseConfig;
}

/** Draws the generated house. The engine decides what to build; this only renders it. */
export function House({ config }: HouseProps) {
  const model = useMemo(() => generateStructure(config), [config]);

  // One shared material per type, instead of one per mesh.
  const materials = useMemo(() => {
    const entries = Object.entries(structureMaterials).map(
      ([id, spec]) => [id, new MeshStandardMaterial(spec)] as const,
    );
    return Object.fromEntries(entries) as Record<StructureMaterial, MeshStandardMaterial>;
  }, []);
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials]);

  return (
    <group name="house">
      {model.elements.map((el) => (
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
