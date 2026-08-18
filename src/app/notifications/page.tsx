"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { api, asList } from "@/lib/api";
import { useAuthHydrated, useAuthStore } from "@/lib/auth-store";

export default function NotificationsPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const hydrated = useAuthHydrated();
  const { accessToken } = useAuthStore();

  useEffect(() => {
    if (!hydrated) return;
    if (!accessToken) router.replace("/login");
  }, [hydrated, accessToken, router]);

  const listQuery = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => asList(await api.listNotifications()),
    enabled: hydrated && !!accessToken,
  });

  if (!hydrated || !accessToken) return null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Inbox</p>
          <h1 className="section-title mt-1">Notifications</h1>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={async () => {
            await api.markAllNotificationsRead();
            qc.invalidateQueries({ queryKey: ["notifications"] });
          }}
        >
          Mark all read
        </button>
      </div>

      {listQuery.isLoading ? (
        <div className="mt-8 h-40 animate-pulse rounded-3xl bg-ocean/5" />
      ) : (listQuery.data || []).length === 0 ? (
        <p className="mt-8 text-sm text-stone dark:text-cream/65">
          You&apos;re all caught up.
        </p>
      ) : (
        <ul className="mt-8 space-y-3">
          {(listQuery.data || []).map((n) => (
            <li
              key={n.id}
              className={`card-surface p-4 ${n.is_read ? "opacity-70" : ""}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-ocean-navy dark:text-cream">
                    {n.title}
                  </p>
                  {n.body && (
                    <p className="mt-1 text-sm text-stone dark:text-cream/65">
                      {n.body}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-stone-soft">
                    {new Date(n.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  {!n.is_read && (
                    <button
                      type="button"
                      className="btn-secondary !py-2"
                      onClick={async () => {
                        await api.markNotificationRead(n.id);
                        qc.invalidateQueries({ queryKey: ["notifications"] });
                      }}
                    >
                      Mark read
                    </button>
                  )}
                  {n.trip_id && (
                    <Link
                      href={`/trips/${n.trip_id}`}
                      className="btn-primary !py-2"
                    >
                      Open trip
                    </Link>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
