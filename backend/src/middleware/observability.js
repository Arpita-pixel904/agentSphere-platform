import crypto from "node:crypto";

export const telemetryMetrics = {
  totalRequests: 0,
  errorResponses: 0,
  blockedPolicyRuns: 0,
  avgLatencyMs: 0,
  _latencySamples: [],
};

export function requestTracer(req, res, next) {
  const requestId = req.header("x-request-id") || `req-${crypto.randomUUID().slice(0, 8)}`;
  const start = Date.now();

  req.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);

  res.on("finish", () => {
    const durationMs = Date.now() - start;
    telemetryMetrics.totalRequests += 1;
    if (res.statusCode >= 400) {
      telemetryMetrics.errorResponses += 1;
    }

    telemetryMetrics._latencySamples.push(durationMs);
    if (telemetryMetrics._latencySamples.length > 100) {
      telemetryMetrics._latencySamples.shift();
    }
    const sum = telemetryMetrics._latencySamples.reduce((a, b) => a + b, 0);
    telemetryMetrics.avgLatencyMs = Math.round(sum / telemetryMetrics._latencySamples.length);
  });

  next();
}