"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Compass, Users } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";

import { api, asList } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import type { Trip } from "@/lib/types";

function PublicTripCard({ trip }: { trip: Trip }) {
  const router = useRouter();
  const { accessToken } = useAuthStore();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isMember = !!trip.my_role;

  async function onJoin() {
    if (!accessToken) {
      router.push("/login");
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const res = await api.requestJoin(trip.id, "I'd like to join!");
      if (res && typeof res === "object" && "trip" in res && res.trip) {
        setMsg("Joined!");
        router.push(`/trips/${trip.id}`);
      } else {
        setMsg("Join request sent — waiting for approval.");
      }
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not join");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card-surface overflow-hidden">
      {trip.cover_image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={trip.cover_image} alt="" className="h-40 w-full object-cover" />
      ) : (
        <div className="h-40 w-full bg-hero-atlas" />
      )}
      <div className="p-5">
        <h3 className="font-display text-xl font-700">{trip.title}</h3>
        <p className="mt-2 line-clamp-2 text-sm text-stone dark:text-cream/65">
          {trip.description || "A public trip looking for crew."}
        </p>
        <div className="mt-4 flex items-center gap-2 text-xs text-stone-soft">
          <Users size={14} />
          {trip.member_count} members
          <span>·</span>
          {trip.status}
          {trip.instant_join ? (
            <>
              <span>·</span>
              <span className="text-ocean">instant join</span>
            </>
          ) : null}
        </div>
        <div className="mt-5 flex flex-col gap-2">
          {isMember ? (
            <Link href={`/trips/${trip.id}`} className="btn-primary inline-flex w-full">
              Open trip
            </Link>
          ) : (
            <>
              <button
                type="button"
                className="btn-accent w-full"
                disabled={busy}
                onClick={onJoin}
              >
                {busy
                  ? "…"
                  : trip.instant_join
                    ? "Join now"
                    : "Request to join"}
              </button>
              <Link href={`/trips/${trip.id}`} className="btn-secondary inline-flex w-full">
                View details
              </Link>
            </>
          )}
          {msg && <p className="text-xs text-ocean dark:text-ocean-soft">{msg}</p>}
        </div>
      </div>
    </div>
  );
}

export default function ExplorePage() {
  const tripsQuery = useQuery({
    queryKey: ["public-trips"],
    queryFn: async () => asList(await api.listTrips({ visibility: "public" })),
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <p className="eyebrow">Discover</p>
      <h1 className="section-title mt-1">Explore public trips</h1>
      <p className="mt-2 max-w-xl text-sm text-stone dark:text-cream/65">
        Browse open adventures. Private and unlisted trips stay invite-only —
        join those with a code from your dashboard.
      </p>

      <div className="mt-8 flex flex-col gap-3 rounded-3xl border border-dashed border-ocean/25 bg-ocean/5 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Compass className="mt-0.5 text-ocean" size={20} />
          <div>
            <p className="font-medium text-ocean-navy dark:text-cream">Have an invite?</p>
            <p className="text-sm text-stone dark:text-cream/65">
              Redeem a 6-character code from My Trips.
            </p>
          </div>
        </div>
        <Link href="/dashboard" className="btn-primary shrink-0">
          Open My Trips
        </Link>
      </div>

      {tripsQuery.isLoading ? (
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-72 animate-pulse rounded-3xl bg-ocean/5 dark:bg-white/5"
            />
          ))}
        </div>
      ) : (tripsQuery.data || []).length === 0 ? (
        <p className="mt-10 text-sm text-stone dark:text-cream/65">
          No public trips yet. Create one and set visibility to public.
        </p>
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 md:grid-cols-3">
          {(tripsQuery.data || []).map((trip) => (
            <PublicTripCard key={trip.id} trip={trip} />
          ))}
        </div>
      )}
    </div>
  );
}
