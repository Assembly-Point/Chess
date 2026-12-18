import { describe, expect, it } from "vitest";
import { fovForAspect } from "./fov";

describe("3D view field of view", () => {
  it("keeps the landscape framing when the window is wide", () => {
    expect(fovForAspect(16 / 9)).toBe(50);
  });

  it("widens the vertical angle on a portrait phone so the same width stays in view", () => {
    const aspect = 390 / 844;
    const fov = fovForAspect(aspect);
    expect(fov).toBeGreaterThan(80);
    expect(fov).toBeLessThan(120);
    // Same horizontal half-angle as the landscape framing.
    const horizontal = 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * aspect) * 180 / Math.PI;
    expect(horizontal).toBeCloseTo(2 * Math.atan(Math.tan((50 * Math.PI) / 360)) * 180 / Math.PI, 6);
  });
});
