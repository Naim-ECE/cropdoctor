export interface Pack {
  id: "starter" | "pro";
  name: string;
  credits: number;
  priceUsd: number;
  blurb: string;
  featured?: boolean;
}

/** One-time credit packs. The real price is set on the Polar product; keep these numbers in sync. */
export const PACKS: Pack[] = [
  { id: "starter", name: "Starter", credits: 20, priceUsd: 19, blurb: "For a home garden or a small plot" },
  { id: "pro", name: "Pro", credits: 100, priceUsd: 49, blurb: "For growers, nurseries and advisors", featured: true },
];

/** Pessimistic cost ceiling of one diagnosis (image + capped output). Re-check against Google's pricing page. */
export const COST_CEILING_USD_PER_DIAGNOSIS = 0.03;

export const perCreditUsd = (p: Pack): number => p.priceUsd / p.credits;
