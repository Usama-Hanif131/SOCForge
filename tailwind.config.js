/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        base: {
          950: '#0a0e14',
          900: '#0f141c',
          800: '#161d29',
          700: '#1f2937',
          600: '#2c3746',
        },
        signal: {
          critical: '#e5484d',
          high: '#f2994a',
          medium: '#f2c94c',
          low: '#4f9df7',
          resolved: '#3ecf8e',
        },
        accent: {
          DEFAULT: '#4f9df7',
          dim: '#2c5e8f',
        },
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', '"Fira Code"', 'ui-monospace', 'monospace'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui'],
      },
    },
  },
  plugins: [],
};
