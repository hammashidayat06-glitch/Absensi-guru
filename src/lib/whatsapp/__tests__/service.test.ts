import { describe, expect, it } from "vitest";
import { formatAttendanceMessage } from "../service";

describe("whatsapp message formatting", () => {
  it("matches exact PRD template", () => {
    const message = formatAttendanceMessage("Ahmad Fauzan", "7A", "06:52");
    expect(message).toBe(
      "Yth. Bapak/Ibu, ananda Ahmad Fauzan (7A) telah hadir di sekolah pukul 06:52."
    );
  });
});
