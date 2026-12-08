import { DoubleSide, MeshStandardMaterial } from "three";

/** Materials for doors, windows and gates: made once per viewer, disposed with it. */
export function createFittingMaterials() {
  return {
    doorFrame: new MeshStandardMaterial({ color: "#f1ece2", roughness: 0.6 }),
    door: new MeshStandardMaterial({ color: "#b38a5e", roughness: 0.55 }),
    mainDoor: new MeshStandardMaterial({ color: "#5a3a24", roughness: 0.45 }),
    windowFrame: new MeshStandardMaterial({ color: "#3b4045", roughness: 0.4, metalness: 0.4 }),
    glass: new MeshStandardMaterial({
      color: "#b8d4e0",
      roughness: 0.05,
      metalness: 0.3,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: DoubleSide,
    }),
    gate: new MeshStandardMaterial({ color: "#2e3236", roughness: 0.5, metalness: 0.6 }),
    handle: new MeshStandardMaterial({ color: "#c9b27c", roughness: 0.25, metalness: 0.9 }),
  };
}

export type FittingMaterials = ReturnType<typeof createFittingMaterials>;

export function disposeFittingMaterials(m: FittingMaterials) {
  Object.values(m).forEach((material) => material.dispose());
}
