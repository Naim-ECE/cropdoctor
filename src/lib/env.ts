import { z } from "zod";

const optional = z.string().optional();

const schema = z.object({
  NODE_ENV: z.string().default("development"),
  DATABASE_URL: optional,
  APP_URL: optional,
  SESSION_SECRET: optional,
  GEMINI_API_KEY: optional,
  GEMINI_MODEL: z.string().default("gemini-2.5-flash"),
  GEMINI_THINKING_BUDGET: optional,
  DAILY_DIAGNOSIS_CAP: z.coerce.number().int().min(1).default(800),
  BREVO_API_KEY: optional,
  EMAIL_FROM: optional,
  EMAIL_FROM_NAME: z.string().default("CropDoctor AI"),
  POLAR_ACCESS_TOKEN: optional,
  POLAR_SERVER: z.enum(["sandbox", "production"]).default("sandbox"),
  POLAR_API_VERSION: z.string().default("2026-10"),
  POLAR_WEBHOOK_SECRET: optional,
  POLAR_PRODUCT_STARTER: optional,
  POLAR_PRODUCT_PRO: optional,
});

export class ConfigError extends Error {
  constructor(public missing: string[]) {
    super(`Server is not configured: missing ${missing.join(", ")}`);
    this.name = "ConfigError";
  }
}

/** Treats empty strings as unset. Parsed on every call so tests can change process.env. */
export function env() {
  const raw: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(process.env)) raw[k] = v === undefined || v.trim() === "" ? undefined : v.trim();
  const e = schema.parse(raw);
  return {
    ...e,
    isProd: e.NODE_ENV === "production",
  };
}

type Key = keyof ReturnType<typeof env>;

/** Throws ConfigError (HTTP 503) naming every missing variable. */
export function need<K extends Key>(...keys: K[]): Record<K, NonNullable<ReturnType<typeof env>[K]>> {
  const e = env();
  const missing = keys.filter((k) => e[k] === undefined || e[k] === "");
  if (missing.length) throw new ConfigError(missing.map(String));
  return Object.fromEntries(keys.map((k) => [k, e[k]])) as Record<K, NonNullable<ReturnType<typeof env>[K]>>;
}
