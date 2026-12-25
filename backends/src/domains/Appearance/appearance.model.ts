import { Schema, model } from "mongoose";
import { BACKGROUNDS, CORNERS, DEFAULTS, MOTIONS, SHADOWS } from "./appearance.validation";

/** One record: how the whole site looks. */
const schema = new Schema({
  _id: { type: String, default: "site" },
  brand: { type: String, default: DEFAULTS.brand },
  button: { type: String, default: DEFAULTS.button },
  background: { type: String, enum: BACKGROUNDS, default: DEFAULTS.background },
  corners: { type: String, enum: CORNERS, default: DEFAULTS.corners },
  pillButtons: { type: Boolean, default: DEFAULTS.pillButtons },
  shadows: { type: String, enum: SHADOWS, default: DEFAULTS.shadows },
  motion: { type: String, enum: MOTIONS, default: DEFAULTS.motion },
}, { timestamps: true, versionKey: false });
export default model("Appearance", schema);
