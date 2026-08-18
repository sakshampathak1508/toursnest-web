"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { api, asList } from "@/lib/api";
import { formatMoney, majorToMinor } from "@/lib/utils";

export function StaysPanel({
  tripId,
  currency,
  canManage,
}: {
  tripId: number;
  currency: string;
  canManage: boolean;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [code, setCode] = useState("");
  const [cost, setCost] = useState("");
  const [error, setError] = useState<string | null>(null);

  const staysQuery = useQuery({
    queryKey: ["stays", tripId],
    queryFn: async () => asList(await api.listStays(tripId)),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.createStay(tripId, {
        name: name.trim(),
        address,
        check_in: checkIn,
        check_out: checkOut,
        confirmation_code: code,
        cost_amount_minor: cost ? majorToMinor(cost) : null,
        cost_currency: currency,
      }),
    onSuccess: () => {
      setName("");
      setAddress("");
      setCheckIn("");
      setCheckOut("");
      setCode("");
      setCost("");
      setError(null);
      qc.invalidateQueries({ queryKey: ["stays", tripId] });
    },
    onError: (err) =>
      setError(err instanceof Error ? err.message : "Could not add stay"),
  });

  return (
    <div className="mt-8 space-y-6">
      <h2 className="font-display text-2xl font-700">Stays</h2>
      {canManage && (
        <form
          className="grid gap-3 rounded-3xl border border-dashed border-ocean/25 bg-ocean/5 p-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || !checkIn || !checkOut) {
              setError("Name, check-in and check-out are required.");
              return;
            }
            createMutation.mutate();
          }}
        >
          <input
            className="input-field sm:col-span-2"
            placeholder="Hotel / stay name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            className="input-field sm:col-span-2"
            placeholder="Address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
          <label className="space-y-1 text-sm">
            <span>Check-in</span>
            <input
              className="input-field"
              type="date"
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span>Check-out</span>
            <input
              className="input-field"
              type="date"
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
            />
          </label>
          <input
            className="input-field"
            placeholder="Confirmation code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <input
            className="input-field"
            placeholder="Cost (optional)"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
          />
          <button
            className="btn-primary sm:col-span-2"
            type="submit"
            disabled={createMutation.isPending}
          >
            {createMutation.isPending ? "Saving…" : "Add stay"}
          </button>
          {error && <p className="text-sm text-red-600 sm:col-span-2">{error}</p>}
        </form>
      )}

      {staysQuery.isLoading ? (
        <div className="h-32 animate-pulse rounded-2xl bg-ocean/5" />
      ) : (staysQuery.data || []).length === 0 ? (
        <p className="text-sm text-stone dark:text-cream/65">
          No stays yet. Admins can add hotels and booking details.
        </p>
      ) : (
        <ul className="divide-y divide-ocean/10 dark:divide-white/10">
          {(staysQuery.data || []).map((s) => (
            <li key={s.id} className="py-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl tracking-tight">{s.name}</h3>
                  <p className="mt-1 text-sm text-stone dark:text-cream/65">
                    {s.check_in} → {s.check_out}
                    {s.confirmation_code ? ` · ${s.confirmation_code}` : ""}
                  </p>
                  {s.address && (
                    <p className="mt-2 text-sm text-stone dark:text-cream/65">
                      {s.address}
                    </p>
                  )}
                  {s.cost_amount_minor != null && (
                    <p className="mt-2 text-sm font-medium text-ocean">
                      {formatMoney(
                        s.cost_amount_minor,
                        s.cost_currency || currency,
                      )}
                    </p>
                  )}
                </div>
                {canManage && (
                  <button
                    type="button"
                    className="text-sm font-medium text-coral hover:underline"
                    onClick={async () => {
                      if (!confirm("Delete this stay?")) return;
                      await api.deleteStay(tripId, s.id);
                      qc.invalidateQueries({ queryKey: ["stays", tripId] });
                    }}
                  >
                    Delete
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
