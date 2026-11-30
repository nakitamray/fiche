import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        marble: "rgb(var(--marble-rgb) / <alpha-value>)",
        plaster: "rgb(var(--plaster-rgb) / <alpha-value>)",
        paper: "rgb(var(--paper-rgb) / <alpha-value>)",
        ink: "rgb(var(--ink-rgb) / <alpha-value>)",
        muted: "rgb(var(--muted-rgb) / <alpha-value>)",
        brass: { DEFAULT: "#B89355", light: "#E2C98F", dark: "#8A6A33" },
        terracotta: { DEFAULT: "#8E2927", dark: "#6F1E1C" },
        cobalt: { DEFAULT: "#23468C", dark: "#1A356B" },
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        cond: ["var(--font-cond)", "Arial Narrow", "sans-serif"],
        hand: ["var(--font-hand)", "cursive"],
      },
      boxShadow: {
        // soft ambient occlusion for things resting on the table
        object: "0 18px 35px -10px rgba(45, 35, 25, 0.12), 0 2px 4px rgba(45, 35, 25, 0.06)",
        lifted: "0 30px 50px -14px rgba(45, 35, 25, 0.2), 0 3px 6px rgba(45, 35, 25, 0.06)",
      },
      dropShadow: {
        object: ["0 18px 18px rgba(45, 35, 25, 0.12)", "0 2px 2px rgba(45, 35, 25, 0.06)"],
      },
    },
  },
  plugins: [],
} satisfies Config;
