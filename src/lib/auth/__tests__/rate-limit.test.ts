import { describe, expect, it } from "vitest";
import { LoginRateLimiter } from "../rate-limit";

describe("LoginRateLimiter", () => {
  it("blocks after reaching max failed attempts and resets on success", () => {
    const limiter = new LoginRateLimiter(3, 60_000);
    const now = 1_000_000;

    expect(limiter.check("127.0.0.1", "admin", now).allowed).toBe(true);
    expect(limiter.recordFailure("127.0.0.1", "admin", now).allowed).toBe(true);
    expect(limiter.recordFailure("127.0.0.1", "admin", now).allowed).toBe(true);

    const third = limiter.recordFailure("127.0.0.1", "admin", now);
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSeconds).toBe(60);
    expect(limiter.check("127.0.0.1", "admin", now).allowed).toBe(false);

    // Different identifier is unaffected
    expect(limiter.check("127.0.0.1", "guru1", now).allowed).toBe(true);

    // Reset restores access
    limiter.reset("127.0.0.1", "admin");
    expect(limiter.check("127.0.0.1", "admin", now).allowed).toBe(true);
  });

  it("allows attempts again after window expires", () => {
    const limiter = new LoginRateLimiter(1, 10_000);
    const start = 5_000;

    expect(limiter.recordFailure("10.0.0.1", "budi", start).allowed).toBe(false);
    expect(limiter.check("10.0.0.1", "budi", start + 9_999).allowed).toBe(false);
    expect(limiter.check("10.0.0.1", "budi", start + 10_000).allowed).toBe(true);
  });
});
