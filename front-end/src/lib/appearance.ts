/** How the site looks, as an administrator chose it on /admin/appearance. */
export const BACKGROUNDS = { cool: "#f3f6f9", warm: "#f7f4ef", plain: "#f5f5f5", bright: "#fafafa" } as const;
export const CORNERS = { square: 0, small: 0.5, normal: 1, round: 1.5 } as const;
export const SHADOWS = { none: 0, light: 1, strong: 2 } as const;
export const MOTIONS = ["full", "calm", "off"] as const;
export interface Appearance {
  brand: string; button: string; background: keyof typeof BACKGROUNDS; corners: keyof typeof CORNERS;
  pillButtons: boolean; shadows: keyof typeof SHADOWS; motion: (typeof MOTIONS)[number];
}
/** The same values as app/theme.css. */
export const DEFAULT_APPEARANCE: Appearance = { brand: "#5b4ff0", button: "#16181d", background: "cool", corners: "normal", pillButtons: true, shadows: "light", motion: "full" };

const isColour = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
export const contrastWithWhite = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => { const part = parseInt(hex.slice(at, at + 2), 16) / 255; return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4; });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
};
/** The API uses the same limit. White text sits on these colours. */
export const colourProblem = (value: string) => !isColour(value) ? "Write a colour such as #5b4ff0" : contrastWithWhite(value) < 5 ? "This colour is too light to read. Choose a darker one" : "";

/** Anything unknown becomes the normal look, so bad data can never break a page. */
export function readAppearance(value: unknown): Appearance {
  const row = (value && typeof value === "object" ? value : {}) as Record<string, unknown>, base = DEFAULT_APPEARANCE;
  const one = <K extends string>(name: string, all: object | readonly string[], normal: K) => { const pick = row[name]; return (typeof pick === "string" && (Array.isArray(all) ? all.includes(pick) : Object.hasOwn(all, pick)) ? pick : normal) as K; };
  const colour = (name: "brand" | "button") => { const pick = row[name]; return isColour(pick) && !colourProblem(pick) ? pick.toLowerCase() : base[name]; };
  return { brand: colour("brand"), button: colour("button"), background: one("background", BACKGROUNDS, base.background), corners: one("corners", CORNERS, base.corners),
    pillButtons: typeof row.pillButtons === "boolean" ? row.pillButtons : base.pillButtons, shadows: one("shadows", SHADOWS, base.shadows), motion: one("motion", MOTIONS, base.motion) };
}
/** Values for the page itself. They replace those of app/theme.css; every colour, corner and shadow follows from them. */
export const appearanceVars = (look: Appearance): Record<`--jh-${string}`, string> => ({
  "--jh-brand": look.brand, "--jh-button": look.button, "--jh-canvas": BACKGROUNDS[look.background], "--jh-corner": String(CORNERS[look.corners]),
  "--jh-button-radius": look.pillButtons ? "999px" : "var(--jh-control-radius)", "--jh-shadow": String(SHADOWS[look.shadows]),
});
export const sameAppearance = (a: Appearance, b: Appearance) => (Object.keys(DEFAULT_APPEARANCE) as Array<keyof Appearance>).every((name) => a[name] === b[name]);

/** Shows a look on the open page at once, before anything is saved. */
export function showAppearance(look: Appearance) {
  const page = document.documentElement;
  for (const [name, value] of Object.entries(appearanceVars(look))) page.style.setProperty(name, value);
  page.dataset.motion = look.motion;
}
/** True when large movements should not run: the visitor asked their device for less, or the site is set to calm or off. */
export const wantsLessMotion = () => (document.documentElement.dataset.motion ?? "full") !== "full" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Ready colours, all dark enough for white text. */
export const BRAND_COLOURS = [["Violet", "#5b4ff0"], ["Blue", "#1d4ed8"], ["Sky", "#0369a1"], ["Teal", "#0f766e"], ["Green", "#15803d"], ["Orange", "#c2410c"], ["Red", "#be123c"], ["Pink", "#a21caf"]] as const;
export const BUTTON_COLOURS = [["Ink", "#16181d"], ["Navy", "#1e3a5f"], ["Forest", "#14532d"], ["Wine", "#701a32"]] as const;
