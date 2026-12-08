"use client";

import type { PlotDesign } from "@/types/design.types";
import { getPlotBounds, neighbourSides, sideStreet } from "@/engine/geometry/plot";
import { GroundLabel } from "./GroundLabel";

/** Size of the context houses next door: they only hint at the street, they are not designed. */
const NEIGHBOUR = { width: 8, height: 6.5, depthShare: 0.5 };
const ROAD_WIDTH = 7;
const LABEL_Y = 0.03;

interface NeighboursProps {
  plot: PlotDesign;
}

/** Simple massing blocks for the houses next door, and the side street of a corner plot. */
export function Neighbours({ plot }: NeighboursProps) {
  const b = getPlotBounds(plot);
  const depth = plot.depth * NEIGHBOUR.depthShare;
  const z = b.maxZ - plot.setbacks.front - depth / 2;
  const street = sideStreet(plot.kind);

  return (
    <group>
      {neighbourSides(plot.kind).map((side) => {
        const sign = side === "left" ? -1 : 1;
        const x = sign * (plot.width / 2 + NEIGHBOUR.width / 2);
        return (
          <mesh key={side} position={[x, NEIGHBOUR.height / 2, z]} castShadow receiveShadow>
            <boxGeometry args={[NEIGHBOUR.width, NEIGHBOUR.height, depth]} />
            <meshStandardMaterial color="#c9c3b6" roughness={0.9} transparent opacity={0.85} />
          </mesh>
        );
      })}

      {street && (
        <group position-x={(street === "left" ? -1 : 1) * (plot.width / 2 + ROAD_WIDTH / 2)}>
          <mesh rotation-x={-Math.PI / 2} position-y={0.005} receiveShadow>
            <planeGeometry args={[ROAD_WIDTH, plot.depth + 20]} />
            <meshStandardMaterial color="#55585c" roughness={0.95} />
          </mesh>
          <GroundLabel
            position={[0, LABEL_Y, 0]}
            rotation={Math.PI / 2}
            text="SIDE STREET"
            size={0.8}
            color="#ffffff"
            background="rgba(0,0,0,0.35)"
          />
        </group>
      )}
    </group>
  );
}
