/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#f0f9ff",
          100: "#e0f2fe",
          200: "#bae6fd",
          300: "#7dd3fc",
          400: "#38bdf8",
          500: "#0ea5e9",
          600: "#0284c7",
          700: "#0369a1",
          800: "#075985",
          900: "#0c4a6e",
        },
        vault: {
          bg: "#0E0E0C", // Main background - deep dark brown/black
          card: "#1a1917", // Card backgrounds - slightly lighter dark brown
          selected: "#2a2825", // Selected items - medium dark brown
          text: "#f4eddf", // Primary text - warm cream
          "text-secondary": "#8a8274", // Secondary text - muted tone
          "text-muted": "#5a5548", // Muted text
          border: "#2a2825", // Borders - subtle
          "border-light": "#3a3835", // Lighter borders
          accent: "#f4eddf", // Cream for action buttons
        },
      },
    },
  },
  plugins: [],
};
