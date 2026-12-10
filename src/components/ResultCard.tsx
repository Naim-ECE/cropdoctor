"use client";

import type { DiagnosisResult, PreviewResult } from "@/lib/diagnosis-schema";

const SEVERITY: Record<string, string> = {
  none: "bg-green-100 text-green-800",
  mild: "bg-yellow-100 text-yellow-800",
  moderate: "bg-orange-100 text-orange-800",
  severe: "bg-red-100 text-red-800",
};

function List({ title, items, ordered }: { title: string; items: string[]; ordered?: boolean }) {
  if (items.length === 0) return null;
  const Tag = ordered ? "ol" : "ul";
  return (
    <div>
      <h4 className="mb-1.5 font-semibold text-gray-900">{title}</h4>
      <Tag className={`space-y-1.5 pl-5 text-sm text-gray-700 ${ordered ? "list-decimal" : "list-disc"}`}>
        {items.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </Tag>
    </div>
  );
}

export function ResultCard({ result, onUnlock, unlockLabel, busy }: { result: DiagnosisResult | PreviewResult; onUnlock?: () => void; unlockLabel?: string; busy?: boolean }) {
  const locked = "locked" in result;
  return (
    <div className="card animate-fade-up space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{result.crop || "Plant"}</p>
          <h3 className="text-xl font-bold text-leaf-900">{result.condition}</h3>
        </div>
        <div className="flex gap-2">
          <span className={`badge ${SEVERITY[result.severity] ?? SEVERITY.mild}`}>Severity: {result.severity}</span>
          <span className="badge bg-gray-100 text-gray-700">Confidence: {result.confidence}</span>
        </div>
      </div>
      <p className="text-sm text-gray-700">{result.summary}</p>

      {locked ? (
        <div className="relative overflow-hidden rounded-xl border border-leaf-200 bg-leaf-50 p-4">
          <div aria-hidden className="space-y-2 blur-sm select-none">
            <div className="h-3 w-3/4 rounded bg-leaf-200" />
            <div className="h-3 w-full rounded bg-leaf-200" />
            <div className="h-3 w-5/6 rounded bg-leaf-200" />
            <div className="h-3 w-2/3 rounded bg-leaf-200" />
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/60 p-4 text-center backdrop-blur-[1px]">
            <p className="text-sm font-semibold text-leaf-900">
              {result.lockedSections.steps} treatment steps, {result.lockedSections.causes} likely causes and {result.lockedSections.prevention} prevention tips are ready
            </p>
            {onUnlock && (
              <button className="btn animate-glow" onClick={onUnlock} disabled={busy}>
                {busy ? "Working…" : (unlockLabel ?? "Unlock the full plan")}
              </button>
            )}
          </div>
          <div className="h-24" />
        </div>
      ) : (
        <div className="space-y-4">
          <List title="Treatment plan" items={result.treatmentSteps} ordered />
          <List title="Likely causes" items={result.likelyCauses} />
          <List title="Prevention" items={result.prevention} />
          {result.seeAnExpertIf && (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              <b>When to ask a local expert:</b> {result.seeAnExpertIf}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
