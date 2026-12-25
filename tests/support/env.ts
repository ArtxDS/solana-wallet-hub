import { afterEach, beforeEach } from "vitest";

export function isolateEnv(): void {
  const original = process.env;

  beforeEach(() => {
    process.env = { ...original };
  });

  afterEach(() => {
    process.env = original;
  });
}
