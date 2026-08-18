"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, MapPin, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { api, asList } from "@/lib/api";
import type {
  ItineraryDay,
  ItineraryItem,
  ItemType,
  MembershipRole,
  RSVPStatus,
} from "@/lib/types";

const ITEM_TYPES: { value: ItemType; label: string }[] = [
  { value: "activity", label: "Activity" },
  { value: "transport", label: "Transport" },
  { value: "meal", label: "Meal" },
  { value: "hotel_checkin", label: "Hotel check-in" },
  { value: "hotel_checkout", label: "Hotel check-out" },
  { value: "free_time", label: "Free time" },
];

const RSVP_OPTIONS: { value: RSVPStatus; label: string }[] = [
  { value: "going", label: "Going" },
  { value: "maybe", label: "Maybe" },
  { value: "not_going", label: "Not going" },
];

function formatTime(iso: string | null, timeZone: string) {
  if (!iso) return null;
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
      timeZone,
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toLocaleTimeString();
  }
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${date}T12:00:00`));
}

function mapsUrl(item: ItineraryItem) {
  if (item.lat && item.lng) {
    return `https://www.google.com/maps?q=${item.lat},${item.lng}`;
  }
  if (item.location_name) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.location_name)}`;
  }
  return null;
}

function DayMapPreview({ items }: { items: ItineraryItem[] }) {
  const points = items.filter((i) => i.lat && i.lng);
  if (points.length === 0) {
    return (
      <p className="text-xs text-slate dark:text-paper/60">
        No mapped locations for this day yet.
      </p>
    );
  }
  return (
    <ul className="space-y-1.5 text-sm">
      {points.map((p, idx) => (
        <li key={p.id}>
          <a
            href={mapsUrl(p) || "#"}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-ocean hover:underline"
          >
            <MapPin size={14} />
            <span>
              {idx + 1}. {p.location_name || p.title}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function ItineraryPanel({
  tripId,
  timezone,
  myRole,
}: {
  tripId: number;
  timezone: string;
  myRole: MembershipRole | null;
}) {
  const qc = useQueryClient();
  const canManage = myRole === "admin" || myRole === "co_admin";
  const [selectedDayId, setSelectedDayId] = useState<number | null>(null);
  const [newDate, setNewDate] = useState("");
  const [newNote, setNewNote] = useState("");
  const [showAddItem, setShowAddItem] = useState(false);
  const [itemForm, setItemForm] = useState({
    title: "",
    type: "activity" as ItemType,
    description: "",
    location_name: "",
    lat: "",
    lng: "",
    start_local: "",
    end_local: "",
  });
  const [dragId, setDragId] = useState<number | null>(null);

  const daysQuery = useQuery({
    queryKey: ["itinerary-days", tripId],
    queryFn: async () => asList(await api.listItineraryDays(tripId)),
  });

  const days = useMemo(() => daysQuery.data || [], [daysQuery.data]);
  const activeDay: ItineraryDay | undefined =
    days.find((d) => d.id === selectedDayId) || days[0];

  useEffect(() => {
    if (!selectedDayId && days[0]) setSelectedDayId(days[0].id);
  }, [days, selectedDayId]);

  function invalidate() {
    qc.invalidateQueries({ queryKey: ["itinerary-days", tripId] });
  }

  const createDay = useMutation({
    mutationFn: () =>
      api.createItineraryDay(tripId, { date: newDate, note: newNote }),
    onSuccess: (day) => {
      setNewDate("");
      setNewNote("");
      setSelectedDayId(day.id);
      invalidate();
    },
  });

  const deleteDay = useMutation({
    mutationFn: (dayId: number) => api.deleteItineraryDay(tripId, dayId),
    onSuccess: () => {
      setSelectedDayId(null);
      invalidate();
    },
  });

  const createItem = useMutation({
    mutationFn: () => {
      if (!activeDay) throw new Error("No day selected");
      const body: Parameters<typeof api.createItineraryItem>[2] = {
        title: itemForm.title,
        type: itemForm.type,
        description: itemForm.description,
        location_name: itemForm.location_name,
      };
      if (itemForm.lat) body.lat = itemForm.lat as unknown as string;
      if (itemForm.lng) body.lng = itemForm.lng as unknown as string;
      if (itemForm.start_local) {
        body.start_time = new Date(itemForm.start_local).toISOString();
      }
      if (itemForm.end_local) {
        body.end_time = new Date(itemForm.end_local).toISOString();
      }
      return api.createItineraryItem(tripId, activeDay.id, body);
    },
    onSuccess: () => {
      setShowAddItem(false);
      setItemForm({
        title: "",
        type: "activity",
        description: "",
        location_name: "",
        lat: "",
        lng: "",
        start_local: "",
        end_local: "",
      });
      invalidate();
    },
  });

  const deleteItem = useMutation({
    mutationFn: (itemId: number) => api.deleteItineraryItem(tripId, itemId),
    onSuccess: invalidate,
  });

  const rsvpMutation = useMutation({
    mutationFn: ({ itemId, status }: { itemId: number; status: RSVPStatus }) =>
      api.setItemRSVP(tripId, itemId, status),
    onSuccess: invalidate,
  });

  async function reorder(items: ItineraryItem[], fromIndex: number, toIndex: number) {
    if (!activeDay || fromIndex === toIndex) return;
    const next = [...items];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    await api.reorderItineraryItems(
      tripId,
      next.map((item, order) => ({ id: item.id, order, day_id: activeDay.id })),
    );
    invalidate();
  }

  if (daysQuery.isLoading) {
    return (
      <div className="mt-6 space-y-3">
        {[1, 2].map((i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-2xl bg-night/5 dark:bg-white/5"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl">Itinerary</h2>
          <p className="text-sm text-slate dark:text-paper/70">
            Day-by-day plan · times shown in {timezone}
          </p>
        </div>
      </div>

      {canManage && (
        <form
          className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            if (newDate) createDay.mutate();
          }}
        >
          <label className="space-y-1 text-sm">
            <span>Add day</span>
            <input
              type="date"
              className="input-field"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              required
            />
          </label>
          <label className="flex-1 space-y-1 text-sm">
            <span>Note</span>
            <input
              className="input-field"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Optional day note"
            />
          </label>
          <button className="btn-primary" type="submit" disabled={createDay.isPending}>
            <Plus size={16} className="mr-1" /> Day
          </button>
        </form>
      )}

      {days.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-night/15 p-8 text-center text-sm text-slate dark:border-white/15 dark:text-paper/70">
          No days planned yet.
          {canManage ? " Add a day to start the timeline." : ""}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
          <aside className="space-y-2">
            {days.map((day) => (
              <button
                key={day.id}
                type="button"
                onClick={() => setSelectedDayId(day.id)}
                className={`w-full rounded-xl px-3 py-3 text-left text-sm transition ${
                  activeDay?.id === day.id
                    ? "bg-ocean text-white"
                    : "bg-cream-elev text-ocean-navy hover:bg-ocean/10 dark:bg-night-soft dark:text-paper"
                }`}
              >
                <div className="font-semibold">{formatDate(day.date)}</div>
                <div className="mt-0.5 opacity-80">
                  {day.items?.length ?? day.item_count} items
                </div>
              </button>
            ))}
          </aside>

          {activeDay && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl">{formatDate(activeDay.date)}</h3>
                  {activeDay.note && (
                    <p className="mt-1 text-sm text-slate dark:text-paper/70">
                      {activeDay.note}
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  {canManage && (
                    <>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setShowAddItem((v) => !v)}
                      >
                        {showAddItem ? "Close" : "Add item"}
                      </button>
                      <button
                        type="button"
                        className="btn-secondary text-red-700 dark:text-red-300"
                        onClick={() => {
                          if (confirm("Delete this day and all its items?")) {
                            deleteDay.mutate(activeDay.id);
                          }
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="card-surface p-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate dark:text-paper/60">
                  Map preview
                </p>
                <DayMapPreview items={activeDay.items || []} />
              </div>

              {showAddItem && canManage && (
                <form
                  className="card-surface grid gap-3 p-4 md:grid-cols-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    createItem.mutate();
                  }}
                >
                  <label className="space-y-1 text-sm md:col-span-2">
                    <span>Title</span>
                    <input
                      className="input-field"
                      required
                      value={itemForm.title}
                      onChange={(e) =>
                        setItemForm((f) => ({ ...f, title: e.target.value }))
                      }
                    />
                  </label>
                  <label className="space-y-1 text-sm">
                    <span>Type</span>
                    <select
                      className="input-field"
                      value={itemForm.type}
                      onChange={(e) =>
                        setItemForm((f) => ({
                          ...f,
                          type: e.target.value as ItemType,
                        }))
                      }
                    >
                      {ITEM_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-sm">
                    <span>Location</span>
                    <input
                      className="input-field"
                      value={itemForm.location_name}
                      onChange={(e) =>
                        setItemForm((f) => ({
                          ...f,
                          location_name: e.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="space-y-1 text-sm">
                    <span>Lat</span>
                    <input
                      className="input-field"
                      value={itemForm.lat}
                      onChange={(e) =>
                        setItemForm((f) => ({ ...f, lat: e.target.value }))
                      }
                    />
                  </label>
                  <label className="space-y-1 text-sm">
                    <span>Lng</span>
                    <input
                      className="input-field"
                      value={itemForm.lng}
                      onChange={(e) =>
                        setItemForm((f) => ({ ...f, lng: e.target.value }))
                      }
                    />
                  </label>
                  <label className="space-y-1 text-sm">
                    <span>Start</span>
                    <input
                      type="datetime-local"
                      className="input-field"
                      value={itemForm.start_local}
                      onChange={(e) =>
                        setItemForm((f) => ({
                          ...f,
                          start_local: e.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="space-y-1 text-sm">
                    <span>End</span>
                    <input
                      type="datetime-local"
                      className="input-field"
                      value={itemForm.end_local}
                      onChange={(e) =>
                        setItemForm((f) => ({
                          ...f,
                          end_local: e.target.value,
                        }))
                      }
                    />
                  </label>
                  <label className="space-y-1 text-sm md:col-span-2">
                    <span>Description</span>
                    <textarea
                      className="input-field min-h-20"
                      value={itemForm.description}
                      onChange={(e) =>
                        setItemForm((f) => ({
                          ...f,
                          description: e.target.value,
                        }))
                      }
                    />
                  </label>
                  <button
                    className="btn-primary md:col-span-2"
                    type="submit"
                    disabled={createItem.isPending}
                  >
                    Save item
                  </button>
                </form>
              )}

              <ol className="space-y-3">
                {(activeDay.items || []).map((item, index, arr) => {
                  const start = formatTime(item.start_time, timezone);
                  const end = formatTime(item.end_time, timezone);
                  const map = mapsUrl(item);
                  return (
                    <li
                      key={item.id}
                      draggable={canManage}
                      onDragStart={() => setDragId(item.id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragId == null) return;
                        const from = arr.findIndex((i) => i.id === dragId);
                        if (from >= 0) void reorder(arr, from, index);
                        setDragId(null);
                      }}
                      className={`card-surface p-4 ${canManage ? "cursor-grab active:cursor-grabbing" : ""}`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-paper-mute px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-night dark:bg-white/10 dark:text-paper">
                              {item.type.replace("_", " ")}
                            </span>
                            {(start || end) && (
                              <span className="text-xs text-slate dark:text-paper/60">
                                {[start, end].filter(Boolean).join(" – ")}
                              </span>
                            )}
                          </div>
                          <h4 className="mt-1 font-display text-lg">{item.title}</h4>
                          {item.description && (
                            <p className="mt-1 text-sm text-slate dark:text-paper/70">
                              {item.description}
                            </p>
                          )}
                          {item.location_name && (
                            <p className="mt-2 text-sm">
                              {map ? (
                                <a
                                  href={map}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-ocean hover:underline"
                                >
                                  <MapPin size={14} />
                                  {item.location_name}
                                </a>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-slate">
                                  <MapPin size={14} />
                                  {item.location_name}
                                </span>
                              )}
                            </p>
                          )}
                          <p className="mt-2 text-xs text-slate dark:text-paper/60">
                            RSVPs: {item.rsvp_counts?.going ?? 0} going ·{" "}
                            {item.rsvp_counts?.maybe ?? 0} maybe ·{" "}
                            {item.rsvp_counts?.not_going ?? 0} not going
                          </p>
                        </div>
                        {canManage && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              className="rounded-lg p-2 hover:bg-night/5 dark:hover:bg-white/10"
                              disabled={index === 0}
                              onClick={() => void reorder(arr, index, index - 1)}
                              aria-label="Move up"
                            >
                              <ArrowUp size={16} />
                            </button>
                            <button
                              type="button"
                              className="rounded-lg p-2 hover:bg-night/5 dark:hover:bg-white/10"
                              disabled={index === arr.length - 1}
                              onClick={() => void reorder(arr, index, index + 1)}
                              aria-label="Move down"
                            >
                              <ArrowDown size={16} />
                            </button>
                            <button
                              type="button"
                              className="rounded-lg p-2 text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-white/10"
                              onClick={() => {
                                if (confirm("Delete this item?")) {
                                  deleteItem.mutate(item.id);
                                }
                              }}
                              aria-label="Delete"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {myRole
                          ? RSVP_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                              item.my_rsvp === opt.value
                                ? "bg-ocean text-white"
                                : "bg-ocean/5 text-ocean-navy hover:bg-ocean/15 dark:bg-white/10 dark:text-paper"
                            }`}
                            onClick={() =>
                              rsvpMutation.mutate({
                                itemId: item.id,
                                status: opt.value,
                              })
                            }
                          >
                            {opt.label}
                          </button>
                        ))
                          : null}
                      </div>
                    </li>
                  );
                })}
              </ol>

              {(activeDay.items || []).length === 0 && (
                <p className="text-sm text-slate dark:text-paper/70">
                  No items on this day yet.
                </p>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
