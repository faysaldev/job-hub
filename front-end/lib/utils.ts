import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

/** The text sizes of app/theme.css. Without this list they would be taken for colours and dropped. */
const merge = extendTailwindMerge({ extend: { classGroups: {
  "font-size": [{ text: ["label", "note", "nav", "field", "article", "window", "page", "form", "notice", "document", "headline", "prose", "tile", "part", "group", "section", "title", "intro", "lead", "poster", "statement", "hero"] }],
} } })

export function cn(...inputs: ClassValue[]) {
  return merge(clsx(inputs))
}
