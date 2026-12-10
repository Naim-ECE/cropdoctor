/* Run before sharing the site anywhere:  npm run check:launch
 * Reads .env (copy your production values there) and fails if anything that could cost you the contest is wrong. */
const e = process.env;
const live = process.argv.includes("--live");
const problems: string[] = [];
const ok = (cond: boolean, pass: string, fail: string): void => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${cond ? pass : fail}`);
  if (!cond) problems.push(fail);
};
const set = (k: string): boolean => Boolean(e[k] && e[k]!.trim());

ok(set("NEXT_PUBLIC_SHIPORDIE_TRACKER_SRC"), "Ship or Die tracker script is configured", "NEXT_PUBLIC_SHIPORDIE_TRACKER_SRC is empty: copy the snippet from the Ship or Die dashboard BEFORE any visitor or payment");
ok(set("APP_URL") && e.APP_URL!.startsWith("https://"), "APP_URL is https", "APP_URL must be your public https URL");
ok(set("SESSION_SECRET") && e.SESSION_SECRET!.length >= 32, "SESSION_SECRET is long enough", "SESSION_SECRET must be 32+ random characters");
for (const k of ["DATABASE_URL", "DIRECT_URL", "GEMINI_API_KEY", "BREVO_API_KEY", "EMAIL_FROM", "POLAR_ACCESS_TOKEN", "POLAR_WEBHOOK_SECRET", "POLAR_PRODUCT_STARTER", "POLAR_PRODUCT_PRO"]) {
  ok(set(k), `${k} is set`, `${k} is missing`);
}
if (live) {
  ok(e.POLAR_SERVER === "production", "Polar is in PRODUCTION mode", "POLAR_SERVER must be \"production\" for the live contest (sandbox money does not count and sandbox tokens do not work live)");
} else {
  console.log("INFO  Run with --live (npm run check:launch -- --live) for the final pre-launch check of payment mode.");
}
if (problems.length) {
  console.error(`\n${problems.length} problem(s) to fix before launch.`);
  process.exit(1);
}
console.log("\nAll checks passed.");
