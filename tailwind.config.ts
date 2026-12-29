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
        navy: {
          950: "#040316",
          900: "#070522",
          850: "#0B0A2B",
          800: "#10123A",
        },
        cyan: {
          synapse: "#00D9FF",
          glow: "#38E6FF",
        },
        violet: {
          synapse: "#B12BFF",
          magenta: "#D938FF",
        },
        ink: {
          primary: "#F4F7FF",
          secondary: "#9AA4C7",
          muted: "#6B7499",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-space-grotesk)", "var(--font-inter)", "sans-serif"],
      },
      boxShadow: {
        "glow-cyan": "0 0 24px rgba(0, 217, 255, 0.22)",
        "glow-violet": "0 0 24px rgba(177, 43, 255, 0.22)",
        "glow-dual": "0 0 32px rgba(0, 217, 255, 0.16), 0 0 48px rgba(177, 43, 255, 0.12)",
      },
      backgroundImage: {
        "synapse-gradient": "linear-gradient(135deg, #00D9FF 0%, #6C63FF 50%, #D938FF 100%)",
        "synapse-subtle": "linear-gradient(135deg, rgba(0,217,255,0.14) 0%, rgba(177,43,255,0.14) 100%)",
      },
      keyframes: {
        "pulse-soft": {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "0.95" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
      },
      animation: {
        "pulse-soft": "pulse-soft 4s ease-in-out infinite",
        float: "float 6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
