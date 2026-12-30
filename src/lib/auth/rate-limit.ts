interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const DEFAULT_MAX_ATTEMPTS = 10;
const DEFAULT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

export class LoginRateLimiter {
  private readonly attempts = new Map<string, RateLimitEntry>();
  private readonly maxAttempts: number;
  private readonly windowMs: number;

  constructor(
    maxAttempts: number = DEFAULT_MAX_ATTEMPTS,
    windowMs: number = DEFAULT_WINDOW_MS
  ) {
    this.maxAttempts = maxAttempts;
    this.windowMs = windowMs;
  }

  private getKey(ip: string, identifier: string): string {
    return `${ip.trim().toLowerCase()}::${identifier.trim().toLowerCase()}`;
  }

  private cleanup(now: number): void {
    for (const [key, entry] of this.attempts.entries()) {
      if (entry.resetAt <= now) {
        this.attempts.delete(key);
      }
    }
  }

  check(ip: string, identifier: string, now: number = Date.now()): RateLimitResult {
    this.cleanup(now);
    const key = this.getKey(ip, identifier);
    const entry = this.attempts.get(key);

    if (!entry || entry.resetAt <= now) {
      return {
        allowed: true,
        remaining: this.maxAttempts,
        retryAfterSeconds: 0,
      };
    }

    if (entry.count >= this.maxAttempts) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
      };
    }

    return {
      allowed: true,
      remaining: Math.max(0, this.maxAttempts - entry.count),
      retryAfterSeconds: 0,
    };
  }

  recordFailure(
    ip: string,
    identifier: string,
    now: number = Date.now()
  ): RateLimitResult {
    this.cleanup(now);
    const key = this.getKey(ip, identifier);
    const existing = this.attempts.get(key);

    if (!existing || existing.resetAt <= now) {
      const resetAt = now + this.windowMs;
      this.attempts.set(key, {
        count: 1,
        resetAt,
      });
      if (1 >= this.maxAttempts) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)),
        };
      }
      return {
        allowed: true,
        remaining: Math.max(0, this.maxAttempts - 1),
        retryAfterSeconds: 0,
      };
    }

    const updatedCount = existing.count + 1;
    this.attempts.set(key, {
      count: updatedCount,
      resetAt: existing.resetAt,
    });

    if (updatedCount >= this.maxAttempts) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
      };
    }

    return {
      allowed: true,
      remaining: Math.max(0, this.maxAttempts - updatedCount),
      retryAfterSeconds: 0,
    };
  }

  reset(ip: string, identifier: string): void {
    this.attempts.delete(this.getKey(ip, identifier));
  }
}

const globalForRateLimit = globalThis as unknown as {
  loginRateLimiter: LoginRateLimiter | undefined;
};

export const loginRateLimiter =
  globalForRateLimit.loginRateLimiter ?? new LoginRateLimiter();

if (process.env.NODE_ENV !== "production") {
  globalForRateLimit.loginRateLimiter = loginRateLimiter;
}
