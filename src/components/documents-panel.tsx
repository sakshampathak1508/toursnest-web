"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { api, asList } from "@/lib/api";

export function DocumentsPanel({ tripId }: { tripId: number }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("other");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const docsQuery = useQuery({
    queryKey: ["documents", tripId],
    queryFn: async () => asList(await api.listDocuments(tripId)),
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Choose a file");
      const form = new FormData();
      form.append("title", title.trim() || file.name);
      form.append("category", category);
      form.append("file", file);
      return api.uploadDocument(tripId, form);
    },
    onSuccess: () => {
      setTitle("");
      setFile(null);
      setError(null);
      qc.invalidateQueries({ queryKey: ["documents", tripId] });
    },
    onError: (err) =>
      setError(err instanceof Error ? err.message : "Upload failed"),
  });

  return (
    <div className="mt-8 space-y-6">
      <h2 className="font-display text-2xl font-700">Documents</h2>
      <p className="text-sm text-stone dark:text-cream/65">
        Share tickets, visas, bookings, and IDs with the crew.
      </p>

      <form
        className="grid gap-3 rounded-3xl border border-dashed border-ocean/25 bg-ocean/5 p-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!file) {
            setError("Choose a file to upload.");
            return;
          }
          uploadMutation.mutate();
        }}
      >
        <input
          className="input-field"
          placeholder="Document title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <select
          className="input-field"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="ticket">Ticket</option>
          <option value="visa">Visa</option>
          <option value="id">ID</option>
          <option value="booking">Booking</option>
          <option value="other">Other</option>
        </select>
        <input
          className="input-field sm:col-span-2"
          type="file"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
        />
        <button
          className="btn-primary sm:col-span-2"
          type="submit"
          disabled={uploadMutation.isPending}
        >
          {uploadMutation.isPending ? "Uploading…" : "Upload document"}
        </button>
        {error && <p className="text-sm text-red-600 sm:col-span-2">{error}</p>}
      </form>

      {docsQuery.isLoading ? (
        <div className="h-24 animate-pulse rounded-3xl bg-ocean/5" />
      ) : (docsQuery.data || []).length === 0 ? (
        <p className="text-sm text-stone dark:text-cream/65">No documents yet.</p>
      ) : (
        <ul className="space-y-3">
          {(docsQuery.data || []).map((d) => (
            <li
              key={d.id}
              className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-semibold">{d.title}</p>
                <p className="text-sm text-stone dark:text-cream/65">
                  {d.category}
                  {d.uploaded_by
                    ? ` · ${d.uploaded_by.display_name || d.uploaded_by.email}`
                    : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={d.file_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary !py-2"
                >
                  Open
                </a>
                <button
                  type="button"
                  className="btn-secondary !py-2 text-red-700"
                  onClick={async () => {
                    if (!confirm("Delete this document?")) return;
                    await api.deleteDocument(tripId, d.id);
                    qc.invalidateQueries({ queryKey: ["documents", tripId] });
                  }}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
