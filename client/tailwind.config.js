/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Aapki specific color scheme
        primary: "#333366",   // Deep Blue
        secondary: "#FFC107", // Amber/Yellow
        customWhite: "#FFFFFF",
      },
    },
  },
  plugins: [],
}