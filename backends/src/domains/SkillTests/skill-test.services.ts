import { randomInt } from "node:crypto";
import { Types } from "mongoose";
import { AppError } from "../../lib/errors";
import { assertId } from "../../lib/query";
import { skillKey } from "../../lib/skills";
import Application from "../Applications/application.model";
import { requireMonthlyAllowance, startOfMonth, withCompanyQuotaLock } from "../Billing/billing.entitlements";
import { companyForActor } from "../Company/company.access";
import Job from "../Jobs/job.model";
import { jobOwnerFilter } from "../Jobs/job.lifecycle";
import { createNotification } from "../Notifications/notifications.service";
import Seeker from "../Seeker/seeker.model";
import { addActivityLogService } from "../Seeker/seeker.services";
import SkillTest, { ISkillTest, ITestAttempt, TestAttempt, TestQuestion } from "./skill-test.model";
import type { TestInput } from "./skill-test.validation";

const DAY = 86_400_000;
const RETAKE_AFTER = 7 * DAY;
const INVITE_FOR = 14 * DAY;
/** The last answers may arrive a little late on a slow connection. */
const GRACE_MS = 30_000;
type Actor = { _id: string; role: string };

/** Staff write the tests that give badges; a company writes its own for its applicants. */
const ownerOf = async (actor: Actor) => actor.role === "admin" ? { scope: "site" as const } :
  { scope: "company" as const, companyId: (await companyForActor(actor._id, "applications")).company._id };
const shuffled = <T>(items: T[]) => {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) { const j = randomInt(i + 1); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
};
/** A random set of questions with the answers in random order, so notes shared by others help less. */
export const drawQuestions = (test: Pick<ISkillTest, "questions" | "questionsPerAttempt">): TestQuestion[] =>
  shuffled(test.questions).slice(0, test.questionsPerAttempt || test.questions.length).map(({ text, options, correct }) => {
    const order = shuffled(options.map((_option, index) => index));
    return { text, options: order.map((index) => options[index]), correct: order.indexOf(correct) };
  });
export const gradeAnswers = (questions: TestQuestion[], answers: (number | null)[], passPercent: number) => {
  const right = questions.filter((question, index) => answers[index] === question.correct).length;
  const score = Math.round((right / questions.length) * 100);
  // Compare the exact share: 69.6% must not pass a 70% test because it is shown as 70.
  return { score, passed: (right / questions.length) * 100 >= passPercent };
};
const listed = (test: ISkillTest) => ({ _id: test._id, title: test.title, skill: test.skill, description: test.description, status: test.status,
  timeLimitMinutes: test.timeLimitMinutes, passPercent: test.passPercent, questionCount: test.questionsPerAttempt || test.questions.length, updatedAt: test.updatedAt });

export const publishedTests = async () =>
  (await SkillTest.find({ scope: "site", status: "published" }).sort({ skill: 1, title: 1 }).limit(200).lean<ISkillTest[]>()).map(listed);

