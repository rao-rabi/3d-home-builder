import type { Collider, WalkSurface } from "@/types/model.types";

/** Body measurements of the walker (m). */
export const WALKER = {
  radius: 0.25,
  eyeHeight: 1.6,
  height: 1.8,
  /** Highest rise the walker steps up without help, e.g. a door threshold or the plinth. */
  stepHeight: 0.55,
};

export interface WalkerState {
  x: number;
  z: number;
  /** Height of the walker's feet. */
  feet: number;
}

/** Height of a surface at a point, or null if the point is outside it. */
export function surfaceHeight(s: WalkSurface, x: number, z: number): number | null {
  const { rect } = s;
  if (x < rect.minX || x > rect.maxX || z < rect.minZ || z > rect.maxZ) return null;
  const [from, to, at] = s.axis === "x" ? [rect.minX, rect.maxX, x] : [rect.minZ, rect.maxZ, z];
  const t = to > from ? (at - from) / (to - from) : 0;
  return s.low + (s.high - s.low) * t;
}

/** The highest surface under the walker that is not above the reach of one step. */
export function groundHeight(surfaces: WalkSurface[], x: number, z: number, feet: number): number {
  let best = -Infinity;
  for (const s of surfaces) {
    const h = surfaceHeight(s, x, z);
    if (h !== null && h <= feet + WALKER.stepHeight && h > best) best = h;
  }
  return best === -Infinity ? 0 : best;
}

/** Pushes the walker's circle out of every collider at body height. */
export function resolveCollisions(state: WalkerState, colliders: Collider[]): WalkerState {
  let { x, z } = state;
  const bodyBottom = state.feet + WALKER.stepHeight;
  const bodyTop = state.feet + WALKER.height;

  for (let pass = 0; pass < 2; pass++) {
    for (const c of colliders) {
      if (c.max[1] <= bodyBottom || c.min[1] >= bodyTop) continue;
      const nx = Math.min(Math.max(x, c.min[0]), c.max[0]);
      const nz = Math.min(Math.max(z, c.min[2]), c.max[2]);
      const dx = x - nx;
      const dz = z - nz;
      const dist = Math.hypot(dx, dz);
      if (dist >= WALKER.radius) continue;

      if (dist > 1e-9) {
        const push = (WALKER.radius - dist) / dist;
        x += dx * push;
        z += dz * push;
      } else {
        // Centre inside the box: leave by the nearest side.
        const exits = [
          { d: x - c.min[0] + WALKER.radius, ax: -1, az: 0 },
          { d: c.max[0] - x + WALKER.radius, ax: 1, az: 0 },
          { d: z - c.min[2] + WALKER.radius, ax: 0, az: -1 },
          { d: c.max[2] - z + WALKER.radius, ax: 0, az: 1 },
        ].sort((a, b) => a.d - b.d)[0];
        x += exits.ax * exits.d;
        z += exits.az * exits.d;
      }
    }
  }
  return { ...state, x, z };
}

/**
 * Moves the walker by (dx, dz): slides along walls, then steps onto the ground below.
 * Long moves are split into sub-steps shorter than the walker's radius, so a fast move can
 * never jump through a thin wall.
 */
export function step(
  state: WalkerState,
  dx: number,
  dz: number,
  surfaces: WalkSurface[],
  colliders: Collider[],
): WalkerState {
  const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (WALKER.radius / 2)));
  let current = state;
  for (let i = 0; i < count; i++) {
    const moved = resolveCollisions({ ...current, x: current.x + dx / count, z: current.z + dz / count }, colliders);
    current = { ...moved, feet: groundHeight(surfaces, moved.x, moved.z, current.feet) };
  }
  return current;
}
