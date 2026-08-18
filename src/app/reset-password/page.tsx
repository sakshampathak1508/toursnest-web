"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import { api } from "@/lib/api";

const schema = z.object({
  new_password: z.string().min(8),
});

type FormValues = z.infer<typeof schema>;

function ResetInner() {
  const params = useSearchParams();
  const [message, setMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    const uid = params.get("uid");
    const token = params.get("token");
    if (!uid || !token) {
      setMessage("Missing reset parameters.");
      return;
    }
    try {
      const res = await api.passwordResetConfirm({
        uid,
        token,
        new_password: values.new_password,
      });
      setMessage(res.detail);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Reset failed");
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
      <h1 className="font-display text-4xl text-ocean-navy dark:text-ocean-soft">
        Choose a new password
      </h1>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4">
        <label className="block space-y-1.5 text-sm">
          <span>New password</span>
          <input
            className="input-field"
            type="password"
            {...register("new_password")}
          />
        </label>
        <button className="btn-primary w-full" disabled={isSubmitting}>
          Update password
        </button>
      </form>
      {message && <p className="mt-4 text-sm">{message}</p>}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetInner />
    </Suspense>
  );
}
