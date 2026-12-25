"use client";
import { SecureAssetLink } from "@/src/components/assets/SecureAssetLink";

import { useEffect, useRef } from "react";
import { Card } from "@/src/components/ui/card";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import {
  Building2,
  Calendar,
  ExternalLink,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  Star,
  Briefcase,
  ArrowRight,
  Sparkles,
  FileText,
} from "lucide-react";
import Link from "next/link";
import { TableLoading } from "@/src/components/feedback/LoadingStates";
import { ErrorState } from "@/src/components/feedback/StateViews";
import gsap from "gsap";
import { useGetUserApplicationsQuery } from "@/src/redux/features/applications/applicationsApi";
import { useCreateCheckoutSessionMutation, useGetBoostOfferQuery } from "@/src/redux/features/stripe/stripeApi";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { waitingTime } from "@/src/lib/companyInsights";
import { truncate } from "@/src/lib/truncate";

const AppliedJobs = ({ userId }: { userId: string }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { data: applications = [], isLoading, isError, refetch } = useGetUserApplicationsQuery();
  const { data: priceData } = useGetBoostOfferQuery();
  const [startCheckout, { isLoading: checkoutLoading }] = useCreateCheckoutSessionMutation();
  const router = useRouter();
  const retryHighlight = async (applicationId: string) => {
    try {
      const { data } = await startCheckout({ applicationId }).unwrap();
      if (data.checkoutUrl) window.location.assign(data.checkoutUrl);
      else if (data.status === "verifying") router.push(`/applied-successfully?session_id=${encodeURIComponent(data.sessionId)}`);
      else toast.error("Checkout is unavailable. Your Standard application remains active.");
    } catch (error: any) { toast.error(error?.data?.message || "Could not reopen checkout. Your Standard application is saved."); }
  };

  useEffect(() => {
    if (!isLoading && applications.length > 0) {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          ".application-card",
          { opacity: 0, y: 30, scale: 0.95 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.6,
            stagger: 0.1,
            ease: "back.out(1.2)",
          },
        );
      }, containerRef);
      return () => ctx.revert();
    }
  }, [isLoading, applications]);

  const getStatusConfig = (status: string) => {
    switch (status) {
      case "applied":
        return {
          label: "Applied",
          color: "bg-brand-50 text-ink border-line",
          icon: Clock,
          bgColor: "bg-ink",
        };
      case "under_review":
        return {
          label: "Under Review",
          color: "bg-canvas text-ink border-line",
          icon: Eye,
          bgColor: "bg-brand",
        };
      case "interview":
        return {
          label: "Interviewing",
          color: "bg-brand-50 text-ink border-line",
          icon: Star,
          bgColor: "bg-ink",
        };
      case "hired":
        return {
          label: "Hired",
          color: "bg-green-500/10 text-green-600 border-green-500/30",
          icon: CheckCircle,
          bgColor: "bg-green-500",
        };
      case "rejected":
        return {
          label: "Rejected",
          color: "bg-red-500/10 text-red-600 border-red-500/30",
          icon: XCircle,
          bgColor: "bg-red-500",
        };
      default:
        return {
          label: status.charAt(0).toUpperCase() + status.slice(1),
          color: "bg-canvas text-ink-soft border-line",
          icon: Clock,
          bgColor: "bg-brand",
        };
    }
  };

  if (isLoading) return <TableLoading rows={4} />;
  if (isError) return <ErrorState description="Your applications could not be loaded." onRetry={() => void refetch()} />;

  if (applications.length === 0) {
    return (
      <Card className="group relative overflow-hidden border border-dashed border-line bg-canvas p-12 text-center">
        <div className="pointer-events-none absolute inset-0 bg-canvas" />
        <div className="relative z-10">
          <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-3xl bg-brand-50 transition-transform duration-300 group-hover:scale-105">
            <Briefcase className="h-12 w-12 text-ink" />
          </div>
          <h3 className="mb-3 text-2xl font-semibold text-ink">
            No Applications Yet
          </h3>
          <p className="mx-auto mb-8 max-w-sm leading-relaxed text-ink-soft">
            Your career journey starts here! Browse available opportunities
            and find your dream job today.
          </p>
          <Button
            asChild
            className="h-12 bg-ink px-8 font-semibold text-white transition-all hover:bg-ink-hover"
          >
            <Link href="/job">
              Find My Next Role
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div ref={containerRef} className="space-y-5">
      {applications.map((app: any) => {
        const job = app.job_id;
        if (!job) return null;

        const statusConfig = getStatusConfig(app.status);
        const StatusIcon = statusConfig.icon;
        const company = job.company;

        return (
          <Card
            key={app._id}
            className="application-card group relative overflow-hidden border border-line bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-brand-300"
          >
            {/* Status indicator bar */}
            <div
              className={`absolute top-0 left-0 right-0 h-1 ${statusConfig.bgColor} opacity-70`}
            />

            {/* Decorative Accent */}
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row">
              <div className="flex w-full flex-1 gap-5">
                {/* Company Logo */}
                <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-line bg-canvas p-1 shadow-sm transition-transform duration-300 group-hover:scale-105">
                  {company?.companyLogo ? (
                    <img
                      src={company.companyLogo}
                      alt={company.companyName}
                      className="h-full w-full rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center rounded-xl bg-canvas text-xl font-semibold text-ink">
                      {company?.companyName?.charAt(0) || "C"}
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-3">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <Link href={`/job/${job._id}`}>
                        <h3 className="text-xl font-semibold leading-tight tracking-tight text-ink transition-colors group-hover:text-brand">
                          {job.title}
                        </h3>
                      </Link>
                      <div className="mt-1.5 flex items-center gap-2 font-semibold text-ink-soft">
                        <Building2 className="h-4 w-4" />
                        <span>
                          {company?.companyName || "Company Info Unavailable"}
                        </span>
                      </div>
                    </div>
                    <Badge
                      className={`${statusConfig.color} flex items-center gap-1.5 border px-3 py-1 text-xs font-semibold uppercase tracking-wider`}
                    >
                      <StatusIcon className="h-3.5 w-3.5" />
                      {statusConfig.label}
                    </Badge>
                  </div>

                  {app.employer_message && (
                    <div className="rounded-2xl border border-line bg-canvas p-4 text-sm text-gray-700">
                      <p className="mb-1 font-semibold text-ink">Message from the employer</p>
                      <p className="whitespace-pre-wrap">{app.employer_message}</p>
                    </div>
                  )}

                  {/* Application Meta */}
                  <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                    <div className="flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1.5 font-semibold">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>
                        {new Date(app.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    {app.viewedAt && app.status === "applied" && (
                      <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800">
                        <Eye className="h-3.5 w-3.5" />
                        <span>Viewed {new Date(app.viewedAt).toLocaleDateString()}</span>
                      </div>
                    )}
                    {app.usualReply && (
                      <div className="flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1.5 font-semibold">
                        <Clock className="h-3.5 w-3.5" />
                        <span>Usually replies in {waitingTime(app.usualReply.medianHours)}</span>
                      </div>
                    )}
                    {job.type && (
                      <div className="flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1.5 font-semibold capitalize">
                        <Briefcase className="h-3.5 w-3.5" />
                        <span>{job.type}</span>
                      </div>
                    )}
                    {app.boostPaymentStatus === "paid" && app.paid_amount > 0 && (
                      <div className="flex items-center gap-1.5 rounded-full border border-line bg-canvas px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-ink">
                        <Sparkles className="h-3 w-3" />
                        <span>Highlighted · ${app.paid_amount.toFixed(2)}</span>
                      </div>
                    )}
                    {app.boostPaymentStatus !== "paid" && app.boostPaymentStatus !== "refunded" &&
                      priceData?.data.available && typeof priceData.data.priceCents === "number" && (
                        <button type="button" onClick={() => void retryHighlight(app._id)} disabled={checkoutLoading}
                          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-gray-50 disabled:opacity-50">
                          <Sparkles className="h-3 w-3" />{checkoutLoading ? "Opening…" :
                            `${app.boostPaymentStatus === "pending" ? "Resume highlight checkout" : "Add optional highlight"} · $${(priceData.data.priceCents / 100).toFixed(2)}`}
                        </button>
                      )}
                    {app.boostPaymentStatus === "refunded" && <span className="text-xs text-rose-700">Highlight payment reversed</span>}
                    {app.resume_url && (
                      <SecureAssetLink
                        reference={app.resume_url}
                        className="flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-ink transition-colors hover:bg-canvas"
                      >
                        <FileText className="h-3 w-3" />
                        View Resume
                      </SecureAssetLink>
                    )}
                  </div>

                  {app.cover_letter && (
                    <div className="relative group/letter">
                      <p className="rounded-2xl border border-line bg-canvas p-3 text-xs italic leading-relaxed text-ink-soft">
                        "{truncate(app.cover_letter, 120)}"
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex w-full items-center gap-2 md:w-auto md:flex-col">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-10 flex-1 border-line font-semibold text-ink transition-all hover:bg-ink-hover hover:text-white md:w-full"
                  asChild
                >
                  <Link href={`/job/${job._id}`}>
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Details
                  </Link>
                </Button>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
};

export default AppliedJobs;
