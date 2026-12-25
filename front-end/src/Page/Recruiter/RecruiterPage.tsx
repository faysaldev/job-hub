"use client";

import { formatJobSalary } from "@/src/lib/jobPresentation";
import { useEffect, useRef } from "react";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import { useAuth } from "@/src/hooks/useAuth";
import {
  Briefcase,
  Users,
  Calendar,
  Plus,
  ArrowUpRight,
  Target,
  Award,
  TrendingUp,
  MessageSquare,
  Clock,
  DollarSign,
  BarChart3,
  ArrowRight,
  Building2,
  Shield,
  Activity,
  Sparkles,
  CheckCircle,
} from "lucide-react";
import { Card } from "@/src/components/ui/card";
import { Button } from "@/src/components/ui/button";
import { Badge } from "@/src/components/ui/badge";
import { useRouter } from "next/navigation";
import Link from "next/link";
import gsap from "gsap";
import { useGetRecruiterDashboardStatsQuery } from "@/src/redux/features/generals/generalsApi";

interface StatDef {
  title: string;
  value: number | string;
  change: string;
  trend: "up" | "neutral";
  icon: React.ElementType;
  href: string;
}

function StatCard({ stat }: { stat: StatDef }) {
  return (
    <Link href={stat.href}>
      <Card className="stat-card group relative h-full overflow-hidden border border-line bg-white/95 p-6 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-brand-300">
        <div className="mb-5 flex items-start justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-white shadow-lg transition-transform duration-300 group-hover:scale-105">
            <stat.icon className="h-6 w-6" />
          </div>
          {stat.trend === "up" && (
            <Badge className="border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700">
              <TrendingUp className="mr-1 h-3 w-3" />
              Up
            </Badge>
          )}
        </div>
        <p className="text-3xl font-semibold tracking-tight text-ink">
          {stat.value ?? "-"}
        </p>
        <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-ink-soft">
          {stat.title}
        </p>
        <p className="mt-2 text-sm font-medium text-ink-soft">
          {stat.change}
        </p>
      </Card>
    </Link>
  );
}

