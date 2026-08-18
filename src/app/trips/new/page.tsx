"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ImagePlus, MapPin, X } from "lucide-react";

import { api } from "@/lib/api";
import { useAuthHydrated, useAuthStore } from "@/lib/auth-store";

const STEPS = ["Basics", "When & where", "Sharing", "Cover"] as const;

export default function NewTripPage() {
  const router = useRouter();
  const hydrated = useAuthHydrated();
  const { accessToken } = useAuthStore();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [destInput, setDestInput] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  const [form, setForm] = useState({
    title: "",
    description: "",
    start_date: "",
    end_date: "",
    timezone: "Asia/Kolkata",
    base_currency: "INR",
    visibility: "private" as "public" | "unlisted" | "private",
    instant_join: false,
    destinations: [] as string[],
    tags: [] as string[],
  });

  useEffect(() => {
    if (!hydrated) return;
    if (!accessToken) router.replace("/login");
  }, [hydrated, accessToken, router]);

  useEffect(() => {
    return () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    };
  }, [coverPreview]);

  const canNext = useMemo(() => {
    if (step === 0) return form.title.trim().length >= 3;
    if (step === 1) {
      if (form.start_date && form.end_date && form.end_date < form.start_date) {
        return false;
      }
      return true;
    }
    return true;
  }, [step, form]);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function addDestination() {
    const name = destInput.trim();
    if (!name) return;
    if (form.destinations.includes(name)) return;
    update("destinations", [...form.destinations, name]);
    setDestInput("");
  }

  function onCoverChange(file: File | null) {
    if (coverPreview) URL.revokeObjectURL(coverPreview);
    setCoverFile(file);
    setCoverPreview(file ? URL.createObjectURL(file) : null);
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("title", form.title.trim());
      fd.append("description", form.description);
      fd.append("timezone", form.timezone);
      fd.append("base_currency", form.base_currency.toUpperCase());
      fd.append("visibility", form.visibility);
      fd.append("instant_join", String(form.instant_join));
      fd.append(
        "destinations",
        JSON.stringify(form.destinations.map((name) => ({ name }))),
      );
      fd.append("tags", JSON.stringify(form.tags));
      if (form.start_date) fd.append("start_date", form.start_date);
      if (form.end_date) fd.append("end_date", form.end_date);
      if (coverFile) fd.append("cover_image", coverFile);

      const trip = await api.createTripForm(fd);
      router.push(`/trips/${trip.id}?tab=itinerary`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create trip");
    } finally {
      setBusy(false);
    }
  }

  if (!hydrated || !accessToken) return null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/dashboard" className="text-sm font-medium text-ocean hover:underline">
        ← Back to My Trips
      </Link>

      <h1 className="mt-4 font-display text-4xl text-ocean-navy dark:text-ocean-soft">
        Create a trip
      </h1>
      <p className="mt-2 text-sm text-slate dark:text-paper/70">
        Set the vibe, dates, and a cover — invite people after.
      </p>

      <ol className="mt-8 flex flex-wrap gap-2">
        {STEPS.map((label, i) => (
          <li key={label}>
            <button
              type="button"
              onClick={() => i <= step && setStep(i)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-wide ${
                i === step
                  ? "bg-ocean text-white"
                  : i < step
                    ? "bg-ember/15 text-ocean-navy dark:text-ocean-soft"
                    : "bg-night/5 text-slate dark:bg-white/10 dark:text-paper/50"
              }`}
            >
              {i + 1}. {label}
            </button>
          </li>
        ))}
      </ol>

      <div className="card-surface mt-6 p-6">
        {step === 0 && (
          <div className="space-y-4">
            <label className="block space-y-1.5 text-sm">
              <span>Trip title</span>
              <input
                className="input-field text-lg"
                placeholder="e.g. Himalayan Trek 2026"
                value={form.title}
                onChange={(e) => update("title", e.target.value)}
                autoFocus
              />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span>Description</span>
              <textarea
                className="input-field min-h-32"
                placeholder="What is this trip about? Who is it for?"
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
              />
            </label>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1.5 text-sm">
                <span>Start date</span>
                <input
                  type="date"
                  className="input-field"
                  value={form.start_date}
                  onChange={(e) => update("start_date", e.target.value)}
                />
              </label>
              <label className="space-y-1.5 text-sm">
                <span>End date</span>
                <input
                  type="date"
                  className="input-field"
                  value={form.end_date}
                  onChange={(e) => update("end_date", e.target.value)}
                />
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1.5 text-sm">
                <span>Timezone</span>
                <input
                  className="input-field"
                  value={form.timezone}
                  onChange={(e) => update("timezone", e.target.value)}
                />
              </label>
              <label className="space-y-1.5 text-sm">
                <span>Currency</span>
                <input
                  className="input-field uppercase"
                  maxLength={3}
                  value={form.base_currency}
                  onChange={(e) => update("base_currency", e.target.value)}
                />
              </label>
            </div>
            <div className="space-y-2">
              <span className="text-sm">Destinations</span>
              <div className="flex gap-2">
                <input
                  className="input-field"
                  placeholder="Add a place"
                  value={destInput}
                  onChange={(e) => setDestInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addDestination();
                    }
                  }}
                />
                <button type="button" className="btn-secondary" onClick={addDestination}>
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {form.destinations.map((d) => (
                  <span
                    key={d}
                    className="inline-flex items-center gap-1 rounded-full bg-paper-mute px-3 py-1 text-sm dark:bg-white/10"
                  >
                    <MapPin size={14} />
                    {d}
                    <button
                      type="button"
                      onClick={() =>
                        update(
                          "destinations",
                          form.destinations.filter((x) => x !== d),
                        )
                      }
                      aria-label={`Remove ${d}`}
                    >
                      <X size={14} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <label className="block space-y-1.5 text-sm">
              <span>Visibility</span>
              <select
                className="input-field"
                value={form.visibility}
                onChange={(e) =>
                  update(
                    "visibility",
                    e.target.value as "public" | "unlisted" | "private",
                  )
                }
              >
                <option value="private">Private — invite only</option>
                <option value="unlisted">Unlisted — link/code only</option>
                <option value="public">Public — discoverable</option>
              </select>
            </label>
            {form.visibility === "public" && (
              <label className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.instant_join}
                  onChange={(e) => update("instant_join", e.target.checked)}
                />
                Allow instant join without approval
              </label>
            )}
            <p className="text-sm text-slate dark:text-paper/70">
              You can generate invite codes from the trip overview after creating.
            </p>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <p className="text-sm text-slate dark:text-paper/70">
              Optional — a strong cover makes the trip feel real. JPG/PNG up to 5MB.
            </p>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-ocean/30 bg-ocean/5 px-6 py-12 text-center transition hover:bg-ocean/10">
              {coverPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={coverPreview}
                  alt="Cover preview"
                  className="max-h-56 w-full rounded-xl object-cover"
                />
              ) : (
                <>
                  <ImagePlus className="text-ocean" size={32} />
                  <span className="text-sm font-medium">Drop or click to upload</span>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => onCoverChange(e.target.files?.[0] || null)}
              />
            </label>
            {coverFile && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onCoverChange(null)}
              >
                Remove cover
              </button>
            )}

            <div className="rounded-2xl bg-night/5 p-4 text-sm dark:bg-white/5">
              <p className="font-display text-xl">{form.title || "Untitled trip"}</p>
              <p className="mt-1 text-slate dark:text-paper/70">
                {[form.start_date, form.end_date].filter(Boolean).join(" → ") ||
                  "Dates TBD"}
                {form.destinations.length
                  ? ` · ${form.destinations.join(", ")}`
                  : ""}
              </p>
            </div>
          </div>
        )}

        {error && (
          <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>
        )}

        <div className="mt-8 flex justify-between gap-3">
          <button
            type="button"
            className="btn-secondary"
            disabled={step === 0 || busy}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            Back
          </button>
          {step < STEPS.length - 1 ? (
            <button
              type="button"
              className="btn-primary"
              disabled={!canNext}
              onClick={() => setStep((s) => s + 1)}
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary"
              disabled={busy || !canNext}
              onClick={submit}
            >
              {busy ? "Creating…" : "Create trip"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
