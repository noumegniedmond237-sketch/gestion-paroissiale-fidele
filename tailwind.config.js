/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#4d7e3e",
        secondary: "#f3c13a",
        accent: "#e67e7e",
        dark: "#2c3c3e",
        light: "#f8f9fa",
        success: "#3aa655",
        info: "#3d85c6",
        warning: "#f1c40f",
        danger: "#e74c3c",
      },
    },
  },
  plugins: [],
}
