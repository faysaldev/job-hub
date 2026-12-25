import connectionToDb from "./config/db";
import { PORT, BACKEND_IP } from "./config/ENV";
import setUpSocketIO from "./config/socketio";
import { replacePhoneIndex } from "./domains/User/phone.index";
import { assertAuthSecrets } from "./domains/Auth/auth.token.services";
import app from "./server";
import http from "node:http";
import mongoose from "mongoose";
import redis from "./config/redis";
import { getIO } from "./config/realtime";
import { startScheduler } from "./scripts/phase4-scheduler";
import { assertMailConfigured, verifyMailConnection } from "./lib/mail.service";
import { startMailOutboxWorker } from "./lib/mail.outbox";

let stopScheduler: (() => Promise<void>) | undefined;
let stopping = false;
/** Finish requests in progress before exiting, so a deploy never cuts off a payment or upload. */
const shutdown = async (signal: string) => {
  if (stopping) return;
  stopping = true;
  console.info(`[JobHub] ${signal} received; shutting down`);
  setTimeout(() => { console.error("[JobHub] shutdown timed out"); process.exit(1); }, 9_000).unref();
  // Closes chat connections and stops new requests; resolves once open requests are done.
  await getIO()?.close();
  await stopScheduler?.();
  await mongoose.disconnect();
  redis.disconnect();
  process.exit(0);
};
// Registered first: in a container, a signal without a handler is ignored, even during startup.
for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, () => void shutdown(signal));

/** Do not accept HTTP or Socket.IO requests before the database is ready. */
const main = async () => {
  assertAuthSecrets();
  if (process.env.NODE_ENV === "production" || process.env.MAIL_REQUIRED === "true") assertMailConfigured();
  await connectionToDb();
  await replacePhoneIndex();
  if (process.env.MAIL_VERIFY_ON_STARTUP === "true") await verifyMailConnection();
  startMailOutboxWorker();
  const server = http.createServer(app);
  setUpSocketIO(server);
  const port = PORT || 3001;
  server.listen(port, BACKEND_IP || "0.0.0.0", () => {
    console.info(`[JobHub] HTTP & Socket.IO server listening on ${port}`);
  });
  // Job publishing, alerts and clean-up. Set to "false" when a separate cron runs phase4:scheduler.
  if (process.env.SCHEDULER_ENABLED !== "false") stopScheduler = startScheduler();
};
void main().catch((error) => {
  console.error("JobHub startup failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
