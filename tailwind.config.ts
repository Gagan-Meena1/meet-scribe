import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Syne", "sans-serif"],
        body: ["DM Mono", "monospace"],
        serif: ["Instrument Serif", "serif"],
      },
      colors: {
        accent: "#00d4ff",
        bg: {
          DEFAULT: "#080b0f",
          1: "#0e1318",
          2: "#141b22",
          3: "#1c2530",
        },
      },
    },
  },
  plugins: [],
};
export default config;
