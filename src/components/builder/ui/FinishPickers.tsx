"use client";

import {
  FLOOR_FINISHES,
  FLOOR_FINISH_IDS,
  PAINTS,
  PAINT_IDS,
  type FloorFinishId,
  type PaintId,
} from "@/catalog/finishes";

/** A small CSS impression of each floor pattern for the picker. */
function floorPreview(id: FloorFinishId): string {
  const { color, accent, pattern } = FLOOR_FINISHES[id];
  switch (pattern) {
    case "wood":
      return `repeating-linear-gradient(0deg, ${color} 0 9px, ${accent} 9px 10px)`;
    case "tile":
      return `linear-gradient(${accent} 1px, transparent 1px) 0 0 / 14px 14px, linear-gradient(90deg, ${accent} 1px, ${color} 1px) 0 0 / 14px 14px`;
    case "terrazzo":
      return `radial-gradient(${accent} 1.5px, transparent 2px) 0 0 / 7px 7px, radial-gradient(#b4643f 1px, transparent 1.5px) 3px 4px / 11px 11px, ${color}`;
    case "marble":
      return `linear-gradient(135deg, transparent 45%, ${accent}66 48%, transparent 52%), ${color}`;
    default:
      return color;
  }
}

interface PickerProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
}

export function FloorFinishPicker({ value, onChange }: PickerProps<FloorFinishId>) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {FLOOR_FINISH_IDS.map((id) => (
        <button
          key={id}
          type="button"
          title={FLOOR_FINISHES[id].label}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`overflow-hidden rounded-md border text-left ${value === id ? "border-zinc-900 ring-1 ring-zinc-900" : "border-zinc-200 hover:border-zinc-400"}`}
        >
          <span className="block h-9" style={{ background: floorPreview(id) }} />
          <span className="block truncate px-1.5 py-1 text-[10px] leading-3 text-zinc-700">
            {FLOOR_FINISHES[id].label}
          </span>
        </button>
      ))}
    </div>
  );
}

export function PaintPicker({ value, onChange }: PickerProps<PaintId>) {
  return (
    <div className="flex flex-wrap gap-2">
      {PAINT_IDS.map((id) => (
        <button
          key={id}
          type="button"
          title={PAINTS[id].label}
          aria-label={PAINTS[id].label}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`h-7 w-7 rounded-full border border-black/10 ${value === id ? "ring-2 ring-zinc-900 ring-offset-2" : ""}`}
          style={{ background: PAINTS[id].color }}
        />
      ))}
    </div>
  );
}