const RecruiterDashboard = () => {
  const { user } = useAuth();
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const { data: recruiterStats, isLoading: isLoadingStats, isError: statsError, refetch: reloadStats } = useGetRecruiterDashboardStatsQuery(
    undefined,
    { skip: !user },
  );

  const apiData = recruiterStats as any;

  // API may return plain numbers OR objects like {total, percentage}
  const val = (v: any): number | string => {
    if (v == null) return isLoadingStats || statsError ? "—" : 0;
    if (typeof v === "object" && v.total !== undefined) return v.total;
    return v;
  };

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".dashboard-header",
        { opacity: 0, y: -20 },
        { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" },
      );
      gsap.fromTo(
        ".stat-card",
        { opacity: 0, y: 24 },
        {
          opacity: 1,
          y: 0,
          duration: 0.5,
          stagger: 0.1,
          delay: 0.2,
          ease: "power2.out",
        },
      );
      gsap.fromTo(
        ".main-section",
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.6, delay: 0.45, ease: "power2.out" },
      );
    }, containerRef);
    return () => ctx.revert();
  }, []);

  if (!user) return null;

  const activeJobs = val(apiData?.activeJobs);
  const applicants = val(apiData?.applicants);
  const interviews = val(apiData?.interviews);
  const avgSalary =
    apiData?.avgSalary != null
      ? formatJobSalary(apiData.avgSalary, apiData.avgSalary, "yearly", true, apiData.avgSalaryCurrency).split(" – ")[1] || "—"
      : "—";

  const stats: StatDef[] = [
    {
      title: "Reserved Job Slots",
      value: activeJobs,
      change:
        apiData?.activeJobs?.percentage != null
          ? `${apiData.activeJobs.percentage}% of capacity`
          : "Total posted",
      trend: Number(activeJobs) > 0 ? "up" : "neutral",
      icon: Briefcase,
      href: "/recruiter/jobs",
    },
    {
      title: "Total Applicants",
      value: applicants,
      change:
        apiData?.applicants?.percentage != null
          ? `${apiData.applicants.percentage}% response rate`
          : "All applicants",
      trend: Number(applicants) > 0 ? "up" : "neutral",
      icon: Users,
      href: "/recruiter/applicants",
    },
    {
      title: "Avg. Salary",
      value: avgSalary,
      change: "Market competitive",
      trend: "neutral",
      icon: DollarSign,
      href: "/recruiter/jobs",
    },
    {
      title: "Interviews",
      value: interviews,
      change: "Scheduled sessions",
      trend: Number(interviews) > 0 ? "up" : "neutral",
      icon: Calendar,
      href: "/recruiter/interviews",
    },
  ];

  const pipelineItems = [
    {
      label: "Open Jobs",
      value: val(apiData?.openJobs),
      detail: "Live jobs accepting applications",
      icon: Briefcase,
    },
    {
      label: "Applicants",
      value: applicants,
      detail: "Candidates in your hiring funnel",
      icon: Users,
    },
    {
      label: "Interviews",
      value: interviews,
      detail: "Conversation-ready candidates",
      icon: MessageSquare,
    },
  ];

  const quickActions = [
    {
      label: "Post a New Job",
      href: "/recruiter/create-job",
      icon: Plus,
    },
    {
      label: "Review Applicants",
      href: "/recruiter/applicants",
      icon: Users,
    },
    {
      label: "Schedule Interview",
      href: "/recruiter/interview-schedule",
      icon: Calendar,
    },
    {
      label: "Update Company",
      href: "/recruiter/company",
      icon: Building2,
    },
  ];

  return (
    <RecruiterLayout>
      <div ref={containerRef} className="mx-auto max-w-7xl space-y-8">
        {statsError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">Dashboard statistics could not be loaded. <button type="button" className="font-semibold underline" onClick={() => void reloadStats()}>Retry</button></p>}
        {apiData?.quota?.overLimit > 0 && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Your plan reserves {apiData.quota.used} job slots against a limit of {apiData.quota.limit}. Existing listings remain published; close a listing or upgrade to add more.</p>}
        <section className="dashboard-header">
          <div className="relative overflow-hidden rounded-3xl bg-ink p-7 text-white shadow-2xl md:p-9">
            <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/20 to-transparent" />
            <div className="relative z-10 grid gap-7 lg:grid-cols-[1fr_auto] lg:items-end">
              <div>
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-bold text-white/90 backdrop-blur-sm">
                  <Shield className="h-4 w-4" />
                  <span>Recruiter Command Center</span>
                </div>
                <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">
                  Welcome back, {user.name?.split(" ")[0] || "Recruiter"}!
                </h1>
                <p className="mt-3 max-w-2xl text-base font-medium leading-7 text-white/75">
                  Manage open roles, review candidate momentum, and move your
                  strongest applicants toward interviews.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                <Button
                  className="h-12 w-full bg-white px-6 font-semibold text-ink hover:bg-gray-200"
                  onClick={() => router.push("/recruiter/create-job")}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Post New Job
                </Button>
                <Button
                  variant="outline"
                  className="h-12 border-white/30 bg-transparent px-6 font-semibold text-white hover:bg-white/10 hover:text-white"
                  onClick={() => router.push("/recruiter/messages")}
                >
                  <MessageSquare className="mr-2 h-4 w-4" />
                  Messages
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <StatCard key={stat.title} stat={stat} />
          ))}
        </section>

        <section className="main-section grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card className="relative overflow-hidden border border-line bg-white/95 p-7 backdrop-blur">
              <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="mb-3 flex items-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ink text-white">
                      <Target className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-semibold uppercase tracking-widest text-ink-soft">
                      Hiring Pipeline
                    </span>
                  </div>
                  <h2 className="text-2xl font-semibold tracking-tight text-ink">
                    Keep every role moving
                  </h2>
                  <p className="mt-2 max-w-md text-sm font-medium leading-6 text-ink-soft">
                    Review active jobs, shortlist applicants, and schedule
                    interviews from one focused recruiter workspace.
                  </p>
                </div>
                <Link href="/recruiter/applicants" className="shrink-0">
                  <Button className="h-12 bg-ink px-7 font-semibold text-white hover:bg-ink-hover">
                    View Pipeline
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
              <Sparkles className="absolute -bottom-8 -right-8 h-44 w-44 rotate-12 text-ink/5" />
            </Card>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Card className="border border-line bg-white/95 p-6 backdrop-blur">
                <div className="mb-5 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 font-semibold text-ink">
                    <Activity className="h-5 w-5" />
                    Pipeline Snapshot
                  </h3>
                  <Badge className="border border-line bg-canvas text-xs font-semibold uppercase tracking-wide text-ink">
                    Live
                  </Badge>
                </div>
                <div className="space-y-4">
                  {pipelineItems.map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center gap-4 rounded-2xl bg-canvas p-4"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-ink">
                        <item.icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink">
                          {item.label}
                        </p>
                        <p className="mt-0.5 text-xs font-semibold text-ink-soft">
                          {item.detail}
                        </p>
                      </div>
                      <p className="text-2xl font-semibold text-ink">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="relative overflow-hidden border-none bg-ink p-6 text-white">
                <div className="absolute right-0 top-0 h-28 w-28 rounded-bl-[3rem] bg-white/10" />
                <div className="relative z-10">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
                    <Award className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-semibold">Hiring Performance</h3>
                  <p className="mt-3 text-sm leading-6 text-white/75">
                    You are managing{" "}
                    <span className="font-semibold text-white">
                      {val(apiData?.openJobs)} open jobs
                    </span>{" "}
                    with an average salary of{" "}
                    <span className="font-semibold text-white">{avgSalary}</span>.
                  </p>
                  <Link href="/recruiter/jobs">
                    <Button className="mt-6 h-11 w-full bg-white font-semibold text-ink hover:bg-gray-200">
                      Manage Jobs
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </div>
                <Target className="absolute -bottom-10 -right-10 h-36 w-36 text-white/10" />
              </Card>
            </div>
          </div>

          <aside className="space-y-6">
            <Card className="border border-line bg-white/95 p-6 backdrop-blur">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-ink">
                <Clock className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-semibold text-ink">
                Quick Actions
              </h3>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                Jump into the recruiter tasks you use most.
              </p>
              <div className="mt-5 space-y-3">
                {quickActions.map((action) => (
                  <Link key={action.label} href={action.href}>
                    <button className="flex w-full items-center gap-3 rounded-2xl border border-line bg-canvas p-3 text-left text-sm font-semibold text-ink transition-colors hover:bg-canvas">
                      <action.icon className="h-4 w-4 shrink-0" />
                      <span className="flex-1">{action.label}</span>
                      <ArrowUpRight className="h-4 w-4 text-ink-soft" />
                    </button>
                  </Link>
                ))}
              </div>
            </Card>
          </aside>
        </section>
      </div>
    </RecruiterLayout>
  );
};

export default RecruiterDashboard;
