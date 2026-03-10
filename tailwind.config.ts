/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class', // important! enables toggling via 'dark' class
  theme: {
    extend: {},
  },
  plugins: [require('@tailwindcss/typography')],
};
