"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Compass, Plus } from "lucide-react";

import { api, asList } from "@/lib/api";
import { useAuthHydrated, useAuthStore } from "@/lib/auth-store";
import type { Trip } from "@/lib/types";

function TripCard({ trip }: { trip: Trip }) {
  return (
    <Link
      href={`/trips/${trip.id}`}
      className="card-surface group block overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-glow"
    >
      {trip.cover_image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={trip.cover_image}
          alt=""
          className="h-44 w-full object-cover transition duration-500 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="h-44 w-full bg-hero-atlas" />
      )}
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-xl font-700 text-ocean-navy dark:text-cream">
            {trip.title}
          </h3>
          <span className="badge !bg-ocean/10 !text-ocean dark:!text-ocean-soft">
            {trip.my_role || trip.status}
          </span>
        </div>
        <p className="mt-2 line-clamp-2 text-sm text-stone dark:text-cream/65">
          {trip.description || "No description yet."}
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs text-stone-soft">
          <span>{trip.member_count} members</span>
          <span>·</span>
          <span>{trip.visibility}</span>
          <span>·</span>
          <span>{trip.status}</span>
        </div>
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const hydrated = useAuthHydrated();
  const { accessToken, user, setUser } = useAuthStore();
  const [joinCode, setJoinCode] = useState("");
  const [joinMsg, setJoinMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    if (!accessToken) router.replace("/login");
  }, [hydrated, accessToken, router]);

  useEffect(() => {
    if (accessToken && !user) {
      api.me().then(setUser).catch(() => undefined);
    }
  }, [accessToken, user, setUser]);

  const tripsQuery = useQuery({
    queryKey: ["trips"],
    queryFn: async () => asList(await api.listTrips()),
    enabled: hydrated && !!accessToken,
  });

  const pendingQuery = useQuery({
    queryKey: ["my-join-requests"],
    queryFn: async () => asList(await api.myJoinRequests()),
    enabled: hydrated && !!accessToken,
  });

  async function onJoinCode(e: React.FormEvent) {
    e.preventDefault();
    setJoinMsg(null);
    try {
      const res = await api.redeemInvite({ code: joinCode.trim() });
      setJoinMsg(res.detail);
      await tripsQuery.refetch();
      router.push(`/trips/${res.trip.id}`);
    } catch (err) {
      setJoinMsg(err instanceof Error ? err.message : "Could not join");
    }
  }

  if (!hydrated || !accessToken) return null;

  const created = (tripsQuery.data || []).filter((t) => t.my_role === "admin");
  const joined = (tripsQuery.data || []).filter((t) => t.my_role !== "admin");

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Workspace</p>
          <h1 className="section-title mt-1">My Trips</h1>
          <p className="mt-2 text-sm text-stone dark:text-cream/65">
            Everything you&apos;re planning — and everything you&apos;ve joined.
          </p>
        </div>
        <Link href="/trips/new" className="btn-accent">
          <Plus size={16} /> Create trip
        </Link>
      </div>

      <form
        onSubmit={onJoinCode}
        className="mt-10 flex flex-col gap-3 rounded-3xl border border-dashed border-ocean/25 bg-ocean/5 p-5 sm:flex-row sm:items-end"
      >
        <label className="flex-1 space-y-1.5 text-sm">
          <span className="font-medium text-night dark:text-paper">
            Join with invite code
          </span>
          <input
            className="input-field uppercase tracking-[0.3em]"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value)}
            placeholder="ABC123"
            maxLength={6}
          />
        </label>
        <button className="btn-secondary" type="submit">
          <Compass size={16} /> Join
        </button>
      </form>
      {joinMsg && (
        <p className="mt-2 text-sm text-slate dark:text-paper/70">{joinMsg}</p>
      )}

      {tripsQuery.isLoading ? (
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-72 animate-pulse rounded-3xl bg-night/5 dark:bg-white/5"
            />
          ))}
        </div>
      ) : (
        <>
          <section className="mt-12">
            <h2 className="font-display text-2xl font-700">Created</h2>
            {created.length === 0 ? (
              <p className="mt-3 text-sm text-slate dark:text-paper/65">
                No trips yet —{" "}
                <Link href="/trips/new" className="link-accent">
                  create your first adventure
                </Link>
                .
              </p>
            ) : (
              <div className="mt-5 grid gap-5 md:grid-cols-2">
                {created.map((trip) => (
                  <TripCard key={trip.id} trip={trip} />
                ))}
              </div>
            )}
          </section>
          <section className="mt-12">
            <h2 className="font-display text-2xl font-700">Joined</h2>
            {joined.length === 0 ? (
              <p className="mt-3 text-sm text-slate dark:text-paper/65">
                Join with an invite code or explore public trips.
              </p>
            ) : (
              <div className="mt-5 grid gap-5 md:grid-cols-2">
                {joined.map((trip) => (
                  <TripCard key={trip.id} trip={trip} />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <section className="mt-12">
        <h2 className="font-display text-2xl font-700">Pending join requests</h2>
        {(pendingQuery.data || []).length === 0 ? (
          <p className="mt-3 text-sm text-slate dark:text-paper/65">None pending.</p>
        ) : (
          <ul className="mt-4 space-y-2">
            {(pendingQuery.data || []).map((jr) => (
              <li
                key={jr.id}
                className="card-surface flex items-center justify-between px-4 py-3 text-sm"
              >
                <span>
                  {jr.trip_title} — <em>{jr.status}</em>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
