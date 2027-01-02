import { describe, expect, it } from "vitest";
import {
  generateStudentImportTemplate,
  parseStudentsExcelBuffer,
} from "../students";
import {
  generateStudentReportExcel,
  generateTeacherReportExcel,
} from "../reports";

describe("excel helpers", () => {
  it("generates student import template and parses it back cleanly", async () => {
    const buffer = await generateStudentImportTemplate();
    expect(buffer.byteLength).toBeGreaterThan(0);

    const parsed = await parseStudentsExcelBuffer(buffer);
    expect(parsed.errors).toHaveLength(0);
    expect(parsed.rows).toHaveLength(1);
    expect(parsed.rows[0].nis).toBe("2026101");
    expect(parsed.rows[0].parentPhone).toBe("6281234567890");
    expect(parsed.rows[0].parentConsent).toBe(true);
  });

  it("generates student and teacher Excel report buffers", async () => {
    const studentReport = await generateStudentReportExcel({
      title: "Rekap Siswa Jan 2027",
      mode: "monthly",
      rows: [
        {
          nis: "2026001",
          fullName: "Ahmad Fauzan",
          className: "7A",
          hadir: 18,
          terlambat: 2,
          izin: 0,
          sakit: 1,
          alpa: 0,
        },
      ],
    });
    expect(studentReport.byteLength).toBeGreaterThan(0);

    const teacherReport = await generateTeacherReportExcel({
      title: "Rekap Guru Jan 2027",
      mode: "daily",
      rows: [
        {
          username: "budi.santoso",
          fullName: "Budi Santoso, S.Pd.",
          hadir: 1,
          terlambat: 0,
          izin: 0,
          sakit: 0,
          status: "HADIR",
          checkInTime: "06:50",
          checkOutTime: "15:05",
        },
      ],
    });
    expect(teacherReport.byteLength).toBeGreaterThan(0);
  });
});
