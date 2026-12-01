import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    container: { center: true, padding: "1.25rem", screens: { "2xl": "1180px" } },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: { DEFAULT: "hsl(var(--primary))", foreground: "hsl(var(--primary-foreground))" },
        secondary: { DEFAULT: "hsl(var(--secondary))", foreground: "hsl(var(--secondary-foreground))" },
        destructive: { DEFAULT: "hsl(var(--destructive))", foreground: "hsl(var(--destructive-foreground))" },
        muted: { DEFAULT: "hsl(var(--muted))", foreground: "hsl(var(--muted-foreground))" },
        accent: { DEFAULT: "hsl(var(--accent))", foreground: "hsl(var(--accent-foreground))" },
        popover: { DEFAULT: "hsl(var(--popover))", foreground: "hsl(var(--popover-foreground))" },
        card: { DEFAULT: "hsl(var(--card))", foreground: "hsl(var(--card-foreground))" },
        brass: { DEFAULT: "#c8933f", soft: "#efe2c8", deep: "#8a6222", light: "#d9a54c" },
        tonic: { DEFAULT: "#22503f", deep: "#1b3229", soft: "#dfeae4" }
      },
      borderRadius: { "4xl": "1.75rem", lg: "var(--radius)", md: "calc(var(--radius) - 2px)", sm: "calc(var(--radius) - 4px)" },
      fontFamily: {
        sans: ["var(--font-sans)", "Tahoma", "Segoe UI", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "Tahoma", "serif"]
      },
      letterSpacing: {
        persian: "0"
      },
      boxShadow: {
        soft: "0 22px 45px -28px rgba(18, 26, 22, 0.4)",
        card: "0 1px 2px rgba(18, 26, 22, 0.05), 0 10px 28px -20px rgba(18, 26, 22, 0.22)",
        ticket: "0 24px 60px -30px rgba(18, 26, 22, 0.55)"
      },
      keyframes: {
        "fade-up": { "0%": { opacity: "0", transform: "translateY(14px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        "ticket-print": { "0%": { opacity: "0", transform: "translateY(-26px) rotate(-1.2deg)" }, "100%": { opacity: "1", transform: "translateY(0) rotate(-1.2deg)" } },
        pop: { "0%": { transform: "scale(.94)", opacity: "0" }, "100%": { transform: "scale(1)", opacity: "1" } }
      },
      animation: {
        "fade-up": "fade-up .5s cubic-bezier(.2,.7,.2,1) both",
        "ticket-print": "ticket-print .7s cubic-bezier(.2,.7,.2,1) both",
        pop: "pop .25s ease-out both"
      }
    }
  },
  plugins: [require("tailwindcss-animate")]
};

export default config;
