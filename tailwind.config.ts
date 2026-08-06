import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Tajawal", "Cairo", "system-ui", "sans-serif"] },
      colors: {
        brand: {
          50: "#eef4ff", 100: "#dfe9ff", 200: "#c5d7ff", 300: "#a1bcff",
          400: "#7b97fc", 500: "#5b73f5", 600: "#4553e9", 700: "#3841ce",
          800: "#3038a6", 900: "#2d3583", 950: "#1b1f4d"
        }
      },
      animation: {
        "fade-in": "fadeIn .4s ease-out",
        "slide-up": "slideUp .4s ease-out",
        "pulse-soft": "pulseSoft 2s ease-in-out infinite"
      },
      keyframes: {
        fadeIn: { from: { opacity: "0" }, to: { opacity: "1" } },
        slideUp: { from: { opacity: "0", transform: "translateY(12px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        pulseSoft: { "0%, 100%": { opacity: "1" }, "50%": { opacity: ".6" } }
      }
    }
  },
  plugins: []
} satisfies Config;