export const manageList = async (actor: Actor) => {
  const tests = await SkillTest.find(await ownerOf(actor)).sort({ createdAt: -1 }).limit(200).lean<ISkillTest[]>();
  const counts = await TestAttempt.aggregate<{ _id: Types.ObjectId; sent: number; taken: number; passed: number }>([
    { $match: { testId: { $in: tests.map((test) => test._id) } } },
    { $group: { _id: "$testId", sent: { $sum: 1 }, taken: { $sum: { $cond: [{ $eq: ["$status", "submitted"] }, 1, 0] } }, passed: { $sum: { $cond: ["$passed", 1, 0] } } } }]);
  const byTest = new Map(counts.map((row) => [String(row._id), row]));
  return tests.map((test) => ({ ...listed(test), questionCount: test.questions.length, sent: byTest.get(String(test._id))?.sent || 0, taken: byTest.get(String(test._id))?.taken || 0, passed: byTest.get(String(test._id))?.passed || 0 }));
};
/** The newest tests sent to applicants, with how each one went. */
export const latestResults = async (actor: Actor) => {
  const owner = await ownerOf(actor);
  if (owner.scope === "site") return [];
  const rows = await TestAttempt.find({ companyId: owner.companyId }).sort({ updatedAt: -1 }).limit(8).select("userId applicationId title status score passed createdAt submittedAt questions.text").populate("userId", "name image").lean<ITestAttempt[]>();
  return rows.map(({ userId, questions, ...row }) => {
    const person = userId as unknown as { name?: string; image?: string } | null, count = questions?.length || 0;
    return { ...row, person: { name: person?.name || "Former member", image: person?.image }, questionCount: count, ...(row.score !== undefined ? { right: Math.round((row.score * count) / 100) } : {}) };
  });
};
export const manageOne = async (actor: Actor, id: string) => {
  const test = await SkillTest.findOne({ _id: assertId(id, "test ID"), ...await ownerOf(actor) }).select("+questions.correct").lean<ISkillTest>();
  if (!test) throw new AppError("Test not found", 404);
  return test;
};
export const createTest = async (actor: Actor, input: TestInput) => {
  const owner = await ownerOf(actor);
  if (await SkillTest.countDocuments({ ...owner, status: { $ne: "archived" } }) >= 100) throw new AppError("Archive an old test before adding another", 409);
  return listed((await SkillTest.create({ ...input, ...owner, createdBy: new Types.ObjectId(actor._id) })).toObject());
};
export const updateTest = async (actor: Actor, id: string, { description, questionsPerAttempt, ...fields }: TestInput) => {
  const updated = await SkillTest.findOneAndUpdate({ _id: assertId(id, "test ID"), ...await ownerOf(actor) },
    { $set: { ...fields, description: description || "", ...(questionsPerAttempt ? { questionsPerAttempt } : {}) }, ...(questionsPerAttempt ? {} : { $unset: { questionsPerAttempt: "" } }) },
    { returnDocument: "after", runValidators: true }).lean<ISkillTest>();
  if (!updated) throw new AppError("Test not found", 404);
  return listed(updated);
};
export const setTestStatus = async (actor: Actor, id: string, status: ISkillTest["status"]) => {
  const updated = await SkillTest.findOneAndUpdate({ _id: assertId(id, "test ID"), ...await ownerOf(actor) }, { $set: { status } }, { returnDocument: "after" }).lean<ISkillTest>();
  if (!updated) throw new AppError("Test not found", 404);
  return listed(updated);
};

/** What the person taking the test may see: never the right answers, and the questions only while it runs. */
const ownView = (attempt: ITestAttempt) => ({ _id: attempt._id, testId: attempt.testId, title: attempt.title, skill: attempt.skill, status: attempt.status,
  timeLimitMinutes: attempt.timeLimitMinutes, passPercent: attempt.passPercent, questionCount: attempt.questions?.length, forCompany: !!attempt.companyId, expiresAt: attempt.expiresAt, startedAt: attempt.startedAt,
  dueAt: attempt.dueAt, submittedAt: attempt.submittedAt, score: attempt.score, passed: attempt.passed, createdAt: attempt.createdAt,
  ...(attempt.status === "active" ? { now: new Date(), questions: attempt.questions.map(({ text, options }) => ({ text, options })) } : {}) });

/** Time ran out with nothing handed in. */
const closeLate = (now = new Date()) => TestAttempt.updateMany({ status: "active", dueAt: { $lt: new Date(now.getTime() - GRACE_MS) } },
  { $set: { status: "expired", score: 0, passed: false }, $unset: { open: "" } });
export const expireTests = async (now = new Date()) => {
  const late = await closeLate(now);
  const unused = await TestAttempt.updateMany({ status: "invited", expiresAt: { $lte: now } }, { $set: { status: "expired" } });
  return late.modifiedCount + unused.modifiedCount;
};

export const myTests = async (userId: string) => {
  await closeLate();
  const [attempts, seeker] = await Promise.all([
    TestAttempt.find({ userId }).populate("companyId", "companyName").sort({ createdAt: -1 }).limit(100).lean<ITestAttempt[]>(),
    Seeker.findOne({ userId }).select("badges").lean()]);
  return { badges: seeker?.badges || [], attempts: attempts.map((attempt) => {
    const { questions: _questions, now: _now, ...view } = ownView(attempt) as ReturnType<typeof ownView> & { questions?: unknown; now?: Date };
    return { ...view, companyName: (attempt.companyId as unknown as { companyName?: string } | undefined)?.companyName,
      retakeAt: !attempt.companyId && ["submitted", "expired"].includes(attempt.status) && !attempt.passed ? new Date(attempt.startedAt!.getTime() + RETAKE_AFTER) : undefined };
  }) };
};
const ownAttempt = async (userId: string, id: string) => {
  await closeLate();
  const attempt = await TestAttempt.findOne({ _id: assertId(id, "test ID"), userId }).lean<ITestAttempt>();
  if (!attempt) throw new AppError("Test not found", 404);
  return attempt;
};
export const getAttempt = async (userId: string, id: string) => ownView(await ownAttempt(userId, id));

