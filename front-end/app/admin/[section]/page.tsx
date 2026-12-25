import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import AdminRecords from "@/src/components/admin/AdminRecords";
import { ADMIN_SECTIONS, isAdminSection } from "@/src/lib/adminRecords";

type Props = { params: Promise<{ section: string }> };
export const generateStaticParams = () => Object.keys(ADMIN_SECTIONS).map((section) => ({ section }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section } = await params;
  return { title: isAdminSection(section) ? ADMIN_SECTIONS[section].title : "Page not found" };
}
export default async function Page({ params }: Props) {
  const { section } = await params;
  if (!isAdminSection(section)) notFound();
  return <Suspense><AdminRecords key={section} kind={section} /></Suspense>;
}
