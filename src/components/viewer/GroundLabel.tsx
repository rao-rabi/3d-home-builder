"use client";

import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

const FONT_PX = 96;
const PADDING_PX = 28;

interface GroundLabelProps {
  /** Draw over walls and floors so the label is never hidden (used on the design plan). */
  onTop?: boolean;
  text: string;
  position: [number, number, number];
  /** Rotation on the ground (radians). 0 reads correctly from the front (+Z). */
  rotation?: number;
  /** Height of the label on the ground (m). */
  size?: number;
  color?: string;
  background?: string;
}

/**
 * Text painted flat on the ground, like an annotation on a site plan.
 * Rendered into a canvas texture so it lives in the 3D scene itself.
 */
export function GroundLabel({
  text,
  position,
  rotation = 0,
  size = 0.7,
  color = "#1f2328",
  background = "rgba(255,255,255,0.88)",
  onTop = false,
}: GroundLabelProps) {
  const { texture, aspect } = useMemo(() => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    const font = `600 ${FONT_PX}px system-ui, -apple-system, "Segoe UI", sans-serif`;

    ctx.font = font;
    canvas.width = Math.ceil(ctx.measureText(text).width) + PADDING_PX * 2;
    canvas.height = FONT_PX + PADDING_PX * 2;

    // Resizing the canvas resets its state, so set the font again.
    ctx.font = font;
    ctx.fillStyle = background;
    ctx.beginPath();
    ctx.roundRect(0, 0, canvas.width, canvas.height, canvas.height * 0.25);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + FONT_PX * 0.04);

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return { texture, aspect: canvas.width / canvas.height };
  }, [text, color, background]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, rotation]} renderOrder={onTop ? 10 : 1}>
      <planeGeometry args={[size * aspect, size]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} depthTest={!onTop} toneMapped={false} />
    </mesh>
  );
}
