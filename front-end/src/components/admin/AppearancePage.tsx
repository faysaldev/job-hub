"use client";
import { useEffect, useId, useState, type ReactNode } from "react";
import { Check, MapPin, RotateCcw, Search } from "lucide-react";
import { toast } from "sonner";
import { refreshAppearance } from "@/app/admin/appearance/actions";
import CompanyLogo from "@/src/components/common/CompanyLogo";
import { Skeleton } from "@/src/components/feedback/LoadingStates";
import { ErrorState } from "@/src/components/feedback/StateViews";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import { Mark } from "@/src/components/public/PublicPage";
import { Panel } from "@/src/components/dashboard/parts";
import FieldError, { errorProps } from "@/src/components/feedback/FieldError";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { apiErrorMessage, apiFieldErrors } from "@/src/lib/apiErrors";
import { BACKGROUNDS, BRAND_COLOURS, BUTTON_COLOURS, colourProblem, DEFAULT_APPEARANCE, sameAppearance, showAppearance, type Appearance } from "@/src/lib/appearance";
import { useAppearanceQuery, useSaveAppearanceMutation } from "@/src/redux/features/operations/operationsApi";

function ColourField({ label, hint, value, ready, onChange }: { label: string; hint: string; value: string; ready: ReadonlyArray<readonly [string, string]>; onChange: (value: string) => void }) {
  const id = useId(), problem = colourProblem(value);
  return <fieldset><legend className="font-medium text-ink">{label}</legend><p className="text-sm text-ink-soft">{hint}</p>
    <div className="mt-3 flex flex-wrap gap-2.5">{ready.map(([name, colour]) => <button key={colour} type="button" title={name} aria-label={name} aria-pressed={value.toLowerCase() === colour} onClick={() => onChange(colour)}
      className="grid size-10 place-items-center rounded-full text-white shadow-sm transition-transform hover:scale-105" style={{ background: colour }}>{value.toLowerCase() === colour && <Check aria-hidden="true" className="size-5" />}</button>)}</div>
    <div className="mt-3 flex max-w-64 gap-2"><Input type="color" aria-label={`Pick any ${label.toLowerCase()}`} className="w-14 shrink-0 cursor-pointer p-1.5" value={/^#[0-9a-f]{6}$/i.test(value) ? value : DEFAULT_APPEARANCE.brand} onChange={(event) => onChange(event.target.value)} />
      <Input id={id} aria-label={`Code of the ${label.toLowerCase()}`} maxLength={7} spellCheck={false} value={value} onChange={(event) => onChange(event.target.value.trim())} {...errorProps(id, problem)} /></div>
    <div className="mt-2"><FieldError id={id} message={problem} /></div></fieldset>;
}
function Choice<T extends string>({ legend, name, value, options, onChange }: { legend: string; name: string; value: T; options: Array<{ value: T; label: string; text?: string; sample?: ReactNode }>; onChange: (value: T) => void }) {
  return <fieldset><legend className="mb-3 font-medium text-ink">{legend}</legend><div className="grid gap-2.5 sm:grid-cols-2">{options.map((option) => (
    <label key={option.value} className="flex cursor-pointer items-center gap-3 rounded-xl border border-line p-3 transition-colors hover:border-line-strong has-checked:border-brand has-checked:bg-brand-50">
      <input type="radio" name={name} checked={value === option.value} onChange={() => onChange(option.value)} /><span className="min-w-0 flex-1 text-sm"><span className="block font-medium text-ink">{option.label}</span>{option.text && <span className="block text-ink-soft">{option.text}</span>}</span>{option.sample}</label>))}</div></fieldset>;
}
/** Real parts of the site, so that nothing here can differ from what visitors get. */
const Preview = () => <Panel title="Preview"><div className="space-y-5 rounded-2xl bg-canvas p-4 sm:p-5">
  <p className="text-2xl font-semibold tracking-tight text-ink">Find a <Mark>job</Mark> you like</p>
  <article className="rounded-2xl border border-line bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"><div className="flex items-center gap-3"><CompanyLogo name="Example" className="size-11" /><div className="min-w-0"><p className="font-semibold text-ink">Example job</p><p className="flex items-center gap-1 text-sm text-ink-soft"><MapPin aria-hidden="true" className="size-3.5" />Any place</p></div></div>
    <div className="mt-4 flex flex-wrap gap-2"><Badge variant="brand">Full time</Badge><Badge variant="secondary">Remote</Badge><Badge variant="success">Open</Badge></div></article>
  <div className="relative"><Search aria-hidden="true" className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-soft" /><Input aria-label="Example field" placeholder="A field" className="pl-10" /></div>
  <div className="flex flex-wrap gap-2"><Button type="button">Main button</Button><Button type="button" variant="outline">Second button</Button><Button type="button" variant="link" className="px-2">A link</Button></div></div>
  <p className="mt-4 text-sm text-ink-soft">This page already shows your choice. Visitors see it after you save.</p></Panel>;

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
  return <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
    <form className="min-w-0 space-y-6" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
      <Panel title="Colours"><div className="space-y-7">
        <ColourField label="Brand colour" hint="Highlights, links, charts and the logo." value={look.brand} ready={BRAND_COLOURS} onChange={(brand) => set({ brand })} />
        <ColourField label="Button colour" hint="The main buttons." value={look.button} ready={BUTTON_COLOURS} onChange={(button) => set({ button })} />
        <Choice legend="Page background" name="background" value={look.background} onChange={(background) => set({ background })} options={([["cool", "Cool grey"], ["warm", "Warm sand"], ["plain", "Plain grey"], ["bright", "Almost white"]] as const).map(([value, label]) => ({ value, label, sample: <span aria-hidden="true" className="size-7 rounded-full border border-line-strong" style={{ background: BACKGROUNDS[value] }} /> }))} /></div></Panel>
      <Panel title="Shapes"><div className="space-y-7">
        <Choice legend="Corners" name="corners" value={look.corners} onChange={(corners) => set({ corners })} options={[{ value: "square", label: "Square" }, { value: "small", label: "A little round" }, { value: "normal", label: "Round" }, { value: "round", label: "Very round" }]} />
        <Choice legend="Buttons" name="buttons" value={look.pillButtons ? "pill" : "same"} onChange={(value) => set({ pillButtons: value === "pill" })} options={[{ value: "pill", label: "Fully round" }, { value: "same", label: "Same corners as fields" }]} />
        <Choice legend="Card shadows" name="shadows" value={look.shadows} onChange={(shadows) => set({ shadows })} options={[{ value: "none", label: "None" }, { value: "light", label: "Light" }, { value: "strong", label: "Strong" }]} /></div></Panel>
      <Panel title="Animations"><Choice legend="How much moves" name="motion" value={look.motion} onChange={(motion) => set({ motion })} options={[{ value: "full", label: "All", text: "Sections rise, the front page drifts" }, { value: "calm", label: "Calm", text: "Only menus, buttons and pop-ups" }, { value: "off", label: "None", text: "Nothing moves" }]} />
        <p className="mt-4 text-sm text-ink-soft">People who asked their device for less movement never see large animations.</p></Panel>
      <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-3 pl-5 shadow-lg"><p role="status" className="text-sm text-ink-soft">{broken ? "Choose a darker colour first." : changed ? "Not saved yet." : "Everything is saved."}</p>
        <div className="flex flex-wrap gap-2"><Button type="button" variant="ghost" disabled={sameAppearance(look, DEFAULT_APPEARANCE)} onClick={() => setLook(DEFAULT_APPEARANCE)}><RotateCcw />Normal look</Button>{changed && <Button type="button" variant="outline" onClick={() => setLook(saved)}>Undo</Button>}<Button type="submit" disabled={!changed || broken} loading={isLoading}>Save</Button></div></div>
    </form>
    <div className="min-w-0 xl:sticky xl:top-24"><Preview /></div>
  </div>;
}
export default function AppearancePage() {
  const { data, isError, refetch } = useAppearanceQuery(undefined, { refetchOnMountOrArgChange: true });
  return <div className="space-y-6"><PageHeader kicker="Administration" title="Appearance">Colours, corners and movement of the whole site.</PageHeader>
    {data ? <Editor saved={data.data} /> : isError ? <ErrorState title="Could not load the look" description="Check your connection and try again." onRetry={() => void refetch()} /> : <div role="status" className="space-y-6"><span className="sr-only">Loading</span><Skeleton className="h-96" /><Skeleton className="h-64" /></div>}</div>;
}
