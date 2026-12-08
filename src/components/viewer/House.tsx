"use client";

import { memo, useEffect, useMemo } from "react";
import type { BoxElement, HouseModel } from "@/types/model.types";
import { SurfaceLibrary } from "./surfaces/library";
import { FACE_ORDER, worldBoxGeometry } from "./surfaces/boxGeometry";

interface HouseProps {
  model: HouseModel;
  /**
   * Cutaway: show storeys up to this one and hide everything above it, including its ceiling
   * slab, so its rooms can be seen from above. null shows the whole house.
   */
  cutStorey: number | null;
}

function isVisible(el: BoxElement, cutStorey: number | null): boolean {
  if (cutStorey === null || el.storey === undefined) return true;
  if (el.storey < cutStorey) return true;
  return el.storey === cutStorey && el.kind !== "slab" && el.kind !== "parapet";
}

const ElementMesh = memo(function ElementMesh({
  element,
  library,
}: {
  element: BoxElement;
  library: SurfaceLibrary;
}) {
  const geometry = useMemo(() => worldBoxGeometry(element.size), [element.size]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const material = useMemo(() => {
    const { faces, surface } = element;
    return faces ? FACE_ORDER.map((f) => library.get(faces[f] ?? surface)) : library.get(surface);
  }, [element, library]);

  return (
    <mesh
      name={element.id}
      geometry={geometry}
      material={material}
      position={element.center}
      castShadow
      receiveShadow
    />
  );
});

/** Draws the generated house. The engine decides what to build; this only renders it. */
export function House({ model, cutStorey }: HouseProps) {
  const library = useMemo(() => new SurfaceLibrary(), []);
  useEffect(() => () => library.dispose(), [library]);

  const visible = useMemo(
    () => model.elements.filter((el) => isVisible(el, cutStorey)),
    [model, cutStorey],
  );

  return (
    <group name="house">
      {visible.map((el) => (
        <ElementMesh key={el.id} element={el} library={library} />
      ))}
    </group>
  );
}
