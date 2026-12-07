/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        white: '#FFFFFF',
        babyPink: '#F8DDEB',
        skyBlue: '#DDF2FC',
        lightViolet: '#EAE2FA',
        softPink: '#FCEAF2',
        paleBlue: '#EDF8FD',
        lavender: '#F4F0FC',
        ink: '#34313F',
        muted: '#85818F',
        line: '#EEEAF2',
        lowrisk: {
          bg: '#E7F6EC',
          text: '#2F7D4F',
          border: '#CBEAD6',
        },
        midrisk: {
          bg: '#FDF3E4',
          text: '#A3690B',
          border: '#F5E1BB',
        },
        highrisk: {
          bg: '#FCE9E9',
          text: '#B4433C',
          border: '#F5CFCC',
        },
      },
      fontFamily: {
        display: ['"Sora"', 'system-ui', 'sans-serif'],
        body: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 16px rgba(52, 49, 63, 0.06)',
        lifted: '0 8px 30px rgba(52, 49, 63, 0.10)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [],
};
