"use client";

import { useEffect, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  CheckCircle2, ArrowRight, Sparkles,
  Calendar, ShieldCheck, Package, ReceiptText,
  CreditCard, Briefcase, Rocket, Trophy, Zap,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Card } from "@/src/components/ui/card";
import { Badge } from "@/src/components/ui/badge";
import { useGetPaymentDetailsQuery } from "@/src/redux/features/stripe/stripeApi";
import gsap from "gsap";
import Link from "next/link";

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-ink flex flex-col items-center justify-center p-4">
      <div className="w-16 h-16 border-4 border-white/30 border-t-white rounded-full animate-spin mb-6" />
      <h2 className="text-xl font-bold text-white animate-pulse">Verifying Payment...</h2>
      <p className="text-white/50 text-xs font-semibold uppercase tracking-widest mt-2">Connecting to Stripe Securely</p>
    </div>
  );
}

const SuccessContent = () => {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const containerRef = useRef<HTMLDivElement>(null);

  const { data: paymentResponse, isLoading, isError, refetch } = useGetPaymentDetailsQuery(sessionId || "", {
    skip: !sessionId, pollingInterval: sessionId ? 5000 : 0, refetchOnMountOrArgChange: true,
  });
  const paymentData = paymentResponse?.data;
  const paymentConfirmed = !!sessionId && paymentData?.completed === true;
  const paymentRejected = paymentData?.checkoutStatus === "expired" || paymentData?.benefitStatus === "refunded";
  const paymentProcessing = !!sessionId && !paymentConfirmed && !paymentRejected && !isError;

  useEffect(() => {
    if (!isLoading) {
      const ctx = gsap.context(() => {
        gsap.from(".animate-in", { opacity: 0, y: 30, duration: 0.8, stagger: 0.15, ease: "power3.out" });
        gsap.from(".success-icon", { scale: 0, rotate: -180, duration: 1, ease: "back.out(1.7)", delay: 0.2 });
        gsap.to(".sparkle", { opacity: 1, scale: 1, duration: 0.5, stagger: 0.1, ease: "back.out(2)", delay: 0.8 });
      }, containerRef);
      return () => ctx.revert();
    }
  }, [isLoading]);

  if (isLoading) return <LoadingScreen />;

  const highlights = [
    { icon: ShieldCheck, label: "Security", value: "Hosted checkout", bg: "bg-brand-50", color: "text-brand-600" },
    { icon: Zap, label: "Benefit", value: paymentConfirmed ? "Verified highlight" : paymentProcessing ? "Webhook pending" : "Standard application", bg: "bg-amber-50", color: "text-amber-600" },
    { icon: Trophy, label: "Status", value: paymentConfirmed ? "Activated" : paymentProcessing ? "Awaiting confirmation" : "Submitted", bg: "bg-green-50", color: "text-green-600" },
    { icon: Rocket, label: "Access", value: paymentConfirmed ? "Highlighted" : "Standard", bg: "bg-brand-50", color: "text-brand-600" },
  ];

  return (
    <div ref={containerRef} className="min-h-screen bg-canvas py-16 px-4 relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-1/4 -left-48 w-96 h-96 bg-canvas rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 -right-48 w-96 h-96 bg-canvas rounded-full blur-3xl" />
      </div>

      <div className="max-w-5xl mx-auto relative">
        <div className="grid md:grid-cols-5 gap-8 items-start">
          {/* Main Card */}
          <div className="md:col-span-3 space-y-5">
            <Card className="animate-in border border-white/60 p-10 bg-white/80 backdrop-blur-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-green-50 to-emerald-50 rounded-full -mr-32 -mt-32 opacity-60" />
              <div className="relative z-10 text-center space-y-8">
                <div className="relative inline-block">
                  <div className={`success-icon w-24 h-24 bg-gradient-to-br ${paymentConfirmed ? 'from-emerald-500 to-brand-600 shadow-emerald-500/25' : 'from-ink to-ink '} rounded-3xl flex items-center justify-center shadow-xl mx-auto`}>
                    <CheckCircle2 className="h-12 w-12 text-white" />
                  </div>
                  <Sparkles className="sparkle absolute -top-4 -right-4 h-8 w-8 text-amber-400 opacity-0 scale-0" />
                  <Sparkles className="sparkle absolute -bottom-2 -left-6 h-6 w-6 text-brand-400 opacity-0 scale-0" />
                </div>
                <div className="space-y-3">
                  <Badge className={`${paymentConfirmed ? 'bg-green-100 text-green-700' : 'bg-brand-100 text-brand-700'} border-none px-4 py-1 text-xs font-bold uppercase tracking-widest`}>
                    {paymentConfirmed ? "Highlight Activated" : paymentProcessing ? "Awaiting Payment Verification" : "Standard Application"}
                  </Badge>
                  <h1 className="text-4xl font-semibold text-ink tracking-tight leading-tight">
                    {paymentConfirmed ? (
                      <>Payment<br />Confirmed!</>
                    ) : paymentProcessing ? (
                      <>Application Saved<br />Payment Pending</>
                    ) : (
                      <>Applied<br />Successfully!</>
                    )}
                  </h1>
                  <p className="text-ink-soft font-medium text-lg max-w-sm mx-auto">
                    {paymentConfirmed ? (
                      "Your optional highlight payment is confirmed. It does not guarantee an interview or influence hiring decisions."
                    ) : paymentProcessing ? (
                      "Your application is submitted. Any optional paid highlight remains inactive until confirmed by Stripe."
                    ) : (
                      isError ? "Payment verification is temporarily unavailable. Check your applications or retry." : "Your Standard application has been received; no paid highlight is currently active."
                    )}
                  </p>
                </div>
                <div className="pt-4 flex flex-col gap-3">
                  {sessionId && (isError || paymentProcessing) && <Button variant="outline" onClick={() => void refetch()} className="w-full">Check payment status again</Button>}
                  <Link href="/job-seeker/applications">
                    <Button className="w-full h-14 bg-ink text-white font-semibold transition-all active:scale-95 hover:bg-ink-hover">
                      Track Application Status
                      <ArrowRight className="h-5 w-5 ml-2" />
                    </Button>
                  </Link>
                  <Link href="/job">
                    <Button variant="ghost" className="w-full h-12 font-semibold text-ink-soft hover:text-ink hover:bg-canvas">
                      Return to Job Board
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>

            <div className="animate-in grid grid-cols-2 sm:grid-cols-4 gap-3">
              {highlights.map((h) => (
                <div key={h.label} className="bg-white/80 backdrop-blur-sm border border-white/40 p-4 rounded-2xl shadow-md flex flex-col items-center text-center gap-2">
                  <div className={`w-10 h-10 rounded-xl ${h.bg} flex items-center justify-center`}>
                    <h.icon className={`h-5 w-5 ${h.color}`} />
                  </div>
                  <p className="text-xs font-semibold text-ink-soft uppercase tracking-widest">{h.label}</p>
                  <p className="text-sm font-bold text-ink">{h.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Sidebar */}
          <div className="md:col-span-2 space-y-5">
            {sessionId ? (
              <Card className="animate-in border border-white/40 p-8 bg-white/70 backdrop-blur-xl">
                <h2 className="text-lg font-semibold text-ink mb-6 flex items-center gap-3">
                  <ReceiptText className="h-5 w-5 text-ink-soft" />
                  Payment Summary
                </h2>
                <div className="space-y-5">
                  <div className="flex justify-between items-center">
                    <span className="text-ink-soft font-medium text-sm">Checkout amount</span>
                    <span className="text-2xl font-semibold text-ink">
                      ${paymentData?.amountTotal?.toFixed(2) ?? "—"}
                    </span>
                  </div>
                  <div className="h-px bg-gray-200" />
                  {[
                    { icon: CreditCard, label: "Transaction ID", value: paymentData?.sessionId ? `${paymentData.sessionId.slice(0, 20)}...` : "—" },
                    { icon: Briefcase, label: "Payment Target", value: "Optional Application Highlight" },
                    { icon: Package, label: "Status", value: paymentConfirmed ? "Highlighted" : paymentRejected ? "Not active" : "Awaiting verified webhook" },
                  ].map((row) => (
                    <div key={row.label} className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-canvas flex items-center justify-center flex-shrink-0">
                        <row.icon className="h-4 w-4 text-ink-soft" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-ink-soft uppercase tracking-widest">{row.label}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          {row.label === "Status" && <div className="w-2 h-2 rounded-full bg-emerald-500" />}
                          <span className="text-xs font-bold text-ink break-all">{row.value}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            ) : (
              <Card className="animate-in border border-white/40 p-8 bg-white/70 backdrop-blur-xl">
                <h2 className="text-lg font-semibold text-ink mb-6 flex items-center gap-3">
                  <Briefcase className="h-5 w-5 text-ink-soft" />
                  Next Steps
                </h2>
                <div className="space-y-5">
                  {[
                    { step: "1", title: "Recruiter Review", desc: "The hiring team will review your profile & resume." },
                    { step: "2", title: "Get Notified", desc: "Receive email alerts for interview calls or status changes." },
                    { step: "3", title: "Keep Exploring", desc: "Increase your hiring rate by applying to matching jobs." }
                  ].map((item) => (
                    <div key={item.step} className="flex items-start gap-4">
                      <div className="w-8 h-8 rounded-full bg-brand-50 text-ink flex items-center justify-center font-bold text-xs flex-shrink-0">
                        {item.step}
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-ink">{item.title}</h4>
                        <p className="text-xs text-ink-soft mt-0.5 leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            <Card className="animate-in border-none p-8 bg-ink text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-8 -mt-8 blur-2xl" />
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold">What&apos;s Next?</h3>
                    <p className="text-xs text-brand-200">Timeline updates</p>
                  </div>
                </div>
                <p className="text-sm text-brand-100/80 leading-relaxed">
                  {paymentConfirmed ? (
                    "Your optional highlight is confirmed. The recruiter will evaluate your application normally."
                  ) : paymentProcessing ? (
                    "Stripe confirmation is pending. Your application was received regardless of payment status."
                  ) : (
                    "Your application was successfully sent. Check your dashboard for recruiter updates."
                  )}
                </p>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function AppliedSuccessfullyPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <SuccessContent />
    </Suspense>
  );
}
