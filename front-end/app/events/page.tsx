import type { Metadata } from "next";
import EventsPage from "@/src/components/events/EventsPage";
export const metadata: Metadata = { title: "Live hiring events", description: "Meet employers online: visit company booths, ask questions in a live chat and see open jobs.", alternates: { canonical: "/events" } };
export default function Page() { return <EventsPage />; }
