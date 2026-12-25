import type { MascotInstance } from "@artxds/widget-kit";

const instances = new Set<MascotInstance>();

export function registerMascotInstance(instance: MascotInstance): () => void {
  instances.add(instance);
  return () => {
    instances.delete(instance);
  };
}

export function getMascotInstances(): MascotInstance[] {
  return [...instances];
}