/** Start a badge test, or carry on with the one already running. */
export const startTest = async (userId: string, testId: string) => {
  await closeLate();
  const filter = { testId: assertId(testId, "test ID"), userId };
  const running = await TestAttempt.findOne({ ...filter, open: true }).lean<ITestAttempt>();
  if (running) return ownView(running);
  const test = await SkillTest.findOne({ _id: testId, scope: "site", status: "published" }).select("+questions.correct").lean<ISkillTest>();
  if (!test) throw new AppError("Test not found", 404);
  const seeker = await Seeker.findOne({ userId }).select("badges").lean();
  if (!seeker) throw new AppError("Create your profile first. That is where the badge is shown", 409);
  if (seeker.badges?.some((badge) => String(badge.testId) === testId)) throw new AppError("You already have this badge", 409);
  const last = await TestAttempt.findOne(filter).sort({ startedAt: -1 }).lean<ITestAttempt>();
  if (last?.open) return ownView(last); // Another tab started it since the first look.
  if (last?.startedAt && last.startedAt.getTime() + RETAKE_AFTER > Date.now())
    throw new AppError(`You can take this test again on ${new Date(last.startedAt.getTime() + RETAKE_AFTER).toISOString().slice(0, 10)}`, 409);
  const startedAt = new Date();
  try {
    const attempt = await TestAttempt.create({ ...filter, title: test.title, skill: test.skill, status: "active", open: true, questions: drawQuestions(test),
      timeLimitMinutes: test.timeLimitMinutes, passPercent: test.passPercent, startedAt, dueAt: new Date(startedAt.getTime() + test.timeLimitMinutes * 60_000) });
    return ownView(attempt.toObject());
  } catch (error) {
    const other = (error as { code?: number }).code === 11000 && await TestAttempt.findOne({ ...filter, open: true }).lean<ITestAttempt>();
    if (other) return ownView(other); // Started in another tab at the same moment.
    throw error;
  }
};
/** Start a test a company asked for. The clock starts now, not when it was sent. */
export const startAttempt = async (userId: string, id: string) => {
  const attempt = await ownAttempt(userId, id);
  if (attempt.status === "active") return ownView(attempt);
  if (attempt.status !== "invited" || attempt.expiresAt! <= new Date()) throw new AppError("This test can no longer be taken", 409);
  const startedAt = new Date();
  const started = await TestAttempt.findOneAndUpdate({ _id: attempt._id, status: "invited" }, { $set: { status: "active", startedAt,
    dueAt: new Date(startedAt.getTime() + attempt.timeLimitMinutes * 60_000) } }, { returnDocument: "after" }).lean<ITestAttempt>();
  return ownView(started || await ownAttempt(userId, id));
};

/** The badge also adds the skill to the profile, so matching and searches see it straight away. */
const awardBadge = async (userId: string, attempt: ITestAttempt) => {
  const badge = { skill: attempt.skill, testId: attempt.testId, score: attempt.score!, earnedAt: attempt.submittedAt! };
  await Seeker.updateOne({ userId, "badges.testId": { $ne: attempt.testId } }, { $push: { badges: badge } });
  const seeker = await Seeker.findOne({ userId }).select("skills").lean();
  if (seeker && !seeker.skills?.some((skill) => skillKey(skill) === skillKey(attempt.skill))) await Seeker.updateOne({ userId }, { $addToSet: { skills: attempt.skill } });
  await addActivityLogService(userId, `Earned the ${attempt.skill} badge`).catch(() => undefined);
};
export const submitAttempt = async (userId: string, id: string, answers: (number | null)[]) => {
  const attempt = await TestAttempt.findOne({ _id: assertId(id, "test ID"), userId }).select("+questions.correct").lean<ITestAttempt>();
  if (!attempt) throw new AppError("Test not found", 404);
  if (attempt.status !== "active") throw new AppError("This test is already finished", 409);
  const now = new Date();
  if (attempt.dueAt!.getTime() + GRACE_MS < now.getTime()) { await closeLate(now); throw new AppError("Time ran out before your answers arrived", 409); }
  const result = gradeAnswers(attempt.questions, answers, attempt.passPercent);
  const saved = await TestAttempt.findOneAndUpdate({ _id: attempt._id, status: "active" },
    { $set: { ...result, answers: attempt.questions.map((_question, index) => answers[index] ?? null), status: "submitted", submittedAt: now }, $unset: { open: "" } },
    { returnDocument: "after" }).lean<ITestAttempt>();
  if (!saved) throw new AppError("This test is already finished", 409);
  if (!saved.companyId) { if (saved.passed) await awardBadge(userId, saved); }
  else if (saved.sentBy) await createNotification({ title: `Test finished: ${saved.title} (${saved.score}%)`, link: "/recruiter/applicants", sender: userId, receiver: saved.sentBy,
    email: { body: `A candidate finished "${saved.title}" with ${saved.score}%. The pass mark is ${saved.passPercent}%.` } }).catch((error) => console.error("Test result notice failed", error));
  return ownView(saved);
};

