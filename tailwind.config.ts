import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ocean: {
          DEFAULT: "#1F5C56",
          deep: "#163F3B",
          navy: "#1C2421",
          mid: "#2A736B",
          teal: "#3D8F86",
          aquatic: "#6DB5AB",
          soft: "#8EC9C1",
          mist: "#D8EDE9",
        },
        cream: {
          DEFAULT: "#F3F0EA",
          elev: "#FAF8F4",
          mute: "#E8E3DA",
        },
        sand: {
          DEFAULT: "#D4CBBC",
          light: "#EDE7DC",
          deep: "#B5A894",
        },
        stone: {
          DEFAULT: "#6B6560",
          soft: "#9A948C",
          deep: "#4A4540",
        },
        coral: {
          DEFAULT: "#C45C3A",
          hot: "#E07A58",
          deep: "#A3482C",
        },
        lime: {
          DEFAULT: "#7BA05B",
          soft: "#C5D4B0",
        },
        gold: {
          DEFAULT: "#C9A227",
          soft: "#E8D48A",
        },
        aqua: {
          DEFAULT: "#3D8F86",
          soft: "#A8D4CE",
        },
        night: {
          DEFAULT: "#121816",
          soft: "#1A221F",
          mist: "#24302C",
        },
        paper: {
          DEFAULT: "#F3F0EA",
          elev: "#FAF8F4",
          mute: "#E8E3DA",
        },
        ember: {
          DEFAULT: "#C45C3A",
          hot: "#E07A58",
          deep: "#A3482C",
        },
        glacier: {
          DEFAULT: "#6DB5AB",
          soft: "#8EC9C1",
        },
        slate: {
          DEFAULT: "#4A4540",
          soft: "#6B6560",
        },
        ink: {
          DEFAULT: "#1C2421",
          soft: "#2A332F",
          muted: "#6B6560",
        },
        foam: {
          DEFAULT: "#F3F0EA",
          card: "#E8E3DA",
        },
        lagoon: {
          DEFAULT: "#1F5C56",
          bright: "#2A736B",
          deep: "#163F3B",
        },
        sunset: {
          DEFAULT: "#C45C3A",
          soft: "#E07A58",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        lift: "0 12px 40px -20px rgba(28, 36, 33, 0.2)",
        glow: "0 0 0 1px rgba(31, 92, 86, 0.12), 0 8px 28px -12px rgba(31, 92, 86, 0.25)",
        accent:
          "0 0 0 1px rgba(196, 92, 58, 0.15), 0 8px 24px -12px rgba(196, 92, 58, 0.25)",
      },
      backgroundImage: {
        "hero-atlas":
          "radial-gradient(ellipse 65% 50% at 15% 20%, rgba(61,143,134,0.28), transparent 55%), radial-gradient(ellipse 45% 35% at 85% 15%, rgba(196,92,58,0.18), transparent 50%), linear-gradient(160deg, #121816 0%, #1F5C56 55%, #2A736B 100%)",
        "hero-mesh":
          "radial-gradient(ellipse 65% 50% at 15% 20%, rgba(61,143,134,0.28), transparent 55%), radial-gradient(ellipse 45% 35% at 85% 15%, rgba(196,92,58,0.18), transparent 50%), linear-gradient(160deg, #121816 0%, #1F5C56 55%, #2A736B 100%)",
        grain:
          "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.03'/%3E%3C/svg%3E\")",
      },
      keyframes: {
        rise: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        drift: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-5px)" },
        },
      },
      animation: {
        rise: "rise 0.6s ease-out both",
        "rise-delay": "rise 0.6s ease-out 0.1s both",
        drift: "drift 5s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
