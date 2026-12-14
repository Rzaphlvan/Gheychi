import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    container: { center: true, padding: "1.25rem", screens: { "2xl": "1200px" } },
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
        /* Brand palette lifted from the official Tiyma logo:
           blue → violet → magenta ribbon on a deep indigo ink. */
        brand: {
          blue: "hsl(var(--brand-blue) / <alpha-value>)",
          violet: "hsl(var(--brand-brass) / <alpha-value>)",
          magenta: "hsl(var(--brand-magenta) / <alpha-value>)",
          ink: "#14164F",
          mist: "#F3F0FF"
        },
        /* Legacy token names kept so every surface follows the chosen accent. */
        brass: {
          DEFAULT: "hsl(var(--brand-brass) / <alpha-value>)",
          soft: "hsl(var(--brand-soft) / <alpha-value>)",
          deep: "hsl(var(--brand-deep) / <alpha-value>)",
          light: "hsl(var(--brand-light) / <alpha-value>)"
        },
        tonic: { DEFAULT: "hsl(var(--brand-blue) / <alpha-value>)", deep: "#14164F", soft: "#E7E3FF" }
      },
      /* One continuous corner-radius scale shared by every surface. */
      borderRadius: {
        DEFAULT: "var(--r-sm)",
        xs: "var(--r-xs)",
        sm: "var(--r-sm)",
        md: "var(--r-md)",
        lg: "var(--r-lg)",
        xl: "var(--r-xl)",
        "2xl": "var(--r-2xl)",
        "3xl": "var(--r-3xl)",
        "4xl": "var(--r-4xl)",
        "5xl": "3rem"
      },
      fontFamily: {
        sans: ["var(--font-sans)", "-apple-system", "BlinkMacSystemFont", "Tahoma", "Segoe UI", "system-ui", "sans-serif"],
        display: ["var(--font-sans)", "-apple-system", "BlinkMacSystemFont", "Tahoma", "system-ui", "sans-serif"]
      },
      letterSpacing: {
        persian: "0",
        tightest: "-0.025em",
        apple: "0em"
      },
      boxShadow: {
        soft: "0 22px 45px -28px rgba(20, 22, 79, 0.42)",
        card: "var(--elev-1)",
        lift: "var(--elev-2)",
        float: "var(--elev-3)",
        ticket: "0 24px 60px -30px rgba(20, 22, 79, 0.55)",
        "inset-hair": "inset 0 0 0 1px hsl(var(--border))",
        "apple-press": "inset 0 0 0 100px rgba(0, 0, 0, 0.04)"
      },
      transitionTimingFunction: {
        spring: "cubic-bezier(.34,1.56,.64,1)",
        smooth: "cubic-bezier(.22,.61,.36,1)",
        apple: "cubic-bezier(.32,.72,0,1)"
      },
      transitionDuration: {
        250: "250ms",
        350: "350ms"
      },
      keyframes: {
        "fade-up": { "0%": { opacity: "0", transform: "translateY(14px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        "fade-in": { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        "scale-in": { "0%": { opacity: "0", transform: "scale(.965)" }, "100%": { opacity: "1", transform: "scale(1)" } },
        "sheet-up": { "0%": { opacity: "0", transform: "translateY(24px) scale(.99)" }, "100%": { opacity: "1", transform: "translateY(0) scale(1)" } },
        "ticket-print": { "0%": { opacity: "0", transform: "translateY(-26px) rotate(-1.2deg)" }, "100%": { opacity: "1", transform: "translateY(0) rotate(-1.2deg)" } },
        pop: { "0%": { transform: "scale(.94)", opacity: "0" }, "100%": { transform: "scale(1)", opacity: "1" } },
        shimmer: { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-8px)" } }
      },
      animation: {
        "fade-up": "fade-up .6s cubic-bezier(.22,.61,.36,1) both",
        "fade-in": "fade-in .45s ease-out both",
        "scale-in": "scale-in .4s cubic-bezier(.34,1.56,.64,1) both",
        "sheet-up": "sheet-up .45s cubic-bezier(.22,.61,.36,1) both",
        "ticket-print": "ticket-print .7s cubic-bezier(.22,.61,.36,1) both",
        pop: "pop .3s cubic-bezier(.34,1.56,.64,1) both",
        shimmer: "shimmer 1.8s linear infinite",
        float: "float 6s ease-in-out infinite"
      }
    }
  },
  plugins: [require("tailwindcss-animate")]
};

export default config;
