import { countryOf } from "../../lib/countries";
import { isWebLink } from "../../lib/links";
import { knownSkill, normalizeSkills, SKILL_NAMES } from "../../lib/skills";
import type { ISeeker } from "./seeker.model";
import type { ResumeText } from "./resume.text";

/* Plain rules, no AI: section headings, date ranges and known words. Layouts differ, so the result is only ever
 * a suggestion for the person to check. When a rule is unsure it leaves the field out. */

type Section = "header" | "summary" | "experience" | "education" | "skills" | "other";
type Experience = ISeeker["workExperiences"][number];
export type ResumeSuggestions = Partial<Pick<ISeeker, "designation" | "aboutMe" | "userLocation" | "totalExperience" | "experienceLevel" |
  "portfolio" | "socialProfiles">> & { phoneNumber?: string; skills: string[]; workExperiences: Experience[]; educations: ISeeker["educations"] };

const HEADINGS: [Section, RegExp][] = [
  ["summary", /^(professional |career |executive |personal )?(summary|profile|objective|statement)$|^about( me)?$/],
  ["experience", /^((work|professional|relevant|employment|career) )?(experience|history)$|^employment$/],
  ["education", /^education( and training| and qualifications)?$|^(academic )?(background|qualifications)$/],
  ["skills", /^((technical|key|core|professional|soft) )?(skills|competencies|technologies|expertise)( and (tools|technologies|expertise))?$/],
  ["other", /^((personal|key|selected|notable|side|academic) )?projects$|^(professional )?(certifications?|certificates|training)$|^(languages?|references?|interests|hobbies|awards|publications|achievements|activities|contact|volunteer(ing)?( experience)?|honou?rs( and awards)?|licenses and certifications|extracurricular activities)$/],
];
const BULLET = /^\s*[•●▪◦‣·∙*○■➢✓-]\s+/;
const ROLE = /\b(engineer|developer|programmer|architect|designer|manager|analyst|scientist|administrator|consultant|specialist|coordinator|director|officer|executive|assistant|associate|accountant|recruiter|marketer|writer|editor|teacher|lecturer|tutor|nurse|technician|supervisor|representative|intern|trainee|lead|head|founder|tester|qa|devops|researcher|strategist|producer|operator|owner|cto|ceo|cfo|agent|advisor|auditor|clerk|cashier|driver|chef)\b/i;
const DEGREE = /\b(bachelors?|masters?|b\.?\s?sc|m\.?\s?sc|b\.?\s?a|m\.?\s?a|b\.?\s?tech|m\.?\s?tech|b\.?\s?eng|m\.?\s?eng|b\.?\s?com|m\.?\s?com|bba|mba|ph\.?\s?d|doctorate|diploma|associate degree|h\.?s\.?c|s\.?s\.?c|a[- ]levels?|o[- ]levels?|high school|certificate)\b/i;
const SCHOOL = /\b(university|college|institute|school|academy|polytechnic|universit\w+|bootcamp)\b/i;

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const POINT = "(?:(?:(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?,?\\s+|(0?[1-9]|1[0-2])\\s?[/.]\\s?)?((?:19|20)\\d{2}))";
const RANGE = new RegExp(`\\(?\\b${POINT}\\s*(?:-|\\u2013|\\u2014|to|until)\\s*(?:${POINT}|(present|current|now|today|ongoing))\\b\\)?`, "i");
const SINGLE = new RegExp(`\\(?\\b${POINT}\\b\\)?`, "i");
/** Mid-month and midday, so the month stays the same in every time zone. */
const isoMonth = (name: string | undefined, digits: string | undefined, year: string, fallback: number) =>
  new Date(Date.UTC(Number(year), name ? MONTHS.indexOf(name.toLowerCase()) : digits ? Number(digits) - 1 : fallback, 15, 12)).toISOString();
const datesIn = (line: string, allowSingle: boolean) => {
  const range = RANGE.exec(line);
  if (range) return { from: isoMonth(range[1], range[2], range[3], 0), to: range[7] ? "Present" : isoMonth(range[4], range[5], range[6], 11),
    rest: line.replace(range[0], "\t") };
  const single = allowSingle ? SINGLE.exec(line) : null;
  return single ? { from: "", to: isoMonth(single[1], single[2], single[3], 11), rest: line.replace(single[0], "\t") } : null;
};

const sections = (text: string) => {
  const found: Record<Section, string[]> = { header: [], summary: [], experience: [], education: [], skills: [], other: [] };
  let current: Section = "header";
  for (const raw of text.replace(/\r/g, "").replace(/[\u00a0\u2000-\u200a]/g, " ").replace(/[\u200b\ufeff]/g, "").split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    // "S K I L L S" and "SKILLS:" are both headings.
    const spaced = /^(\S )+\S$/.test(line) ? line.replace(/\s/g, "") : line;
    const title = spaced.toLowerCase().replace(/&/g, " and ").replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
    const heading = line.length <= 45 && !BULLET.test(line) && HEADINGS.find(([, pattern]) => pattern.test(title));
    if (heading) { current = heading[0]; continue; }
    const [, label, rest] = /^([A-Za-z &]{4,30}):\s+(.+)$/.exec(line) || [];
    const inline = current !== "skills" && label && HEADINGS.find(([section, pattern]) => section === "skills" && pattern.test(label.toLowerCase().replace(/&/g, "and")));
    if (inline) { found.skills.push(rest); continue; }
    found[current].push(line);
  }
  return found;
};

