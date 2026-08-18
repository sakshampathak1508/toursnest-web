"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";

import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const { setTokens, setUser } = useAuthStore();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    setError(null);
    try {
      const tokens = await api.login(values);
      setTokens(tokens.access, tokens.refresh);
      const me = await api.me();
      setUser(me);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    }
  }

  return (
    <div className="mx-auto grid min-h-[70vh] max-w-6xl items-center gap-10 px-4 py-12 lg:grid-cols-2">
      <div className="hidden overflow-hidden rounded-[2rem] bg-hero-atlas p-10 text-paper lg:block">
        <p className="font-display text-5xl font-800 leading-none">Welcome back</p>
        <p className="mt-6 max-w-sm text-paper/70">
          Pick up where the crew left off — itineraries, invites, and balances
          waiting for you.
        </p>
      </div>
      <div className="mx-auto w-full max-w-md">
        <h1 className="font-display text-4xl font-800 text-ocean-navy dark:text-cream lg:hidden">
          Welcome back
        </h1>
        <p className="mt-2 text-sm text-stone dark:text-cream/65">
          Log in to manage your trips.
        </p>
        <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4">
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
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <button className="btn-primary w-full" disabled={isSubmitting}>
            {isSubmitting ? "Signing in…" : "Log in"}
          </button>
        </form>
        <p className="mt-6 text-sm text-stone dark:text-cream/65">
          No account?{" "}
          <Link href="/signup" className="link-accent">
            Sign up
          </Link>
          {" · "}
          <Link href="/forgot-password" className="link-accent">
            Forgot password
          </Link>
        </p>
      </div>
    </div>
  );
}
