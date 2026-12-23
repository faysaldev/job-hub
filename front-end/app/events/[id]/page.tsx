import type { Metadata } from "next";
import EventPage from "@/src/components/events/EventPage";
import { publicEntity, safeMetaText } from "@/src/lib/publicMetadata";
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params, event = await publicEntity<{ title?: string; description?: string }>("events", id);
  return event ? { title: safeMetaText(event.title, 100), description: safeMetaText(event.description), alternates: { canonical: `/events/${id}` } } : { title: "Hiring event", robots: { index: false } };
}
export default async function Page({ params }: Props) { return <EventPage id={(await params).id} />; }
