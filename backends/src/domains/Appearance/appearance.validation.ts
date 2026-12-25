import { z } from "zod";

export const BACKGROUNDS = ["cool", "warm", "plain", "bright"] as const;
export const CORNERS = ["square", "small", "normal", "round"] as const;
export const SHADOWS = ["none", "light", "strong"] as const;
export const MOTIONS = ["full", "calm", "off"] as const;
export const DEFAULTS = { brand: "#5b4ff0", button: "#16181d", background: "cool", corners: "normal", pillButtons: true, shadows: "light", motion: "full" } as const;

/** WCAG contrast between a colour and white. */
export const contrastWithWhite = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => { const part = parseInt(hex.slice(at, at + 2), 16) / 255; return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4; });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
};
/** White text sits on these colours, and brand text sits on the page background, which is a little darker than white. */
export const MIN_CONTRAST = 5;
const colour = z.string().trim().toLowerCase().regex(/^#[0-9a-f]{6}$/, "Use a colour such as #5b4ff0")
  .refine((value) => !/^#[0-9a-f]{6}$/.test(value) || contrastWithWhite(value) >= MIN_CONTRAST, "This colour is too light to read. Choose a darker one");

export const appearanceInput = z.object({
  brand: colour, button: colour, background: z.enum(BACKGROUNDS), corners: z.enum(CORNERS),
  pillButtons: z.boolean(), shadows: z.enum(SHADOWS), motion: z.enum(MOTIONS),
}).strict();
export type AppearanceInput = z.infer<typeof appearanceInput>;
