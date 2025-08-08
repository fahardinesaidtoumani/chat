import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Palette de couleurs pour le chat
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          900: '#1e3a8a',
        },
        // Couleurs pour les statuts des messages
        message: {
          sent: '#e5e7eb',
          received: '#3b82f6',
          read: '#10b981',
        },
        // Couleurs pour les statuts en ligne
        status: {
          online: '#10b981',
          away: '#f59e0b',
          offline: '#6b7280',
        }
      },
      animation: {
        // Animations pour les messages
        'slide-in': 'slideIn 0.3s ease-out',
        'fade-in': 'fadeIn 0.2s ease-out',
        'typing': 'typing 1.5s infinite',
        'pulse-online': 'pulse 2s infinite',
      },
      keyframes: {
        slideIn: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        typing: {
          '0%, 100%': { opacity: '0.5' },
          '50%': { opacity: '1' },
        },
      },
      // Espacements spécifiques mobile
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
      },
      // Hauteurs pour mobile
      height: {
        'screen-mobile': 'calc(100vh - env(safe-area-inset-top) - env(safe-area-inset-bottom))',
        'screen-safe': 'calc(100vh - env(safe-area-inset-top) - env(safe-area-inset-bottom))',
        'visual-viewport': 'var(--visual-viewport-height, 100vh)',
        'keyboard-adjusted': 'calc(var(--visual-viewport-height, 100vh) - 120px)',
      },
      // Largeurs pour responsive
      maxWidth: {
        'chat': '48rem',
      },
      // Paddings pour safe areas
      padding: {
        'safe-top': 'max(16px, env(safe-area-inset-top))',
        'safe-bottom': 'max(16px, env(safe-area-inset-bottom))',
        'safe-left': 'max(16px, env(safe-area-inset-left))',
        'safe-right': 'max(16px, env(safe-area-inset-right))',
      },
    },
  },
  plugins: [
    // Plugin pour les états de focus accessibles
    require('@tailwindcss/forms'),
    // Plugin pour la typographie
    require('@tailwindcss/typography'),
  ],
}

export default config