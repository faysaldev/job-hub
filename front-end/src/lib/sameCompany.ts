const plain = (name?: string) => (name || "").toLowerCase().replace(/\b(ltd|limited|inc|llc|gmbh|co|corp|company)\b/g, "").replace(/[^\p{L}\p{N}]+/gu, "");
/** People write the name of their employer by hand: "Tide Software Ltd." is "Tide Software". */
export const sameCompany = (one?: string, other?: string) => !!plain(one) && plain(one) === plain(other);
