"use client";

import { useEffect, useState } from "react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  async function call<T>(url: string, body: unknown): Promise<T> {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = (await res.json()) as T & { error?: { message: string } };
    if (!res.ok) throw new Error(data.error?.message ?? "Something went wrong.");
    return data;
  }

  async function send(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      await call("/api/auth/request-code", { email });
      setStep("code");
      setWait(45);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setBusy(false);
    }
  }

  async function verify(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      await call("/api/auth/verify", { email, code });
      const params = new URLSearchParams(window.location.search);
      const pack = params.get("pack");
      const next = params.get("next");
      if (pack === "starter" || pack === "pro") {
        const checkout = await call<{ url: string }>("/api/checkout", { pack });
        window.location.href = checkout.url;
        return;
      }
      window.location.href = next && next.startsWith("/") && !next.startsWith("//") ? next : "/account";
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm">
      <form
        className="card animate-fade-up space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) void (step === "email" ? send() : verify());
        }}
      >
        <div className="text-center">
          <h1 className="text-xl font-bold text-leaf-900">Sign in</h1>
          <p className="mt-1 text-sm text-gray-600">{step === "email" ? "We will e-mail you a 6-digit code. No password needed." : `Enter the code we sent to ${email}.`}</p>
        </div>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-2.5 text-sm text-red-700">{error}</p>}
        {step === "email" ? (
          <>
            <input className="input" type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
            <button className="btn w-full" disabled={busy || !/^\S+@\S+\.\S{2,}$/.test(email)}>
              {busy ? "Sending…" : "Send my code"}
            </button>
          </>
        ) : (
          <>
            <input className="input text-center text-2xl tracking-[0.5em]" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="······" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} autoFocus />
            <button className="btn w-full" disabled={busy || code.length !== 6}>
              {busy ? "Checking…" : "Sign in"}
            </button>
            <div className="flex justify-between text-sm">
              <button type="button" className="text-gray-600 hover:underline" onClick={() => { setStep("email"); setCode(""); setError(null); }}>
                Use another e-mail
              </button>
              <button type="button" className="font-semibold text-leaf-700 hover:underline disabled:text-gray-400 disabled:no-underline" disabled={wait > 0 || busy} onClick={() => void send()}>
                {wait > 0 ? `Resend in ${wait}s` : "Resend code"}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
