import { baseApi } from "@/src/redux/baseApi/baseApi";
export type EventPhase = "upcoming" | "live" | "past";
interface EventBase { _id: string; title: string; description: string; startsAt: string; endsAt: string; phase: EventPhase }
export interface EventRow extends EventBase { registered: boolean; companies: Array<{ _id: string; companyName?: string; companyLogo?: string }> }
export interface BoothInput { headline: string; description: string; jobIds: string[] }
export interface Booth { _id: string; headline: string; description?: string; mine: boolean; /** People with its chat open now. */ here: number; company: { _id: string; companyName?: string; companyLogo?: string };
  jobs: Array<{ _id: string; title: string; location?: string; locationType?: string; type?: string; salaryMin?: number; salaryMax?: number; salaryPeriod?: string; salaryCurrency?: string }> }
export interface EventDetails extends EventBase { registered: boolean; canOpenBooth: boolean; myBooth: (BoothInput & { _id: string; closed: boolean }) | null; booths: Booth[] }
export interface ManagedEvent extends EventBase { status: "draft" | "published" | "cancelled"; booths: number; registrations: number; maxBooths?: number; timeZone?: string; tellCompanies?: boolean }
export interface EventInput { title: string; description: string; startsAt: string; endsAt: string; maxBooths?: number | null; timeZone?: string; tellCompanies?: boolean }
export interface ChatMessage { _id: string; boothId: string; name: string; staff: boolean; text: string; createdAt: string; mine?: boolean }
export interface ChatPage { phase: EventPhase; canModerate: boolean; canWrite: boolean; hasMore: boolean; messages: ChatMessage[] }

const data = <T,>(response: { data: T }) => response.data;
const eventsApi = baseApi.injectEndpoints({ endpoints: (builder) => ({
  getEvents: builder.query<EventRow[], void>({ query: () => "/events", transformResponse: (response: { data: { events: EventRow[] } }) => response.data.events, providesTags: ["events"] }),
  getEvent: builder.query<EventDetails, string>({ query: (id) => `/events/${id}`, transformResponse: data, providesTags: ["events"] }),
  joinEvent: builder.mutation<unknown, { id: string; join: boolean }>({ query: ({ id, join }) => ({ url: `/events/${id}/register`, method: join ? "POST" : "DELETE" }), invalidatesTags: ["events"] }),
  saveBooth: builder.mutation<unknown, { id: string; body: BoothInput }>({ query: ({ id, body }) => ({ url: `/events/${id}/booth`, method: "PUT", body }), invalidatesTags: ["events", "billing"] }),
  closeBooth: builder.mutation<unknown, string>({ query: (id) => ({ url: `/events/${id}/booth`, method: "DELETE" }), invalidatesTags: ["events"] }),
  // Kept out of the cache: the chat component merges pages with live messages itself.
  getBoothMessages: builder.query<ChatPage, { boothId: string; before?: string }>({ query: ({ boothId, before }) => ({ url: `/events/booths/${boothId}/messages`, params: before ? { before } : {} }), transformResponse: data, keepUnusedDataFor: 0 }),
  postBoothMessage: builder.mutation<ChatMessage, { boothId: string; text: string }>({ query: ({ boothId, text }) => ({ url: `/events/booths/${boothId}/messages`, method: "POST", body: { text } }), transformResponse: data }),
  removeBoothMessage: builder.mutation<unknown, string>({ query: (id) => ({ url: `/events/messages/${id}`, method: "DELETE" }), invalidatesTags: ["operations"] }),
  getManagedEvents: builder.query<ManagedEvent[], void>({ query: () => "/events/manage", transformResponse: (response: { data: { events: ManagedEvent[] } }) => response.data.events, providesTags: ["events"] }),
  saveEvent: builder.mutation<unknown, { id?: string; body: EventInput }>({ query: ({ id, body }) => ({ url: id ? `/events/${id}` : "/events", method: id ? "PUT" : "POST", body }), invalidatesTags: ["events"] }),
  setEventStatus: builder.mutation<unknown, { id: string; status: "published" | "cancelled" | "ended" }>({ query: ({ id, status }) => ({ url: `/events/${id}`, method: "PATCH", body: { status } }), invalidatesTags: ["events"] }),
}) });
export const { useGetEventsQuery, useGetEventQuery, useJoinEventMutation, useSaveBoothMutation, useCloseBoothMutation, useLazyGetBoothMessagesQuery, usePostBoothMessageMutation, useRemoveBoothMessageMutation,
  useGetManagedEventsQuery, useSaveEventMutation, useSetEventStatusMutation } = eventsApi;
