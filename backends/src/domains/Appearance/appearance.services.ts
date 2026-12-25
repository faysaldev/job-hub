import { recordAudit } from "../Operations/operations.services";
import Appearance from "./appearance.model";
import { appearanceInput, DEFAULTS, type AppearanceInput } from "./appearance.validation";

const FIELDS = Object.keys(DEFAULTS) as Array<keyof AppearanceInput>;
const pick = (row: object | null): AppearanceInput => {
  const saved = appearanceInput.safeParse(Object.fromEntries(FIELDS.map((name) => [name, (row as Record<string, unknown> | null)?.[name] ?? DEFAULTS[name]])));
  return saved.success ? saved.data : { ...DEFAULTS };
};
export const readAppearance = async () => pick(await Appearance.findById("site").lean());

export async function saveAppearance(actorId: string, next: AppearanceInput, requestId?: string) {
  const old = await readAppearance(), changed = FIELDS.filter((name) => old[name] !== next[name]);
  if (!changed.length) return old;
  await Appearance.updateOne({ _id: "site" }, { $set: next }, { upsert: true, runValidators: true });
  const list = (from: AppearanceInput) => changed.map((name) => `${name} ${from[name]}`).join(", ").slice(0, 160);
  await recordAudit({ actorId, action: "site.appearance", targetKind: "site", targetId: "appearance", before: list(old), after: list(next), requestId });
  return next;
}
