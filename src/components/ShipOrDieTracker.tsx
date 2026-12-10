import Script from "next/script";

/**
 * Ship or Die traffic tracker. Copy the exact snippet from the Ship or Die dashboard (My Startup > traffic tracker):
 * its script URL goes in NEXT_PUBLIC_SHIPORDIE_TRACKER_SRC and any data-* attributes in NEXT_PUBLIC_SHIPORDIE_TRACKER_ATTRS (JSON).
 * It must be live BEFORE any visitor or payment, so it lives in the root layout.
 */
export function ShipOrDieTracker() {
  const src = process.env.NEXT_PUBLIC_SHIPORDIE_TRACKER_SRC;
  if (!src) return null;
  let attrs: Record<string, string> = {};
  try {
    attrs = JSON.parse(process.env.NEXT_PUBLIC_SHIPORDIE_TRACKER_ATTRS || "{}") as Record<string, string>;
  } catch {
    attrs = {};
  }
  return <Script id="shipordie-tracker" src={src} strategy="beforeInteractive" {...attrs} />;
}
