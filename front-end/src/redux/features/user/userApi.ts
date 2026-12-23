import { baseApi } from "@/src/redux/baseApi/baseApi";

const userApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // GET /users/self/in — get current user details
    getMe: builder.query({
      query: () => ({ url: "/users/self/in", method: "GET" }),
      providesTags: ["user"],
    }),

    // PATCH /users/update — update profile (supports image upload)
    updateProfile: builder.mutation({
      query: (formData: FormData | Record<string, unknown>) => ({
        url: "/users/update",
        method: "PATCH",
        body: formData,
      }),
      invalidatesTags: ["user"],
    }),

    // PATCH /users/change-password
    changePassword: builder.mutation({
      query: (body: { currentPassword: string; newPassword: string }) => ({
        url: "/users/change-password",
        method: "PATCH",
        body,
      }),
    }),

    // GET /users/export — everything held about the account, as a JSON file
    exportData: builder.mutation<string, void>({
      query: () => ({ url: "/users/export", responseHandler: "text" }),
    }),
    // GET /users/blocked
    getBlocked: builder.query<{ _id: string; name: string; image?: string }[], void>({
      query: () => "/users/blocked",
      transformResponse: (result: { data: { _id: string; name: string; image?: string }[] }) => result.data,
      providesTags: ["user"],
    }),
    // PUT /users/blocked/:userId
    setBlocked: builder.mutation<unknown, { userId: string; blocked: boolean }>({
      query: ({ userId, blocked }) => ({ url: `/users/blocked/${userId}`, method: "PUT", body: { blocked } }),
      invalidatesTags: ["user"],
    }),

    // DELETE /users/delete-profile
    deleteProfile: builder.mutation({
      query: (body: { password: string }) => ({
        url: "/users/delete-profile",
        method: "DELETE",
        body,
      }),
      invalidatesTags: ["user"],
    }),
  }),
});

export const {
  useGetMeQuery,
  useUpdateProfileMutation,
  useChangePasswordMutation,
  useDeleteProfileMutation,
  useExportDataMutation,
  useGetBlockedQuery,
  useSetBlockedMutation,
} = userApi;
