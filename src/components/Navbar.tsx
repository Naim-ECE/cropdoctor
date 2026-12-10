"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function Navbar() {
  const [email, setEmail] = useState<string | null | undefined>(undefined);
  const name = process.env.NEXT_PUBLIC_APP_NAME || "CropDoctor AI";

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((d: { user: { email: string } | null }) => setEmail(d.user?.email ?? null))
      .catch(() => setEmail(null));
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold text-leaf-700 transition active:scale-95">
          <span className="text-2xl">🌿</span>
          {name}
        </Link>
        <nav className="flex items-center gap-2 text-sm font-medium">
          <Link href="/#pricing" className="rounded-lg px-3 py-2 text-gray-700 transition hover:bg-leaf-50 hover:text-leaf-700">
            Pricing
          </Link>
          {email === undefined ? null : email ? (
            <Link href="/account" className="btn-ghost !px-3 !py-2">
              Account
            </Link>
          ) : (
            <Link href="/login" className="btn !px-4 !py-2">
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
