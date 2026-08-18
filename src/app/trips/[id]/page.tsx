"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Suspense, useEffect, useState } from "react";
import {
  CalendarDays,
  FileText,
  Hotel,
  Images,
  Receipt,
  Users,
} from "lucide-react";

import { DocumentsPanel } from "@/components/documents-panel";
import { ExpensesPanel } from "@/components/expenses-panel";
import { ItineraryPanel } from "@/components/itinerary-panel";
import { PhotosPanel } from "@/components/photos-panel";
import { StaysPanel } from "@/components/stays-panel";
import { api, asList } from "@/lib/api";
import { useAuthHydrated, useAuthStore } from "@/lib/auth-store";

type TripTab =
  | "overview"
  | "itinerary"
  | "expenses"
  | "stays"
  | "photos"
  | "documents";

function canBrowsePublicContent(trip: {
  visibility: string;
  status: string;
  my_role: string | null;
}) {
  if (trip.my_role) return true;
  return (
    trip.visibility === "public" &&
    (trip.status === "published" || trip.status === "ongoing")
  );
}

function TripWorkspaceInner() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const tripId = Number(params.id);
  const router = useRouter();
  const qc = useQueryClient();
  const hydrated = useAuthHydrated();
  const { accessToken } = useAuthStore();
  const [inviteInfo, setInviteInfo] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editing, setEditing] = useState(false);
  const rawTab = searchParams.get("tab");
  const tab: TripTab =
    rawTab === "itinerary" ||
    rawTab === "expenses" ||
    rawTab === "stays" ||
    rawTab === "photos" ||
    rawTab === "documents"
      ? rawTab
      : "overview";

  const [joinMsg, setJoinMsg] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    if (!accessToken) router.replace("/login");
  }, [hydrated, accessToken, router]);

  const tripQuery = useQuery({
    queryKey: ["trip", tripId],
    queryFn: () => api.getTrip(tripId),
    enabled: hydrated && !!accessToken && Number.isFinite(tripId),
  });

  const isMember = !!tripQuery.data?.my_role;
  const canViewContent = tripQuery.data
    ? canBrowsePublicContent(tripQuery.data)
    : false;

  const membersQuery = useQuery({
    queryKey: ["trip-members", tripId],
    queryFn: async () => asList(await api.listMembers(tripId)),
    enabled: hydrated && !!accessToken && Number.isFinite(tripId) && isMember,
  });

  const joinRequestsQuery = useQuery({
    queryKey: ["trip-join-requests", tripId],
    queryFn: async () => asList(await api.listJoinRequests(tripId)),
    enabled:
      !!accessToken &&
      !!tripQuery.data &&
      (tripQuery.data.my_role === "admin" ||
        tripQuery.data.my_role === "co_admin"),
  });

  useEffect(() => {
    if (tripQuery.data) setEditTitle(tripQuery.data.title);
  }, [tripQuery.data]);

  const canEdit =
    tripQuery.data?.my_role === "admin" ||
    tripQuery.data?.my_role === "co_admin";
  const isAdmin = tripQuery.data?.my_role === "admin";

  const saveMutation = useMutation({
    mutationFn: () => api.updateTrip(tripId, { title: editTitle }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trip", tripId] });
      setEditing(false);
    },
  });

  const inviteMutation = useMutation({
    mutationFn: () => api.createInvite(tripId),
    onSuccess: (invite) => {
      setInviteInfo(
        `Code ${invite.code} · Link ${window.location.origin}${invite.invite_url_path}`,
      );
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => api.cancelTrip(tripId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["trip", tripId] }),
  });

  const coverMutation = useMutation({
    mutationFn: (file: File) => api.uploadTripCover(tripId, file),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["trip", tripId] }),
  });

  function setTab(next: TripTab) {
    const q = next === "overview" ? "" : `?tab=${next}`;
    router.replace(`/trips/${tripId}${q}`);
  }

  if (tripQuery.isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="h-48 animate-pulse rounded-3xl bg-ink/5 dark:bg-white/5" />
      </div>
    );
  }

  if (tripQuery.isError || !tripQuery.data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <p className="text-sm text-red-600">Trip not found or inaccessible.</p>
        <Link href="/dashboard" className="btn-secondary mt-4 inline-flex">
          Back to dashboard
        </Link>
      </div>
    );
  }

  const trip = tripQuery.data;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 animate-rise">
      <Link
        href="/dashboard"
        className="text-sm text-stone transition hover:text-ocean dark:text-cream/60 dark:hover:text-cream"
      >
        ← Trips
      </Link>

      <header className="relative mt-6 overflow-hidden rounded-3xl">
        {trip.cover_image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={trip.cover_image}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-hero-atlas" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/20" />
        <div className="relative px-7 py-10 sm:px-10 sm:py-12">
          {editing && canEdit ? (
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                className="input-field flex-1 text-night"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
              />
              <button className="btn-primary" onClick={() => saveMutation.mutate()}>
                Save
              </button>
            </div>
          ) : (
            <h1 className="font-display text-4xl tracking-tight text-paper sm:text-5xl">
              {trip.title}
            </h1>
          )}
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-paper/75">
            {trip.description || "No description yet."}
          </p>
          <div className="mt-6 flex flex-wrap gap-2 text-[11px] uppercase tracking-[0.16em] text-paper/70">
            <span className="rounded-full border border-white/20 px-3 py-1">
              {trip.status}
            </span>
            <span className="rounded-full border border-white/20 px-3 py-1">
              {trip.visibility}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1">
              <Users size={11} /> {trip.member_count}
            </span>
            {trip.my_role && (
              <span className="rounded-full bg-coral/90 px-3 py-1 text-white">
                {trip.my_role}
              </span>
            )}
          </div>
          {canEdit && (
            <label className="mt-6 inline-flex cursor-pointer items-center rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-sm text-paper backdrop-blur transition hover:bg-white/20">
              {coverMutation.isPending ? "Uploading…" : "Change cover"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) coverMutation.mutate(file);
                }}
              />
            </label>
          )}
        </div>
      </header>

      <nav className="mt-8 flex gap-0.5 overflow-x-auto border-b border-ink/10 dark:border-white/10">
        {(
          [
            ["overview", "Overview", Users],
            ["itinerary", "Itinerary", CalendarDays],
            ["expenses", "Expenses", Receipt],
            ["stays", "Stays", Hotel],
            ["photos", "Photos", Images],
            ["documents", "Docs", FileText],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-3 text-sm transition ${
              tab === key
                ? "border-ocean text-ocean dark:border-ocean-soft dark:text-ocean-soft"
                : "border-transparent text-stone hover:text-ink dark:text-cream/50 dark:hover:text-cream"
            }`}
          >
            <Icon size={15} strokeWidth={1.75} />
            {label}
          </button>
        ))}
      </nav>

      {tab === "overview" && (
        <>
          <div className="mt-8 flex flex-wrap gap-2">
            {!isMember && trip.visibility === "public" && (
              <button
                type="button"
                className="btn-accent"
                disabled={joining}
                onClick={async () => {
                  setJoining(true);
                  setJoinMsg(null);
                  try {
                    const res = await api.requestJoin(
                      tripId,
                      "I'd like to join!",
                    );
                    if (res && typeof res === "object" && "trip" in res && res.trip) {
                      setJoinMsg("Joined!");
                      qc.invalidateQueries({ queryKey: ["trip", tripId] });
                    } else {
                      setJoinMsg("Join request sent — waiting for approval.");
                    }
                  } catch (err) {
                    setJoinMsg(
                      err instanceof Error ? err.message : "Could not join",
                    );
                  } finally {
                    setJoining(false);
                  }
                }}
              >
                {joining
                  ? "…"
                  : trip.instant_join
                    ? "Join trip"
                    : "Request to join"}
              </button>
            )}
            {canEdit && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setEditing((v) => !v)}
              >
                {editing ? "Cancel edit" : "Edit title"}
              </button>
            )}
            {isAdmin && (
              <>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => inviteMutation.mutate()}
                >
                  Create invite
                </button>
                {trip.status !== "cancelled" && (
                  <button
                    type="button"
                    className="btn-secondary text-red-700 dark:text-red-300"
                    onClick={() => {
                      if (confirm("Cancel this trip?")) cancelMutation.mutate();
                    }}
                  >
                    Cancel trip
                  </button>
                )}
              </>
            )}
          </div>
          {joinMsg && (
            <p className="mt-4 text-sm text-ocean dark:text-ocean-soft">{joinMsg}</p>
          )}
          {inviteInfo && (
            <p className="mt-4 text-sm text-ink dark:text-ocean-soft">{inviteInfo}</p>
          )}

          <section className="mt-12">
            <h2 className="font-display text-2xl tracking-tight">Members</h2>
            {!isMember ? (
              <p className="mt-3 text-sm text-stone dark:text-cream/65">
                Join to see who&apos;s coming. Itinerary, stays, expenses, and
                photos are still open on public trips.
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-ink/10 dark:divide-white/10">
                {(membersQuery.data || []).map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center justify-between py-3.5 text-sm"
                  >
                    <span>
                      {m.user.display_name || m.user.email}
                      <span className="ml-2 text-stone dark:text-paper/50">
                        {m.user.email}
                      </span>
                    </span>
                    <span className="badge">{m.role}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {(isAdmin || trip.my_role === "co_admin") && (
            <section className="mt-12">
              <h2 className="font-display text-2xl tracking-tight">
                Join requests
              </h2>
              {(joinRequestsQuery.data || []).length === 0 ? (
                <p className="mt-3 text-sm text-stone dark:text-paper/65">
                  No pending requests.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {(joinRequestsQuery.data || []).map((jr) => (
                    <li
                      key={jr.id}
                      className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 py-3 text-sm dark:border-white/10"
                    >
                      <div>
                        <p className="font-medium">
                          {jr.user.display_name || jr.user.email}
                        </p>
                        <p className="text-stone dark:text-paper/60">
                          {jr.message || "No message"}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={async () => {
                            await api.approveJoinRequest(tripId, jr.id);
                            joinRequestsQuery.refetch();
                            membersQuery.refetch();
                          }}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={async () => {
                            await api.rejectJoinRequest(tripId, jr.id);
                            joinRequestsQuery.refetch();
                          }}
                        >
                          Reject
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </>
      )}

      {tab === "itinerary" &&
        (canViewContent ? (
          <ItineraryPanel
            tripId={tripId}
            timezone={trip.timezone || "UTC"}
            myRole={trip.my_role}
          />
        ) : (
          <p className="mt-8 text-sm text-stone dark:text-cream/65">
            This trip&apos;s itinerary is private.
          </p>
        ))}

      {tab === "expenses" &&
        (canViewContent ? (
          <ExpensesPanel
            tripId={tripId}
            currency={trip.base_currency || "INR"}
            canManage={canEdit}
          />
        ) : (
          <p className="mt-8 text-sm text-stone dark:text-cream/65">
            Expenses are private for this trip.
          </p>
        ))}

      {tab === "stays" &&
        (canViewContent ? (
          <StaysPanel
            tripId={tripId}
            currency={trip.base_currency || "INR"}
            canManage={canEdit}
          />
        ) : (
          <p className="mt-8 text-sm text-stone dark:text-cream/65">
            Stays are private for this trip.
          </p>
        ))}

      {tab === "photos" &&
        (canViewContent ? (
          <PhotosPanel tripId={tripId} canManage={canEdit} />
        ) : (
          <p className="mt-8 text-sm text-stone dark:text-cream/65">
            Photos are private for this trip.
          </p>
        ))}

      {tab === "documents" &&
        (isMember ? (
          <DocumentsPanel tripId={tripId} />
        ) : (
          <p className="mt-8 text-sm text-stone dark:text-cream/65">
            Join this trip to access shared documents.
          </p>
        ))}
    </div>
  );
}

export default function TripOverviewPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-12">
          <div className="h-48 animate-pulse rounded-3xl bg-ink/5 dark:bg-white/5" />
        </div>
      }
    >
      <TripWorkspaceInner />
    </Suspense>
  );
}
