import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        board: "#FDFDFC",
        frame: "#D9DCDF",
        ink: "#22262B",
        blue: "#1F4FD1",
        green: "#138A4A",
        red: "#D23A2E",
        soft: "#6B7178",
        line: "#ECEEF0",
      },
      fontFamily: {
        sans: ["Figtree", "system-ui", "sans-serif"],
        hand: ["Kalam", "cursive"],
      },
    },
  },
  plugins: [],
} satisfies Config;
