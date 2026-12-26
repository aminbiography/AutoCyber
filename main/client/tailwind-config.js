/**
 * Author: Mohammad Aminul Islam
 * File: tailwind-config.js
 * Purpose: AutoCyber configuration or application behavior.
 */
/* AutoCyber Tailwind CSS configuration.
 * Loaded before the Tailwind CDN runtime in index.html.
 */
tailwind.config = {
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        cyber: {
          bg: '#050811',
          surface: '#0a0f1d',
          card: '#0f1629',
          elevated: '#141d36',
          cyan: '#00D4FF',
          indigo: '#6366F1',
          magenta: '#D946EF',
          pink: '#EC4899',
          orange: '#F97316',
          amber: '#FBBF24'
        }
      }
    }
  }
};
