/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        civic: {
          forest:  "#174C3C",
          green:   "#3C8065",
          sage:    "#DCE9DF",
          bg:      "#F4F7F2",
          cloud:   "#FAF9F4",
          text:    "#26352E",
          muted:   "#6B786F",
          border:  "#DFE7DF",
          gold:    "#D9AD57",
          success: "#27845B",
          warning: "#D99A35",
          error:   "#C94F4F",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "Noto Sans Devanagari",
          "Noto Sans Gujarati",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};
