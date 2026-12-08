"use client";

import { useState } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import { ROOM_TYPES, type RoomType } from "@/catalog/rooms";
import type { Bounds2D, Point2 } from "@/types/geometry.types";
import type { RoomDesign } from "@/types/design.types";
import { intersects, rectangleOutline, translate } from "@/engine/geometry/bounds";
import { MIN_ROOM_SIZE, roomRect } from "@/engine/layout/rooms";
import { GroundLabel } from "./GroundLabel";

const SNAP = 0.25;
/** The drawing surface reaches past the house so a drag can end outside it. */
const MARGIN = 30;

interface RoomDrawToolProps {
  type: RoomType;
  storey: number;
  origin: Point2;
  width: number;
  depth: number;
  floorY: number;
  rooms: RoomDesign[];
  onDraw: (room: { x: number; z: number; width: number; depth: number }) => void;
  onReject: (reason: string) => void;
}

const snap = (v: number) => Math.round(v / SNAP) * SNAP;
const clamp = (v: number, max: number) => Math.min(Math.max(v, 0), max);

function dragRect([ax, az]: Point2, [bx, bz]: Point2): Bounds2D {
  return { minX: Math.min(ax, bx), maxX: Math.max(ax, bx), minZ: Math.min(az, bz), maxZ: Math.max(az, bz) };
}

/** Press, drag and release on the floor to draw a room, snapped to a 25 cm grid. */
export function RoomDrawTool(props: RoomDrawToolProps) {
  const { type, storey, origin, width, depth, floorY, rooms, onDraw, onReject } = props;
  const [drag, setDrag] = useState<{ from: Point2; to: Point2 } | null>(null);

  const toPlan = (e: ThreeEvent<PointerEvent>): Point2 => [
    clamp(snap(e.point.x - origin[0]), width),
    clamp(snap(e.point.z - origin[1]), depth),
  ];

  const finish = (r: Bounds2D) => {
    const size = { width: r.maxX - r.minX, depth: r.maxZ - r.minZ };
    if (size.width < MIN_ROOM_SIZE || size.depth < MIN_ROOM_SIZE) {
      return onReject("Drag a larger area: rooms are at least 1 × 1 m.");
    }
    const clash = rooms.find((room) => room.storey === storey && intersects(roomRect(room), r));
    if (clash) return onReject(`That overlaps ${clash.name}. Draw in an empty area.`);
    onDraw({ x: r.minX, z: r.minZ, ...size });
  };

  const preview = drag && dragRect(drag.from, drag.to);
  const world = preview && translate(preview, origin[0], origin[1]);

  return (
    <group>
      <mesh
        rotation-x={-Math.PI / 2}
        position={[origin[0] + width / 2, floorY + 0.02, origin[1] + depth / 2]}
        onPointerDown={(e) => {
          e.stopPropagation();
          (e.target as Element).setPointerCapture(e.pointerId);
          const p = toPlan(e);
          setDrag({ from: p, to: p });
        }}
        onPointerMove={(e) => drag && setDrag({ ...drag, to: toPlan(e) })}
        onPointerUp={() => {
          if (preview) finish(preview);
          setDrag(null);
        }}
      >
        <planeGeometry args={[width + MARGIN * 2, depth + MARGIN * 2]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {world && preview && (
        <group>
          <mesh rotation-x={-Math.PI / 2} position={[(world.minX + world.maxX) / 2, floorY + 0.03, (world.minZ + world.maxZ) / 2]}>
            <planeGeometry args={[Math.max(world.maxX - world.minX, 0.01), Math.max(world.maxZ - world.minZ, 0.01)]} />
            <meshBasicMaterial color={ROOM_TYPES[type].color} transparent opacity={0.55} depthWrite={false} />
          </mesh>
          <Line points={rectangleOutline(world, floorY + 0.05)} color="#111827" lineWidth={2} />
          <GroundLabel
            position={[(world.minX + world.maxX) / 2, floorY + 0.06, (world.minZ + world.maxZ) / 2]}
            text={`${(preview.maxX - preview.minX).toFixed(2)} × ${(preview.maxZ - preview.minZ).toFixed(2)} m`}
            size={0.5}
          />
        </group>
      )}
    </group>
  );
}
