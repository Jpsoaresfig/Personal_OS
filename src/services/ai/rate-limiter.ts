import type { ProviderLimits } from "@/services/ai/types";

type Bucket = {
  tokens: number;
  lastRefill: number;
};

/** In-memory per-instance token bucket. Best-effort on serverless (resets on cold start). */
const minuteBuckets = new Map<string, Bucket>();

/** Authoritative quota reported by the provider for the current window. */
const providerQuota = new Map<
  string,
  { remaining: number | null; resetAt: number | null }
>();

function now() {
  return Date.now();
}

function refill(bucket: Bucket, refillPerMs: number, capacity: number) {
  const elapsed = now() - bucket.lastRefill;
  bucket.tokens = Math.min(capacity, bucket.tokens + elapsed * refillPerMs);
  bucket.lastRefill = now();
}

/**
 * Best-effort rate limiter. Per-minute limits are enforced in-memory; the
 * authoritative daily quota comes from the provider response headers
 * (X-RateLimit-*). Daily usage is persisted in ai_memory to survive cold starts.
 */
export class RateLimiter {
  private readonly instanceId = Math.random().toString(36).slice(2, 8);

  constructor(private readonly limits: ProviderLimits) {}

  acquire(
    userId: string,
    model: string
  ): { allowed: boolean; retryAfterMs?: number } {
    const key = `${userId}:${model}`;
    const capacity = this.limits.requestsPerMinute;
    const refillPerMs = capacity / 60_000;

    const bucket = minuteBuckets.get(key) ?? {
      tokens: capacity,
      lastRefill: now(),
    };
    refill(bucket, refillPerMs, capacity);

    const headroomTokens = Math.max(1, Math.floor(capacity * this.limits.headroom));
    const usableCapacity = capacity - headroomTokens;

    if (bucket.tokens >= 1 && bucket.tokens <= capacity - headroomTokens + 1) {
      bucket.tokens -= 1;
      minuteBuckets.set(key, bucket);
    } else {
      // Allow up to headroom overflow but cap at usableCapacity.
      if (bucket.tokens > usableCapacity) {
        bucket.tokens -= 1;
        minuteBuckets.set(key, bucket);
      } else {
        const waitMs = Math.max(
          1000,
          Math.ceil(((1 - bucket.tokens) / refillPerMs) * 1.5)
        );
        minuteBuckets.set(key, bucket);
        return { allowed: false, retryAfterMs: waitMs };
      }
    }

    // Respect authoritative provider quota (e.g. free tier daily limit).
    const quota = providerQuota.get(model);
    if (quota && quota.remaining != null) {
      if (quota.remaining <= 0) {
        const retryAfterMs = quota.resetAt ? Math.max(60_000, quota.resetAt - now()) : 60_000;
        return { allowed: false, retryAfterMs };
      }
    }

    return { allowed: true };
  }

  /** Parse provider rate-limit headers after a request. */
  recordResponse(model: string, headers: Headers) {
    const remaining = headers.get("x-ratelimit-remaining-requests");
    const reset = headers.get("x-ratelimit-reset-requests");
    const retryAfter = headers.get("retry-after");

    if (remaining !== null) {
      providerQuota.set(model, {
        remaining: parseInt(remaining, 10) || null,
        resetAt: reset ? now() + parseInt(reset, 10) * 1000 : null,
      });
    }
    if (retryAfter !== null) {
      const secs = parseInt(retryAfter, 10);
      if (!Number.isNaN(secs)) {
        providerQuota.set(model, { remaining: 0, resetAt: now() + secs * 1000 });
      }
    }
  }

  get providerQuota() {
    return providerQuota;
  }
}

export const FREE_MODEL_LIMITS: ProviderLimits = {
  requestsPerMinute: 20,
  requestsPerDay: 50,
  headroom: 0.1,
};

export const PAID_MODEL_LIMITS: ProviderLimits = {
  requestsPerMinute: 60,
  requestsPerDay: 2000,
  headroom: 0,
};

export function isFreeModel(model: string) {
  return model.includes("free") || model.startsWith(":free");
}
