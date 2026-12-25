import type { StartupProfile } from "@/src/lib/companyInsights";
import type { ScreeningQuestion } from "@/src/lib/screening";
/* eslint-disable @typescript-eslint/no-explicit-any */
// ============================================================================
// CORE ENTITY TYPES — JobHub
// ============================================================================

// ---------- Auth & Users ----------

export type UserRole = "seeker" | "recruiter" | "admin";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: UserRole;
  phoneNumber?: string;
  isProfileCompleted: boolean;
  isVerified: boolean;
  createdAt: string;
}

// ---------- Job Seeker ----------

export interface Experience {
  id: string;
  title: string;
  company: string;
  startDate: string;
  endDate?: string;
  current: boolean;
  description: string;
  location?: string;
}

export interface Education {
  id: string;
  degree: string;
  institution: string;
  fieldOfStudy?: string;
  startDate: string;
  endDate?: string;
  current: boolean;
  description?: string;
}

export interface Portfolio {
  id: string;
  title: string;
  url: string;
  description?: string;
  imageUrl?: string;
}

export interface JobSeekerProfile {
  userId: string;
  headline?: string;
  bio: string;
  skills: string[];
  experience: Experience[];
  education: Education[];
  portfolio?: Portfolio[];
  resume?: string;
  phone?: string;
  location?: string;
  city?: string;
  country?: string;
  profileImage?: string;
  linkedIn?: string;
  github?: string;
  website?: string;
  openToWork: boolean;
  preferredJobTypes?: JobType[];
  preferredLocations?: string[];
  expectedSalaryMin?: number;
  expectedSalaryMax?: number;
  profileCompletionPercent?: number;
  updatedAt: string;
}

// ---------- Recruiter / Company ----------

export type CompanySize =
  | "1-10"
  | "11-50"
  | "51-200"
  | "201-500"
  | "501-1000"
  | "1000+";

export interface CompanyProfile {
  _id: string;
  userId: {
    _id: string;
    name: string;
    email: string;
    image: string | null;
    role: string;
    phoneNumber?: string;
  };
  companyLogo?: string;
  verification?: { status: "unverified" | "pending" | "verified" | "rejected"; reviewedAt?: string };
  companyName: string;
  industries: string;
  companySize: string;
  website?: string;
  description: string;
  companyLocation: string;
  createdAt: string;
  updatedAt: string;
  jobs?: any[];
  reviewStats?: { average: number | null; reviews: number; interviews: number };
  startup?: StartupProfile | null;
}

// ---------- Jobs ----------

export type JobType =
  | "Full-time"
  | "Part-time"
  | "Contract"
  | "Internship"
  | "Freelance"
  | "Remote";
export type ExperienceLevel =
  | "Entry Level"
  | "Mid Level"
  | "Senior Level"
  | "Lead/Principal"
  | "Executive";
export type JobStatus = "draft" | "active" | "closed" | "expired";

export interface Job {
  _id?: string;
  id: string | number;
  recruiterId?: string;
  companyId?: string;
  title: string;
  company: string;
  companyLogo?: string;
  bannerUrl?: string;
  /** ISO 3166 code */
  country?: string;
  screeningQuestions?: ScreeningQuestion[];
  isSponsored?: boolean;
  sponsoredUntil?: string;
  location: string;
  remote?: boolean;
  type: JobType | string;
  experienceLevel?: ExperienceLevel | string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  salaryPeriod?: "hourly" | "daily" | "weekly" | "monthly" | "yearly";
  salary?: string; // formatted string e.g. "$80k - $120k"
  description: string;
  responsibilities?: string[];
  requirements?: string[];
  benefits?: string[];
  skills: string[];
  category?: string;
  subcategory?: string;
  status: JobStatus | string;
  applicationCount?: number;
  viewCount?: number;
  deadline?: string;
  applicationDeadline?: string;
  locationType?: "remote" | "onsite" | "hybrid" | string;
  posted?: string; // legacy alias
  postedAt?: string;
  updatedAt?: string;
  expiresAt?: string;
  isSaved?: boolean;
  isApplied?: boolean;
  positions?: number;
  isActive?: boolean;
}

// ---------- Applications ----------

export type ApplicationStatus =
  | "applied"
  | "under_review"
  | "interview"
  | "offer"
  | "pending"
  | "reviewed"
  | "shortlisted"
  | "interview_scheduled"
  | "offer_sent"
  | "hired"
  | "rejected"
  | "withdrawn";

export interface Application {
  _id: string;
  id: string;
  jobId: string;
  jobSeekerId: string;
  jobSeekerName: string;
  jobSeekerEmail?: string;
  jobSeekerProfileImage?: string;
  jobTitle: string;
  companyName: string;
  status: ApplicationStatus;
  appliedDate: string;
  createdAt: string;
  job_id: any;
  applicant: any;
  paid_amount: number;
  boostPaymentStatus?: "none" | "pending" | "paid" | "refunded";
  resume_url?: string;
  cover_letter?: string;
  rejection_note?: string;
  /** What the employer wrote to the candidate with a rejection. */
  employer_message?: string;
  /** First time the hiring team opened the application. */
  viewedAt?: string;
  /** How soon this company usually answers. Null when there are too few answers to tell. */
  usualReply?: { medianHours: number; replyPercent: number | null; replies: number } | null;
  updatedAt?: string;
  coverLetter?: string;
  resumeUrl?: string;
  profileUrl?: string;
  answers?: Record<string, string>; // custom application questions
  notes?: string; // recruiter internal notes
  paymentAmount?: number; // application boost payment
  interviewDate?: string;
}

