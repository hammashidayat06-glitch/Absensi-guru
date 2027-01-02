import ExcelJS from "exceljs";
import { normalizePhoneNumber } from "@/lib/validation/domain";

export interface ParsedStudentRow {
  rowNumber: number;
  nis: string;
  fullName: string;
  className: string;
  parentName: string | null;
  parentPhone: string | null;
  parentConsent: boolean;
}

export async function generateStudentImportTemplate(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Siswa");

  sheet.columns = [
    { header: "NIS", key: "nis", width: 16 },
    { header: "Nama", key: "fullName", width: 28 },
    { header: "Kelas", key: "className", width: 12 },
    { header: "Nama Orang Tua", key: "parentName", width: 24 },
    { header: "No WA Orang Tua", key: "parentPhone", width: 20 },
    { header: "Persetujuan WA (Ya/Tidak)", key: "parentConsent", width: 24 },
  ];

  sheet.getRow(1).font = { bold: true };
  sheet.addRow({
    nis: "2026101",
    fullName: "Contoh Siswa",
    className: "7A",
    parentName: "Bpk. Ahmad",
    parentPhone: "081234567890",
    parentConsent: "Ya",
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

function cellToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") {
    if ("text" in value && typeof value.text === "string") return value.text.trim();
    if ("result" in value && value.result !== undefined) return String(value.result).trim();
    return "";
  }
  return String(value).trim();
}

export async function parseStudentsExcelBuffer(
  buffer: Buffer
): Promise<{ rows: ParsedStudentRow[]; errors: { rowNumber: number; message: string }[] }> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);

  const sheet = workbook.worksheets[0];
  if (!sheet) {
    return {
      rows: [],
      errors: [{ rowNumber: 0, message: "File Excel tidak memiliki sheet." }],
    };
  }

  const rows: ParsedStudentRow[] = [];
  const errors: { rowNumber: number; message: string }[] = [];

  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return; // header row

    const nis = cellToString(row.getCell(1).value);
    const fullName = cellToString(row.getCell(2).value);
    const className = cellToString(row.getCell(3).value);
    const parentName = cellToString(row.getCell(4).value) || null;
    const rawPhone = cellToString(row.getCell(5).value);
    const rawConsent = cellToString(row.getCell(6).value).toLowerCase();

    if (!nis && !fullName && !className) {
      return; // skip blank row
    }

    if (!nis || !fullName || !className) {
      errors.push({
        rowNumber,
        message: "Kolom NIS, Nama, dan Kelas wajib diisi.",
      });
      return;
    }

    const parentPhone = rawPhone ? normalizePhoneNumber(rawPhone) : null;
    const parentConsent =
      rawConsent === "ya" ||
      rawConsent === "yes" ||
      rawConsent === "true" ||
      rawConsent === "1";

    rows.push({
      rowNumber,
      nis,
      fullName,
      className,
      parentName,
      parentPhone,
      parentConsent,
    });
  });

  return { rows, errors };
}
