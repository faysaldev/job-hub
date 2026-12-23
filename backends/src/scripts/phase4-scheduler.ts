import mongoose from "mongoose";
import connectionToDb from "../config/db";
import applicationService from "../domains/Applications/application.services";
import { purgeAssets } from "../domains/Asset/asset.services";
import { expireInvites } from "../domains/Interviews/interview.invite.services";
import { sendInterviewReminders } from "../domains/Interviews/interview.reminders";
import { sendEventReminders } from "../domains/Events/event.services";
import { expireOffers } from "../domains/Talent/talent.services";
import { flushPush } from "../domains/Notifications/push.services";
import { expireTests } from "../domains/SkillTests/skill-test.services";
import jobService from "../domains/Jobs/job.services";
import { runJobAlerts } from "../domains/SavedJobs/job-alerts.services";
import { runCompanyFollowAlerts } from "../domains/SavedJobs/company-follow.services";
import { eraseClosedAccounts } from "../domains/User/account.services";

/** Every task claims its work in the database, so several servers may run this at once.
 * One failing task never holds back the others. */
export const runScheduledTasks = async () => {
  const tasks: Record<string, () => Promise<unknown>> = {
    published: () => jobService.publishDueJobs(),
    expiredOffers: () => applicationService.expireOffers(),
    interviewReminders: () => sendInterviewReminders(),
    expiredInvites: () => expireInvites(),
    expiredTests: () => expireTests(),
    expiredTalentOffers: () => expireOffers(),
    eventReminders: () => sendEventReminders(),
    alerts: () => runJobAlerts(),
    employerAlerts: () => runCompanyFollowAlerts(),
    erasedAccounts: () => eraseClosedAccounts(),
    removedFiles: () => purgeAssets(),
  };
  const results: Record<string, unknown> = {};
  const failed: string[] = [];
  for (const [name, run] of Object.entries(tasks)) {
    try { results[name] = await run(); }
    catch (error) { failed.push(name); console.error(`Scheduled task "${name}" failed`, error); }
  }
  return { results, failed };
};

const INTERVAL_MS = 5 * 60_000;
/** Run inside the API process. Returns a function that stops it and waits for the current pass. */
export const startScheduler = () => {
  let current: Promise<unknown> | undefined;
  const pass = () => {
    if (!current) current = runScheduledTasks().finally(() => { current = undefined; });
  };
  const first = setTimeout(pass, 10_000);
  const timer = setInterval(pass, INTERVAL_MS);
  return async () => { clearTimeout(first); clearInterval(timer); await current; };
};

/** Or invoke as a one-off job every 5 minutes (SCHEDULER_ENABLED=false on the API). Never an HTTP endpoint. */
if (require.main === module) void (async () => {
  try {
    await connectionToDb();
    const { results, failed } = await runScheduledTasks();
    console.log(JSON.stringify({ ...results, failed }));
    if (failed.length) process.exitCode = 1;
  } catch (error) {
    console.error("Phase 4 scheduler failed", error);
    process.exitCode = 1;
  } finally {
    await flushPush();
    await mongoose.disconnect();
    process.exit();
  }
})();
