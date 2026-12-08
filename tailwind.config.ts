import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#FDF8F0",
        surface: "#FFFFFF",
        ink: {
          DEFAULT: "#192B41",
          muted: "#475569",
        },
        brand: {
          blue: "#004FFF",
          teal: "#006D77",
          ochre: "#A67A41",
        },
        line: "#E2E8F0",
      },
      fontFamily: {
        heading: ["var(--font-barlow)", "system-ui", "sans-serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(25, 43, 65, 0.04), 0 8px 24px -12px rgba(25, 43, 65, 0.10)",
        "card-hover": "0 4px 12px rgba(25, 43, 65, 0.07), 0 16px 32px -12px rgba(25, 43, 65, 0.14)",
        dock: "0 -4px 24px rgba(25, 43, 65, 0.10)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pop-in": {
          "0%": { opacity: "0", transform: "scale(0.94)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        "bar-grow": {
          "0%": { transform: "scaleX(0)" },
          "100%": { transform: "scaleX(1)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "pop-in": "pop-in 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "bar-grow": "bar-grow 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards",
      },
    },
  },
  plugins: [],
};

export default config;
