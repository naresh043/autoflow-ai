/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        surface: '#130D11',
        'surface-container': '#20181D',
        'surface-container-high': '#2D2228',
        outline: '#362E33',
        'outline-subtle': '#2B2227',
        primary: '#D0A374',
        'primary-hover': '#EEBD8C',
        'primary-tint': '#EEBD8C',
        'on-primary': '#1F1104',
        'on-surface': '#FBEDF3',
        'on-surface-container': '#FFFBFF',
        'on-surface-variant': '#B4A8AE',
        error: '#FB585B',
        'error-text': '#FF8986',
        'error-container': '#410006',
        success: '#22C55E',
        'on-success': '#052E16',
        warning: '#F59E0B',
      },
      fontFamily: {
        headline: ['"Wix Madefor Display"', 'sans-serif'],
        body: ['"Instrument Sans"', 'sans-serif'],
        label: ['"Instrument Sans"', 'sans-serif'],
        mono: ['"Spline Sans Mono"', 'monospace'],
      },
      borderRadius: {
        sm: '4px',
        DEFAULT: '8px',
        md: '12px',
        lg: '16px',
        xl: '24px',
        full: '9999px',
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'surface-enter': 'cubic-bezier(0.2, 0, 0, 1)',
      },
      transitionDuration: {
        'state-change': '150ms',
        'surface-enter': '220ms',
      },
    },
  },
  plugins: [],
};
