/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          bg: '#FFFBEB',       // Warm cream background
          surface: '#FFFDF5',  // Card surface
          tint: '#FEF3C7',     // Soft yellow tint
          border: '#FDE68A',   // Subtle warm border
          primary: '#FACC15',  // Primary warm yellow
          accent: '#F59E0B',   // Deep amber accent
          text: '#422006',     // Deep warm brown text
          muted: '#78350F',    // Secondary warm brown text
        },
      },
    },
  },
  plugins: [],
};
