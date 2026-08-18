import type {
  AppNotification,
  Expense,
  ItineraryDay,
  ItineraryItem,
  JoinRequest,
  Paginated,
  RSVPStatus,
  Stay,
  TokenPair,
  Trip,
  TripBalances,
  TripDocument,
  TripInvite,
  TripMembership,
  TripPhoto,
  User,
} from "@/lib/types";
import { useAuthStore } from "@/lib/auth-store";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:8000/api/v1";

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(status: number, data: unknown) {
    super(formatApiErrorMessage(data, status));
    this.status = status;
    this.data = data;
  }
}

function formatApiErrorMessage(data: unknown, status: number): string {
  if (!data || typeof data !== "object") {
    return `Request failed (${status})`;
  }
  const record = data as Record<string, unknown>;
  if ("detail" in record) {
    const detail = record.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      return detail
        .map((item) =>
          typeof item === "object" && item && "msg" in item
            ? String((item as { msg: unknown }).msg)
            : String(item),
        )
        .join(", ");
    }
  }
  const parts: string[] = [];
  for (const [key, value] of Object.entries(record)) {
    if (Array.isArray(value)) parts.push(`${key}: ${value.map(String).join(", ")}`);
    else if (typeof value === "string") parts.push(`${key}: ${value}`);
  }
  return parts.join("; ") || `Request failed (${status})`;
}

