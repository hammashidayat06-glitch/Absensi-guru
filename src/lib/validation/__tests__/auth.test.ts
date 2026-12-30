import { describe, expect, it } from "vitest";
import { changePasswordSchema, loginSchema } from "../auth";

describe("auth validation schemas", () => {
  it("normalizes identifier to lowercase and trims whitespace", () => {
    const result = loginSchema.safeParse({
      identifier: "  Budi.Santoso@Sekolah.Local ",
      password: "Password123!",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.identifier).toBe("budi.santoso@sekolah.local");
    }
  });

  it("rejects short identifier or missing password", () => {
    expect(loginSchema.safeParse({ identifier: "ab", password: "x" }).success).toBe(
      false
    );
    expect(
      loginSchema.safeParse({ identifier: "admin", password: "" }).success
    ).toBe(false);
  });

  it("validates change password rules", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "OldPassword1!",
        newPassword: "NewPassword1!",
        confirmPassword: "NewPassword1!",
      }).success
    ).toBe(true);

    // Too short
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "OldPassword1!",
        newPassword: "short",
        confirmPassword: "short",
      }).success
    ).toBe(false);

    // Mismatch
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "OldPassword1!",
        newPassword: "NewPassword1!",
        confirmPassword: "DifferentPassword1!",
      }).success
    ).toBe(false);

    // Same as current
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "SamePassword1!",
        newPassword: "SamePassword1!",
        confirmPassword: "SamePassword1!",
      }).success
    ).toBe(false);
  });
});
