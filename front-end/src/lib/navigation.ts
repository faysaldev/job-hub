import { BadgeCheck, Banknote, Bell, BellRing, BriefcaseBusiness, Building2, CalendarDays, ChartColumn, CreditCard, FileClock, FileText, Flag, Gift, Globe, HandCoins, Heart, House, Layers, LayoutDashboard, LifeBuoy, MessageSquare, Palette, Radio, Search, Settings, ShieldCheck, Star, Target, UserRound, UserRoundPlus, Users, Webhook, type LucideIcon } from "lucide-react";

export type NavLink = { href: string; label: string; icon: LucideIcon };
export type NavGroup = { title: string; links: NavLink[] };

/** Each workspace: its side menu, its five tabs on phones and what the bar at the top searches. */
export const WORKSPACES: Record<"seeker" | "recruiter" | "admin", { title: string; label: string; groups: NavGroup[]; tabs: NavLink[]; search?: { path: string; param: string; label: string } }> = {
  seeker: { title: "My career", label: "Candidate", groups: [
    { title: "Job search", links: [
      { href: "/job-seeker", label: "Overview", icon: LayoutDashboard },
      { href: "/job", label: "Browse jobs", icon: Search },
      { href: "/job-seeker/recommended", label: "Jobs for you", icon: Target },
      { href: "/job/saved", label: "Saved jobs", icon: Heart },
      { href: "/job-seeker/search-alerts", label: "Search alerts", icon: BellRing },
    ] },
    { title: "In progress", links: [
      { href: "/job-seeker/applications", label: "My applications", icon: FileText },
      { href: "/job-seeker/interviews", label: "Interviews", icon: CalendarDays },
      { href: "/job-seeker/messages", label: "Messages", icon: MessageSquare },
      { href: "/job-seeker/offers", label: "Offers to talk", icon: HandCoins },
    ] },
    { title: "Stand out", links: [
      { href: "/job-seeker/profile", label: "My profile", icon: UserRound },
      { href: "/job-seeker/tests", label: "Skill tests", icon: BadgeCheck },
      { href: "/events", label: "Hiring events", icon: Radio },
      { href: "/referrals", label: "Referrals", icon: Gift },
      { href: "/job-seeker/reviews", label: "My reviews", icon: Star },
    ] },
    { title: "Account", links: [
      { href: "/notifications", label: "Notifications", icon: Bell },
      { href: "/job-seeker/privacy", label: "Privacy", icon: ShieldCheck },
      { href: "/job-seeker/settings", label: "Settings", icon: Settings },
    ] },
  ], tabs: [
    { href: "/job-seeker", label: "Home", icon: House },
    { href: "/job", label: "Jobs", icon: Search },
    { href: "/job-seeker/applications", label: "Applied", icon: FileText },
    { href: "/job-seeker/messages", label: "Chats", icon: MessageSquare },
    { href: "/job-seeker/profile", label: "Profile", icon: UserRound },
  ], search: { path: "/job", param: "s", label: "Search jobs, companies" } },
  recruiter: { title: "Recruiting", label: "Recruiter", groups: [
    { title: "Hiring", links: [
      { href: "/recruiter", label: "Overview", icon: LayoutDashboard },
      { href: "/recruiter/jobs", label: "Job listings", icon: BriefcaseBusiness },
      { href: "/recruiter/applicants", label: "Applicants", icon: Users },
      { href: "/recruiter/interview-schedule", label: "Interviews", icon: CalendarDays },
      { href: "/recruiter/messages", label: "Messages", icon: MessageSquare },
    ] },
    { title: "Find people", links: [
      { href: "/recruiter/talent", label: "Offers to talk", icon: HandCoins },
      { href: "/events", label: "Hiring events", icon: Radio },
      { href: "/recruiter/referrals", label: "Referrals", icon: Gift },
      { href: "/recruiter/tests", label: "Skill tests", icon: BadgeCheck },
    ] },
    { title: "Company", links: [
      { href: "/recruiter/company", label: "Company profile", icon: Building2 },
      { href: "/recruiter/careers", label: "Careers page", icon: Globe },
      { href: "/recruiter/team", label: "Team access", icon: UserRoundPlus },
      { href: "/recruiter/templates", label: "Templates", icon: FileText },
      { href: "/recruiter/reviews", label: "Reviews", icon: Star },
      { href: "/recruiter/analytics", label: "Analytics", icon: ChartColumn },
    ] },
    { title: "Account", links: [
      { href: "/notifications", label: "Notifications", icon: Bell },
      { href: "/recruiter/billing", label: "Plans and billing", icon: CreditCard },
      { href: "/recruiter/settings", label: "Settings", icon: Settings },
    ] },
  ], tabs: [
    { href: "/recruiter", label: "Home", icon: House },
    { href: "/recruiter/jobs", label: "Jobs", icon: BriefcaseBusiness },
    { href: "/recruiter/applicants", label: "People", icon: Users },
    { href: "/recruiter/messages", label: "Chats", icon: MessageSquare },
    { href: "/recruiter/company", label: "Company", icon: Building2 },
  ], search: { path: "/recruiter/applicants", param: "q", label: "Search applicants, jobs" } },
  admin: { title: "Administration", label: "Administrator", groups: [
    { title: "Platform", links: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard },
      { href: "/admin/users", label: "Accounts", icon: Users },
      { href: "/admin/companies", label: "Companies", icon: Building2 },
      { href: "/admin/jobs", label: "Jobs", icon: BriefcaseBusiness },
    ] },
    { title: "To check", links: [
      { href: "/admin/reviews", label: "Company reviews", icon: Star },
      { href: "/admin/reports", label: "Abuse reports", icon: Flag },
      { href: "/admin/support", label: "Support requests", icon: LifeBuoy },
    ] },
    { title: "Money", links: [
      { href: "/admin/plans", label: "Plans", icon: Layers },
      { href: "/admin/subscriptions", label: "Subscriptions", icon: CreditCard },
      { href: "/admin/invoices", label: "Invoices", icon: Banknote },
      { href: "/admin/stripe-events", label: "Stripe events", icon: Webhook },
    ] },
    { title: "Site", links: [
      { href: "/admin/appearance", label: "Appearance", icon: Palette },
      { href: "/admin/tests", label: "Skill tests", icon: BadgeCheck },
      { href: "/admin/events", label: "Hiring events", icon: Radio },
      { href: "/admin/audit", label: "Audit trail", icon: FileClock },
      { href: "/notifications", label: "Notifications", icon: Bell },
    ] },
  ], tabs: [
    { href: "/admin", label: "Home", icon: House },
    { href: "/admin/users", label: "Accounts", icon: Users },
    { href: "/admin/reviews", label: "Reviews", icon: Star },
    { href: "/admin/reports", label: "Reports", icon: Flag },
    { href: "/admin/support", label: "Support", icon: LifeBuoy },
  ], search: { path: "/admin/search", param: "q", label: "Search accounts, companies, jobs" } },
};
