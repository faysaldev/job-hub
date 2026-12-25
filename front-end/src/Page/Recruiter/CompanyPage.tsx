"use client";
import Link from "next/link";
import { PageHeader } from "@/src/components/layout/workspaceUi";
import CompanyProfile from "@/src/components/Recruiter/CompanyProfile";
import RecruiterLayout from "@/src/components/Recruiter/RecruiterLayout";
import StartupForm from "@/src/components/reviews/StartupForm";
import { Button } from "@/src/components/ui/button";
import { useGetCompanyQuery } from "@/src/redux/features/company/companyApi";

export default function CompanyPage() {
  const { data } = useGetCompanyQuery(), company = data?.data;
  return (
    <RecruiterLayout><div className="max-w-4xl space-y-6">
      <PageHeader kicker="Your company" title="Company profile" action={company && <Button asChild variant="outline"><Link href={`/company/${company._id}`}>See public page</Link></Button>}>What people read about you before they apply.</PageHeader>
      <CompanyProfile />
      {company && <StartupForm key={company._id} startup={company.startup} />}
    </div></RecruiterLayout>
  );
}
