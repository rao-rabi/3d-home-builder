"use client";

import { ROOM_TYPES } from "@/catalog/rooms";
import type { Point2 } from "@/types/geometry.types";
import type { RoomDesign } from "@/types/design.types";
import { area, translate } from "@/engine/geometry/bounds";
import { roomRect } from "@/engine/layout/rooms";
import { GroundLabel } from "./GroundLabel";

interface OpenAreaLayerProps {
  areas: RoomDesign[];
  origin: Point2;
  floorY: number;
}

/** The hallways made from space between rooms: a light tint, and one label per hallway. */
export function OpenAreaLayer({ areas, origin, floorY }: OpenAreaLayerProps) {
  const largest = new Map<string, RoomDesign>();
  for (const a of areas) {
    const best = largest.get(a.id);
    if (!best || area(roomRect(a)) > area(roomRect(best))) largest.set(a.id, a);
  }
  const total = (id: string) => areas.filter((a) => a.id === id).reduce((s, a) => s + a.width * a.depth, 0);

  return (
    <group>
      {areas.map((a) => {
        const b = translate(roomRect(a), origin[0], origin[1]);
        return (
          <mesh
            key={`${a.id}-${a.x}-${a.z}`}
            rotation-x={-Math.PI / 2}
            position={[(b.minX + b.maxX) / 2, floorY + 0.015, (b.minZ + b.maxZ) / 2]}
            raycast={() => null}
          >
            <planeGeometry args={[a.width, a.depth]} />
            <meshBasicMaterial color={ROOM_TYPES.hallway.color} transparent opacity={0.18} depthWrite={false} />
          </mesh>
        );
      })}
      {[...largest.values()].map((a) => {
        const b = translate(roomRect(a), origin[0], origin[1]);
        return (
          <GroundLabel
            key={a.id}
            position={[(b.minX + b.maxX) / 2, floorY + 0.03, (b.minZ + b.maxZ) / 2]}
            text={`${a.name} (automatic) · ${total(a.id).toFixed(1)} m²`}
            size={Math.min(0.45, a.width / 9, a.depth / 2.5)}
            onTop
          />
        );
      })}
    </group>
  );
}
