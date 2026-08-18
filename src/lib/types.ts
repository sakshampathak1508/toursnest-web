export type MembershipRole = "admin" | "co_admin" | "member";

export type TripVisibility = "public" | "unlisted" | "private";

export type TripStatus =
  | "draft"
  | "published"
  | "ongoing"
  | "completed"
  | "cancelled";

export type ItemType =
  | "activity"
  | "transport"
  | "meal"
  | "hotel_checkin"
  | "hotel_checkout"
  | "free_time";

export type RSVPStatus = "going" | "not_going" | "maybe";

export interface Profile {
  display_name: string;
  avatar: string | null;
  bio: string;
  phone: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  timezone: string;
  updated_at?: string;
}

export interface User {
  id: number;
  email: string;
  is_email_verified: boolean;
  date_joined: string;
  profile: Profile;
}

export interface Trip {
  id: number;
  admin: { id: number; email: string; display_name: string };
  title: string;
  slug: string;
  description: string;
  destinations: Array<{ name: string; lat?: number; lng?: number }>;
  start_date: string | null;
  end_date: string | null;
  timezone: string;
  visibility: TripVisibility;
  status: TripStatus;
  max_members: number | null;
  cover_image: string | null;
  tags: string[];
  base_currency: string;
  instant_join: boolean;
  created_at: string;
  updated_at: string;
  my_role: MembershipRole | null;
  member_count: number;
}

export interface TripMembership {
  id: number;
  user: { id: number; email: string; display_name: string };
  role: MembershipRole;
  joined_at: string;
}

export interface TripInvite {
  id: number;
  code: string;
  link_token: string;
  invite_url_path: string;
  expires_at: string | null;
  max_uses: number | null;
  uses: number;
  is_active: boolean;
  created_at: string;
}

export interface JoinRequest {
  id: number;
  trip_id: number;
  trip_title: string;
  user: { id: number; email: string; display_name: string };
  status: string;
  message: string;
  reviewed_at: string | null;
  created_at: string;
}

export interface ItineraryItem {
  id: number;
  day_id: number;
  type: ItemType;
  title: string;
  description: string;
  location_name: string;
  lat: string | null;
  lng: string | null;
  start_time: string | null;
  end_time: string | null;
  order: number;
  cost_amount_minor: number | null;
  cost_currency: string;
  my_rsvp: RSVPStatus | null;
  rsvp_counts: Record<RSVPStatus, number>;
  rsvps: Array<{
    id: number;
    user_id: number;
    display_name: string;
    status: RSVPStatus;
    updated_at: string;
  }>;
  created_at: string;
  updated_at: string;
}

export interface ItineraryDay {
  id: number;
  date: string;
  note: string;
  order: number;
  item_count: number;
  items: ItineraryItem[];
  created_at: string;
  updated_at: string;
}

export interface TokenPair {
  access: string;
  refresh: string;
}

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ExpenseShare {
  id: number;
  user: { id: number; email: string; display_name: string };
  share_minor: number;
}

export interface Expense {
  id: number;
  trip_id: number;
  title: string;
  amount_minor: number;
  currency: string;
  paid_by: { id: number; email: string; display_name: string };
  category: string;
  note: string;
  spent_at: string;
  created_by: { id: number; email: string; display_name: string } | null;
  itinerary_item_id: number | null;
  shares: ExpenseShare[];
  created_at: string;
  updated_at: string;
}

export interface BalanceRow {
  user_id: number;
  display_name: string;
  paid_minor: number;
  owed_minor: number;
  net_minor: number;
}

export interface SettleSuggestion {
  from_user_id: number;
  from_display_name: string;
  to_user_id: number;
  to_display_name: string;
  amount_minor: number;
  currency: string;
}

export interface TripBalances {
  currency: string;
  balances: BalanceRow[];
  settle_up: SettleSuggestion[];
  total_spent_minor?: number;
}

export interface TripPhoto {
  id: number;
  trip_id: number;
  image_url: string;
  caption: string;
  order: number;
  uploaded_by: { id: number; email: string; display_name: string } | null;
  created_at: string;
}

export interface Stay {
  id: number;
  trip_id: number;
  name: string;
  address: string;
  check_in: string;
  check_out: string;
  confirmation_code: string;
  booking_url: string;
  cost_amount_minor: number | null;
  cost_currency: string;
  notes: string;
  created_by: { id: number; email: string; display_name: string } | null;
  created_at: string;
  updated_at: string;
}

export interface TripDocument {
  id: number;
  trip_id: number;
  title: string;
  category: string;
  file_url: string;
  notes: string;
  uploaded_by: { id: number; email: string; display_name: string } | null;
  created_at: string;
  updated_at: string;
}

export interface AppNotification {
  id: number;
  trip_id: number | null;
  trip_title: string | null;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}
