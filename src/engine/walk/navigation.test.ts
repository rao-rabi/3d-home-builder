import { describe, expect, it } from "vitest";
import type { Collider, WalkSurface } from "@/types/model.types";
import { groundHeight, resolveCollisions, step, surfaceHeight, WALKER } from "./navigation";

const ground: WalkSurface = { rect: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 }, axis: "x", low: 0, high: 0 };
const plinth: WalkSurface = { rect: { minX: 0, maxX: 10, minZ: 0, maxZ: 10 }, axis: "x", low: 0.5, high: 0.5 };
const upper: WalkSurface = { rect: { minX: 0, maxX: 10, minZ: -5, maxZ: 10 }, axis: "x", low: 3.7, high: 3.7 };
const ramp: WalkSurface = { rect: { minX: 2, maxX: 4, minZ: 0, maxZ: 6 }, axis: "z", low: 3.7, high: 0.5 };

describe("walk surfaces", () => {
  it("interpolates a slope along its axis", () => {
    expect(surfaceHeight(ramp, 3, 0)).toBeCloseTo(3.7);
    expect(surfaceHeight(ramp, 3, 3)).toBeCloseTo(2.1);
    expect(surfaceHeight(ramp, 3, 7)).toBeNull();
  });

  it("steps up the plinth but not onto the floor above", () => {
    expect(groundHeight([ground, plinth, upper], 5, 5, 0)).toBeCloseTo(0.5);
  });

  it("follows a ramp up to the next floor", () => {
    const surfaces = [ground, plinth, upper, ramp];
    let state = { x: 3, z: 5.9, feet: 0.5 };
    for (let i = 0; i < 120; i++) state = step(state, 0, -0.05, surfaces, []);
    expect(state.feet).toBeCloseTo(3.7);
  });
});

describe("collisions", () => {
  const wall: Collider = { min: [0, 0, 0], max: [4, 3, 0.25] };

  it("pushes the walker out of a wall", () => {
    const out = resolveCollisions({ x: 2, z: 0.4, feet: 0 }, [wall]);
    expect(out.z).toBeCloseTo(0.25 + WALKER.radius);
  });

  it("ignores solids below step height, such as a door threshold", () => {
    const sill: Collider = { min: [0, 0, 0], max: [4, 0.05, 0.25] };
    const out = resolveCollisions({ x: 2, z: 0.1, feet: 0 }, [sill]);
    expect(out).toEqual({ x: 2, z: 0.1, feet: 0 });
  });

  it("slides along a wall instead of stopping", () => {
    const out = step({ x: 1, z: 0.6, feet: 0 }, 0.5, -0.5, [ground], [wall]);
    expect(out.x).toBeCloseTo(1.5);
    expect(out.z).toBeGreaterThanOrEqual(0.25 + WALKER.radius - 1e-9);
  });
});
