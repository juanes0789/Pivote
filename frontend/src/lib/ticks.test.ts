import { describe, expect, it } from "vitest";
import { niceTicks } from "./ticks";

describe("niceTicks", () => {
  it("pasos redondos que cubren el máximo", () => {
    expect(niceTicks(62.5)).toEqual([0, 10, 20, 30, 40, 50, 60, 70]);
    expect(niceTicks(4)).toEqual([0, 1, 2, 3, 4]);
    expect(niceTicks(500)).toEqual([0, 100, 200, 300, 400, 500]);
  });
  it("valores pequeños", () => {
    const t = niceTicks(0.6);
    expect(t[0]).toBe(0);
    expect(t[t.length - 1]).toBeGreaterThanOrEqual(0.6);
    expect(t.length).toBeGreaterThanOrEqual(4);
    t.forEach((v) => expect(Math.abs(v * 10 - Math.round(v * 10))).toBeLessThan(1e-9));
  });
});
