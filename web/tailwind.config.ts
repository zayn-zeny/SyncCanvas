import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        accent: "#6965db",
        "accent-light": "#f5f3ff",
        "accent-hover": "#5855c8",
        "ui-text": "#1e1e1e",
        "ui-muted": "#6b7280",
        "ui-border": "#e5e7eb",
      },
      fontFamily: {
        canvas: ["Kalam", "cursive"],
        sans: ["system-ui", "-apple-system", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
