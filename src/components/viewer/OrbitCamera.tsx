"use client";

import { useEffect } from "react";
import { OrbitControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { Vec3 } from "@/types/geometry.types";

export interface CameraView {
  position: Vec3;
  target: Vec3;
}

interface OrbitCameraProps {
  view: CameraView;
  /** Off while drawing a room, so dragging draws instead of rotating. */
  rotate: boolean;
}

/**
 * Left-drag: rotate · Right-drag: pan · Scroll: zoom. Jumps to `view` whenever it changes,
 * e.g. to look down on the floor being designed.
 */
export function OrbitCamera({ view, rotate }: OrbitCameraProps) {
  const getState = useThree((s) => s.get);
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const key = [...view.position, ...view.target].map((n) => n.toFixed(2)).join(",");

  useEffect(() => {
    if (!controls) return;
    getState().camera.position.set(...view.position);
    controls.target.set(...view.target);
    controls.update();
    // `key` captures every number in `view`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controls, getState, key]);

  return (
    <OrbitControls
      makeDefault
      enableRotate={rotate}
      enableDamping
      dampingFactor={0.08}
      minDistance={3}
      maxDistance={120}
      maxPolarAngle={Math.PI / 2 - 0.05}
      screenSpacePanning={false}
    />
  );
}
