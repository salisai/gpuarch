import { describe, expect, it } from "vitest";

import { fitCamera, flightSeconds, interpolateCamera } from "@/components/explorer/useCamera";
import { cameraTiming, motionTokens } from "@/config/motion";

const base = motionTokens.camera.visualDuration;

describe("flightSeconds", () => {
  it("uses the base duration for a tiny move", () => {
    expect(flightSeconds({ cx: 0, cy: 0, z: 1 }, { cx: 1, cy: 0, z: 1 })).toBeCloseTo(base, 2);
  });

  it("grows with the zoom ratio, symmetrically for in and out", () => {
    const a = { cx: 0, cy: 0, z: 1 };
    const oneLevel = flightSeconds(a, { cx: 0, cy: 0, z: 0.25 });
    const deep = flightSeconds(a, { cx: 0, cy: 0, z: 0.004 });
    expect(oneLevel).toBeGreaterThan(base);
    expect(deep).toBeGreaterThan(oneLevel);
    expect(flightSeconds({ cx: 0, cy: 0, z: 0.25 }, a)).toBeCloseTo(oneLevel, 9);
  });

  it("never exceeds the cap", () => {
    expect(flightSeconds({ cx: 0, cy: 0, z: 1 }, { cx: 1e6, cy: 0, z: 1e-9 })).toBe(cameraTiming.max);
  });
});

describe("interpolateCamera", () => {
  it("hits both ends exactly", () => {
    const a = { cx: 10, cy: 20, z: 2 };
    const b = { cx: 100, cy: -50, z: 0.1 };
    expect(interpolateCamera(a, b, 0)).toEqual(a);
    const end = interpolateCamera(a, b, 1);
    expect(end.cx).toBeCloseTo(b.cx, 9);
    expect(end.cy).toBeCloseTo(b.cy, 9);
    expect(end.z).toBeCloseTo(b.z, 9);
  });
});

describe("fitCamera", () => {
  it("centres the rect in the area left by the insets", () => {
    const c = fitCamera({ x: 0, y: 0, w: 100, h: 100 }, { w: 1000, h: 1000 }, { top: 100, right: 0, bottom: 0, left: 0 }, 0);
    expect(c.z).toBeCloseTo(100 / 900, 9);
    // The visible area is shifted down by 50 px, so the camera centre moves up by 50 px in world units.
    expect(c.cy).toBeCloseTo(50 - 50 * c.z, 9);
  });
});
