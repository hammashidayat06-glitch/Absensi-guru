import { describe, expect, it } from "vitest";
import {
  determineArrivalStatus,
  getLocalDateString,
  getLocalTimeString,
  getMonthDateRange,
} from "../date";

describe("date helpers", () => {
  it("determines HADIR vs TERLAMBAT accurately", () => {
    expect(determineArrivalStatus("06:55", "07:15")).toBe("HADIR");
    expect(determineArrivalStatus("07:15", "07:15")).toBe("HADIR");
    expect(determineArrivalStatus("07:16", "07:15")).toBe("TERLAMBAT");
  });

  it("formats UTC timestamp in Asia/Jakarta timezone", () => {
    // 2027-01-01 23:30 UTC is 2027-01-02 06:30 WIB
    const utcDate = new Date("2027-01-01T23:30:00Z");
    expect(getLocalDateString(utcDate, "Asia/Jakarta")).toBe("2027-01-02");
    expect(getLocalTimeString(utcDate, "Asia/Jakarta")).toBe("06:30");
  });

  it("computes month date range including leap years", () => {
    expect(getMonthDateRange("2027-01")).toEqual({
      startDate: "2027-01-01",
      endDate: "2027-01-31",
    });
    expect(getMonthDateRange("2028-02")).toEqual({
      startDate: "2028-02-01",
      endDate: "2028-02-29",
    });
  });
});
