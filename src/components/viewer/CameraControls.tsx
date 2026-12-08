"use client";

import { OrbitControls } from "@react-three/drei";

/**
 * Left-drag: rotate · Right-drag: pan · Scroll: zoom.
 * The camera is kept above the ground and within a sensible range.
 */
export function CameraControls() {
  return (
    <OrbitControls
      makeDefault
      target={[0, 2, 0]}
      enableDamping
      dampingFactor={0.08}
      minDistance={5}
      maxDistance={120}
      maxPolarAngle={Math.PI / 2 - 0.05}
      screenSpacePanning={false}
    />
  );
}
