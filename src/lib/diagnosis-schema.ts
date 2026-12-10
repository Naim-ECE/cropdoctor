import { z } from "zod";

export const diagnosisSchema = z.object({
  plantRecognized: z.boolean(),
  crop: z.string().max(80),
  condition: z.string().max(120),
  confidence: z.enum(["low", "medium", "high"]),
  severity: z.enum(["none", "mild", "moderate", "severe"]),
  summary: z.string().max(500),
  likelyCauses: z.array(z.string().max(300)).max(6),
  treatmentSteps: z.array(z.string().max(400)).max(10),
  prevention: z.array(z.string().max(300)).max(8),
  seeAnExpertIf: z.string().max(400),
});
export type DiagnosisResult = z.infer<typeof diagnosisSchema>;

export interface PreviewResult {
  locked: true;
  crop: string;
  condition: string;
  confidence: DiagnosisResult["confidence"];
  severity: DiagnosisResult["severity"];
  summary: string;
  plantRecognized: boolean;
  lockedSections: { causes: number; steps: number; prevention: number };
}

/** What an unpaid visitor may see. The paid sections never leave the server. */
export function toPreview(r: DiagnosisResult): PreviewResult {
  return {
    locked: true,
    plantRecognized: r.plantRecognized,
    crop: r.crop,
    condition: r.condition,
    confidence: r.confidence,
    severity: r.severity,
    summary: r.summary,
    lockedSections: { causes: r.likelyCauses.length, steps: r.treatmentSteps.length, prevention: r.prevention.length },
  };
}