const clean = (part: string) => part.replace(/^[\s,|•·–—-]+|[\s,|•·–—(-]+$/g, "").trim();
const split = (line: string) => line.split(/\s+[|•·–—-]\s+|\s*\|\s*|\t+|\s{3,}|\s+at\s+|,\s+/i).map(clean).filter(Boolean);
const isHeaderLine = (line?: string) => !!line && line.length <= 110 && !BULLET.test(line) && !/[.;:]$/.test(line);

/** Entries of a dated list. Around each date sit one or two short lines naming the role and the place. */
const entries = (lines: string[], main: RegExp, other: RegExp | null, allowSingle: boolean) => {
  const anchors = lines.flatMap((line, index) => {
    const dates = BULLET.test(line) ? null : datesIn(line, allowSingle);
    return dates && line.length <= 160 ? [{ index, ...dates }] : [];
  });
  const result: { from: string; to: string; parts: string[]; start: number; next: number }[] = [];
  anchors.forEach((anchor, order) => {
    const floor = result.at(-1)?.next ?? 0, ceiling = anchors[order + 1]?.index ?? lines.length;
    const parts = split(anchor.rest);
    let start = anchor.index, next = anchor.index + 1;
    const complete = () => parts.some((part) => main.test(part)) && parts.some((part) => other ? other.test(part) : !main.test(part));
    const before = () => start - 1 >= floor && isHeaderLine(lines[start - 1]);
    const after = () => next < ceiling && isHeaderLine(lines[next]);
    const wants = (line: string) => parts.some((part) => main.test(part)) ? !other || other.test(line) : main.test(line);
    for (let step = 0; step < 2 && !complete(); step++) {
      // Prefer the neighbour that holds what is missing; otherwise the line below, unless the dates stand alone.
      const above = before(), below = after();
      const takeAbove = above && (wants(lines[start - 1]) && !(below && wants(lines[next])) || !below || !parts.length);
      if (takeAbove) parts.unshift(...split(lines[--start]));
      else if (below) parts.push(...split(lines[next++]));
      else break;
    }
    if (parts.length) result.push({ from: anchor.from, to: anchor.to, parts, start, next });
  });
  return result.map((entry, order) => ({ ...entry, body: lines.slice(entry.next, result[order + 1]?.start ?? lines.length) }));
};
/** Lines wrapped by the page layout are joined again. A bullet, or a capital after a short line or a full stop,
 * starts a new line. */
const paragraph = (lines: string[], max: number) => {
  const longest = Math.max(0, ...lines.map((line) => line.length));
  return lines.reduce((text, line, index) => {
    const previous = lines[index - 1] || "";
    const fresh = BULLET.test(line) || (/^[A-Z\d]/.test(line) && (/[.!?]$/.test(previous) || previous.length < longest * 0.7));
    return text + (text ? fresh ? "\n" : " " : "") + line.replace(BULLET, "- ").replace(/\s+/g, " ").trim();
  }, "").slice(0, max);
};

/** Ordinary English words, or too short to be sure of: these count only inside a skills section. */
const UNSURE = new Set(["C", "R", "Go", "Sales", "Express", "Sketch", "Communication", "Leadership", "Teamwork", "Negotiation", "Accounting",
  "Logistics", "Onboarding", "Branding", "Recruiting", "Taxation", "Swift", "Dart", "Rust", "Ruby", "Flask", "Spring Boot", "Bootstrap", "Agile"]);
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Names outside the skills section must be written exactly like the shared name: "React", not "react to change".
const NAMED = SKILL_NAMES.filter((name) => !UNSURE.has(name)).map((name) => ({ name, pattern: new RegExp(`(?<![\\w.#+-])${escaped(name)}(?![\\w#+])`) }));
const skillsIn = (lines: string[], text: string) => {
  const listed = lines.flatMap((line) => line.replace(BULLET, "").replace(/^[A-Za-z &/]{3,30}:\s*/, "").split(/[,;|•·●▪\t]|\s{2,}|\s[–—-]\s/))
    .map((item) => item.replace(/\(.*?\)|[()]/g, "").replace(/\.$/, "").trim()).filter(Boolean);
  // Skills we do not know are kept when they look like a list item rather than a sentence.
  const own = listed.filter((item) => knownSkill(item) || (/^[A-Za-z][\w .+#/&-]{1,29}$/.test(item) && item.split(/\s+/).length <= 3));
  return normalizeSkills([...own, ...NAMED.filter(({ pattern }) => pattern.test(text)).map(({ name }) => name)]).slice(0, 60);
};

const monthsWorked = (jobs: Experience[], now: Date) => {
  const month = (value: string) => { const date = value === "Present" ? now : new Date(value); return date.getUTCFullYear() * 12 + date.getUTCMonth(); };
  const worked = new Set<number>(); // Overlapping jobs count once.
  for (const job of jobs) for (let at = month(job.durationFrom); at < month(job.durationTo) && worked.size < 720; at++) worked.add(at);
  return worked.size;
};
const linksIn = ({ text, links }: ResumeText) => {
  const written = text.match(/\b(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s|,;()<>]*)?/gi) || [];
  // The part of an email address after "@" is not a website.
  const urls = [...links, ...written.filter((url) => /^https?:|\//i.test(url) && !text.includes(`@${url}`))]
    .map((url) => (/^https?:/i.test(url) ? url : `https://${url}`).replace(/[.]+$/, "")).filter(isWebLink);
  const on = (host: RegExp) => urls.find((url) => host.test(new URL(url).hostname) && new URL(url).pathname.length > 1);
  const social = { linkedin: on(/(^|\.)linkedin\.com$/i), github: on(/(^|\.)github\.com$/i), twitter: on(/(^|\.)(twitter|x)\.com$/i) };
  return { social: Object.fromEntries(Object.entries(social).filter(([, url]) => url)) as ISeeker["socialProfiles"] };
};

export const parseResume = (file: ResumeText, now = new Date()): ResumeSuggestions => {
  // Some patterns slow down on endless lines, and this runs in the API process. Real lines are far shorter.
  const resume = { ...file, text: file.text.split("\n").map((line) => line.slice(0, 2000)).join("\n") };
  const found = sections(resume.text);
  const header = found.header.slice(0, 12);
  const headerParts = header.flatMap((line) => line.split(/\s*[|•·●]\s*|\t+|\s{3,}/)).map(clean).filter(Boolean);

  const workExperiences = entries(found.experience, ROLE, null, false).map(({ from, to, parts, body }) => {
    const position = parts.find((part) => ROLE.test(part)) ?? parts[0];
    return { position: position.slice(0, 120), companyName: (parts.find((part) => part !== position) ?? "").slice(0, 120),
      durationFrom: from, durationTo: to, responsibilities: [paragraph(body, 2000)].filter(Boolean) };
  }).slice(0, 15);
  const educations = entries(found.education, DEGREE, SCHOOL, true).map(({ from, to, parts }) => {
    const degree = parts.find((part) => DEGREE.test(part)) ?? parts.find((part) => !SCHOOL.test(part)) ?? "";
    return { degree: degree.slice(0, 160), school: (parts.find((part) => part !== degree && SCHOOL.test(part)) ?? parts.find((part) => part !== degree) ?? "").slice(0, 160),
      year: `${from} - ${to}` };
  }).slice(0, 10);

  const months = monthsWorked(workExperiences, now);
  const stated = /\b(\d{1,2})\s?\+?\s*years?\b[^.\n]{0,30}\bexperience\b/i.exec([...header, ...found.summary].join(" "))?.[1];
  const years = stated ? Number(stated) : months ? Math.floor(months / 12) : undefined;
  const designation = header.slice(1, 6).flatMap((line) => line.split(/\s*[|•·●]\s*|\t+/)).map(clean)
    .find((part) => ROLE.test(part) && part.length <= 80 && !/[@\d]|\.$/.test(part)) ?? workExperiences[0]?.position;
  const phone = headerParts.map((part) => /\+?\(?\d[\d\s().-]{8,20}\d/.exec(part)?.[0].trim())
    .find((value) => { const digits = value?.replace(/\D/g, "").length ?? 0; return digits >= 10 && digits <= 15 && value!.length <= 24; });
  const place = headerParts.map((part) => part.replace(/^(address|location)\s*:\s*/i, ""))
    .find((part) => part.length <= 80 && part.includes(",") && countryOf(part));
  const aboutMe = paragraph(found.summary, 2000);
  const { social } = linksIn(resume);
  const personalSite = resume.links.concat(header.join(" ").match(/https?:\/\/[^\s|,;()<>]+/gi) || [])
    .find((url) => isWebLink(url) && !/(linkedin|github|twitter|x|facebook|instagram|google|gmail)\.com$/i.test(new URL(url).hostname));

  return {
    ...(designation ? { designation } : {}), ...(aboutMe.length >= 30 ? { aboutMe } : {}), ...(place ? { userLocation: place } : {}),
    ...(phone ? { phoneNumber: phone } : {}), ...(personalSite ? { portfolio: personalSite } : {}),
    ...(years !== undefined && years <= 60 ? { totalExperience: years ? `${years}+ years` : "Less than 1 year",
      experienceLevel: years < 2 ? "entry-level" as const : years < 5 ? "mid-level" as const : years < 10 ? "senior-level" as const : "expert" as const } : {}),
    ...(social && Object.keys(social).length ? { socialProfiles: social } : {}),
    skills: skillsIn(found.skills, resume.text), workExperiences, educations,
  };
};
