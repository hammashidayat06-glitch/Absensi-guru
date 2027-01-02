const DEFAULT_TIMEZONE = "Asia/Jakarta";

export function getSchoolTimezone(): string {
  return process.env.SCHOOL_TIMEZONE?.trim() || DEFAULT_TIMEZONE;
}

export function getLocalDateString(
  date: Date = new Date(),
  timeZone: string = getSchoolTimezone()
): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function getLocalTimeString(
  date: Date = new Date(),
  timeZone: string = getSchoolTimezone()
): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const hour = parts.find((p) => p.type === "hour")?.value ?? "00";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  return `${hour === "24" ? "00" : hour}:${minute}`;
}

export function getLocalMonthString(
  date: Date = new Date(),
  timeZone: string = getSchoolTimezone()
): string {
  return getLocalDateString(date, timeZone).slice(0, 7);
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map((part) => Number(part));
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

export function determineArrivalStatus(
  actualTimeHHmm: string,
  lateThresholdHHmm: string
): "HADIR" | "TERLAMBAT" {
  return timeToMinutes(actualTimeHHmm) > timeToMinutes(lateThresholdHHmm)
    ? "TERLAMBAT"
    : "HADIR";
}

export function isValidDateString(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function isValidMonthString(value: string): boolean {
  return /^\d{4}-\d{2}$/.test(value);
}

export function formatIndonesianDate(dateStr: string): string {
  if (!isValidDateString(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function getMonthDateRange(monthStr: string): {
  startDate: string;
  endDate: string;
} {
  const [year, month] = monthStr.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const mm = String(month).padStart(2, "0");
  return {
    startDate: `${year}-${mm}-01`,
    endDate: `${year}-${mm}-${String(lastDay).padStart(2, "0")}`,
  };
}
