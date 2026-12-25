import mongoose, { Document } from "mongoose";

export interface IWorkExperience {
  position: string;
  durationFrom: string;
  durationTo: string;
  companyName: string;
  responsibilities: string[];
}

export interface IEducation {
  school: string;
  degree: string;
  year: string;
}

export interface IResume {
  resumeName: string;
  resumeLink: string;
}

export interface IProject {
  project_name: string;
  description: string;
  live_url?: string;
}

export interface ISocialProfiles {
  linkedin?: string;
  github?: string;
  twitter?: string;
}

export interface ISeeker extends Document {
  userId: mongoose.Types.ObjectId;
  userLocation?: string;
  privacy?: { profileVisibility: "private" | "public"; searchable: boolean; allowContact: boolean;
    /** Employers may send an offer to talk, without seeing who this is. */ openToOffers?: boolean;
    /** Companies that never see this profile, unless this person applies to them. Not sent to anyone else. */ hiddenFrom?: mongoose.Types.ObjectId[] };
  /** Names this person to employers while they are anonymous. Never shown together with any other ID. */
  talentId?: string;
  preferences?: { jobTypes?: string[]; locations?: string[]; expectedSalaryMin?: number; expectedSalaryMax?: number;
    /** ISO 4217 code; expected pay is a yearly amount. */
    expectedSalaryCurrency?: string; willingToRelocate?: boolean };
  designation?: string;
  aboutMe?: string;
  skills: string[];
  totalExperience?: string;
  experienceLevel?: "entry-level" | "mid-level" | "senior-level" | "expert";
  availability?: "immediately" | "1-week" | "2-weeks" | "1-month";
  jobType?: "hybrid" | "onsite" | "remote";
  recentProjects: IProject[];
  workExperiences: IWorkExperience[];
  educations: IEducation[];
  resume?: IResume;
  portfolio?: string;
  socialProfiles?: ISocialProfiles;
  profileStrength?: number;
  /** Skills proven by passing a JobHub test. */
  badges?: Array<{ skill: string; testId: mongoose.Types.ObjectId; score: number; earnedAt: Date }>;
  createdAt: Date;
  updatedAt: Date;
}

const workExperienceSchema = new mongoose.Schema({
  position: { type: String, required: true },
  durationFrom: { type: String, required: true },
  durationTo: { type: String, required: true },
  companyName: { type: String, required: true },
  responsibilities: [{ type: String }],
});

const educationSchema = new mongoose.Schema({
  school: { type: String, required: true },
  degree: { type: String, required: true },
  year: { type: String, required: true },
});

const resumeSchema = new mongoose.Schema({
  resumeName: { type: String },
  resumeLink: { type: String },
});

const projectSchema = new mongoose.Schema({
  project_name: { type: String, required: true },
  description: { type: String, required: true },
  live_url: { type: String },
});

const socialProfilesSchema = new mongoose.Schema({
  linkedin: { type: String },
  github: { type: String },
  twitter: { type: String },
});

const seekerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    userLocation: { type: String },
    privacy: { profileVisibility: { type: String, enum: ["private", "public"], default: "private" },
      searchable: { type: Boolean, default: false }, allowContact: { type: Boolean, default: false },
      openToOffers: { type: Boolean, default: false },
      hiddenFrom: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Company" }], default: undefined } },
    talentId: { type: String, select: false },
    preferences: { jobTypes: [{ type: String, enum: ["full-time", "part-time", "contract", "internship", "freelance"] }],
      locations: [{ type: String, maxlength: 120 }], expectedSalaryMin: { type: Number, min: 0 },
      expectedSalaryMax: { type: Number, min: 0 }, expectedSalaryCurrency: { type: String, maxlength: 3 }, willingToRelocate: { type: Boolean, default: false } },
    designation: { type: String },
    aboutMe: { type: String },
    skills: [{ type: String }],
    totalExperience: { type: String },
    experienceLevel: {
      type: String,
      enum: ["entry-level", "mid-level", "senior-level", "expert"],
    },
    availability: {
      type: String,
      enum: ["immediately", "1-week", "2-weeks", "1-month"],
    },
    jobType: {
      type: String,
      enum: ["hybrid", "onsite", "remote"],
    },
    recentProjects: [projectSchema],
    workExperiences: [workExperienceSchema],
    educations: [educationSchema],
    resume: resumeSchema,
    portfolio: { type: String },
    socialProfiles: socialProfilesSchema,
    profileStrength: { type: Number, default: 0, min: 0, max: 100 },
    badges: { type: [{ _id: false, skill: { type: String, required: true }, testId: { type: mongoose.Schema.Types.ObjectId, ref: "SkillTest", required: true },
      score: { type: Number, required: true }, earnedAt: { type: Date, required: true } }], default: undefined },
  },

  {
    timestamps: true,
  },
);

seekerSchema.index({ createdAt: -1 });
seekerSchema.index({ "privacy.profileVisibility": 1, "privacy.searchable": 1, createdAt: -1 });
seekerSchema.index({ talentId: 1 }, { unique: true, partialFilterExpression: { talentId: { $type: "string" } } });
seekerSchema.index({ "privacy.openToOffers": 1, updatedAt: -1 });
seekerSchema.index({ experienceLevel: 1, createdAt: -1 });
seekerSchema.index({ availability: 1, createdAt: -1 });
export default mongoose.model<ISeeker>("Seeker", seekerSchema);
