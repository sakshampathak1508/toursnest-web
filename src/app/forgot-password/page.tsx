"use client";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";

import { api } from "@/lib/api";

const schema = z.object({ email: z.string().email() });
type FormValues = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [message, setMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    const res = await api.passwordReset(values.email);
    setMessage(res.detail);
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
      <h1 className="font-display text-4xl text-ocean-navy dark:text-ocean-soft">
        Reset password
      </h1>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4">
        <label className="block space-y-1.5 text-sm">
          <span>Email</span>
          <input className="input-field" type="email" {...register("email")} />
        </label>
        <button className="btn-primary w-full" disabled={isSubmitting}>
          Send reset link
        </button>
      </form>
      {message && (
        <p className="mt-4 text-sm text-ocean-navy dark:text-ocean-soft">
          {message}
        </p>
      )}
    </div>
  );
}
