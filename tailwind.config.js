export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#133A28',
        forest: {
          950: '#0C291C',
          900: '#133A28',
          800: '#1B4B35',
          700: '#245E43',
          100: '#E8F3EC',
          50: '#F4F7F5',
        },
        limeOps: {
          400: '#A6E234',
          500: '#95D622',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
};