async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken, setTokens, logout } = useAuthStore.getState();
  if (!refreshToken) return null;
  const res = await fetch(`${API_BASE}/auth/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh: refreshToken }),
  });
  if (!res.ok) {
    logout();
    return null;
  }
  const data = (await res.json()) as TokenPair & { access: string; refresh?: string };
  setTokens(data.access, data.refresh || refreshToken);
  return data.access;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  const token = useAuthStore.getState().accessToken;
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (res.status === 401 && retry) {
    const next = await refreshAccessToken();
    if (next) return apiFetch<T>(path, options, false);
  }

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data);
  return data as T;
}

export const api = {
  register: (body: { email: string; password: string; display_name?: string }) =>
    apiFetch<{ detail: string }>("/auth/register/", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  login: (body: { email: string; password: string }) =>
    apiFetch<TokenPair>("/auth/login/", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  logout: (refresh: string) =>
    apiFetch<void>("/auth/logout/", {
      method: "POST",
      body: JSON.stringify({ refresh }),
    }),
  me: () => apiFetch<User>("/me/"),
  updateMe: (body: {
    profile: Partial<{
      display_name: string;
      bio: string;
      phone: string;
      emergency_contact_name: string;
      emergency_contact_phone: string;
      timezone: string;
    }>;
  }) => apiFetch<User>("/me/", { method: "PATCH", body: JSON.stringify(body) }),
  verifyEmail: (body: { uid: string; token: string }) =>
    apiFetch<{ detail: string }>("/auth/verify-email/", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  passwordReset: (email: string) =>
    apiFetch<{ detail: string }>("/auth/password-reset/", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  passwordResetConfirm: (body: {
    uid: string;
    token: string;
    new_password: string;
  }) =>
    apiFetch<{ detail: string }>("/auth/password-reset/confirm/", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  listTrips: (params?: Record<string, string>) => {
    const q = params ? `?${new URLSearchParams(params)}` : "";
    return apiFetch<Paginated<Trip>>(`/trips/${q}`);
  },
  createTrip: (body: Partial<Trip> & { title: string }) =>
    apiFetch<Trip>("/trips/", { method: "POST", body: JSON.stringify(body) }),
  createTripForm: (form: FormData) =>
    apiFetch<Trip>("/trips/", { method: "POST", body: form }),
  uploadTripCover: (id: number, file: File) => {
    const form = new FormData();
    form.append("cover_image", file);
    return apiFetch<Trip>(`/trips/${id}/cover/`, { method: "POST", body: form });
  },
  uploadAvatar: (file: File) => {
    const form = new FormData();
    form.append("avatar", file);
    return apiFetch<{ avatar: string }>("/me/avatar/", {
      method: "POST",
      body: form,
    });
  },
  getTrip: (id: number) => apiFetch<Trip>(`/trips/${id}/`),
  updateTrip: (id: number, body: Partial<Trip>) =>
    apiFetch<Trip>(`/trips/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  cancelTrip: (id: number) =>
    apiFetch<Trip>(`/trips/${id}/cancel/`, { method: "POST" }),
  listMembers: (id: number) =>
    apiFetch<Paginated<TripMembership> | TripMembership[]>(
      `/trips/${id}/members/`,
    ),
  createInvite: (id: number) =>
    apiFetch<TripInvite>(`/trips/${id}/invites/`, {
      method: "POST",
      body: JSON.stringify({}),
    }),
  listInvites: (id: number) =>
    apiFetch<Paginated<TripInvite> | TripInvite[]>(`/trips/${id}/invites/`),
  redeemInvite: (body: { code?: string; token?: string }) =>
    apiFetch<{ detail: string; trip: Trip }>("/invites/redeem/", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  previewInvite: (token: string) =>
    apiFetch<{ code: string; trip: Trip; link_token: string }>(
      `/join/${token}/`,
    ),
  listJoinRequests: (id: number) =>
    apiFetch<Paginated<JoinRequest> | JoinRequest[]>(
      `/trips/${id}/join-requests/`,
    ),
  requestJoin: (id: number, message = "") =>
    apiFetch<{ detail?: string; trip?: Trip } | JoinRequest>(
      `/trips/${id}/join-requests/`,
      { method: "POST", body: JSON.stringify({ message }) },
    ),
  approveJoinRequest: (tripId: number, requestId: number) =>
    apiFetch<JoinRequest>(
      `/trips/${tripId}/join-requests/${requestId}/approve/`,
      { method: "POST" },
    ),
  rejectJoinRequest: (tripId: number, requestId: number) =>
    apiFetch<JoinRequest>(
      `/trips/${tripId}/join-requests/${requestId}/reject/`,
      { method: "POST" },
    ),
  myJoinRequests: () =>
    apiFetch<Paginated<JoinRequest> | JoinRequest[]>("/me/join-requests/"),
  leaveTrip: (id: number) =>
    apiFetch<void>(`/trips/${id}/leave/`, { method: "POST" }),

  listItineraryDays: (tripId: number) =>
    apiFetch<Paginated<ItineraryDay> | ItineraryDay[]>(
      `/trips/${tripId}/itinerary/days/`,
    ),
  createItineraryDay: (
    tripId: number,
    body: { date: string; note?: string; order?: number },
  ) =>
    apiFetch<ItineraryDay>(`/trips/${tripId}/itinerary/days/`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateItineraryDay: (
    tripId: number,
    dayId: number,
    body: Partial<{ date: string; note: string; order: number }>,
  ) =>
    apiFetch<ItineraryDay>(`/trips/${tripId}/itinerary/days/${dayId}/`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  deleteItineraryDay: (tripId: number, dayId: number) =>
    apiFetch<void>(`/trips/${tripId}/itinerary/days/${dayId}/`, {
      method: "DELETE",
    }),
  createItineraryItem: (
    tripId: number,
    dayId: number,
    body: Partial<ItineraryItem> & { title: string; type: string },
  ) =>
    apiFetch<ItineraryItem>(
      `/trips/${tripId}/itinerary/days/${dayId}/items/`,
      { method: "POST", body: JSON.stringify(body) },
    ),
  updateItineraryItem: (
    tripId: number,
    itemId: number,
    body: Partial<ItineraryItem>,
  ) =>
    apiFetch<ItineraryItem>(`/trips/${tripId}/itinerary/items/${itemId}/`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  deleteItineraryItem: (tripId: number, itemId: number) =>
    apiFetch<void>(`/trips/${tripId}/itinerary/items/${itemId}/`, {
      method: "DELETE",
    }),
  reorderItineraryItems: (
    tripId: number,
    items: Array<{ id: number; order: number; day_id?: number }>,
  ) =>
    apiFetch<ItineraryDay[]>(`/trips/${tripId}/itinerary/items/reorder/`, {
      method: "POST",
      body: JSON.stringify({ items }),
    }),
  setItemRSVP: (tripId: number, itemId: number, status: RSVPStatus) =>
    apiFetch<{ rsvp: { status: RSVPStatus }; item: ItineraryItem }>(
      `/trips/${tripId}/itinerary/items/${itemId}/rsvp/`,
      { method: "PUT", body: JSON.stringify({ status }) },
    ),

  listExpenses: (tripId: number) =>
    apiFetch<Paginated<Expense> | Expense[]>(`/trips/${tripId}/expenses/`),
  createExpense: (
    tripId: number,
    body: {
      title: string;
      amount_minor: number;
      currency?: string;
      paid_by_id?: number;
      category?: string;
      note?: string;
      spent_at: string;
      share_user_ids?: number[];
    },
  ) =>
    apiFetch<Expense>(`/trips/${tripId}/expenses/`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deleteExpense: (tripId: number, expenseId: number) =>
    apiFetch<void>(`/trips/${tripId}/expenses/${expenseId}/`, {
      method: "DELETE",
    }),
  getBalances: (tripId: number) =>
    apiFetch<TripBalances>(`/trips/${tripId}/balances/`),

  listStays: (tripId: number) =>
    apiFetch<Paginated<Stay> | Stay[]>(`/trips/${tripId}/stays/`),
  createStay: (
    tripId: number,
    body: Partial<Stay> & { name: string; check_in: string; check_out: string },
  ) =>
    apiFetch<Stay>(`/trips/${tripId}/stays/`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deleteStay: (tripId: number, stayId: number) =>
    apiFetch<void>(`/trips/${tripId}/stays/${stayId}/`, { method: "DELETE" }),

  listDocuments: (tripId: number) =>
    apiFetch<Paginated<TripDocument> | TripDocument[]>(
      `/trips/${tripId}/documents/`,
    ),
  uploadDocument: (tripId: number, form: FormData) =>
    apiFetch<TripDocument>(`/trips/${tripId}/documents/`, {
      method: "POST",
      body: form,
    }),
  deleteDocument: (tripId: number, documentId: number) =>
    apiFetch<void>(`/trips/${tripId}/documents/${documentId}/`, {
      method: "DELETE",
    }),

  listPhotos: (tripId: number) =>
    apiFetch<Paginated<TripPhoto> | TripPhoto[]>(`/trips/${tripId}/photos/`),
  uploadPhoto: (tripId: number, form: FormData) =>
    apiFetch<TripPhoto>(`/trips/${tripId}/photos/`, {
      method: "POST",
      body: form,
    }),
  deletePhoto: (tripId: number, photoId: number) =>
    apiFetch<void>(`/trips/${tripId}/photos/${photoId}/`, {
      method: "DELETE",
    }),

  listNotifications: (unread?: boolean) => {
    const q = unread ? "?unread=true" : "";
    return apiFetch<Paginated<AppNotification> | AppNotification[]>(
      `/notifications/${q}`,
    );
  },
  unreadNotificationCount: () =>
    apiFetch<{ unread: number }>("/notifications/unread-count/"),
  markNotificationRead: (id: number) =>
    apiFetch<{ detail: string }>(`/notifications/${id}/read/`, {
      method: "POST",
    }),
  markAllNotificationsRead: () =>
    apiFetch<{ detail: string }>("/notifications/mark-all-read/", {
      method: "POST",
    }),
};

export function asList<T>(data: Paginated<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.results;
}
