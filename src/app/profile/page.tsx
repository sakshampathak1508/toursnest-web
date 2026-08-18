"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { api } from "@/lib/api";
import { useAuthHydrated, useAuthStore } from "@/lib/auth-store";

export default function ProfilePage() {
  const router = useRouter();
  const hydrated = useAuthHydrated();
  const { accessToken, user, setUser } = useAuthStore();
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [phone, setPhone] = useState("");
  const [emergencyName, setEmergencyName] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    if (!accessToken) router.replace("/login");
  }, [hydrated, accessToken, router]);

  useEffect(() => {
    if (!accessToken) return;
    api
      .me()
      .then((me) => {
        setUser(me);
        setDisplayName(me.profile.display_name || "");
        setBio(me.profile.bio || "");
        setPhone(me.profile.phone || "");
        setEmergencyName(me.profile.emergency_contact_name || "");
        setEmergencyPhone(me.profile.emergency_contact_phone || "");
        setTimezone(me.profile.timezone || "UTC");
      })
      .catch(() => undefined);
  }, [accessToken, setUser]);

  if (!hydrated || !accessToken) return null;

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const me = await api.updateMe({
        profile: {
          display_name: displayName,
          bio,
          phone,
          emergency_contact_name: emergencyName,
          emergency_contact_phone: emergencyPhone,
          timezone,
        },
      });
      setUser(me);
      setMsg("Profile saved.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <p className="eyebrow">Account</p>
      <h1 className="section-title mt-1">Profile</h1>
      <p className="mt-2 text-sm text-stone dark:text-cream/65">
        {user?.email}
      </p>

      <form onSubmit={onSave} className="mt-8 space-y-4">
        <label className="block space-y-1.5 text-sm">
          <span>Display name</span>
          <input
            className="input-field"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span>Bio</span>
          <textarea
            className="input-field min-h-[100px]"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span>Phone</span>
          <input
            className="input-field"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5 text-sm">
            <span>Emergency contact</span>
            <input
              className="input-field"
              value={emergencyName}
              onChange={(e) => setEmergencyName(e.target.value)}
            />
          </label>
          <label className="block space-y-1.5 text-sm">
            <span>Emergency phone</span>
            <input
              className="input-field"
              value={emergencyPhone}
              onChange={(e) => setEmergencyPhone(e.target.value)}
            />
          </label>
        </div>
        <label className="block space-y-1.5 text-sm">
          <span>Timezone</span>
          <input
            className="input-field"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
          />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span>Avatar</span>
          <input
            className="input-field"
            type="file"
            accept="image/*"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                await api.uploadAvatar(f);
                const me = await api.me();
                setUser(me);
                setMsg("Avatar updated.");
              } catch (err) {
                setMsg(err instanceof Error ? err.message : "Avatar upload failed");
              }
            }}
          />
        </label>
        {msg && <p className="text-sm text-ocean dark:text-ocean-soft">{msg}</p>}
        <button className="btn-primary" disabled={busy}>
          {busy ? "Saving…" : "Save profile"}
        </button>
      </form>
    </div>
  );
}
