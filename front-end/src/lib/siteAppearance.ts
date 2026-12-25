import "server-only";
import { readAppearance, type Appearance } from "@/src/lib/appearance";
import { publicData } from "@/src/lib/publicMetadata";

export const APPEARANCE_TAG = "appearance";
/** For pages built on the server. The normal look when the API cannot be reached. */
export const siteAppearance = async (): Promise<Appearance> => readAppearance(await publicData("appearance", 60, [APPEARANCE_TAG]));