/** Ask applicants to take one of the company's own tests. Each one succeeds or fails on its own. */
export const sendTest = async (actorId: string, testId: string, applicationIds: string[]) => {
  const { company } = await companyForActor(actorId, "applications");
  const test = await SkillTest.findOne({ _id: assertId(testId, "test ID"), scope: "company", companyId: company._id, status: "published" }).select("+questions.correct").lean<ISkillTest>();
  if (!test) throw new AppError("Publish the test before sending it", 409);
  const jobs = await Job.distinct("_id", jobOwnerFilter(company));
  const rows = await Application.find({ _id: { $in: applicationIds }, job_id: { $in: jobs }, isWithdrawn: { $ne: true } }).select("applicant status").populate("job_id", "title").lean();
  const byId = new Map(rows.map((row) => [String(row._id), row]));
  const results: Array<{ id: string; ok: boolean; error?: string }> = [];
  for (const id of applicationIds) {
    const row = byId.get(id);
    try {
      if (!row) throw new AppError("Application not found", 404);
      if (["rejected", "hired"].includes(String(row.status))) throw new AppError("This application is closed", 409);
      if (await TestAttempt.exists({ testId: test._id, applicationId: row._id })) throw new AppError("This test was already sent", 409);
      await withCompanyQuotaLock(String(company._id), async (session) => {
        const sent = await TestAttempt.countDocuments({ companyId: company._id, createdAt: { $gte: startOfMonth() } }).session(session);
        await requireMonthlyAllowance(String(company._id), "skillTests", sent);
        await TestAttempt.create([{ testId: test._id, userId: row.applicant, companyId: company._id, applicationId: row._id, sentBy: actorId, title: test.title, skill: test.skill,
          status: "invited", questions: drawQuestions(test), timeLimitMinutes: test.timeLimitMinutes, passPercent: test.passPercent, expiresAt: new Date(Date.now() + INVITE_FOR) }], { session });
      });
      const job = (row.job_id as unknown as { title?: string } | null)?.title || "your application";
      await createNotification({ title: `${company.companyName || "The hiring team"} sent you a test: ${test.title}`, link: "/job-seeker/tests", sender: actorId, receiver: row.applicant,
        email: { body: `${company.companyName || "The hiring team"} asks you to take "${test.title}" for "${job}".\n\nIt takes up to ${test.timeLimitMinutes} minutes. ` +
          "The time starts when you open it, and you have 14 days to do so." } }).catch((error) => console.error("Test notice failed", error));
      results.push({ id, ok: true });
    } catch (error) {
      const known = error instanceof AppError && error.statusCode < 500, duplicate = (error as { code?: number }).code === 11000;
      if (!known && !duplicate) console.error(`Sending a test failed for application ${id}`, error);
      results.push({ id, ok: false, error: known ? error.message : duplicate ? "This test was already sent" : "Something went wrong. Try this one again." });
    }
  }
  return { results, succeeded: results.filter((row) => row.ok).length, failed: results.filter((row) => !row.ok).length };
};
/** For the applicants page: results of the company's own tests, by application. */
export const testResults = async (applicationIds: Types.ObjectId[]) => {
  const rows = await TestAttempt.find({ applicationId: { $in: applicationIds } }).select("applicationId title status score passed passPercent submittedAt").sort({ createdAt: 1 }).lean<ITestAttempt[]>();
  const results = new Map<string, object[]>();
  for (const { applicationId, title, status, score, passed, passPercent, submittedAt } of rows)
    results.set(String(applicationId), [...(results.get(String(applicationId)) || []), { title, status, score, passed, passPercent, submittedAt }]);
  return results;
};
/** An application ended: a test nobody has started is no longer needed. */
export const cancelUnstartedTests = (applicationId: Types.ObjectId) =>
  TestAttempt.updateMany({ applicationId, status: "invited" }, { $set: { status: "expired" } });
