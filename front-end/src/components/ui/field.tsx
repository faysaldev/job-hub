import * as React from "react"

import { cn } from "@/lib/utils"
import FieldError from "@/src/components/feedback/FieldError"

/** Label, help text and error around one control. Give the control the same id, and errorProps(id, error). */
function Field({ id, label, hint, error, required, className, children }: {
  id: string; label: React.ReactNode; hint?: React.ReactNode; error?: string; required?: boolean; className?: string; children: React.ReactNode
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-bold text-ink">
        {label}{required && <span aria-hidden="true" className="text-destructive"> *</span>}
      </label>
      {children}
      {hint && !error && <p className="text-note text-ink-soft">{hint}</p>}
      <FieldError id={id} message={error} />
    </div>
  )
}

export { Field }
