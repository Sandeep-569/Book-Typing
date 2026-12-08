/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          bg: '#000000',       // Pure black background (husqy theme)
          surface: '#0D0814',  // Deep violet-black card surface
          tint: '#1A1026',     // Subtle dark violet tint
          border: '#45315A',   // Muted violet border
          primary: '#C58AFF',  // Primary lavender
          accent: '#972FFF',   // Vibrant violet accent
          text: '#EBD7FF',     // Soft lavender-white text
          muted: '#996BC6',    // Secondary muted lavender
        },
      },
    },
  },
  plugins: [],
};
