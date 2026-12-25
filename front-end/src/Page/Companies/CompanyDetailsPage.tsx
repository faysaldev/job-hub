"use client";

import { useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import { useGetSingleCompanyQuery } from "@/src/redux/features/company/companyApi";
import { useGetFollowedCompaniesQuery, useSetCompanyFollowMutation } from "@/src/redux/features/savedJobs/savedJobsApi";
import { useAuth } from "@/src/hooks/useAuth";
import {
  Building2,
  Globe,
  MapPin,
  Users,
  Briefcase,
  Mail,
  Phone,
  Calendar,
  ShieldCheck,
  Target,
  Clock,
  DollarSign,
  Loader2,
  ArrowLeft,
  ArrowUpRight,
  BellPlus,
  BellOff,
} from "lucide-react";
import Link from "next/link";
import { formatJobSalary } from "@/src/lib/jobPresentation";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Card } from "@/src/components/ui/card";
import Header from "@/src/components/common/Header";
import Footer from "@/src/components/common/Footer";
import { toast } from "sonner";
import gsap from "gsap";
import CompanyReviews from "@/src/components/reviews/CompanyReviews";
import StartupCard from "@/src/components/reviews/StartupCard";
import { Stars } from "@/src/components/reviews/Stars";
import { useGetReplyTimeQuery } from "@/src/redux/features/reviews/reviewsApi";
import { waitingTime } from "@/src/lib/companyInsights";

