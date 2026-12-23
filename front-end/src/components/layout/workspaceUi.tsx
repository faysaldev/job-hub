import type { ReactNode } from "react";
/** Shared look of the newer workspace pages. */
export const ui = {
  primary: "inline-flex items-center justify-center gap-2 rounded-lg bg-[#163B5C] px-4 py-2 text-sm! font-semibold! text-white hover:bg-[#315c7b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-50",
  secondary: "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm! font-medium! text-[#163B5C] hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-50",
  card: "rounded-xl border border-[#d9e3ea] bg-white p-5",
  input: "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700",
  label: "block text-sm font-medium text-slate-700",
  h2: "text-lg font-semibold text-[#163B5C]",
  chip: "rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700",
};
export function PageHeader({ kicker, title, children, action }: { kicker: string; title: string; children?: ReactNode; action?: ReactNode }) {
  return <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-[#456882]">{kicker}</p>
    <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#163B5C]">{title}</h1>{children && <p className="mt-2 max-w-2xl text-sm text-slate-600">{children}</p>}</div>{action}</header>;
}
export function ListState({ loading, error, retry, what }: { loading: boolean; error: boolean; retry: () => void; what: string }) {
  if (loading) return <div className="h-40 animate-pulse rounded-xl bg-slate-100" role="status" aria-label={`Loading ${what}`} />;
  if (error) return <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm">Could not load {what}. <button type="button" className="underline" onClick={retry}>Retry</button></div>;
  return null;
}
export const Empty = ({ children }: { children: ReactNode }) => <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600">{children}</div>;
