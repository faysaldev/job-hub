import { baseApi } from "@/src/redux/baseApi/baseApi";

export interface SkillTestSummary { _id: string; title: string; skill: string; description?: string; status: "draft" | "published" | "archived"; timeLimitMinutes: number; passPercent: number;
  questionCount: number; updatedAt: string; sent?: number; taken?: number; passed?: number }
export interface TestResult { person?: { name?: string; image?: string } | null; title: string; skill: string; status: TestAttempt["status"]; score?: number; passed?: boolean; right?: number; questionCount?: number; createdAt: string; submittedAt?: string; applicationId?: string }
export interface TestQuestionInput { text: string; options: string[]; correct: number }
export interface SkillTestInput { title: string; skill: string; description?: string; questions: TestQuestionInput[]; questionsPerAttempt?: number; timeLimitMinutes: number; passPercent: number }
export interface TestAttempt { _id: string; testId: string; title: string; skill: string; status: "invited" | "active" | "submitted" | "expired"; timeLimitMinutes: number; passPercent: number;
  forCompany: boolean; questionCount?: number; companyName?: string; expiresAt?: string; startedAt?: string; dueAt?: string; submittedAt?: string; score?: number; passed?: boolean; createdAt: string; retakeAt?: string;
  /** The server's clock: the time left must not depend on this device's. */ now?: string; questions?: Array<{ text: string; options: string[] }> }
export interface Badge { skill: string; testId: string; score?: number; earnedAt: string }
export interface SendResult { results: Array<{ id: string; ok: boolean; error?: string }>; succeeded: number; failed: number }

const data = <T,>(response: { data: T }) => response.data;
const tests = (response: { data: { tests: SkillTestSummary[] } }) => response.data.tests;
const skillTestsApi = baseApi.injectEndpoints({ endpoints: (builder) => ({
  getSkillTests: builder.query<SkillTestSummary[], void>({ query: () => "/skill-tests", transformResponse: tests, providesTags: ["skillTests"] }),
  getMyTests: builder.query<{ badges: Badge[]; attempts: TestAttempt[] }, void>({ query: () => "/skill-tests/mine", transformResponse: data, providesTags: ["skillTests"] }),
  startTest: builder.mutation<TestAttempt, { testId?: string; attemptId?: string }>({
    query: ({ testId, attemptId }) => ({ url: attemptId ? `/skill-tests/attempts/${attemptId}/start` : `/skill-tests/${testId}/start`, method: "POST" }), transformResponse: data, invalidatesTags: ["skillTests"],
  }),
  getAttempt: builder.query<TestAttempt, string>({ query: (id) => `/skill-tests/attempts/${id}`, transformResponse: data }),
  submitTest: builder.mutation<TestAttempt, { id: string; answers: (number | null)[] }>({
    query: ({ id, answers }) => ({ url: `/skill-tests/attempts/${id}/submit`, method: "POST", body: { answers } }), transformResponse: data, invalidatesTags: ["skillTests", "jobSeekerProfile"],
  }),
  getManagedTests: builder.query<{ tests: SkillTestSummary[]; results?: TestResult[] }, void>({ query: () => "/skill-tests/manage", transformResponse: data, providesTags: ["skillTests"] }),
  getManagedTest: builder.query<SkillTestInput & { _id: string }, string>({ query: (id) => `/skill-tests/manage/${id}`, transformResponse: data, providesTags: ["skillTests"] }),
  saveTest: builder.mutation<{ data: SkillTestSummary }, { id?: string; body: SkillTestInput }>({
    query: ({ id, body }) => ({ url: id ? `/skill-tests/${id}` : "/skill-tests", method: id ? "PUT" : "POST", body }), invalidatesTags: ["skillTests"],
  }),
  setTestStatus: builder.mutation<unknown, { id: string; status: SkillTestSummary["status"] }>({ query: ({ id, status }) => ({ url: `/skill-tests/${id}`, method: "PATCH", body: { status } }), invalidatesTags: ["skillTests"] }),
  sendTest: builder.mutation<SendResult, { id: string; applicationIds: string[] }>({
    query: ({ id, applicationIds }) => ({ url: `/skill-tests/${id}/send`, method: "POST", body: { applicationIds } }), transformResponse: data, invalidatesTags: ["applications", "billing"],
  }),
}) });
export const { useGetSkillTestsQuery, useGetMyTestsQuery, useStartTestMutation, useGetAttemptQuery, useSubmitTestMutation, useGetManagedTestsQuery, useGetManagedTestQuery,
  useSaveTestMutation, useSetTestStatusMutation, useSendTestMutation } = skillTestsApi;
