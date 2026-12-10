"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ResultCard } from "@/components/ResultCard";
import type { DiagnosisResult, PreviewResult } from "@/lib/diagnosis-schema";

export default function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const [result, setResult] = useState<DiagnosisResult | PreviewResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [needCredits, setNeedCredits] = useState(false);

  useEffect(() => {
    fetch(`/api/diagnoses/${id}`)
      .then(async (r) => {
        const b = (await r.json()) as { result?: DiagnosisResult | PreviewResult; error?: { message: string } };
        if (!r.ok || !b.result) throw new Error(b.error?.message ?? "Report not found.");
        setResult(b.result);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Report not found."));
  }, [id]);

  async function unlock(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/diagnoses/${id}/unlock`, { method: "POST" });
      const b = (await res.json()) as { result?: DiagnosisResult; error?: { message: string; code?: string } };
      if (res.status === 401) {
        window.location.href = `/login?next=${encodeURIComponent(`/d/${id}`)}`;
        return;
      }
      if (b.error?.code === "NO_CREDITS") {
        setNeedCredits(true);
        return;
      }
      if (!res.ok || !b.result) throw new Error(b.error?.message ?? "Could not unlock.");
      setResult(b.result);
      setNeedCredits(false);
      try {
        localStorage.removeItem("cd_pending");
      } catch {
        /* ignore */
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not unlock.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/" className="text-sm text-gray-600 hover:text-leaf-700">← Diagnose another plant</Link>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {!result && !error && <div className="card h-48 animate-pulse bg-gray-100" />}
      {result && <ResultCard result={result} onUnlock={() => void unlock()} busy={busy} unlockLabel="Unlock with 1 credit" />}
      {needCredits && (
        <div className="card animate-fade-up border-leaf-500 text-center">
          <p className="mb-3 text-sm text-gray-700">You have no credits left. Pick a pack, then come back to unlock this plan.</p>
          <Link href="/#pricing" className="btn">See credit packs</Link>
        </div>
      )}
    </div>
  );
}
