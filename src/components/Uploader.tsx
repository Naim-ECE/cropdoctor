"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { DiagnosisResult, PreviewResult } from "@/lib/diagnosis-schema";
import { ResultCard } from "./ResultCard";

interface DiagnoseResponse {
  id: string;
  unlocked: boolean;
  credits: number;
  loggedIn: boolean;
  result: DiagnosisResult | PreviewResult;
}

/** Shrinks the photo in the browser: faster upload, and always below the server body limit. */
async function shrink(file: File, maxSide = 1280): Promise<File> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  return blob ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : file;
}

export function Uploader() {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [crop, setCrop] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<DiagnoseResponse | null>(null);
  const [drag, setDrag] = useState(false);

  function pick(f: File | undefined): void {
    if (!f) return;
    setError(null);
    setData(null);
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  async function run(): Promise<void> {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("image", await shrink(file));
      if (crop.trim()) form.append("crop", crop.trim());
      const res = await fetch("/api/diagnose", { method: "POST", body: form });
      const body = (await res.json()) as DiagnoseResponse & { error?: { message: string } };
      if (!res.ok) throw new Error(body.error?.message ?? "Something went wrong.");
      setData(body);
      if (!body.unlocked) {
        try {
          localStorage.setItem("cd_pending", body.id);
        } catch {
          /* storage blocked */
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function unlock(): Promise<void> {
    if (!data) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/diagnoses/${data.id}/unlock`, { method: "POST" });
      const body = (await res.json()) as { result?: DiagnosisResult; credits?: number; error?: { message: string; code?: string } };
      if (res.ok && body.result) {
        setData({ ...data, unlocked: true, result: body.result, credits: body.credits ?? data.credits });
      } else if (res.status === 401) {
        window.location.href = `/login?next=${encodeURIComponent(`/d/${data.id}`)}`;
      } else if (body.error?.code === "NO_CREDITS") {
        document.getElementById("pricing")?.scrollIntoView({ behavior: "smooth" });
      } else {
        setError(body.error?.message ?? "Could not unlock.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          pick(e.dataTransfer.files?.[0]);
        }}
        className={`card relative overflow-hidden text-center ${drag ? "border-leaf-500 bg-leaf-50" : ""}`}
      >
        {preview ? (
          <div className="relative mx-auto max-w-md overflow-hidden rounded-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Your plant photo" className="max-h-72 w-full object-cover" />
            {busy && (
              <>
                <div className="absolute inset-0 bg-leaf-900/30" />
                <div className="absolute inset-x-0 h-1 animate-scan bg-leaf-200 shadow-[0_0_18px_6px_rgba(187,247,208,0.9)]" />
              </>
            )}
          </div>
        ) : (
          <button type="button" onClick={() => input.current?.click()} className="mx-auto flex w-full max-w-md flex-col items-center gap-2 rounded-xl border-2 border-dashed border-leaf-200 px-4 py-10 text-gray-600 transition hover:border-leaf-500 hover:bg-leaf-50 active:scale-[0.99]">
            <span className="text-5xl">📷</span>
            <span className="font-semibold text-leaf-900">Take or upload a photo of the sick leaf</span>
            <span className="text-xs text-gray-500">JPG, PNG or WEBP. Close-up, in daylight, works best.</span>
          </button>
        )}
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />

        {file && (
          <div className="mx-auto mt-4 flex max-w-md flex-col gap-3 sm:flex-row">
            <input className="input" placeholder="Crop (optional), e.g. tomato" maxLength={40} value={crop} onChange={(e) => setCrop(e.target.value)} />
            <button className="btn shrink-0" onClick={() => void run()} disabled={busy}>
              {busy ? "Analyzing…" : "Diagnose"}
            </button>
          </div>
        )}
        {file && !busy && (
          <button className="mt-3 text-xs text-gray-500 underline hover:text-leaf-700" onClick={() => input.current?.click()}>
            Choose a different photo
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="animate-fade-up rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}{" "}
          {error.includes("free previews") && (
            <Link href="/login" className="font-semibold underline">
              Sign in
            </Link>
          )}
        </div>
      )}

      {data && (
        <>
          <ResultCard result={data.result} onUnlock={() => void unlock()} busy={busy} unlockLabel={data.loggedIn ? "Unlock with 1 credit" : "Unlock the full plan"} />
          <p className="text-center text-xs text-gray-500">
            <Link href={`/d/${data.id}`} className="underline hover:text-leaf-700">
              Open this report on its own page
            </Link>
          </p>
        </>
      )}
    </div>
  );
}
