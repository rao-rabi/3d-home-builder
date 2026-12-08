"use client";

import { useMemo } from "react";
import { Line } from "@react-three/drei";
import type { PlotConfig } from "@/types/house.types";
import { boundsCenter, boundsSize, rectangleOutline } from "@/engine/geometry/bounds";
import { getBuildableBounds, getPlotBounds, gridLinePositions } from "@/engine/geometry/plot";
import { GroundLabel } from "./GroundLabel";

/** Radius (m) of the surrounding land; large enough that its edge is lost in the fog. */
const GROUND_RADIUS = 600;
// Small height steps between stacked ground layers to keep them from flickering (z-fighting).
const LAND_Y = -0.02;
const GRID_Y = 0.01;
const LINE_Y = 0.02;
const LABEL_Y = 0.03;
const POST_HEIGHT = 0.6;
const SECTION_EVERY = 5;

interface PlotProps {
  plot: PlotConfig;
}

export function Plot({ plot }: PlotProps) {
  const geo = useMemo(() => {
    const bounds = getPlotBounds(plot);
    const buildable = getBuildableBounds(plot);
    return {
      bounds,
      buildable,
      buildableSize: boundsSize(buildable),
      buildableCenter: boundsCenter(buildable),
      cellLines: gridLinePositions(bounds, 1, GRID_Y, (i) => i % SECTION_EVERY !== 0),
      sectionLines: gridLinePositions(bounds, SECTION_EVERY, GRID_Y),
    };
  }, [plot]);
  const { bounds, buildable, buildableSize, buildableCenter } = geo;

  const corners: [number, number][] = [
    [bounds.minX, bounds.minZ],
    [bounds.maxX, bounds.minZ],
    [bounds.maxX, bounds.maxZ],
    [bounds.minX, bounds.maxZ],
  ];

  return (
    <group>
      {/* Surrounding land, a little below the plot so the lawn sits on top of it */}
      <mesh rotation-x={-Math.PI / 2} position-y={LAND_Y} receiveShadow>
        <circleGeometry args={[GROUND_RADIUS, 64]} />
        <meshStandardMaterial color="#5f7a45" roughness={1} />
      </mesh>

      {/* The plot itself: a maintained lawn, drawn on top of the land */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[plot.width, plot.depth]} />
        <meshStandardMaterial
          color="#7a9a52"
          roughness={0.95}
        />
      </mesh>

      {/* Survey grid: 1 m cells, 5 m sections */}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[geo.cellLines, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color="#ffffff" transparent opacity={0.12} />
      </lineSegments>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[geo.sectionLines, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color="#ffffff" transparent opacity={0.3} />
      </lineSegments>

      {/* Plot boundary */}
      <Line points={rectangleOutline(bounds, LINE_Y)} color="#ffffff" lineWidth={2.5} />

      {/* Buildable area inside the setbacks */}
      <Line
        points={rectangleOutline(buildable, LINE_Y)}
        color="#f2b134"
        lineWidth={1.5}
        dashed
        dashSize={0.6}
        gapSize={0.4}
      />

      {/* Corner survey posts */}
      {corners.map(([x, z]) => (
        <mesh key={`${x},${z}`} position={[x, POST_HEIGHT / 2, z]} castShadow>
          <boxGeometry args={[0.12, POST_HEIGHT, 0.12]} />
          <meshStandardMaterial color="#d9d4c7" roughness={0.8} />
        </mesh>
      ))}

      {/* Annotations */}
      <GroundLabel position={[0, LABEL_Y, bounds.maxZ + 1.3]} size={1.1} text={`${plot.width} m`} />
      <GroundLabel
        position={[bounds.maxX + 1.3, LABEL_Y, 0]}
        size={1.1}
        rotation={Math.PI / 2}
        text={`${plot.depth} m`}
      />
      <GroundLabel
        position={[0, LABEL_Y, bounds.maxZ + 3]}
        text="STREET / FRONT"
        size={0.8}
        color="#ffffff"
        background="rgba(0,0,0,0.35)"
      />
      <GroundLabel
        position={[buildableCenter.x, LABEL_Y, buildableCenter.z]}
        text={`Buildable area ${buildableSize.width} × ${buildableSize.depth} m`}
        size={0.9}
        color="#ffffff"
        background="rgba(0,0,0,0.3)"
      />
    </group>
  );
}