const CompanyDetailsPage = () => {
  const { id } = useParams();
  const { isJobSeeker, sessionChecked } = useAuth();
  const { data: followedCompanies = [], isLoading: followingLoading } = useGetFollowedCompaniesQuery(undefined,
    { skip: !sessionChecked || !isJobSeeker });
  const [setFollow, { isLoading: updatingFollow }] = useSetCompanyFollowMutation();
  const isFollowing = followedCompanies.includes(String(id));
  const toggleFollow = async () => {
    try {
      await setFollow({ companyId: String(id), following: !isFollowing }).unwrap();
      toast.success(isFollowing ? "Employer unfollowed" : "Employer followed. New job alerts are enabled.");
    } catch (error: any) { toast.error(error?.data?.message || "Could not update employer follow"); }
  };
  const containerRef = useRef<HTMLDivElement>(null);
  const {
    data: response,
    isLoading,
    error,
  } = useGetSingleCompanyQuery(id as string);
  const company = response?.data;
  const { data: replyTime } = useGetReplyTimeQuery(String(id), { skip: !company });

  useEffect(() => {
    if (!isLoading && company) {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          ".hero-content",
          { opacity: 0, y: -20 },
          { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" },
        );
        gsap.fromTo(
          ".stat-item",
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.4,
            stagger: 0.1,
            delay: 0.3,
            ease: "power2.out",
          },
        );
        gsap.fromTo(
          ".main-card",
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
            stagger: 0.15,
            delay: 0.5,
            ease: "power2.out",
          },
        );
      }, containerRef);
      return () => ctx.revert();
    }
  }, [isLoading, company]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas">
        <Header />
        <div className="flex flex-1 flex-col items-center justify-center">
          <div className="rounded-3xl border border-line bg-white/90 p-8 text-center shadow-xl backdrop-blur">
            <Loader2 className="mx-auto mb-4 h-12 w-12 animate-spin text-ink" />
            <p className="text-sm font-semibold uppercase tracking-widest text-ink">
              Loading Company Profile...
            </p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !company) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas">
        <Header />
        <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-red-50">
            <Building2 className="h-10 w-10 text-red-400" />
          </div>
          <h3 className="text-2xl font-semibold text-ink">
            Company not found
          </h3>
          <p className="mt-2 max-w-md text-ink-soft">
            We couldn&apos;t find the company profile you&apos;re looking for.
          </p>
          <Link href="/companies" className="mt-8">
            <Button className="h-12 bg-ink px-8 font-semibold text-white">
              <ArrowLeft className="mr-2 h-4 w-4" /> Browse Companies
            </Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const stats = [
    { label: "Company Size", value: company.companySize || "N/A", icon: Users },
    {
      label: "Industry",
      value: company.industries || "Technology",
      icon: Briefcase,
    },
    {
      label: "Location",
      value: company.companyLocation || "Global",
      icon: MapPin,
    },
    {
      label: "Since",
      value: company.createdAt
        ? new Date(company.createdAt).getFullYear()
        : "N/A",
      icon: Calendar,
    },
  ];

  return (
    <div
      ref={containerRef}
      className="flex min-h-screen flex-col bg-canvas"
    >
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-ink pb-36 pt-24 text-white shadow-2xl">
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/20 to-transparent" />

          <div className="hero-content container mx-auto px-6 relative z-10">
            <Link
              href="/companies"
              className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-bold text-white/85 backdrop-blur-sm transition-colors hover:bg-white/15"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to companies
            </Link>

            <div className="flex flex-col items-center gap-10 lg:flex-row lg:items-start">
              {/* Logo */}
              <div className="relative group">
                <div className="absolute -inset-1 rounded-[2rem] bg-white/20 opacity-25 blur transition duration-500 group-hover:opacity-40" />
                <div className="relative flex h-36 w-36 items-center justify-center rounded-3xl border border-white/20 bg-white p-6 shadow-2xl">
                  {company.companyLogo ? (
                    <img
                      src={company.companyLogo}
                      alt={company.companyName}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <Building2 className="h-16 w-16 text-ink" />
                  )}
                </div>
              </div>

              {/* Title */}
              <div className="flex-1 space-y-5 text-center lg:text-left">
                <div className="flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                  {company.verification?.status === "verified" && <Badge className="flex items-center gap-2 border-emerald-300/30 bg-emerald-400/15 px-3 py-1 text-xs font-semibold tracking-wider text-emerald-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                    Verified Employer
                  </Badge>}
                  <Badge className="border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white">
                    {company.industries || "Company"}
                  </Badge>
                </div>
                <h1 className="text-4xl font-semibold tracking-tight text-white md:text-6xl">
                  {company.companyName}
                </h1>
                {(!!company.reviewStats?.reviews || replyTime) && <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm font-medium text-white lg:justify-start">
                  {!!company.reviewStats?.reviews && <a href="#reviews" className="inline-flex items-center gap-2 underline-offset-4 hover:underline"><Stars value={company.reviewStats.average || 0} />
                    {company.reviewStats.average?.toFixed(1)} · {company.reviewStats.reviews} {company.reviewStats.reviews === 1 ? "review" : "reviews"}</a>}
                  {replyTime && <span className="inline-flex items-center gap-2"><Clock className="h-4 w-4 text-white/70" />Usually replies to applications in {waitingTime(replyTime.medianHours)}</span>}
                </div>}
                {isJobSeeker && <button type="button" onClick={() => void toggleFollow()}
                  disabled={followingLoading || updatingFollow}
                  aria-pressed={isFollowing} className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white px-4 py-2 text-sm font-semibold text-ink disabled:opacity-60">
                  {isFollowing ? <BellOff className="h-4 w-4"/> : <BellPlus className="h-4 w-4"/>}
                  {isFollowing ? "Unfollow employer" : "Follow for new jobs"}
                </button>}
                <div className="flex flex-wrap items-center justify-center gap-4 text-base font-medium text-white/75 lg:justify-start">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-white/70" />
                    {company.companyLocation || "Global"}
                  </div>
                  {company.website && (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 transition-colors hover:text-white"
                    >
                      <Globe className="h-5 w-5 text-white/70" />
                      Visit Website
                      <ArrowUpRight className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Main Content */}
        <div className="container relative z-20 mx-auto -mt-24 px-6 pb-20">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            {/* Left: Stats & Contact */}
            <div className="space-y-6 lg:col-span-1">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
                {stats.map((stat, i) => (
                  <Card
                    key={i}
                    className="stat-item group border border-line bg-white/95 p-5 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-brand-300"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 transition-colors group-hover:bg-ink-hover">
                        <stat.icon className="h-5 w-5 text-ink group-hover:text-white transition-colors" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-widest text-ink-soft">
                          {stat.label}
                        </p>
                        <p className="truncate text-lg font-semibold text-ink">
                          {stat.value}
                        </p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              {/* Contact Card */}
              <Card className="main-card space-y-5 border border-line bg-white/95 p-6 backdrop-blur">
                <h3 className="flex items-center gap-2 text-lg font-semibold text-ink">
                  <Target className="h-5 w-5 text-ink" />
                  Contact Details
                </h3>
                <div className="space-y-3">
                  <div
                    className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line bg-canvas p-3 transition-colors hover:bg-canvas"
                    onClick={() => {
                      if (company.userId?.email) {
                        navigator.clipboard.writeText(company.userId.email);
                        toast.success("Email copied!");
                      }
                    }}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white shadow-sm">
                      <Mail className="h-4 w-4 text-ink" />
                    </div>
                    <div className="min-w-0 overflow-hidden">
                      <p className="text-xs font-semibold uppercase tracking-widest text-ink-soft">
                        Email
                      </p>
                      <p className="truncate text-sm font-bold text-ink">
                        {company.userId?.email || "Not available"}
                      </p>
                    </div>
                  </div>
                  {company.userId?.phoneNumber && (
                    <div className="flex items-center gap-3 rounded-2xl border border-line bg-canvas p-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white shadow-sm">
                        <Phone className="h-4 w-4 text-emerald-500" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-widest text-ink-soft">
                          Phone
                        </p>
                        <p className="text-sm font-bold text-ink">
                          {company.userId?.phoneNumber}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            </div>

            {/* Right: Description & Jobs */}
            <div className="space-y-6 lg:col-span-2">
              <Card className="main-card border border-line bg-white/95 p-8 backdrop-blur">
                <h2 className="mb-6 flex items-center gap-3 text-2xl font-semibold text-ink">
                  <ShieldCheck className="h-7 w-7 text-ink" />
                  About the Company
                </h2>
                <div className="max-w-none whitespace-pre-line text-base font-medium leading-8 text-ink-soft">
                  {company.description || "No description provided."}
                </div>
              </Card>

              {/* Open Positions */}
              {company.jobs && company.jobs.length > 0 && (
                <Card className="main-card space-y-6 border border-line bg-white/95 p-8 backdrop-blur">
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-3 text-xl font-semibold text-ink">
                      <Briefcase className="h-6 w-6 text-ink" />
                      Open Positions
                    </h2>
                    <Badge className="border-none bg-brand-50 px-3 py-1 text-xs font-semibold text-ink">
                      {company.jobs.length} Active
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {company.jobs.map((job: any) => (
                      <div
                        key={job._id}
                        className="group rounded-3xl border border-line bg-canvas p-5 transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:shadow-xl"
                      >
                        {job.bannerUrl && <img src={job.bannerUrl} alt={`Banner for ${job.title}`} loading="lazy" className="mb-4 h-36 w-full rounded-2xl object-cover" />}
                        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
                          <div className="space-y-2">
                            <h3 className="text-lg font-semibold text-ink transition-colors group-hover:text-brand">
                              {job.title}
                            </h3>
                            <div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-ink-soft">
                              <span className="flex items-center gap-1.5 rounded-2xl bg-white px-3 py-2">
                                <MapPin className="h-3.5 w-3.5 text-ink" />
                                {job.location || "Remote"} ({job.locationType})
                              </span>
                              <span className="flex items-center gap-1.5 rounded-2xl bg-white px-3 py-2">
                                <Clock className="h-3.5 w-3.5 text-ink" />
                                {job.type?.replace("-", " ")}
                              </span>
                              <span className="flex items-center gap-1.5 rounded-2xl bg-white px-3 py-2">
                                <DollarSign className="h-3.5 w-3.5 text-emerald-500" />
                                {formatJobSalary(job.salaryMin, job.salaryMax, job.salaryPeriod, true, job.salaryCurrency)}
                              </span>
                            </div>
                          </div>
                          <Link href={`/job/${job._id}`}>
                            <Button className="h-11 bg-ink px-6 font-semibold text-white transition-all active:scale-95">
                              View Details
                              <ArrowUpRight className="ml-2 h-4 w-4" />
                            </Button>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {company.startup && <StartupCard startup={company.startup} />}
              <CompanyReviews companyId={company._id} companyName={company.companyName} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default CompanyDetailsPage;
