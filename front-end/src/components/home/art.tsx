import { cn } from "@/lib/utils";

/* Drawings made for JobHub, in the colours of the theme. They stand for no real person or company. */
const LOOKS = [
  { back: "fill-amber-200", skin: "fill-orange-200", hair: "fill-gray-900", top: "fill-brand" },
  { back: "fill-emerald-200", skin: "fill-amber-600", hair: "fill-gray-950", top: "fill-white" },
  { back: "fill-rose-200", skin: "fill-orange-100", hair: "fill-orange-700", top: "fill-gray-900" },
  { back: "fill-brand-200", skin: "fill-amber-700", hair: "fill-gray-950", top: "fill-amber-300" },
  { back: "fill-lime-200", skin: "fill-orange-200", hair: "fill-rose-700", top: "fill-emerald-600" },
];
const HAIR = [
  <path key="0" d="M19 27c-1-12 6-17 14-17 9 0 14 6 12 17-2-5-5-7-8-8-6 2-13 1-15 2-2 1-2 4-3 6Z" />,
  <g key="1"><circle cx="21" cy="21" r="6" /><circle cx="27" cy="14" r="6.5" /><circle cx="36" cy="13" r="6.5" /><circle cx="43" cy="20" r="6" /><path d="M19 22h26v4H19z" /></g>,
  <path key="2" d="M17 46c-2-10-2-20 1-27 3-6 8-9 14-9s11 3 14 9c3 7 3 17 1 27l-5-1V27c-5 0-13-2-16-7-1 4-3 6-4 7v18Z" />,
  <path key="3" d="M20 25c-1-9 4-14 12-14s13 5 12 14c-1-4-3-6-5-6H25c-2 0-4 2-5 6Zm1 9c0 9 5 14 11 14s11-5 11-14c-1 4-3 5-5 5h-12c-2 0-4-1-5-5Z" />,
  <g key="4"><circle cx="32" cy="8" r="6" /><path d="M19 28c-1-12 5-17 13-17s14 5 13 17c-2-7-6-9-13-9s-11 2-13 9Z" /></g>,
];
/** A drawn person, numbered so that neighbours differ. */
export function Face({ look = 0, className }: { look?: number; className?: string }) {
  const at = look % LOOKS.length, { back, skin, hair, top } = LOOKS[at];
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("size-11 shrink-0 rounded-full", className)}>
      <rect width="64" height="64" className={back} />
      {at === 2 && <g className={hair}>{HAIR[2]}</g>}
      <path d="M8 66c1-13 11-18 24-18s23 5 24 18Z" className={top} /><path d="M27 38h10v9c0 3-2 5-5 5s-5-2-5-5Z" className={skin} />
      <ellipse cx="32" cy="29" rx="11.5" ry="13.5" className={skin} />
      {at !== 2 && <g className={hair}>{HAIR[at]}</g>}{at === 2 && <path d="M20 26c1-9 6-13 12-13s11 4 12 13c-6 0-12-2-15-6-2 3-5 6-9 6Z" className={hair} />}
      <g className="fill-gray-900"><circle cx="27.5" cy="30" r="1.4" /><circle cx="36.5" cy="30" r="1.4" /></g><path d="M28 35.5c2 2.4 6 2.4 8 0" fill="none" strokeWidth="1.6" strokeLinecap="round" className={at === 3 ? "stroke-white" : "stroke-gray-900"} />
    </svg>
  );
}

