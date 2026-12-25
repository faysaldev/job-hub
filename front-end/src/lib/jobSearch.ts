/** The page address holds the whole search, so Back, refresh and shared links always show the same jobs. */
export interface JobSearch {
  q: string; location: string; category: string; subcategory: string;
  types: string[]; levels: string[]; work: string;
  min?: number; max?: number; posted: string; sizes: string[];
  sort: string; page: number;
}

export const PAGE_SIZE = 10;
export const JOB_TYPES = [
  { id: "full-time", label: "Full-time" }, { id: "part-time", label: "Part-time" }, { id: "freelance", label: "Freelance" },
  { id: "contract", label: "Contract" }, { id: "internship", label: "Internship" },
];
export const LEVELS = [
  { id: "entry", label: "Entry level" }, { id: "junior", label: "Junior" }, { id: "mid", label: "Mid level" },
  { id: "senior", label: "Senior level" }, { id: "lead", label: "Lead" },
];
export const WORK = [{ id: "remote", label: "Remote" }, { id: "hybrid", label: "Hybrid" }, { id: "onsite", label: "On-site" }];
export const POSTED = [
  { id: "today", label: "Last 24 hours" }, { id: "3days", label: "Last 3 days" }, { id: "week", label: "Last 7 days" },
  { id: "2weeks", label: "Last 14 days" }, { id: "month", label: "Last 30 days" },
];
export const SIZES = ["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"].map((id) => ({ id, label: `${id} people` }));
export const SORTS = [
  { id: "newest", label: "Newest first" }, { id: "salary_high", label: "Highest pay" }, { id: "salary_low", label: "Lowest pay" },
];
export const PAY_BANDS = [
  { min: undefined, max: 30000 }, { min: 30000, max: 50000 }, { min: 50000, max: 75000 }, { min: 75000, max: 100000 },
  { min: 100000, max: 150000 }, { min: 150000, max: undefined },
];

const MAX_PAY = 1_000_000_000;
type Choice = { id: string; label: string };
const known = (value: string | null, choices: Choice[]) => choices.some(({ id }) => id === value) ? value! : "";
const list = (value: string | null, choices: Choice[]) => choices.map(({ id }) => id).filter((id) => (value || "").split(",").includes(id));
/** Reads "50000", "50,000" or "$50k". Anything else gives undefined. */
export const readPay = (value: string | null | undefined): number | undefined => {
  const match = /^\$?(\d+(?:\.\d+)?)(k?)$/i.exec((value || "").replace(/[,\s]/g, ""));
  const amount = match ? Math.round(Number(match[1]) * (match[2] ? 1000 : 1)) : 0;
  return amount > 0 && amount <= MAX_PAY ? amount : undefined;
};

export const readSearch = (params: Pick<URLSearchParams, "get">): JobSearch => {
  const place = (params.get("location") || "").trim().slice(0, 120);
  const remote = /^remote$/i.test(place);
  let min = readPay(params.get("min")), max = readPay(params.get("max"));
  if (min && max && min > max) [min, max] = [max, min];
  const page = Number(params.get("page"));
  const category = (params.get("category") || "").slice(0, 120);
  return {
    // Saved search alerts link with "q".
    q: (params.get("s") || params.get("q") || "").trim().slice(0, 120),
    location: remote ? "" : place,
    category, subcategory: category ? (params.get("subcategory") || "").slice(0, 120) : "",
    types: list(params.get("type"), JOB_TYPES), levels: list(params.get("level"), LEVELS),
    work: known(params.get("work"), WORK) || (remote ? "remote" : ""),
    min, max, posted: known(params.get("posted"), POSTED), sizes: list(params.get("size"), SIZES),
    sort: known(params.get("sort"), SORTS) || "newest",
    page: Number.isInteger(page) && page > 0 && page <= 10000 ? page : 1,
  };
};

export const searchPath = (search: Partial<JobSearch>) => {
  const params = new URLSearchParams();
  const put = (key: string, value?: string | number) => { if (value) params.set(key, String(value)); };
  put("s", search.q?.trim()); put("location", search.location?.trim());
  put("category", search.category); put("subcategory", search.category ? search.subcategory : "");
  put("type", search.types?.join(",")); put("level", search.levels?.join(",")); put("work", search.work);
  put("min", search.min); put("max", search.max); put("posted", search.posted); put("size", search.sizes?.join(","));
  if (search.sort !== "newest") put("sort", search.sort);
  if ((search.page || 1) > 1) put("page", search.page);
  const query = params.toString();
  return query ? `/job?${query}` : "/job";
};

