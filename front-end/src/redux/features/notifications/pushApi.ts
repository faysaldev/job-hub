import { baseApi } from "@/src/redux/baseApi/baseApi";
const pushApi = baseApi.injectEndpoints({ endpoints: (builder) => ({
  getPushKey: builder.query<string, void>({ query: () => "/notifications/push/key", transformResponse: (response: { data: { publicKey: string } }) => response.data.publicKey }),
  savePush: builder.mutation<unknown, { endpoint: string; keys: { p256dh: string; auth: string } }>({ query: (body) => ({ url: "/notifications/push", method: "POST", body }) }),
  removePush: builder.mutation<unknown, string>({ query: (endpoint) => ({ url: "/notifications/push", method: "DELETE", body: { endpoint } }) }),
}) });
export const { useLazyGetPushKeyQuery, useSavePushMutation, useRemovePushMutation } = pushApi;
