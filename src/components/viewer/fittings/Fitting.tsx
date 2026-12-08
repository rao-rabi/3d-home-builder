"use client";

import { memo } from "react";
import type { Material } from "three";
import type { OpeningModel } from "@/types/model.types";
import type { FittingMaterials } from "./materials";

const FRAME = 0.06;
const LEAF = 0.045;
const OPEN_ANGLE = (75 * Math.PI) / 180;

type Size = [number, number, number];

function Part({ size, at, material }: { size: Size; at: Size; material: Material }) {
  return (
    <mesh position={at} material={material} castShadow receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );
}

/**
 * Hinged leaves standing open into the side the opening swings to. Wide openings get a pair,
 * hinged at both ends. `side` is +1 or -1 along the local z axis.
 */
function Leaves({ o, inner, side, m }: { o: OpeningModel; inner: number; side: number; m: FittingMaterials }) {
  const pair = inner > 1.8;
  const width = pair ? inner / 2 : inner;
  const height = o.type === "gate" ? o.height : o.height - FRAME;
  const y = -o.height / 2 + height / 2;
  const z = side * (o.thickness / 2 - LEAF / 2);
  const material = o.type === "gate" ? m.gate : o.main ? m.mainDoor : m.door;
  const hinges: [number, number][] = pair ? [[-inner / 2, 1], [inner / 2, -1]] : [[-inner / 2, 1]];

  return hinges.map(([x, dir]) => (
    <group key={x} position={[x, 0, z]} rotation-y={-dir * side * OPEN_ANGLE}>
      <Part size={[width, height, LEAF]} at={[(dir * width) / 2, y, 0]} material={material} />
      {o.type === "door" && (
        <Part size={[0.12, 0.02, 0.06]} at={[dir * (width - 0.1), y - 0.05, 0]} material={m.handle} />
      )}
    </group>
  ));
}

/**
 * A door, window or gate filling one opening. It is built in the opening's own frame: local x
 * runs along the wall, local z across it.
 */
export const Fitting = memo(function Fitting({ o, m }: { o: OpeningModel; m: FittingMaterials }) {
  if (o.type === "passage") return null;
  const { width: w, height: h, thickness: t } = o;
  const alongX = o.axis === "x";
  // Turning the frame to run along z flips which way local z points in the world.
  const side = alongX ? o.swing : -o.swing;
  const framed = o.type !== "gate";
  const frame = o.type === "window" ? m.windowFrame : m.doorFrame;
  const inner = framed ? w - 2 * FRAME : w;

  return (
    <group position={o.center} rotation-y={alongX ? 0 : -Math.PI / 2}>
      {framed && (
        <>
          <Part size={[FRAME, h, t]} at={[-w / 2 + FRAME / 2, 0, 0]} material={frame} />
          <Part size={[FRAME, h, t]} at={[w / 2 - FRAME / 2, 0, 0]} material={frame} />
          <Part size={[inner, FRAME, t]} at={[0, h / 2 - FRAME / 2, 0]} material={frame} />
        </>
      )}
      {o.type === "window" ? (
        <>
          <Part size={[inner, FRAME, t]} at={[0, -h / 2 + FRAME / 2, 0]} material={frame} />
          {inner > 1.2 && <Part size={[0.05, h - 2 * FRAME, 0.07]} at={[0, 0, 0]} material={frame} />}
          <Part size={[inner, h - 2 * FRAME, 0.012]} at={[0, 0, 0]} material={m.glass} />
        </>
      ) : (
        <Leaves o={o} inner={inner} side={side} m={m} />
      )}
    </group>
  );
});
