"use client";

import { Sky } from "@react-three/drei";

// Afternoon sun from the front-right of the plot.
const SUN_POSITION: [number, number, number] = [40, 55, 30];
// Half-size (m) of the area that receives sharp shadows; covers the plot with margin.
const SHADOW_EXTENT = 30;

export function Lighting() {
  return (
    <>
      <Sky sunPosition={SUN_POSITION} turbidity={6} rayleigh={1.2} mieCoefficient={0.004} />
      <fog attach="fog" args={["#dfe6ec", 60, 300]} />

      {/* Sky / ground bounce light */}
      <hemisphereLight args={["#dfeaf5", "#4a5a35", 0.7]} />

      {/* Sun */}
      <directionalLight
        position={SUN_POSITION}
        intensity={2.4}
        color="#fff4e0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-SHADOW_EXTENT}
        shadow-camera-right={SHADOW_EXTENT}
        shadow-camera-top={SHADOW_EXTENT}
        shadow-camera-bottom={-SHADOW_EXTENT}
        shadow-camera-near={1}
        shadow-camera-far={200}
      />
    </>
  );
}
