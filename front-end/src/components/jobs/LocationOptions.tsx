"use client";

import { useGetDiscoveryQuery } from "@/src/redux/features/generals/generalsApi";

export const LOCATION_OPTIONS_ID = "jobhub-locations";

/** Suggests the places that have open jobs right now. Any other place can still be typed. */
export default function LocationOptions() {
  const { data } = useGetDiscoveryQuery();
  return (
    <datalist id={LOCATION_OPTIONS_ID}>
      <option value="Remote" />
      {data?.locations?.map(({ name, count }) => <option key={name} value={name}>{`${count} ${count === 1 ? "job" : "jobs"}`}</option>)}
    </datalist>
  );
}
