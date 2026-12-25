"use client"

import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { XIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { DialogOverlay, DialogPortal } from "@/src/components/ui/dialog"

/** A panel that slides in from the side. Use it inside Dialog, with a DialogTitle, like DialogContent. The footer stays in view. */
function SheetContent({ className, side = "right", footer, children, ...props }: React.ComponentProps<typeof DialogPrimitive.Content> & { side?: "left" | "right"; footer?: React.ReactNode }) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content data-slot="sheet-content" className={cn("fixed inset-y-0 z-[70] flex w-full max-w-[calc(100%-2rem)] flex-col bg-white shadow-2xl duration-300 data-[state=open]:animate-in data-[state=closed]:animate-out sm:max-w-xl",
        side === "right" ? "right-0 rounded-l-3xl data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right" : "left-0 rounded-r-3xl data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left", className)} {...props}>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-6 sm:p-8">{children}</div>
        {footer && <div className="border-t border-line p-4 sm:px-8">{footer}</div>}
        <DialogPrimitive.Close className="absolute right-4 top-4 grid size-9 cursor-pointer place-items-center rounded-full bg-white text-ink-soft transition-colors hover:bg-gray-100 hover:text-ink"><XIcon className="size-4" /><span className="sr-only">Close</span></DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

export { SheetContent }
