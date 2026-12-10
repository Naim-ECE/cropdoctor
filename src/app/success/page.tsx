"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function SuccessPage() {
  const [credits, setCredits] = useState<number | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  // The webhook adds the credits a moment after payment, so poll briefly.
  useEffect(() => {
    try {
      setPending(localStorage.getItem("cd_pending"));
    } catch {
      /* ignore */
    }
    let tries = 0;
    const id = setInterval(async () => {
      tries += 1;
      const d = (await fetch("/api/me").then((r) => r.json()).catch(() => null)) as { user: { credits: number } | null } | null;
      if (d?.user) setCredits(d.user.credits);
      if ((d?.user && d.user.credits > 0) || tries >= 20) clearInterval(id);
    }, 1500);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="card mx-auto max-w-md animate-fade-up space-y-3 text-center">
      <div className="text-5xl">🎉</div>
      <h1 className="text-xl font-bold text-leaf-900">Thank you!</h1>
      {credits !== null && credits > 0 ? (
        <p className="text-sm text-gray-700">Your account now has <b>{credits}</b> credits.</p>
      ) : (
        <p className="text-sm text-gray-600">We are adding your credits. This usually takes a few seconds…</p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
        {pending && <Link href={`/d/${pending}`} className="btn">Unlock my report</Link>}
        <Link href="/" className={pending ? "btn-ghost" : "btn"}>Diagnose a plant</Link>
        <Link href="/account" className="btn-ghost">My account</Link>
      </div>
    </div>
  );
}
