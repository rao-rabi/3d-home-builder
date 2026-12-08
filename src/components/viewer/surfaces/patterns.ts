import type { FloorFinishSpec } from "@/catalog/finishes";

/** Canvas side in pixels; one canvas covers `patternSize` metres of floor. */
export const PATTERN_PX = 1024;

type Ctx = CanvasRenderingContext2D;
type Rand = () => number;

/** Small deterministic random generator (mulberry32), so a finish looks the same every time. */
export function seededRandom(seed: number): Rand {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Lightens (amount > 0) or darkens (amount < 0) a hex colour. */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const channel = (shift: number) => {
    const c = (n >> shift) & 255;
    const v = amount >= 0 ? c + (255 - c) * amount : c * (1 + amount);
    return Math.round(Math.min(255, Math.max(0, v)));
  };
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}

/** Draws a shape at (x, y) and again across the edges, so the pattern tiles without seams. */
function wrapped(x: number, y: number, reach: number, draw: (x: number, y: number) => void) {
  for (const ox of [-PATTERN_PX, 0, PATTERN_PX]) {
    for (const oy of [-PATTERN_PX, 0, PATTERN_PX]) {
      const px = x + ox;
      const py = y + oy;
      if (px > -reach && px < PATTERN_PX + reach && py > -reach && py < PATTERN_PX + reach) draw(px, py);
    }
  }
}

function clouds(ctx: Ctx, rand: Rand, color: string, count: number, strength: number, alpha = 0.35) {
  for (let i = 0; i < count; i++) {
    const r = 60 + rand() * 220;
    const tint = shade(color, (rand() - 0.5) * strength);
    wrapped(rand() * PATTERN_PX, rand() * PATTERN_PX, r, (x, y) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, tint);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = alpha;
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    });
  }
  ctx.globalAlpha = 1;
}

function speckle(ctx: Ctx, rand: Rand, color: string, count: number, alpha: number) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = alpha * rand();
    ctx.fillRect(rand() * PATTERN_PX, rand() * PATTERN_PX, 1 + rand() * 1.5, 1 + rand() * 1.5);
  }
  ctx.globalAlpha = 1;
}

function marble(ctx: Ctx, spec: FloorFinishSpec, rand: Rand) {
  clouds(ctx, rand, spec.color, 24, 0.1, 0.2);
  for (let v = 0; v < 7; v++) {
    let x = rand() * PATTERN_PX;
    let y = rand() * PATTERN_PX;
    let angle = rand() * Math.PI * 2;
    const points: [number, number][] = [[x, y]];
    for (let i = 0; i < 80; i++) {
      angle += (rand() - 0.5) * 0.22;
      x += Math.cos(angle) * 18;
      y += Math.sin(angle) * 18;
      points.push([x, y]);
    }
    for (const [width, alpha] of [[5 + rand() * 6, 0.06], [0.8 + rand() * 1.6, 0.35 + rand() * 0.3]]) {
      ctx.strokeStyle = spec.accent;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = width;
      ctx.beginPath();
      points.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function terrazzo(ctx: Ctx, spec: FloorFinishSpec, rand: Rand) {
  speckle(ctx, rand, spec.accent, 9000, 0.5);
  const chipColors = [spec.accent, shade(spec.accent, 0.35), shade(spec.color, -0.3), "#b4643f", "#ece7dd", "#86998b"];
  for (let i = 0; i < 1500; i++) {
    const size = 3 + rand() ** 2 * 12;
    const corners = 5 + Math.floor(rand() * 3);
    const offsets = Array.from({ length: corners }, (_, k) => {
      const a = (k / corners) * Math.PI * 2 + rand() * 0.6;
      const r = size * (0.6 + rand() * 0.5);
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
    ctx.fillStyle = chipColors[Math.floor(rand() * chipColors.length)];
    wrapped(rand() * PATTERN_PX, rand() * PATTERN_PX, size * 2, (x, y) => {
      ctx.beginPath();
      offsets.forEach(([dx, dy], k) => (k === 0 ? ctx.moveTo(x + dx, y + dy) : ctx.lineTo(x + dx, y + dy)));
      ctx.closePath();
      ctx.fill();
    });
  }
}

function wood(ctx: Ctx, spec: FloorFinishSpec, rand: Rand) {
  const rows = 10;
  const h = PATTERN_PX / rows;
  for (let row = 0; row < rows; row++) {
    const y0 = row * h;
    ctx.fillStyle = shade(spec.color, (rand() - 0.5) * 0.18);
    ctx.fillRect(0, y0, PATTERN_PX, h);
    ctx.strokeStyle = spec.accent;
    for (let g = 0; g < 26; g++) {
      const gy = y0 + rand() * h;
      const wave = 1 + rand() * 3;
      const phase = rand() * Math.PI * 2;
      ctx.globalAlpha = 0.06 + rand() * 0.16;
      ctx.lineWidth = 0.6 + rand() * 1.6;
      ctx.beginPath();
      for (let x = 0; x <= PATTERN_PX; x += 16) {
        const y = Math.min(y0 + h, Math.max(y0, gy + Math.sin((x / PATTERN_PX) * Math.PI * 4 + phase) * wave));
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = shade(spec.accent, -0.4);
    ctx.fillRect(0, y0, PATTERN_PX, 2);
    const joint = ((row * 0.37 + rand() * 0.2) % 1) * PATTERN_PX;
    ctx.fillRect(joint, y0, 2, h);
    ctx.globalAlpha = 1;
  }
}

function tile(ctx: Ctx, spec: FloorFinishSpec, rand: Rand) {
  clouds(ctx, rand, spec.color, 12, 0.08);
  speckle(ctx, rand, spec.accent, 4000, 0.25);
  const grout = 7;
  ctx.fillStyle = spec.accent;
  ctx.fillRect(0, 0, PATTERN_PX, grout / 2);
  ctx.fillRect(0, PATTERN_PX - grout / 2, PATTERN_PX, grout / 2);
  ctx.fillRect(0, 0, grout / 2, PATTERN_PX);
  ctx.fillRect(PATTERN_PX - grout / 2, 0, grout / 2, PATTERN_PX);
}

function polished(ctx: Ctx, spec: FloorFinishSpec, rand: Rand) {
  clouds(ctx, rand, spec.color, 30, 0.18);
  speckle(ctx, rand, spec.accent, 12000, 0.4);
}

export const PAINTERS: Record<FloorFinishSpec["pattern"], (ctx: Ctx, spec: FloorFinishSpec, rand: Rand) => void> = {
  marble,
  terrazzo,
  wood,
  tile,
  polished,
};
