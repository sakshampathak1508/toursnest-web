"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Trash2 } from "lucide-react";
import { useState } from "react";

import { api, asList } from "@/lib/api";

export function PhotosPanel({
  tripId,
  canManage,
}: {
  tripId: number;
  canManage: boolean;
}) {
  const qc = useQueryClient();
  const [caption, setCaption] = useState("");
  const [error, setError] = useState<string | null>(null);

  const photosQuery = useQuery({
    queryKey: ["photos", tripId],
    queryFn: async () => asList(await api.listPhotos(tripId)),
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("image", file);
      if (caption.trim()) form.append("caption", caption.trim());
      return api.uploadPhoto(tripId, form);
    },
    onSuccess: () => {
      setCaption("");
      setError(null);
      qc.invalidateQueries({ queryKey: ["photos", tripId] });
    },
    onError: (err) =>
      setError(err instanceof Error ? err.message : "Could not upload photo"),
  });

  return (
    <div className="mt-8 space-y-8">
      <div>
        <p className="eyebrow">Gallery</p>
        <h2 className="section-title mt-1 text-2xl">Photos</h2>
        <p className="mt-2 max-w-xl text-sm text-stone dark:text-cream/65">
          Trip moments and destinations — visible on public trips without joining.
        </p>
      </div>

      {canManage && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <input
            className="input-field flex-1"
            placeholder="Caption (optional)"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
          />
          <label className="btn-secondary inline-flex cursor-pointer">
            <ImagePlus size={16} />
            {uploadMutation.isPending ? "Uploading…" : "Add photo"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={uploadMutation.isPending}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) uploadMutation.mutate(file);
                e.target.value = "";
              }}
            />
          </label>
          {error && <p className="text-sm text-red-600 sm:w-full">{error}</p>}
        </div>
      )}

      {photosQuery.isLoading ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="aspect-[4/3] animate-pulse rounded-2xl bg-ocean/5" />
          ))}
        </div>
      ) : (photosQuery.data || []).length === 0 ? (
        <p className="text-sm text-stone dark:text-cream/65">No photos yet.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {(photosQuery.data || []).map((p) => (
            <li key={p.id} className="group relative overflow-hidden rounded-2xl bg-night/5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.image_url}
                alt={p.caption || "Trip photo"}
                className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.02]"
              />
              {(p.caption || canManage) && (
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-night/80 to-transparent p-3 pt-10">
                  <p className="truncate text-xs text-paper/90">{p.caption}</p>
                  {canManage && (
                    <button
                      type="button"
                      className="rounded-lg bg-white/15 p-1.5 text-paper backdrop-blur hover:bg-coral/90"
                      aria-label="Delete photo"
                      onClick={async () => {
                        if (!confirm("Remove this photo?")) return;
                        await api.deletePhoto(tripId, p.id);
                        qc.invalidateQueries({ queryKey: ["photos", tripId] });
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
