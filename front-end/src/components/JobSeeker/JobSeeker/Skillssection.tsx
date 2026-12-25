"use client";
import { memo, useRef } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { X } from "lucide-react";
import SkillOptions, { SKILL_OPTIONS_ID } from "@/src/components/common/SkillOptions";
import { Panel } from "@/src/components/public/blocks";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import type { ProfileFormValues } from "@/src/types";

const SkillsSection = memo(() => {
  const { getValues, setValue, control } = useFormContext<ProfileFormValues>(), box = useRef<HTMLInputElement>(null);
  const skills = useWatch({ control, name: "skills" }) || [];
  const change = (next: string[]) => setValue("skills", next, { shouldDirty: true });
  const add = () => {
    const now = getValues("skills") || [], fresh = (box.current?.value || "").split(",").map((skill) => skill.trim()).filter((skill, index, all) => skill && all.findIndex((other) => other.toLowerCase() === skill.toLowerCase()) === index && !now.some((other) => other.toLowerCase() === skill.toLowerCase()));
    if (box.current) box.current.value = "";
    if (fresh.length) change([...now, ...fresh]);
  };
  return <Panel title="Skills"><Field id="add-skill" label="Add a skill"><Input id="add-skill" ref={box} list={SKILL_OPTIONS_ID} maxLength={200} enterKeyHint="done" placeholder="Type and press Enter" onBlur={add} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); add(); } }} /></Field><SkillOptions />
    {skills.length > 0 && <ul className="flex flex-wrap gap-1.5">{skills.map((skill) => <li key={skill}><button type="button" aria-label={`Remove ${skill}`} onClick={() => change(skills.filter((item) => item !== skill))} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-brand-100 px-3 text-sm font-bold text-brand-700 hover:bg-brand-200">{skill}<X aria-hidden="true" className="size-3.5" /></button></li>)}</ul>}</Panel>;
});
SkillsSection.displayName = "SkillsSection";
export default SkillsSection;
