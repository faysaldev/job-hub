const names = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });
const letters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const NOT_COUNTRIES = new Set(["EU", "EZ", "UN", "ZZ", "XA", "XB", "QO"]);
const byName = new Map<string, string>();
for (const code of letters.flatMap((first) => letters.map((second) => first + second))) {
  const name = NOT_COUNTRIES.has(code) ? undefined : names.of(code);
  // Retired codes share a name with the current one; the round trip keeps the current code.
  if (name && Intl.getCanonicalLocales(`und-${code}`)[0] === `und-${code}`) byName.set(name.toLowerCase(), code);
}
for (const [name, code] of [["usa", "US"], ["united states of america", "US"], ["uk", "GB"], ["england", "GB"], ["scotland", "GB"],
  ["uae", "AE"], ["turkey", "TR"], ["south korea", "KR"]]) byName.set(name, code);

/** Reads the country from text such as "Dhaka, Bangladesh". Anything unclear returns undefined, never a guess. */
export const countryOf = (location?: string | null) => byName.get((location || "").split(",").pop()!.trim().toLowerCase());
