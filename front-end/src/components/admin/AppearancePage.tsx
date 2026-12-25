"use client";
import { useEffect, useId, useState } from "react";
import { Check, Cloud, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { refreshAppearance } from "@/app/admin/appearance/actions";
import StageLine from "@/src/components/common/StageLine";
import { Skeleton } from "@/src/components/feedback/LoadingStates";
import { ErrorState } from "@/src/components/feedback/StateViews";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Mark } from "@/src/components/public/PublicPage";
import { Columns, Panel, Who, textLink } from "@/src/components/public/blocks";
import FieldError, { errorProps } from "@/src/components/feedback/FieldError";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Field } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { RadioCards } from "@/src/components/ui/radio-cards";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { BACKGROUNDS, BRAND_COLOURS, BUTTON_COLOURS, colourProblem, DEFAULT_APPEARANCE, sameAppearance, showAppearance, type Appearance } from "@/src/lib/appearance";
import { useAppearanceQuery, useSaveAppearanceMutation } from "@/src/redux/features/operations/operationsApi";

function ColourField({ label, value, ready, onChange }: { label: string; value: string; ready: ReadonlyArray<readonly [string, string]>; onChange: (value: string) => void }) {
  const id = useId(), problem = colourProblem(value);
  return <fieldset className="min-w-0"><legend className="pb-2.5 text-sm font-bold text-ink">{label}</legend><div className="flex flex-wrap items-center gap-x-6 gap-y-3">
    <div className="flex flex-wrap gap-2.5">{ready.map(([name, colour]) => { const on = value.toLowerCase() === colour; return <button key={colour} type="button" title={name} aria-label={name} aria-pressed={on} onClick={() => onChange(colour)}
      className="grid size-11.5 cursor-pointer place-items-center rounded-full border-3 border-white text-white" style={{ background: colour, boxShadow: `0 0 0 ${on ? 2 : 1}px ${on ? colour : "var(--color-line)"}` }}>{on && <Check aria-hidden="true" className="size-5" />}</button>; })}</div>
    <div className="flex gap-2"><Input type="color" aria-label={`Pick any ${label.toLowerCase()}`} className="w-13 shrink-0 cursor-pointer p-1.5" value={/^#[0-9a-f]{6}$/i.test(value) ? value : DEFAULT_APPEARANCE.brand} onChange={(event) => onChange(event.target.value)} />
      <Input id={id} aria-label={`Code of the ${label.toLowerCase()}`} maxLength={7} spellCheck={false} className="w-28" value={value} onChange={(event) => onChange(event.target.value.trim())} {...errorProps(id, problem)} /></div></div><FieldError id={id} message={problem} /></fieldset>;
}
const Choice = <T extends string>({ legend, options, ...rest }: { legend: string; name: string; value: T; className?: string; options: ReadonlyArray<readonly [T, string]>; onChange: (value: T) => void }) =>
  <RadioCards legend={<span className="font-bold text-ink">{legend}</span>} {...rest} onChange={(value) => rest.onChange(value as T)} options={options.map(([value, label]) => ({ value, label }))} />;
/** Real parts of the site, so that nothing here can differ from what visitors get. */
const Preview = () => <Panel title="How it looks"><div className="flex flex-col gap-3.5 rounded-2xl bg-canvas p-5">
  <p className="text-part leading-[1.3] font-bold tracking-[-.015em] text-ink">Find your next <Mark>role</Mark></p>
  <article className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm"><Who picture={<span aria-hidden="true" className="grid size-10.5 shrink-0 place-items-center rounded-[calc(10px*var(--jh-corner))] bg-brand text-white"><Cloud strokeWidth={1.8} className="size-5" /></span>} name="Example job" note="Any place" />
    <div className="flex flex-wrap gap-1.5"><Badge variant="brand">Full time</Badge><Badge variant="secondary">Remote</Badge></div><div className="max-w-56"><StageLine bare at={1} /></div></article>
  <Field id="look-field" label="A field"><Input id="look-field" placeholder="Write here" /></Field>
  <div className="flex flex-wrap gap-2"><Button type="button">Main button</Button><Button type="button" variant="outline">Second</Button></div></div>
  <p className="text-note text-ink-soft">This changes as you choose. Visitors see it after you save.</p></Panel>;

function Editor({ saved }: { saved: Appearance }) {
  const [look, setLook] = useState(saved), [save, { isLoading }] = useSaveAppearanceMutation();
  const set = (change: Partial<Appearance>) => setLook((old) => ({ ...old, ...change }));
  const broken = !!(colourProblem(look.brand) || colourProblem(look.button)), changed = !sameAppearance(look, saved);
  // The whole page is the preview. Leaving without saving puts the saved look back.
  useEffect(() => { if (!broken) showAppearance(look); }, [look, broken]);
  useEffect(() => () => showAppearance(saved), [saved]);
  const submit = async () => {
    try {
      const { data } = await save(look).unwrap(); setLook(data);
      // Finished pages renew themselves within a minute even if this step fails.
      await refreshAppearance().then(() => toast.success("New look saved"), () => toast.success("New look saved. Visitors see it within a minute."));
    } catch (error: unknown) { toast.error(Object.values(apiFieldErrors(error))[0] || apiErrorMessage(error, "The look was not saved")); }
  };
  const normal = sameAppearance(look, DEFAULT_APPEARANCE);
  return <form className="flex flex-col gap-6" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
    <PageHeader title="Appearance" action={<><Button type="button" variant="outline" disabled={normal} onClick={() => setLook(DEFAULT_APPEARANCE)}><RotateCcw />Back to the normal look</Button><Button disabled={!changed || broken} loading={isLoading}>Save for everyone</Button></>}>{ABOUT}</PageHeader>
    <Columns main={<>
      <Panel title="Colours" className="gap-5"><ColourField label="Main colour" value={look.brand} ready={BRAND_COLOURS} onChange={(brand) => set({ brand })} /><ColourField label="Button colour" value={look.button} ready={BUTTON_COLOURS} onChange={(button) => set({ button })} />
        <Choice legend="Page background" name="background" className={FOUR} value={look.background} onChange={(background) => set({ background })} options={[["cool", "Cool grey"], ["plain", "Plain grey"], ["warm", "Warm sand"], ["bright", "Almost white"]]} /></Panel>
      <Panel title="Shapes" className="gap-5"><Choice legend="Corners" name="corners" className={FOUR} value={look.corners} onChange={(corners) => set({ corners })} options={[["square", "Square"], ["small", "A little round"], ["normal", "Round"], ["round", "Very round"]]} />
        <Choice legend="Buttons" name="buttons" className="grid sm:grid-cols-2" value={look.pillButtons ? "pill" : "same"} onChange={(value) => set({ pillButtons: value === "pill" })} options={[["pill", "Fully round"], ["same", "Like the fields"]]} />
        <Choice legend="Card shadows" name="shadows" className="grid sm:grid-cols-3" value={look.shadows} onChange={(shadows) => set({ shadows })} options={[["none", "None"], ["light", "Light"], ["strong", "Strong"]]} /></Panel>
      <Panel title="Movement"><Choice legend="How much moves" name="motion" className="grid sm:grid-cols-3" value={look.motion} onChange={(motion) => set({ motion })} options={[["full", "All"], ["calm", "Calm"], ["off", "Nothing"]]} />
        <p className="text-note text-ink-soft">People who asked their device for less movement never see large ones.</p></Panel></>}
      side={<div className="flex flex-col gap-4 lg:sticky lg:top-24"><Preview />{changed && <p role="status" className="flex flex-wrap items-center gap-x-3 text-sm text-ink-soft">{broken ? "Choose a darker colour first." : "Not saved yet."}<button type="button" className={`cursor-pointer ${textLink}`} onClick={() => setLook(saved)}>Undo my changes</button></p>}</div>} /></form>;
}
const ABOUT = "Colours, corners and movement of the whole site.", FOUR = "grid grid-cols-2 xl:grid-cols-4";
export default function AppearancePage() {
  const { data, isError, refetch } = useAppearanceQuery(undefined, { refetchOnMountOrArgChange: true });
  if (data) return <Editor saved={data.data} />;
  return <div className="flex flex-col gap-6"><PageHeader title="Appearance">{ABOUT}</PageHeader>{isError ? <ErrorState title="Could not load the look" description="Check your connection and try again." onRetry={() => void refetch()} /> : <div role="status" className="space-y-6"><span className="sr-only">Loading</span><Skeleton className="h-96" /><Skeleton className="h-64" /></div>}</div>;
}
