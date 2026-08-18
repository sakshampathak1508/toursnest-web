"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";

import { api } from "@/lib/api";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  display_name: z.string().min(1).max(120),
});

type FormValues = z.infer<typeof schema>;

export default function SignupPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    setError(null);
    try {
      await api.register(values);
      setDone(true);
      setTimeout(() => router.push("/login"), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
    }
  }

  return (
    <div className="mx-auto grid min-h-[70vh] max-w-6xl items-center gap-10 px-4 py-12 lg:grid-cols-2">
      <div className="hidden overflow-hidden rounded-[2rem] bg-hero-atlas p-10 text-cream lg:block">
        <p className="font-display text-5xl font-800 leading-none">Join the crew</p>
        <p className="mt-6 max-w-sm text-cream/70">
          One account for every trip — plans, invites, and day-by-day itineraries
          synced for everyone.
        </p>
      </div>
      <div className="mx-auto w-full max-w-md">
        <h1 className="font-display text-4xl font-800 text-ocean-navy dark:text-cream">
          Create account
        </h1>
        <p className="mt-2 text-sm text-stone dark:text-cream/65">
          Start planning group trips in minutes.
        </p>
        {done ? (
          <p className="mt-8 rounded-2xl bg-ocean/10 p-4 text-sm text-ocean dark:text-ocean-soft">
            Account created. Check your email to verify, then log in.
          </p>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4">
            <label className="block space-y-1.5 text-sm">
              <span>Display name</span>
              <input className="input-field" {...register("display_name")} />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span>Email</span>
              <input className="input-field" type="email" {...register("email")} />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span>Password</span>
              <input
                className="input-field"
                type="password"
                {...register("password")}
              />
            </label>
            {error && (
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            )}
            <button className="btn-primary w-full" disabled={isSubmitting}>
              {isSubmitting ? "Creating…" : "Create account"}
            </button>
          </form>
        )}
        <p className="mt-6 text-sm text-stone dark:text-cream/65">
          Already have an account?{" "}
          <Link href="/login" className="link-accent">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
