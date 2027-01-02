import ExcelJS from "exceljs";

export interface StudentSummaryRow {
  nis: string;
  fullName: string;
  className: string;
  hadir: number;
  terlambat: number;
  izin: number;
  sakit: number;
  alpa: number;
  status?: string;
  checkInTime?: string;
}

export interface TeacherSummaryRow {
  username: string;
  fullName: string;
  hadir: number;
  terlambat: number;
  izin: number;
  sakit: number;
  status?: string;
  checkInTime?: string;
  checkOutTime?: string;
}

export async function generateStudentReportExcel(params: {
  title: string;
  mode: "daily" | "monthly";
  rows: StudentSummaryRow[];
}): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Rekap Siswa");

  sheet.addRow([params.title]).font = { bold: true, size: 13 };
  sheet.addRow([]);

  if (params.mode === "daily") {
    sheet.columns = [
      { key: "nis", width: 15 },
      { key: "fullName", width: 28 },
      { key: "className", width: 12 },
      { key: "status", width: 15 },
      { key: "checkInTime", width: 14 },
    ];
    const header = sheet.addRow(["NIS", "Nama Siswa", "Kelas", "Status", "Jam Masuk"]);
    header.font = { bold: true };
    for (const r of params.rows) {
      sheet.addRow([
        r.nis,
        r.fullName,
        r.className,
        r.status ?? "-",
        r.checkInTime ?? "-",
      ]);
    }
  } else {
    sheet.columns = [
      { key: "nis", width: 15 },
      { key: "fullName", width: 28 },
      { key: "className", width: 12 },
      { key: "hadir", width: 10 },
      { key: "terlambat", width: 12 },
      { key: "izin", width: 10 },
      { key: "sakit", width: 10 },
      { key: "alpa", width: 10 },
      { key: "total", width: 12 },
    ];
    const header = sheet.addRow([
      "NIS",
      "Nama Siswa",
      "Kelas",
      "Hadir",
      "Terlambat",
      "Izin",
      "Sakit",
      "Alpa",
      "Total Tercatat",
    ]);
    header.font = { bold: true };
    for (const r of params.rows) {
      sheet.addRow([
        r.nis,
        r.fullName,
        r.className,
        r.hadir,
        r.terlambat,
        r.izin,
        r.sakit,
        r.alpa,
        r.hadir + r.terlambat + r.izin + r.sakit + r.alpa,
      ]);
    }
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

export async function generateTeacherReportExcel(params: {
  title: string;
  mode: "daily" | "monthly";
  rows: TeacherSummaryRow[];
}): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Rekap Guru");

  sheet.addRow([params.title]).font = { bold: true, size: 13 };
  sheet.addRow([]);

  if (params.mode === "daily") {
    sheet.columns = [
      { key: "username", width: 18 },
      { key: "fullName", width: 28 },
      { key: "status", width: 15 },
      { key: "checkInTime", width: 14 },
      { key: "checkOutTime", width: 14 },
    ];
    const header = sheet.addRow([
      "Username",
      "Nama Guru",
      "Status",
      "Jam Masuk",
      "Jam Pulang",
    ]);
    header.font = { bold: true };
    for (const r of params.rows) {
      sheet.addRow([
        r.username,
        r.fullName,
        r.status ?? "-",
        r.checkInTime ?? "-",
        r.checkOutTime ?? "-",
      ]);
    }
  } else {
    sheet.columns = [
      { key: "username", width: 18 },
      { key: "fullName", width: 28 },
      { key: "hadir", width: 10 },
      { key: "terlambat", width: 12 },
      { key: "izin", width: 10 },
      { key: "sakit", width: 10 },
      { key: "total", width: 12 },
    ];
    const header = sheet.addRow([
      "Username",
      "Nama Guru",
      "Hadir",
      "Terlambat",
      "Izin",
      "Sakit",
      "Total Tercatat",
    ]);
    header.font = { bold: true };
    for (const r of params.rows) {
      sheet.addRow([
        r.username,
        r.fullName,
        r.hadir,
        r.terlambat,
        r.izin,
        r.sakit,
        r.hadir + r.terlambat + r.izin + r.sakit,
      ]);
    }
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
