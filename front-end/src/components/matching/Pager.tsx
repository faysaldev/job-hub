import { Button } from "@/src/components/ui/button";
import { cn } from "@/lib/utils";
import type { Paging } from "@/src/redux/features/matching/matchingApi";
/** `bare` stands below a list; without it the bar closes the card the list is in. */
export default function Pager({ pagination, busy, bare, onPage }: { pagination?: Paging; busy: boolean; bare?: boolean; onPage: (page: number) => void }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages } = pagination;
  return <nav aria-label="Pages" className={cn("flex items-center justify-between gap-3 text-sm text-ink-soft", !bare && "border-t border-line p-4")}>
    <Button type="button" variant="outline" disabled={page <= 1 || busy} onClick={() => onPage(page - 1)}>Previous</Button>
    Page {page} of {totalPages}
    <Button type="button" variant="outline" disabled={page >= totalPages || busy} onClick={() => onPage(page + 1)}>Next</Button></nav>;
}
