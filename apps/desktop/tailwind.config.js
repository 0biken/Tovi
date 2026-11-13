/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  future: {
    // Hover styles only on devices that really hover, so a tap never leaves one stuck on
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Outfit Variable"', "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        mono: ['"JetBrains Mono Variable"', "ui-monospace", "Consolas", "monospace"],
      },
      colors: {
        tovi: {
          blue: "#3B82F6",
          "blue-hover": "#5B95F8",
          ink: "#05070D",
          dark: "#0A0E17",
          panel: "#0F1521",
          border: "#1C2433",
        },
      },
      transitionTimingFunction: {
        // Strong ease-out: moves at once, settles softly
        "out-strong": "cubic-bezier(0.23, 1, 0.32, 1)",
      },
      boxShadow: {
        // Raised blue button: top highlight, contact shadow, soft coloured glow
        primary:
          "inset 0 1px 0 rgba(255,255,255,0.2), 0 1px 2px rgba(0,0,0,0.45), 0 10px 28px -10px rgba(59,130,246,0.7)",
        panel: "inset 0 1px 0 rgba(255,255,255,0.04), 0 1px 2px rgba(0,0,0,0.3)",
        float: "0 24px 64px -16px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.07)",
      },
    },
  },
  plugins: [],
};
