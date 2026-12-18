/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F8F6FF',   // Very light purple / background
          100: '#F1EDFF',  // Light lavender background
          200: '#E4DBFC',  // Soft lavender border/tint
          300: '#C7B6FB',  // Lavender light
          400: '#A78BFA',  // Lavender
          500: '#7E5CE6',  // Vivid purple
          600: '#6C4CE3',  // Primary purple
          700: '#5133B8',  // Deep purple
          800: '#3D248C',  // Dark purple
          900: '#241B3D',  // Deep dark text
        },
        lavender: {
          light: '#F1EDFF',
          soft: '#E4DBFC',
          DEFAULT: '#A78BFA',
          deep: '#6C4CE3',
        },
        student: {
          textDark: '#241B3D',
          textSecondary: '#756B8A',
          bgLight: '#F1EDFF',
          bgVeryLight: '#F8F6FF',
          primary: '#6C4CE3',
          deep: '#5133B8',
          lavender: '#A78BFA',
          softLavender: '#E4DBFC',
          white: '#FFFFFF',
        },
        success: '#10b981',
        warning: '#f59e0b',
        danger: '#ef4444',
      },
      fontFamily: {
        sans: ['Inter', 'Poppins', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 2px 15px -3px rgba(108, 76, 227, 0.06), 0 10px 20px -2px rgba(108, 76, 227, 0.03)',
        'card': '0 0 0 1px rgba(228, 219, 252, 0.6), 0 4px 12px rgba(108, 76, 227, 0.05)',
        'elevated': '0 20px 25px -5px rgba(108, 76, 227, 0.12), 0 10px 10px -5px rgba(108, 76, 227, 0.04)',
      }
    },
  },
  plugins: [],
}