/** A list choice is worked out from the search as it is now, so two quick clicks both count. */
export type SearchChange = Partial<JobSearch> | ((now: JobSearch) => Partial<JobSearch>);
/** Any change to what is being looked for starts again at page 1. */
export const changeSearch = (current: JobSearch, change: SearchChange): JobSearch =>
  ({ ...current, page: 1, ...(typeof change === "function" ? change(current) : change) });
export const toggled = (values: string[], id: string) => values.includes(id) ? values.filter((value) => value !== id) : [...values, id];

export const searchRequest = (search: JobSearch) => ({
  search: search.q || undefined, location: search.location || undefined, locationType: (search.work || undefined) as "remote" | "onsite" | "hybrid" | undefined,
  category: search.category || undefined, subcategory: search.subcategory || undefined,
  type: search.types.join(",") || undefined, experienceLevel: search.levels.join(",") || undefined,
  minSalary: search.min, maxSalary: search.max, postedDate: search.posted || undefined, companySizes: search.sizes.join(",") || undefined,
  sort: search.sort === "newest" ? undefined : search.sort, page: search.page, limit: PAGE_SIZE,
});

/** The part of a search that a saved alert can hold. An alert knows one job type, so several are left out rather than guessed. */
export const alertFilters = (search: JobSearch) => ({
  filters: { q: search.q.slice(0, 100) || undefined, category: search.category || undefined, location: search.location.slice(0, 100) || undefined,
    type: search.types.length === 1 ? search.types[0] : undefined, locationType: (search.work || undefined) as "remote" | "onsite" | "hybrid" | undefined },
  leftOut: !!(search.min || search.max || search.posted || search.levels.length || search.sizes.length || search.types.length > 1 || search.subcategory),
});

const money = (amount: number) => `$${amount.toLocaleString("en-US")}`;
export const payLabel = (min?: number, max?: number) =>
  min && max ? `${money(min)} – ${money(max)}` : min ? `${money(min)} or more` : max ? `Up to ${money(max)}` : "Any pay";

const labelOf = (choices: Choice[], id: string) => choices.find((choice) => choice.id === id)?.label || id;
/** What is narrowing the list right now, each with the change that removes it. */
export const activeFilters = (search: JobSearch, categoryName?: string, subcategoryName?: string) => {
  const active: Array<{ key: string; label: string; remove: Partial<JobSearch> }> = [];
  const add = (key: string, label: string, remove: Partial<JobSearch>) => active.push({ key, label, remove });
  if (search.q) add("q", `“${search.q}”`, { q: "" });
  if (search.location) add("location", search.location, { location: "" });
  if (search.work) add("work", labelOf(WORK, search.work), { work: "" });
  if (search.category) add("category", categoryName || search.category, { category: "", subcategory: "" });
  if (search.subcategory) add("subcategory", subcategoryName || search.subcategory, { subcategory: "" });
  for (const id of search.types) add(`type-${id}`, labelOf(JOB_TYPES, id), { types: toggled(search.types, id) });
  for (const id of search.levels) add(`level-${id}`, labelOf(LEVELS, id), { levels: toggled(search.levels, id) });
  if (search.min || search.max) add("pay", payLabel(search.min, search.max), { min: undefined, max: undefined });
  if (search.posted) add("posted", labelOf(POSTED, search.posted), { posted: "" });
  for (const id of search.sizes) add(`size-${id}`, labelOf(SIZES, id), { sizes: toggled(search.sizes, id) });
  return active;
};
/** "Showing 11–12 of 12 jobs" */
export const showingText = (page: number, shown: number, total: number) => {
  if (!total || !shown) return "No jobs found";
  const first = (page - 1) * PAGE_SIZE + 1, noun = total === 1 ? "job" : "jobs";
  return shown === total ? `Showing all ${total} ${noun}`.replace("all 1 job", "1 job") : `Showing ${first}–${first + shown - 1} of ${total} ${noun}`;
};
