import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "../password";

describe("password helpers", () => {
  it("hashes and verifies matching password", async () => {
    const hash = await hashPassword("Rahasia123!");
    expect(hash).not.toBe("Rahasia123!");
    expect(hash.startsWith("$2")).toBe(true);
    expect(await verifyPassword("Rahasia123!", hash)).toBe(true);
  });

  it("rejects wrong password or empty input", async () => {
    const hash = await hashPassword("Rahasia123!");
    expect(await verifyPassword("Salah123!", hash)).toBe(false);
    expect(await verifyPassword("", hash)).toBe(false);
    expect(await verifyPassword("Rahasia123!", "")).toBe(false);
  });
});
