import mongoose, { ClientSession } from "mongoose";
import { AppError } from "../../lib/errors";
import User from "../User/user.model";
import Interview from "./interviews.model";

export interface Calendar {
  session: ClientSession;
  checkConflict: (interviewer: string, startAt: Date, endAt: Date) => Promise<void>;
  checkCandidateConflict: (candidate: string, startAt: Date, endAt: Date) => Promise<void>;
}
/** Run a booking while both calendars are locked, so two people can never take overlapping times.
 * `movingId` is the interview being moved: it does not clash with itself. */
export const withCalendars = async <T>(people: string[], work: (calendar: Calendar) => Promise<T>, movingId?: string): Promise<T> => {
  const session = await mongoose.startSession();
  const busy = (who: Record<string, string>, startAt: Date, endAt: Date) => Interview.exists({ ...who, status: "scheduled",
    startAt: { $lt: endAt }, endAt: { $gt: startAt }, ...(movingId ? { _id: { $ne: movingId } } : {}) }).session(session);
  try {
    let result!: T;
    await session.withTransaction(async () => {
      // Writing to each person makes simultaneous bookings wait for one another. Same order every time.
      for (const _id of [...new Set(people)].sort())
        await User.updateOne({ _id }, { $inc: { calendarRevision: 1 } }, { session, timestamps: false });
      result = await work({ session,
        checkConflict: async (interviewer, startAt, endAt) => {
          if (await busy({ interviewer }, startAt, endAt)) throw new AppError("Interviewer already has an interview in this time slot", 409);
        },
        checkCandidateConflict: async (interviewee, startAt, endAt) => {
          if (await busy({ interviewee }, startAt, endAt)) throw new AppError("The candidate is not available in this time slot", 409);
        } });
    }, { readConcern: { level: "snapshot" }, writeConcern: { w: "majority" } });
    return result;
  } finally { await session.endSession(); }
};
