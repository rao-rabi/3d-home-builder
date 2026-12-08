"use client";

import type { ThreeEvent } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import { ROOM_TYPES } from "@/catalog/rooms";
import type { Point2 } from "@/types/geometry.types";
import type { RoomDesign } from "@/types/design.types";
import { rectangleOutline, translate } from "@/engine/geometry/bounds";
import { roomRect } from "@/engine/layout/rooms";
import { GroundLabel } from "./GroundLabel";

/** A press that moved less than this many pixels counts as a click, not a camera drag. */
const CLICK_TOLERANCE_PX = 5;

interface RoomLayerProps {
  rooms: RoomDesign[];
  origin: Point2;
  floorY: number;
  /** Colour the rooms by type (Rooms step) or only label them (Finishes step). */
  tinted: boolean;
  selectedId: string | null;
  onSelect: ((id: string) => void) | null;
}

/** The plan of the floor being designed: a tint, a label and a click target per room. */
export function RoomLayer({ rooms, origin, floorY, tinted, selectedId, onSelect }: RoomLayerProps) {
  return (
    <group>
      {rooms.map((room) => {
        const b = translate(roomRect(room), origin[0], origin[1]);
        const selected = room.id === selectedId;
        const handleClick = (e: ThreeEvent<MouseEvent>) => {
          if (!onSelect || e.delta > CLICK_TOLERANCE_PX) return;
          e.stopPropagation();
          onSelect(room.id);
        };
        const labelSize = Math.min(0.5, room.width / 8, room.depth / 3);

        return (
          <group key={room.id}>
            <mesh
              rotation-x={-Math.PI / 2}
              position={[(b.minX + b.maxX) / 2, floorY + 0.015, (b.minZ + b.maxZ) / 2]}
              onClick={handleClick}
            >
              <planeGeometry args={[room.width, room.depth]} />
              <meshBasicMaterial
                color={ROOM_TYPES[room.type].color}
                transparent
                opacity={tinted ? (selected ? 0.5 : 0.3) : selected ? 0.15 : 0}
                depthWrite={false}
              />
            </mesh>
            <GroundLabel
              position={[(b.minX + b.maxX) / 2, floorY + 0.03, (b.minZ + b.maxZ) / 2]}
              text={`${room.name} · ${(room.width * room.depth).toFixed(1)} m²`}
              size={labelSize}
              onTop
            />
            {selected && (
              <Line points={rectangleOutline(b, floorY + 0.04)} color="#111827" lineWidth={3} />
            )}
          </group>
        );
      })}
    </group>
  );
}
