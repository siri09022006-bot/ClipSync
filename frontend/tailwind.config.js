/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#05070F',
          900: '#080C18',
          850: '#0B1120',
          800: '#0F172A',
          750: '#131C31',
          700: '#1B2740'
        },
        accent: {
          purple: '#8B5CF6',
          blue: '#3B82F6',
          cyan: '#22D3EE',
          green: '#34D399',
          amber: '#FBBF24',
          red: '#F87171'
        }
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace']
      },
      boxShadow: {
        glow: '0 0 32px -8px rgba(139,92,246,0.55)',
        panel: '0 18px 50px -25px rgba(0,0,0,0.9)'
      },
      keyframes: {
        pulseRing: {
          '0%': { transform: 'scale(0.8)', opacity: '0.8' },
          '100%': { transform: 'scale(2.2)', opacity: '0' }
        },
        slideIn: {
          '0%': { transform: 'translateX(14px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' }
        }
      },
      animation: {
        'pulse-ring': 'pulseRing 2s ease-out infinite',
        'slide-in': 'slideIn 0.35s ease-out'
      }
    }
  },
  plugins: []
}
