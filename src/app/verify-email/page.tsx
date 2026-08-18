"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { api } from "@/lib/api";

function VerifyInner() {
  const params = useSearchParams();
  const [message, setMessage] = useState("Verifying…");

  useEffect(() => {
    const uid = params.get("uid");
    const token = params.get("token");
    if (!uid || !token) {
      setMessage("Missing verification parameters.");
      return;
    }
    api
      .verifyEmail({ uid, token })
      .then(() => setMessage("Email verified. You can log in now."))
      .catch((err) =>
        setMessage(err instanceof Error ? err.message : "Verification failed"),
      );
  }, [params]);

  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="font-display text-3xl text-ocean-navy dark:text-ocean-soft">
        Email verification
      </h1>
      <p className="mt-4 text-sm text-slate dark:text-paper/70">{message}</p>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyInner />
    </Suspense>
  );
}
