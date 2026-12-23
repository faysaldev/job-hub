import { readOwnedResume } from "../Asset/asset.services";
import { parseResume } from "./resume.parse";
import { resumeText } from "./resume.text";
import Seeker from "./seeker.model";

/** Suggestions for the profile form. The text is read, used and dropped: nothing is stored or logged. */
export const suggestFromResume = async (userId: string, reference?: string) => {
  const resume = reference ?? (await Seeker.findOne({ userId }).select("resume").lean())?.resume?.resumeLink;
  const { bytes, mimeType } = await readOwnedResume(resume, userId);
  return parseResume(await resumeText(bytes, mimeType));
};
