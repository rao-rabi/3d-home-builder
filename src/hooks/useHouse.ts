"use client";

import { useDesignStore } from "@/state/design-store";
import { generateHouse } from "@/engine/house";
import type { HouseDesign } from "@/types/design.types";
import type { GenerateResult } from "@/types/model.types";

let cached: { design: HouseDesign; result: GenerateResult } | null = null;

/** Generates once per design change, however many components ask. */
function generateCached(design: HouseDesign): GenerateResult {
  if (cached?.design !== design) cached = { design, result: generateHouse(design) };
  return cached.result;
}

/** The generated house and its issues for the current design. */
export function useHouse(): GenerateResult {
  const design = useDesignStore((s) => s.design);
  return generateCached(design);
}
