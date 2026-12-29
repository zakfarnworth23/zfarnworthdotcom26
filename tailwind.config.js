/** @type {import('tailwindcss').Config} */
export default {
  content: ["./*.html", "./src/**/*.{js,ts,jsx,tsx}"],
  // Avoid hover styles sticking after a tap on touch screens.
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      // Phones held in landscape, including the outer screen of a foldable.
      screens: { short: { raw: '(max-height: 500px)' }, touch: { raw: '(hover: none)' } },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Display"',
          '"SF Pro Text"',
          '"Inter Web"',
          '"Segoe UI"',
          '"Helvetica Neue"',
          'Helvetica',
          'Arial',
          'sans-serif',
        ],
      },
      colors: {
        // Light and dark values live in src/index.css.
        apple: {
          page: 'rgb(var(--page) / <alpha-value>)',
          bg: 'rgb(var(--bg) / <alpha-value>)',
          card: 'rgb(var(--card) / <alpha-value>)',
          nav: 'rgb(var(--nav) / <alpha-value>)',
          feature: 'rgb(var(--feature) / <alpha-value>)',
          text: 'rgb(var(--text) / <alpha-value>)',
          subtext: 'rgb(var(--subtext) / <alpha-value>)',
          blue: 'rgb(var(--blue) / <alpha-value>)',
          button: '#0066cc',
          buttonHover: '#0077ed',
          border: 'rgb(var(--border) / <alpha-value>)',
        },
      },
    },
  },
  plugins: [],
};
