/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Palette réelle de l'application (alignée sur globals.css)
        primary: "#3b6e36",
        "primary-dark": "#2d5a27",
        secondary: "#d97706",
        accent: "#be123c",
        dark: "#1e293b",
        light: "#f8fafc",
        success: "#10b981",
        info: "#0284c7",
        warning: "#f59e0b",
        danger: "#ef4444",
      },
    },
  },
  plugins: [],
}
