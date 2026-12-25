/** The colours of a company without a logo. The same name always gets the same ones, for its letter and its drawn band. */
const LOOKS = [
  { logo: "bg-brand text-white", band: "bg-brand-100", main: "fill-brand", second: "fill-brand-300" },
  { logo: "bg-amber-300 text-ink", band: "bg-warn-soft", main: "fill-amber-300", second: "fill-ink" },
  { logo: "bg-rose-300 text-rose-950", band: "bg-rose-100", main: "fill-rose-300", second: "fill-rose-900" },
  { logo: "bg-emerald-800 text-emerald-100", band: "bg-emerald-100", main: "fill-emerald-800", second: "fill-emerald-300" },
  { logo: "bg-emerald-300 text-emerald-950", band: "bg-ok-soft", main: "fill-emerald-300", second: "fill-emerald-900" },
  { logo: "bg-rose-900 text-rose-100", band: "bg-rose-100", main: "fill-rose-900", second: "fill-rose-300" },
];
const sum = (name: string) => [...name].reduce((total, letter) => total + letter.charCodeAt(0), 0);
const spread = (name: string) => [...name].reduce((total, letter) => (total * 126 + letter.charCodeAt(0)) % 9973, 37);
export const companyLook = (name: string) => LOOKS[spread(name) % LOOKS.length];
const PEOPLE = ["bg-brand-100 text-brand-700", "bg-rose-100 text-rose-900", "bg-emerald-100 text-ok", "bg-warn-soft text-warn"];
export const personLook = (name: string) => PEOPLE[sum(name) % PEOPLE.length];
/** "Amina Rahman" gives "AR". */
export const initials = (name: string) => name.trim().split(/\s+/).map((word) => [...word][0] ?? "").slice(0, 2).join("").toUpperCase() || "?";
