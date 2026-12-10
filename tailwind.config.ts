import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { leaf: { 50: "#f0fdf4", 100: "#dcfce7", 200: "#bbf7d0", 500: "#22a559", 600: "#16874a", 700: "#126c3c", 900: "#0b3d24" } },
      keyframes: {
        fadeUp: { from: { opacity: "0", transform: "translateY(14px)" }, to: { opacity: "1", transform: "none" } },
        glow: { "0%, 100%": { boxShadow: "0 0 0 0 rgba(34,165,89,0)" }, "50%": { boxShadow: "0 0 26px 3px rgba(34,165,89,0.4)" } },
        scan: { "0%": { top: "0%" }, "100%": { top: "100%" } },
      },
      animation: {
        "fade-up": "fadeUp 0.55s cubic-bezier(0.22, 1, 0.36, 1) both",
        glow: "glow 3s ease-in-out infinite",
        scan: "scan 1.6s ease-in-out infinite alternate",
      },
    },
  },
  plugins: [],
};
export default config;
