"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PointerLockControls } from "@react-three/drei";
import { PerspectiveCamera, Vector3 } from "three";
import type { WalkData } from "@/types/model.types";
import { step, WALKER, type WalkerState } from "@/engine/walk/navigation";
import { useUiStore } from "@/state/ui-store";

const WALK_SPEED = 1.5;
const RUN_SPEED = 3.2;
const WALK_FOV = 70;

const FORWARD = ["KeyW", "ArrowUp"];
const BACK = ["KeyS", "ArrowDown"];
const LEFT = ["KeyA", "ArrowLeft"];
const RIGHT = ["KeyD", "ArrowRight"];
const RUN = ["ShiftLeft", "ShiftRight"];

/** Element the user clicks to start looking around (rendered by the viewport overlay). */
export const WALK_LOCK_ID = "walk-lock";

/**
 * First-person walkthrough: mouse to look, W A S D or arrows to move, Shift to run.
 * Movement, collisions and stepping onto floors and stairs come from the engine.
 */
export function WalkController({ walk }: { walk: WalkData }) {
  const getState = useThree((s) => s.get);
  const setPointerLocked = useUiStore((s) => s.setPointerLocked);
  const keys = useRef(new Set<string>());
  const walker = useRef<WalkerState>({ x: 0, z: 0, feet: 0 });
  const direction = useRef(new Vector3());

  useEffect(() => {
    const camera = getState().camera as PerspectiveCamera;
    const [x, feet, z] = walk.start.position;
    walker.current = { x, z, feet };
    const previous = { fov: camera.fov, near: camera.near };
    camera.fov = WALK_FOV;
    camera.near = 0.05;
    camera.updateProjectionMatrix();
    camera.position.set(x, feet + WALKER.eyeHeight, z);
    camera.lookAt(...walk.start.lookAt);
    return () => {
      camera.fov = previous.fov;
      camera.near = previous.near;
      camera.updateProjectionMatrix();
    };
  }, [getState, walk.start]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => keys.current.add(e.code);
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    const clear = () => keys.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, []);

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05);
    const pressed = (codes: string[]) => codes.some((c) => keys.current.has(c));
    const forward = Number(pressed(FORWARD)) - Number(pressed(BACK));
    const strafe = Number(pressed(RIGHT)) - Number(pressed(LEFT));

    if (forward !== 0 || strafe !== 0) {
      const dir = camera.getWorldDirection(direction.current);
      const length = Math.hypot(dir.x, dir.z) || 1;
      const [fx, fz] = [dir.x / length, dir.z / length];
      // Right is forward turned a quarter clockwise on the ground plane.
      let mx = fx * forward - fz * strafe;
      let mz = fz * forward + fx * strafe;
      const norm = Math.hypot(mx, mz);
      const distance = (pressed(RUN) ? RUN_SPEED : WALK_SPEED) * dt;
      mx = (mx / norm) * distance;
      mz = (mz / norm) * distance;
      walker.current = step(walker.current, mx, mz, walk.surfaces, walk.colliders);
    }

    // Ease the eye height so steps and stairs feel smooth instead of jumpy.
    const { x, z, feet } = walker.current;
    const eye = feet + WALKER.eyeHeight;
    const y = camera.position.y + (eye - camera.position.y) * (1 - Math.exp(-dt * 14));
    camera.position.set(x, y, z);
  });

  return (
    <PointerLockControls
      selector={`#${WALK_LOCK_ID}`}
      onLock={() => setPointerLocked(true)}
      onUnlock={() => setPointerLocked(false)}
    />
  );
}
