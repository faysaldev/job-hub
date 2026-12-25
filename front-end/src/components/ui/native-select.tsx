import * as React from "react"

import { cn } from "@/lib/utils"
import { fieldLook } from "./input"

/** The browser's own list, best on phones. The arrow comes from globals.css, for every select. */
function NativeSelect({ className, ...props }: React.ComponentProps<"select">) {
  return <select data-slot="native-select" className={cn(fieldLook, "h-11.5", className)} {...props} />
}

export { NativeSelect }
