import * as React from "react"

import { cn } from "@/lib/utils"

/** Scrolls sideways inside its own frame on small screens. `label` names the frame for screen readers. */
function Table({ className, label, ...props }: React.ComponentProps<"table"> & { label: string }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="relative overflow-x-auto rounded-2xl border border-line bg-white shadow-sm">
      <table data-slot="table" className={cn("w-full text-left text-nav", className)} {...props} />
    </div>
  )
}
const TableHead = ({ className, ...props }: React.ComponentProps<"th">) =>
  <th scope="col" className={cn("whitespace-nowrap border-b border-line bg-gray-50 px-5 py-3.25 text-note font-bold text-ink-soft", className)} {...props} />
const TableRow = ({ className, ...props }: React.ComponentProps<"tr">) =>
  <tr className={cn("border-b border-line last:border-0 [tbody>&]:hover:bg-gray-50", className)} {...props} />
const TableCell = ({ className, ...props }: React.ComponentProps<"td">) =>
  <td className={cn("px-5 py-3.5 align-middle text-ink", className)} {...props} />

export { Table, TableHead, TableRow, TableCell }
