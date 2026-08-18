"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { api, asList } from "@/lib/api";
import type { TripMembership } from "@/lib/types";
import { formatMoney, majorToMinor } from "@/lib/utils";

export function ExpensesPanel({
  tripId,
  currency,
  canManage,
}: {
  tripId: number;
  currency: string;
  canManage: boolean;
}) {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("other");
  const [spentAt, setSpentAt] = useState(new Date().toISOString().slice(0, 10));
  const [error, setError] = useState<string | null>(null);

  const expensesQuery = useQuery({
    queryKey: ["expenses", tripId],
    queryFn: async () => asList(await api.listExpenses(tripId)),
  });
  const balancesQuery = useQuery({
    queryKey: ["balances", tripId],
    queryFn: () => api.getBalances(tripId),
  });
  const membersQuery = useQuery({
    queryKey: ["trip-members", tripId],
    queryFn: async () => asList(await api.listMembers(tripId)),
    enabled: canManage,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.createExpense(tripId, {
        title: title.trim(),
        amount_minor: majorToMinor(amount),
        currency,
        category,
        spent_at: spentAt,
        share_user_ids: (membersQuery.data || []).map(
          (m: TripMembership) => m.user.id,
        ),
      }),
    onSuccess: () => {
      setTitle("");
      setAmount("");
      setError(null);
      qc.invalidateQueries({ queryKey: ["expenses", tripId] });
      qc.invalidateQueries({ queryKey: ["balances", tripId] });
    },
    onError: (err) =>
      setError(err instanceof Error ? err.message : "Could not add expense"),
  });

  const totalSpent = balancesQuery.data?.total_spent_minor ?? 0;
  const memberCount = Math.max(balancesQuery.data?.balances?.length ?? 0, 1);
  const perPersonAvg = Math.round(totalSpent / memberCount);

  return (
    <div className="mt-8 space-y-12">
      <section>
        <p className="eyebrow">Costs</p>
        <h2 className="section-title mt-1 text-2xl">Trip total</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-stone">All expenses</p>
            <p className="mt-2 font-display text-4xl tracking-tight text-ocean-navy dark:text-cream">
              {balancesQuery.isLoading
                ? "…"
                : formatMoney(totalSpent, currency)}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-stone">
              Avg per person
            </p>
            <p className="mt-2 font-display text-4xl tracking-tight text-ocean-teal">
              {balancesQuery.isLoading
                ? "…"
                : formatMoney(perPersonAvg, currency)}
            </p>
            <p className="mt-1 text-sm text-stone dark:text-cream/60">
              Across {memberCount} {memberCount === 1 ? "person" : "people"}
            </p>
          </div>
        </div>
      </section>

      <section>
        <h2 className="font-display text-xl font-700">Balances</h2>
        <p className="mt-1 text-sm text-stone dark:text-cream/65">
          Tracking only — settle outside the app. Positive means others owe you.
        </p>
        {balancesQuery.isLoading ? (
          <div className="mt-4 h-24 animate-pulse rounded-2xl bg-ocean/5" />
        ) : (
          <ul className="mt-4 divide-y divide-ocean/10 dark:divide-white/10">
            {(balancesQuery.data?.balances || []).map((b) => (
              <li
                key={b.user_id}
                className="flex items-center justify-between gap-4 py-3.5"
              >
                <div>
                  <p className="font-medium text-ocean-navy dark:text-cream">
                    {b.display_name}
                  </p>
                  <p className="mt-0.5 text-xs text-stone dark:text-cream/55">
                    paid {formatMoney(b.paid_minor, currency)} · owed{" "}
                    {formatMoney(b.owed_minor, currency)}
                  </p>
                </div>
                <p
                  className={`shrink-0 text-base font-semibold tabular-nums ${
                    b.net_minor >= 0 ? "text-ocean-teal" : "text-coral"
                  }`}
                >
                  {b.net_minor >= 0 ? "+" : "−"}
                  {formatMoney(Math.abs(b.net_minor), currency)}
                </p>
              </li>
            ))}
          </ul>
        )}
        {(balancesQuery.data?.settle_up || []).length > 0 && (
          <div className="mt-8">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-stone">
              Settle up
            </h3>
            <ul className="mt-3 space-y-2">
              {balancesQuery.data!.settle_up.map((s, i) => (
                <li
                  key={`${s.from_user_id}-${s.to_user_id}-${i}`}
                  className="text-sm text-ocean-navy dark:text-cream/85"
                >
                  <strong>{s.from_display_name}</strong> →{" "}
                  <strong>{s.to_display_name}</strong>{" "}
                  {formatMoney(s.amount_minor, s.currency)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-xl font-700">Expenses</h2>
          {!canManage && (
            <p className="text-xs text-stone dark:text-cream/55">
              Only admins can add or edit expenses
            </p>
          )}
        </div>
        {canManage ? (
          <form
            className="mt-4 grid gap-3 border-t border-ocean/10 pt-4 sm:grid-cols-2 lg:grid-cols-5 dark:border-white/10"
            onSubmit={(e) => {
              e.preventDefault();
              if (!title.trim() || majorToMinor(amount) <= 0) {
                setError("Title and amount are required.");
                return;
              }
              createMutation.mutate();
            }}
          >
            <input
              className="input-field lg:col-span-2"
              placeholder="Expense title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <input
              className="input-field"
              placeholder="Amount"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <input
              className="input-field"
              type="date"
              value={spentAt}
              onChange={(e) => setSpentAt(e.target.value)}
            />
            <select
              className="input-field"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="food">Food</option>
              <option value="transport">Transport</option>
              <option value="stay">Stay</option>
              <option value="activity">Activity</option>
              <option value="other">Other</option>
            </select>
            <button
              className="btn-primary sm:col-span-2 lg:col-span-5"
              type="submit"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending
                ? "Adding…"
                : "Add expense (split equally)"}
            </button>
            {error && (
              <p className="text-sm text-red-600 lg:col-span-5">{error}</p>
            )}
          </form>
        ) : null}

        {expensesQuery.isLoading ? (
          <div className="mt-4 h-40 animate-pulse rounded-2xl bg-ocean/5" />
        ) : (expensesQuery.data || []).length === 0 ? (
          <p className="mt-4 text-sm text-stone dark:text-cream/65">
            No expenses yet.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-ocean/10 dark:divide-white/10">
            {(expensesQuery.data || []).map((e) => (
              <li key={e.id} className="py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-ocean-navy dark:text-cream">
                      {e.title}
                    </p>
                    <p className="mt-1 text-sm text-stone dark:text-cream/65">
                      <span className="font-semibold text-ocean-navy dark:text-cream">
                        {formatMoney(e.amount_minor, e.currency)}
                      </span>
                      {" · "}
                      paid by {e.paid_by.display_name || e.paid_by.email}
                      {" · "}
                      {e.spent_at}
                      {" · "}
                      {e.category}
                    </p>
                  </div>
                  {canManage && (
                    <button
                      type="button"
                      className="text-sm font-medium text-coral hover:underline"
                      onClick={async () => {
                        if (!confirm("Delete this expense?")) return;
                        await api.deleteExpense(tripId, e.id);
                        qc.invalidateQueries({ queryKey: ["expenses", tripId] });
                        qc.invalidateQueries({ queryKey: ["balances", tripId] });
                      }}
                    >
                      Delete
                    </button>
                  )}
                </div>
                {e.shares?.length > 0 && (
                  <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                    {e.shares.map((s) => (
                      <li
                        key={s.id}
                        className="flex justify-between text-xs text-stone dark:text-cream/60"
                      >
                        <span>{s.user.display_name || s.user.email}</span>
                        <span className="tabular-nums">
                          {formatMoney(s.share_minor, e.currency)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
