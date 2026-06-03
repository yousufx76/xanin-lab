export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        'lab-bg': '#f8f8fb',
        'lab-sidebar': '#ffffff',
        'lab-card': '#ffffff',
        'lab-border': '#e8e8f0',
        'lab-text': '#0f0f1a',
        'lab-muted': '#6b7280',
        'lab-dark-bg': '#0f0f14',
        'lab-dark-sidebar': '#16161f',
        'lab-dark-card': '#1c1c28',
        'lab-dark-border': '#2a2a3a',
        'lab-dark-text': '#f0f0f8',
        'lab-accent': '#6366f1',
      },
    },
  },
  plugins: [],
}