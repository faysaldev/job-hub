"use client";
import { useEffect, useState, type ReactNode } from "react";
import { EmptyState } from "@/src/components/feedback/StateViews";
import { ListState } from "@/src/components/layout/workspaceUi";
import { useAuth } from "@/src/hooks/useAuth";
import { useGetEventQuery, type EventDetails, type EventPhase } from "@/src/redux/features/events/eventsApi";

/** The page may stay open across the start or the end, so the time is looked at again and again. */
export const useNow = () => { const [now, setNow] = useState(() => Date.now()); useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 15_000); return () => clearInterval(timer); }, []); return now; };
export const phaseAt = (event: EventDetails, now: number): EventPhase => now < Date.parse(event.startsAt) ? "upcoming" : now < Date.parse(event.endsAt) ? "live" : "past";

/** Loads one event, keeps it fresh, and shows what went wrong when it cannot. */
export function WithEvent({ id, children }: { id: string; children: (event: EventDetails) => ReactNode }) {
  const { sessionChecked } = useAuth();
  const { data, isLoading, isError, error, refetch } = useGetEventQuery(id, { skip: !sessionChecked, refetchOnMountOrArgChange: true, pollingInterval: 60_000 });
  const missing = isError && [400, 404].includes((error as { status?: number }).status || 0);
  if (data && !missing) return children(data);
  return <div className="jh-container py-16">{missing ? <EmptyState title="This event is not available" description="It was cancelled, or the address is wrong." actionLabel="See all events" actionHref="/events" /> : <ListState loading={isLoading || !sessionChecked} error={isError} retry={() => void refetch()} what="this event" />}</div>;
}
