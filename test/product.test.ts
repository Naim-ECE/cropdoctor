import assert from "node:assert/strict";
import { test } from "node:test";
import { generateCode, keyedHash, safeEqualHex } from "../src/lib/crypto";
import { toPreview, diagnosisSchema, type DiagnosisResult } from "../src/lib/diagnosis-schema";
import { sniffImage } from "../src/lib/image";
import { COST_CEILING_USD_PER_DIAGNOSIS, PACKS, perCreditUsd } from "../src/lib/pricing";

const full: DiagnosisResult = {
  plantRecognized: true,
  crop: "Tomato",
  condition: "Early blight",
  confidence: "high",
  severity: "moderate",
  summary: "Brown rings on older leaves.",
  likelyCauses: ["SECRET-CAUSE"],
  treatmentSteps: ["SECRET-STEP-1", "SECRET-STEP-2"],
  prevention: ["SECRET-PREVENTION"],
  seeAnExpertIf: "SECRET-EXPERT",
};

test("the free preview never contains any paid content", () => {
  const preview = toPreview(full);
  const text = JSON.stringify(preview);
  assert.ok(!text.includes("SECRET"), "paid text leaked into the preview");
  assert.equal(preview.locked, true);
  assert.deepEqual(preview.lockedSections, { causes: 1, steps: 2, prevention: 1 });
  assert.equal(preview.condition, "Early blight");
});

test("AI output is validated before it is stored or shown", () => {
  assert.equal(diagnosisSchema.safeParse(full).success, true);
  assert.equal(diagnosisSchema.safeParse({ ...full, severity: "catastrophic" }).success, false);
  assert.equal(diagnosisSchema.safeParse({ condition: "x" }).success, false);
});

test("images are identified by their real bytes, not by the claimed type", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
  assert.equal(sniffImage(jpeg), "image/jpeg");
  assert.equal(sniffImage(png), "image/png");
  assert.equal(sniffImage(webp), "image/webp");
  assert.equal(sniffImage(new TextEncoder().encode("<svg xmlns='x'></svg>")), null);
  assert.equal(sniffImage(new Uint8Array(3)), null);
});

test("every pack sells a diagnosis for far more than the worst-case AI cost", () => {
  for (const p of PACKS) {
    assert.ok(perCreditUsd(p) >= COST_CEILING_USD_PER_DIAGNOSIS * 10, `${p.id} margin too thin`);
  }
});

test("login codes are 6 digits and only verify against their own row", () => {
  const code = generateCode();
  assert.match(code, /^\d{6}$/);
  const hash = keyedHash(code, "row-1", "secret-secret-secret-secret-secret");
  assert.equal(safeEqualHex(keyedHash(code, "row-1", "secret-secret-secret-secret-secret"), hash), true);
  assert.equal(safeEqualHex(keyedHash(code, "row-2", "secret-secret-secret-secret-secret"), hash), false);
});