const box = "fill-white stroke-line-strong", soft = "fill-brand-100", main = "fill-brand", grey = "fill-gray-200";
/** One small scene for each field of work. Parts marked jh-art-* move when the card is pointed at. */
const SCENES: Record<string, React.ReactNode> = {
  technology: <><rect x="50" y="18" width="140" height="92" rx="10" className={box} /><path d="M50 36h140" className="stroke-line-strong" /><g className="fill-rose-300"><circle cx="62" cy="27" r="3" /></g><circle cx="72" cy="27" r="3" className="fill-amber-300" /><circle cx="82" cy="27" r="3" className="fill-emerald-300" />
    <rect x="64" y="48" width="46" height="7" rx="3.5" className={main} /><rect x="116" y="48" width="28" height="7" rx="3.5" className="fill-amber-300" /><rect x="76" y="62" width="60" height="7" rx="3.5" className={grey} /><rect x="76" y="76" width="36" height="7" rx="3.5" className="fill-emerald-300" /><rect x="118" y="76" width="44" height="7" rx="3.5" className={soft} /><rect x="64" y="90" width="26" height="7" rx="3.5" className={`jh-art-grow ${main}`} /><path d="M34 112h172l-10 12H44Z" className="fill-gray-900" /></>,
  design: <><rect x="46" y="20" width="112" height="98" rx="10" className={box} /><circle cx="86" cy="58" r="22" className="fill-rose-300" /><rect x="94" y="62" width="44" height="40" rx="6" className={main} /><path d="m62 104 16-26 16 26Z" className="fill-amber-300" /><g className="jh-art-slide"><path d="m150 84 34-46 14 10-34 46-18 8Z" className="fill-gray-900" /><path d="m150 84 14 10-18 8Z" className="fill-amber-200" /></g></>,
  marketing: <><g className="jh-art-tilt"><path d="M66 58h28l46-28v84l-46-26H66c-8 0-14-7-14-15s6-15 14-15Z" className={main} /><path d="M72 88h18l6 30H80Z" className="fill-gray-900" /><rect x="138" y="26" width="10" height="92" rx="5" className="fill-amber-300" /></g><g fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-rose-300"><path d="M164 56c7 9 7 23 0 32" /><path d="M178 44c14 16 14 40 0 56" className="jh-art-pulse" /></g></>,
  sales: <><rect x="40" y="18" width="160" height="104" rx="10" className={box} /><rect x="58" y="82" width="20" height="26" rx="4" className={soft} /><rect x="86" y="68" width="20" height="40" rx="4" className="fill-emerald-300" /><rect x="114" y="56" width="20" height="52" rx="4" className="fill-amber-300" /><rect x="142" y="38" width="20" height="70" rx="4" className={`jh-art-rise ${main}`} /><path d="m56 62 34-16 26 6 56-26" fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="stroke-gray-900" /><circle cx="172" cy="26" r="6" className="fill-gray-900" /></>,
  finance: <><rect x="46" y="32" width="136" height="82" rx="12" className={main} /><rect x="46" y="50" width="136" height="14" className="fill-gray-900" /><rect x="60" y="84" width="46" height="8" rx="4" className="fill-white" /><g className="jh-art-slide"><circle cx="176" cy="94" r="24" className="fill-amber-300 stroke-white" strokeWidth="4" /><path d="M176 82v24M182 87c-9-6-14 3-6 6s8 12-6 8" fill="none" strokeWidth="3.5" strokeLinecap="round" className="stroke-amber-950" /></g></>,
  hr: <><rect x="36" y="26" width="168" height="90" rx="12" className={box} /><svg x="52" y="42" width="40" height="40" viewBox="0 0 64 64"><Face look={1} className="size-16" /></svg><svg x="100" y="42" width="40" height="40" viewBox="0 0 64 64"><Face look={2} className="size-16" /></svg><svg x="148" y="42" width="40" height="40" viewBox="0 0 64 64"><Face look={3} className="size-16" /></svg><rect x="54" y="94" width="36" height="7" rx="3.5" className={grey} /><rect x="102" y="94" width="36" height="7" rx="3.5" className={`jh-art-grow ${main}`} /><rect x="150" y="94" width="36" height="7" rx="3.5" className={grey} /></>,
  operations: <><path d="M66 70h48m24 0h36M126 58V36h48M126 82v24h48" fill="none" strokeWidth="4" className="stroke-line-strong" /><circle cx="54" cy="70" r="18" className={main} /><g className="jh-art-turn"><rect x="106" y="50" width="40" height="40" rx="10" className="fill-amber-300" /></g><rect x="172" y="22" width="34" height="26" rx="7" className="fill-emerald-300" /><rect x="172" y="57" width="34" height="26" rx="7" className={soft} /><rect x="172" y="92" width="34" height="26" rx="7" className="fill-rose-300" /><path d="m47 70 5 5 10-11" fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="stroke-white" /></>,
  healthcare: <><path d="M120 118C70 88 58 66 66 46c8-19 38-22 54 2 16-24 46-21 54-2 8 20-4 42-54 72Z" className="jh-art-pulse fill-rose-300" /><path d="M44 72h42l10-20 16 40 14-30 8 10h62" fill="none" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" className="stroke-gray-900" /></>,
  remote: <><path d="M120 14 44 66h14v54h124V66h14Z" className={soft} /><rect x="104" y="80" width="54" height="34" rx="5" className="fill-gray-900" /><rect x="109" y="85" width="44" height="24" rx="2" className="fill-white" /><rect x="94" y="114" width="74" height="6" rx="3" className="fill-gray-900" /><rect x="72" y="76" width="22" height="22" rx="4" className="fill-amber-300" /><path d="M83 76v22M72 87h22" className="stroke-white" strokeWidth="2" /><g className="jh-art-pulse stroke-brand" fill="none" strokeWidth="4" strokeLinecap="round"><path d="M119 72c7-6 17-6 24 0" /><path d="M111 63c12-10 28-10 40 0" /></g></>,
  hybrid: <><path d="M74 44 34 72h8v46h64V72h8Z" className="fill-amber-300" /><rect x="66" y="90" width="18" height="28" rx="3" className="fill-white" /><rect x="138" y="24" width="64" height="94" rx="6" className={main} /><g className="fill-white">{[36, 56, 76].flatMap((y) => [148, 166, 184].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="9" height="11" rx="2" />))}</g><path d="M92 36c12-16 26-18 38-10m0 0-10-6m10 6-10 5" fill="none" strokeWidth="4" strokeLinecap="round" className="jh-art-slide stroke-gray-900" /></>,
  onsite: <><rect x="52" y="40" width="54" height="80" rx="6" className="fill-emerald-300" /><rect x="100" y="16" width="86" height="104" rx="8" className={main} /><g className="fill-white">{[30, 50, 70].flatMap((y) => [114, 136, 158].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="13" height="11" rx="2" />))}{[54, 74, 94].map((y) => <rect key={y} x="64" y={y} width="24" height="9" rx="2" />)}</g><rect x="132" y="92" width="22" height="28" rx="3" className="fill-gray-900" /><path d="M36 120h172" strokeWidth="4" strokeLinecap="round" className="stroke-gray-900" /></>,
};
export const Scene = ({ name, className }: { name: string; className?: string }) => <svg viewBox="0 0 240 140" aria-hidden="true" className={cn("w-full", className)}>{SCENES[name] ?? SCENES.operations}</svg>;
