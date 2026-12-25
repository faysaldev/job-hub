"use client";
import { memo, useRef } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { Plus, X } from "lucide-react";
import SkillOptions, { SKILL_OPTIONS_ID } from "@/src/components/common/SkillOptions";
import { DetailCard } from "@/src/components/public/DetailHeader";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import type { ProfileFormValues } from "@/src/types";

const SkillsSection = memo(({ editing }: { editing: boolean }) => {
  const { getValues, setValue, control } = useFormContext<ProfileFormValues>(), box = useRef<HTMLInputElement>(null);
  const skills = useWatch({ control, name: "skills" }) || [];
  const change = (next: string[]) => setValue("skills", next, { shouldDirty: true });
  const add = () => {
    const value = box.current?.value.trim(), now = getValues("skills") || [];
    if (!value || !box.current) return;
    if (!now.some((skill) => skill.toLowerCase() === value.toLowerCase())) change([...now, value]);
    box.current.value = ""; box.current.focus();
  };
  return (
    <DetailCard title="Skills">
      {!skills.length && !editing && <p className="text-sm text-ink-soft">No skills added yet. Jobs are matched on your skills.</p>}
      {skills.length > 0 && <ul className="flex flex-wrap gap-2">{skills.map((skill) => <li key={skill}><Badge variant="brand" className="px-3 py-1 text-sm">{skill}
        {editing && <button type="button" aria-label={`Remove ${skill}`} className="-mr-1 rounded-full p-0.5 hover:bg-brand-100" onClick={() => change(skills.filter((item) => item !== skill))}><X aria-hidden="true" className="size-3.5" /></button>}</Badge></li>)}</ul>}
      {editing && <div className="mt-4 flex gap-2.5"><Input ref={box} list={SKILL_OPTIONS_ID} aria-label="Add a skill" placeholder="Add a skill, such as React" onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); add(); } }} /><SkillOptions />
        <Button type="button" variant="outline" onClick={add}><Plus />Add</Button></div>}
    </DetailCard>
  );
});
SkillsSection.displayName = "SkillsSection";
export default SkillsSection;
