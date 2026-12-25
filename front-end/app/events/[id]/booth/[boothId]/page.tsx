import type { Metadata } from "next";
import BoothPage from "@/src/components/events/BoothPage";
export const metadata: Metadata = { title: "Company booth", robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ id: string; boothId: string }> }) { const { id, boothId } = await params; return <BoothPage id={id} boothId={boothId} />; }
