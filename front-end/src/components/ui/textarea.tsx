import * as React from "react"

import { cn } from "@/lib/utils"
import { fieldLook } from "./input"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea data-slot="textarea" className={cn(fieldLook, "min-h-24 py-2.5 leading-6", className)} {...props} />
}

export { Textarea }
