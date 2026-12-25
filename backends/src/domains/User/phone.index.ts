import User from "./user.model";

/** Databases made before the phone number became optional have an index that allows only one account without a number.
 * The new index is built first, so a number never belongs to two accounts. Runs at every start and then changes nothing. */
export const replacePhoneIndex = async () => {
  try {
    await User.createIndexes();
    const old = (await User.collection.indexes()).find((index) => index.name === "phoneNumber_1" && index.unique && !index.partialFilterExpression);
    if (old) await User.collection.dropIndex("phoneNumber_1");
  } catch (error) {
    console.error("[JobHub] The phone number index could not be replaced:", error instanceof Error ? error.message : error);
  }
};
