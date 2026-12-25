import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { Loader2 } from "lucide-react"

import { cn } from "@/lib/utils"

/** The one button of the site. For a link that looks like a button, use asChild or buttonVariants(). */
const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-(--jh-button-radius) text-sm font-bold transition active:scale-[.98] disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4.25",
  {
    variants: {
      variant: {
        default: "bg-button text-white hover:bg-button-hover",
        brand: "bg-brand text-white hover:bg-brand-700",
        outline: "border border-line-strong bg-white text-ink hover:border-gray-400 hover:bg-gray-50",
        secondary: "bg-gray-100 text-ink hover:bg-gray-200",
        ghost: "text-ink hover:bg-gray-100",
        destructive: "bg-destructive text-white hover:bg-red-800",
        danger: "border border-danger/30 bg-white text-danger hover:bg-danger-soft",
        link: "text-brand underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-4.5",
        sm: "h-9 px-4",
        lg: "h-13 px-7 text-base",
        icon: "size-11",
        "icon-sm": "size-9",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
)

type ButtonProps = React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & {
  asChild?: boolean
  /** Shows a spinner and blocks a second press. Not for use with asChild. */
  loading?: boolean
}

function Button({ className, variant, size, asChild = false, loading = false, disabled, children, ...props }: ButtonProps) {
  const look = cn(buttonVariants({ variant, size }), className)
  if (asChild) return <Slot data-slot="button" className={look} {...props}>{children}</Slot>
  return (
    <button data-slot="button" className={look} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}

export { Button, buttonVariants }
