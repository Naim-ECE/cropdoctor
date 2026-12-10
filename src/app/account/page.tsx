"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface Row {
  id: string;
  createdAt: string;
  unlocked: boolean;
  crop: string;
  condition: string;
}

export default function AccountPage() {
  const [me, setMe] = useState<{ email: string; credits: number } | null | undefined>(undefined);
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((d: { user: { email: string; credits: number } | null }) => {
        setMe(d.user);
        if (d.user) fetch("/api/diagnoses").then((r) => r.json()).then((x: { data: Row[] }) => setRows(x.data ?? []));
      })
      .catch(() => setMe(null));
  }, []);

  if (me === undefined) return <p className="text-center text-sm text-gray-500">Loading…</p>;
  if (me === null) {
    return (
      <div className="card mx-auto max-w-sm text-center">
        <p className="mb-3 text-sm text-gray-700">Please sign in to see your account.</p>
        <Link href="/login" className="btn">Sign in</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 animate-fade-up">
      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-gray-500">Signed in as</p>
          <p className="font-semibold text-gray-900">{me.email}</p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-extrabold text-leaf-700">{me.credits}</p>
          <p className="text-xs text-gray-500">credits left</p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <Link href="/#pricing" className="btn flex-1">Buy credits</Link>
          <button
            className="btn-ghost flex-1"
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              window.location.href = "/";
            }}
          >
            Sign out
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <h2 className="font-semibold text-leaf-900">Your reports</h2>
        {rows.length === 0 ? (
          <p className="card text-center text-sm text-gray-500">No reports yet. <Link href="/" className="font-semibold text-leaf-700 underline">Diagnose a plant</Link></p>
        ) : (
          rows.map((r) => (
            <Link key={r.id} href={`/d/${r.id}`} className="card flex items-center justify-between gap-3 hover:-translate-y-0.5 hover:border-leaf-500">
              <span>
                <span className="block font-medium text-gray-900">{r.condition || "Report"}</span>
                <span className="text-xs text-gray-500">{r.crop} · {new Date(r.createdAt).toLocaleDateString()}</span>
              </span>
              <span className={`badge ${r.unlocked ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"}`}>{r.unlocked ? "Full plan" : "Preview"}</span>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
