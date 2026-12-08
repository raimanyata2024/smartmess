import { describe, expect, it } from "vitest";
import { must } from "@/lib/utils";

describe("must", () => {
  it("returns values that exist, including falsy ones", () => {
    expect(must(0, "count")).toBe(0);
    expect(must("", "text")).toBe("");
    expect(must({ id: "u1" }, "user")).toEqual({ id: "u1" });
  });

  it("throws a clear error naming what was missing", () => {
    expect(() => must(undefined, "user")).toThrow("user not found");
    expect(() => must(null, "dish")).toThrow("dish not found");
  });
});
