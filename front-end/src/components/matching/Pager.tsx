import type { Paging } from "@/src/redux/features/matching/matchingApi";
const button = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-[#163B5C] hover:bg-slate-50 disabled:opacity-50";
export default function Pager({ pagination, busy, onPage }: { pagination?: Paging; busy: boolean; onPage: (page: number) => void }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages } = pagination;
  return <nav aria-label="Pages" className="flex items-center justify-between border-t border-slate-100 p-4 text-sm text-slate-600">
    <button type="button" className={button} disabled={page <= 1 || busy} onClick={() => onPage(page - 1)}>Previous</button>
    Page {page} of {totalPages}
    <button type="button" className={button} disabled={page >= totalPages || busy} onClick={() => onPage(page + 1)}>Next</button></nav>;
}
