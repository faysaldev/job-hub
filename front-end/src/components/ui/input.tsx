import * as React from "react"

import { cn } from "@/lib/utils"

/** Shared by Input, Textarea, NativeSelect and Select, so that every field looks the same. */
const fieldLook =
  "w-full min-w-0 rounded-control border border-line-strong bg-white px-3.5 text-field font-medium text-ink transition-[border-color,box-shadow] placeholder:text-gray-500 hover:border-gray-400 focus-visible:border-brand disabled:cursor-not-allowed disabled:bg-gray-100 disabled:opacity-70"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(fieldLook, "h-11.5 file:mr-3 file:h-8 file:border-0 file:bg-transparent file:text-sm file:font-medium", className)}
      {...props}
    />
  )
}

export { Input, fieldLook }
