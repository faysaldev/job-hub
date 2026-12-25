"use server";
import { updateTag } from "next/cache";
import { readAppearance, sameAppearance } from "@/src/lib/appearance";
import { publicData } from "@/src/lib/publicMetadata";
import { APPEARANCE_TAG, siteAppearance } from "@/src/lib/siteAppearance";

/** Makes finished pages pick up a saved look at once. Anyone could call this address, so it does nothing unless the look really changed. */
export async function refreshAppearance() {
  const now = await publicData("appearance", 0);
  if (now && !sameAppearance(readAppearance(now), await siteAppearance())) updateTag(APPEARANCE_TAG);
}
