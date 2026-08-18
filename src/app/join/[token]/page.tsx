"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import Link from "next/link";

export default function JoinInvitePage() {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const router = useRouter();
  const { accessToken } = useAuthStore();
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const preview = useQuery({
    queryKey: ["invite-preview", token],
    queryFn: () => api.previewInvite(token),
    enabled: !!token,
  });

  async function join() {
    if (!accessToken) {
      router.push(`/login?next=/join/${token}`);
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const res = await api.redeemInvite({ token });
      setMessage(res.detail);
      router.push(`/trips/${res.trip.id}`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not join");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      {preview.isLoading && (
        <div className="h-40 animate-pulse rounded-2xl bg-night/5 dark:bg-white/5" />
      )}
      {preview.isError && (
        <p className="text-sm text-red-600">Invite not found or expired.</p>
      )}
      {preview.data && (
        <div className="card-surface p-8">
          <p className="text-sm uppercase tracking-wide text-coral">
            You&apos;re invited
          </p>
          <h1 className="mt-2 font-display text-3xl text-night dark:text-paper">
            {preview.data.trip.title}
          </h1>
          <p className="mt-3 text-sm text-slate dark:text-paper/70">
            {preview.data.trip.description || "Join this trip on Tours Nest."}
          </p>
          <button
            type="button"
            className="btn-primary mt-6 w-full"
            disabled={busy}
            onClick={join}
          >
            {accessToken ? (busy ? "Joining…" : "Join trip") : "Log in to join"}
          </button>
          {message && <p className="mt-3 text-sm">{message}</p>}
          <Link
            href="/dashboard"
            className="mt-4 inline-block text-sm text-ocean hover:underline"
          >
            Back to dashboard
          </Link>
        </div>
      )}
    </div>
  );
}
