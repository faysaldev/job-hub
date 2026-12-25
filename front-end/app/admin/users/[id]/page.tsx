import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AccountPage from "@/src/components/admin/AccountPage";
export const metadata: Metadata = { title: "Account" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{24}$/i.test(id)) notFound();
  return <AccountPage key={id} id={id} />;
}