// ---------- Interviews ----------

export interface Interview {
  _id: string;
  application_id: string | any;
  job_id: string | any;
  interviewer: string | any;
  interviewee: string | any;
  date: string;
  start_time: string;
  end_time: string;
  timeZone?: string;
  startAt?: string;
  endAt?: string;
  meet_link?: string;
  type: "video" | "audio" | "in-person";
  round?: string;
  status: "scheduled" | "completed" | "cancelled";
  note?: string;
  createdAt: string;
  updatedAt: string;
}

// ---------- Messaging ----------

export type MessageType = "text" | "file" | "scheduling" | "system";

export interface Message {
  _id: string;
  conversationId: string;
  senderId: string;
  senderName?: string;
  senderAvatar?: string;
  content: string;
  type: MessageType;
  attachments?: Attachment[];
  schedulingData?: SchedulingData;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
  updatedAt?: string;
  deletedAt?: string;
}

export interface Attachment {
  id: string;
  name: string;
  url: string;
  type: string;
  size: number;
}

export interface SchedulingData {
  date: string;
  time: string;
  type: "video" | "phone" | "in-person";
  location?: string;
  meetingUrl?: string;
  confirmed?: boolean;
  confirmedAt?: string;
}

export interface Conversation {
  _id: string;
  participants: ConversationParticipant[];
  job_id?: string;
  role?: string;
  status?: string;
  lastMessage?: string;
  lastMessageAt?: string;
  lastMessageSenderId?: string;
  unreadCount?: number;
  isArchived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationParticipant {
  _id: string;
  userId: string;
  name: string;
  image?: string;
  email?: string;
  role: UserRole;
  isOnline?: boolean;
  lastSeenAt?: string;
}

// ---------- Notifications ----------

export type NotificationType =
  | "application_received"
  | "application_status_change"
  | "interview_scheduled"
  | "interview_reminder"
  | "message_received"
  | "job_match"
  | "profile_view"
  | "offer_received"
  | "job_expiring"
  | "system";

export interface Notification {
  _id: string;
  title: string;
  link?: string;
  sender?: {
    _id: string;
    name: string;
    email: string;
    image: string | null;
  };
  receiver: string;
  isRead: boolean;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

// ---------- Saved Jobs ----------

export interface SavedJob {
  id: string;
  userId: string;
  jobId: string;
  job?: Job;
  savedAt: string;
}

// ---------- Analytics ----------

export interface RecruiterAnalytics {
  period: string;
  totalJobs: number;
  activeJobs: number;
  totalApplications: number;
  newApplications: number;
  shortlisted: number;
  hired: number;
  rejectionRate: number;
  averageTimeToHire: number; // days
  profileViews: number;
  topSkillsInDemand: { skill: string; count: number }[];
  applicationsOverTime: { date: string; count: number }[];
}

export interface JobSeekerAnalytics {
  totalApplications: number;
  pendingApplications: number;
  interviews: number;
  offers: number;
  profileViews: number;
  savedJobs: number;
  applicationSuccessRate: number;
  applicationsByStatus: Record<ApplicationStatus, number>;
  activityOverTime: { date: string; count: number }[];
}

// ---------- Pagination & Filters ----------

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface JobFilters {
  search?: string;
  category?: string;
  subcategory?: string;
  location?: string;
  remote?: boolean;
  locationType?: "remote" | "onsite" | "hybrid";
  applicantCounts?: string;
  type?: JobType | JobType[] | string;
  experienceLevel?: ExperienceLevel | ExperienceLevel[] | string;
  salaryMin?: number;
  salaryMax?: number;
  salaryRanges?: string;
  companySizes?: string;
  postedDate?: string;
  minSalary?: number;
  maxSalary?: number;
  sort?: string;
  skills?: string[];
  postedWithin?: "24h" | "7d" | "30d" | "90d";
  sortBy?: "relevance" | "newest" | "salary_high" | "salary_low";
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

// ---------- API Response Wrapper ----------

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  code: number;
}

export interface ApiError {
  success: false;
  message: string;
  code: number;
  errors?: Record<string, string[]>;
}

// ---------- Static types ----------

export interface StaticStats {
  label: string;
  value: string;
  icon?: string;
}

// -----------Profile ----------------
export type ProfileFormValues = {
  name: string;
  phoneNumber: string;
  headline: string;
  bio: string;
  location: string;
  website: string;
  resume: string;
  skills: string[];
  totalExperience: string;
  experienceLevel: "entry-level" | "mid-level" | "senior-level" | "expert" | "";
  availability: "immediately" | "1-week" | "2-weeks" | "1-month" | "";
  jobType: "hybrid" | "onsite" | "remote" | "";
  socialProfiles: {
    linkedin: string;
    github: string;
    twitter: string;
  };
  recentProjects: {
    project_name: string;
    description: string;
    live_url: string;
  }[];
  experience: {
    id: string;
    title: string;
    company: string;
    startDate: string;
    endDate: string;
    current: boolean;
    description: string;
  }[];
  education: {
    id: string;
    institution: string;
    degree: string;
    startDate: string;
    endDate: string;
    current: boolean;
  }[];
};
