import mongoose, { Schema, Document, Types } from "mongoose";
import { roles } from "../../config/roles";
import validator from "validator";
import bcrypt from "bcryptjs";

export interface IAMUser extends Document {
  _id: Types.ObjectId; // Explicitly typing _id
  name: string;
  email: string;
  password: string;
  image: string;
  role: "seeker" | "recruiter" | "admin";
  phoneNumber?: string;
  oneTimeCode: number | null;
  verificationCodeHash?: string;
  verificationExpiresAt?: Date;
  verificationAttempts: number;
  verificationRequestedAt?: Date;
  resetCodeHash?: string;
  resetExpiresAt?: Date;
  resetAttempts: number;
  resetRequestedAt?: Date;
  isEmailVerified: boolean;
  isResetPassword: boolean;
  fcmToken: string;
  isDeleted: boolean;
  deletedAt?: Date;
  /** Set once personal data has been permanently removed. */
  erasedAt?: Date;
  emailPreferences?: { activity: boolean; jobAlerts: boolean };
  /** Accounts this person does not want messages from. */
  blockedUsers?: Types.ObjectId[];
  /** Raised by every booking, to make simultaneous ones wait for each other. */
  calendarRevision?: number;
  suspendedAt?: Date;
  suspensionReason?: string;
  suspendedBy?: Types.ObjectId;
  isPasswordMatch(password: string): Promise<boolean>; // Add this method to IAMUser interface
}

const userSchema = new Schema<IAMUser>(
  {
    name: {
      type: String,
      trim: true,
      minlength: 3,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      validate(value: string) {
        if (!validator.isEmail(value)) {
          throw new Error("Invalid email");
        }
      },
    },
    image: {
      type: String,
      default: "",
    },
    password: {
      type: String,
      required: true,
      select: false,
      minlength: 8,
      validate(value: string) {
        if (!value.match(/\d/) || !value.match(/[a-zA-Z]/)) {
          throw new Error(
            "Password must contain at least one letter and one number",
          );
        }
      },
    },
    role: {
      type: String,
      enum: roles,
      default: "seeker",
    },
    phoneNumber: { type: String },
    oneTimeCode: { type: Number, default: null, select: false },
    verificationCodeHash: { type: String, select: false },
    verificationExpiresAt: { type: Date },
    verificationAttempts: { type: Number, default: 0 },
    verificationRequestedAt: { type: Date },
    resetCodeHash: { type: String, select: false },
    resetExpiresAt: { type: Date },
    resetAttempts: { type: Number, default: 0 },
    resetRequestedAt: { type: Date },
    isEmailVerified: { type: Boolean, default: false },
    isResetPassword: { type: Boolean, default: false },
    fcmToken: { type: String, default: null },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date },
    erasedAt: { type: Date },
    emailPreferences: {
      activity: { type: Boolean, default: true },
      jobAlerts: { type: Boolean, default: true },
    },
    blockedUsers: { type: [{ type: Schema.Types.ObjectId, ref: "User" }], default: undefined, select: false },
    calendarRevision: { type: Number, select: false },
    suspendedAt: { type: Date },
    suspensionReason: { type: String, maxlength: 1000 },
    suspendedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

userSchema.methods.isPasswordMatch = async function (password: string) {
  return bcrypt.compare(password, this.password);
};

userSchema.pre("save", async function () {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 12); // Hash password with a salt of 8 rounds
  }
});

// Virtual for seeker profile
userSchema.virtual("seeker", {
  ref: "Seeker",
  localField: "_id",
  foreignField: "userId",
  justOne: true,
});

userSchema.set("toJSON", { virtuals: true, transform(_doc, ret: Record<string, any>) {
  for (const key of ["password", "oneTimeCode", "verificationCodeHash", "resetCodeHash", "verificationExpiresAt", "resetExpiresAt", "verificationAttempts", "resetAttempts", "verificationRequestedAt", "resetRequestedAt", "fcmToken", "isDeleted", "suspendedAt", "suspensionReason", "suspendedBy", "blockedUsers", "deletedAt", "erasedAt"]) delete ret[key];
  return ret;
} });
userSchema.set("toObject", { virtuals: true });

// People may sign up without a phone number, but one number still belongs to one account.
userSchema.index({ phoneNumber: 1 }, { name: "phoneNumber_when_given", unique: true, partialFilterExpression: { phoneNumber: { $type: "string" } } });
userSchema.index({ suspendedAt: 1 });
userSchema.index({ deletedAt: 1 }, { sparse: true });
const User = mongoose.model<IAMUser>("User", userSchema);

export default User;
