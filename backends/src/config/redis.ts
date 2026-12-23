import Redis from "ioredis";

// The cache is optional: during an outage commands must fail at once, not queue
// until reconnection, so callers fall back to MongoDB without stalling requests.
const options = {
  lazyConnect: true,
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
  commandTimeout: 2000,
  retryStrategy: (attempt: number) => Math.min(attempt * 500, 5000),
};
const redisConfig = {
  host: process.env.REDIS_HOST || "localhost",
  port: Number(process.env.REDIS_PORT || 6379),
  password: process.env.REDIS_PASSWORD || undefined,
  db: Number(process.env.REDIS_DB || 0),
  ...options,
};
const rawUrl = process.env.REDIS_URL;
const redisUrl = rawUrl?.startsWith("redis://") && rawUrl.includes("upstash.io")
  ? rawUrl.replace(/^redis:\/\//, "rediss://")
  : rawUrl;

const redis = redisUrl
  ? new Redis(redisUrl, options)
  : new Redis(redisConfig);
redis.on("error", () => { /* cache is optional; avoid leaking connection details */ });
redis.connect().catch(() => { /* reconnect strategy handles transient failures */ });
export default redis;

/** Forget cached pages of a chat after it changes. */
export const invalidateMessages = async (conversationId: string) => {
  try { await redis.incr(`messages:${conversationId}:version`); } catch { /* the cache expires on its own */ }
};
