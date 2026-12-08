"use client";

import { useId, useState } from "react";

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
}

const format = (v: number) => String(Math.round(v * 1000) / 1000);

/**
 * A number input that applies every valid value as you type and falls back to the last valid
 * value when you leave it, so a half-typed number never reaches the design.
 */
export function NumberField({ label, value, onChange, min, max, step = 0.1, unit = "m" }: NumberFieldProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);

  const handleChange = (text: string) => {
    setDraft(text);
    const parsed = Number(text);
    if (text.trim() !== "" && Number.isFinite(parsed) && parsed >= min && parsed <= max) onChange(parsed);
  };

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-medium text-zinc-600">
        {label}
      </label>
      <div className="flex items-center rounded-md border border-zinc-300 bg-white focus-within:border-zinc-900 focus-within:ring-1 focus-within:ring-zinc-900">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={draft ?? format(value)}
          onFocus={() => setDraft(format(value))}
          onBlur={() => setDraft(null)}
          onChange={(e) => handleChange(e.target.value)}
          className="w-full rounded-md bg-transparent px-2.5 py-1.5 text-sm text-zinc-900 outline-none"
        />
        {unit && <span className="pr-2.5 text-xs text-zinc-400">{unit}</span>}
      </div>
    </div>
  );
}
