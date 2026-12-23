"use client";
import { useGetSkillsQuery } from "@/src/redux/features/generals/generalsApi";

export const SKILL_OPTIONS_ID = "skill-options";
/** Suggests the shared skill names. Any other skill can still be typed. */
export default function SkillOptions() {
  const { data = [] } = useGetSkillsQuery();
  return <datalist id={SKILL_OPTIONS_ID}>{data.map((name) => <option key={name} value={name} />)}</datalist>;
}
