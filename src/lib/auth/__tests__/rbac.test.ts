import { describe, expect, it } from "vitest";
import { getNavItemsForRoles, hasAnyRole, hasRole } from "../rbac";

describe("rbac helpers", () => {
  it("checks single and multiple roles accurately", () => {
    const roles = ["GURU", "WALI_KELAS"] as const;
    expect(hasRole(roles, "GURU")).toBe(true);
    expect(hasRole(roles, "WALI_KELAS")).toBe(true);
    expect(hasRole(roles, "ADMIN")).toBe(false);
    expect(hasAnyRole(roles, ["ADMIN", "WALI_KELAS"])).toBe(true);
    expect(hasAnyRole(roles, ["ADMIN", "KEPALA_SEKOLAH"])).toBe(false);
  });

  it("filters nav items for multi-role user", () => {
    const navIds = getNavItemsForRoles(["GURU", "WALI_KELAS"]).map((i) => i.id);
    expect(navIds).toContain("dashboard");
    expect(navIds).toContain("absen-guru");
    expect(navIds).toContain("absen-kelas");
    expect(navIds).toContain("kartu-qr");
    expect(navIds).toContain("laporan");
    expect(navIds).toContain("change-password");
    expect(navIds).not.toContain("master-guru");
    expect(navIds).not.toContain("master-siswa");
    expect(navIds).not.toContain("scan-qr");
    expect(navIds).not.toContain("notifikasi-wa");
    expect(navIds).not.toContain("pengaturan");
  });

  it("gives admin access to management and monitoring modules", () => {
    const navIds = getNavItemsForRoles(["ADMIN"]).map((i) => i.id);
    expect(navIds).toContain("master-guru");
    expect(navIds).toContain("master-kelas");
    expect(navIds).toContain("master-siswa");
    expect(navIds).toContain("pengaturan");
    expect(navIds).toContain("notifikasi-wa");
    expect(navIds).toContain("laporan");
    expect(navIds).toContain("scan-qr");
    expect(navIds).toContain("absen-guru");
  });
});
