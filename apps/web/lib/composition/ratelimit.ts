export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

export interface RateLimitPort {
  checkRateLimit(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult>;
}

export class InMemoryRateLimitPort implements RateLimitPort {
  private windows = new Map<string, { count: number; resetTime: number }>();

  public async checkRateLimit(
    key: string,
    limit: number,
    windowSeconds: number
  ): Promise<RateLimitResult> {
    const now = Date.now();
    const entry = this.windows.get(key);

    if (!entry || entry.resetTime <= now) {
      const resetTime = now + windowSeconds * 1000;
      this.windows.set(key, { count: 1, resetTime });
      return {
        allowed: true,
        remaining: limit - 1,
        resetAt: new Date(resetTime),
      };
    }

    if (entry.count >= limit) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: new Date(entry.resetTime),
      };
    }

    entry.count++;
    return {
      allowed: true,
      remaining: limit - entry.count,
      resetAt: new Date(entry.resetTime),
    };
  }
}
