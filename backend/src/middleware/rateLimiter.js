const windowBuckets = new Map();

export function createTenantRateLimiter({
  windowMs = 60_000,
  maxRequests = Number(process.env.DEFAULT_RATE_LIMIT_PER_MIN) || 60,
} = {}) {
  return function tenantRateLimiter(req, res, next) {
    const key = req.header("x-tenant-id") || req.ip || "anonymous";
    const now = Date.now();

    let bucket = windowBuckets.get(key);
    if (!bucket || now - bucket.windowStart >= windowMs) {
      bucket = { windowStart: now, count: 0 };
      windowBuckets.set(key, bucket);
    }

    bucket.count += 1;
    const remaining = Math.max(0, maxRequests - bucket.count);
    const resetSeconds = Math.ceil((bucket.windowStart + windowMs - now) / 1000);

    res.setHeader("X-RateLimit-Limit", String(maxRequests));
    res.setHeader("X-RateLimit-Remaining", String(remaining));
    res.setHeader("X-RateLimit-Reset", String(resetSeconds));

    if (bucket.count > maxRequests) {
      return res.status(429).json({
        error: "RATE_LIMIT_EXCEEDED",
        message: `Tenant rate limit (${maxRequests} requests/min) exceeded. Retry in ${resetSeconds}s.`,
      });
    }

    next();
  };
}

export function resetRateLimitBuckets() {
  windowBuckets.clear();
}