"use client";

import { useState } from "react";
import { PACKS, perCreditUsd } from "@/lib/pricing";

export function PricingCards() {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function buy(pack: string): Promise<void> {
    setBusy(pack);
    setError(null);
    try {
      const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pack }) });
      const body = (await res.json()) as { url?: string; error?: { message: string } };
      if (res.status === 401) {
        window.location.href = `/login?pack=${pack}`;
        return;
      }
      if (!res.ok || !body.url) throw new Error(body.error?.message ?? "Could not start the checkout.");
      window.location.href = body.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start the checkout.");
      setBusy(null);
    }
  }

  return (
    <div>
      <div className="mx-auto grid max-w-2xl gap-5 sm:grid-cols-2">
        {PACKS.map((p) => (
          <div key={p.id} className={`card relative flex flex-col hover:-translate-y-1 hover:shadow-lg hover:shadow-leaf-500/10 ${p.featured ? "border-leaf-500 ring-2 ring-leaf-500/30" : ""}`}>
            {p.featured && <span className="badge absolute -top-3 left-1/2 -translate-x-1/2 bg-leaf-600 text-white">Best value</span>}
            <h3 className="text-lg font-bold text-leaf-900">{p.name}</h3>
            <p className="text-xs text-gray-500">{p.blurb}</p>
            <p className="mt-3 text-4xl font-extrabold text-gray-900">
              ${p.priceUsd}
              <span className="ml-1 text-sm font-medium text-gray-500">one-time</span>
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-gray-700">
              <li>✓ {p.credits} full diagnoses</li>
              <li>✓ ${perCreditUsd(p).toFixed(2)} per diagnosis</li>
              <li>✓ Treatment plan, causes and prevention</li>
              <li>✓ Credits never expire. No subscription.</li>
            </ul>
            <button className={`mt-5 ${p.featured ? "btn" : "btn-ghost"} w-full`} disabled={busy !== null} onClick={() => void buy(p.id)}>
              {busy === p.id ? "Opening checkout…" : `Get ${p.credits} credits`}
            </button>
          </div>
        ))}
      </div>
      {error && <p className="mt-3 text-center text-sm text-red-600">{error}</p>}
      <p className="mt-4 text-center text-xs text-gray-500">Secure checkout by Polar, our merchant of record. Cards and local payment methods where available. Taxes handled for you.</p>
    </div>
  );
}
