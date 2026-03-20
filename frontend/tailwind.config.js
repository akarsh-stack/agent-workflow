/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                background: '#0F0F0F',
                surface: '#1A1A2E',
                'surface-light': '#252547',
                'surface-hover': '#2A2A4A',
                border: '#2E2E52',
                'border-light': '#3A3A5C',
                primary: '#3B82F6',
                'primary-hover': '#2563EB',
                'primary-light': '#3B82F620',
                accent: '#8B5CF6',
                success: '#10B981',
                'success-light': '#10B98120',
                error: '#EF4444',
                'error-light': '#EF444420',
                warning: '#F59E0B',
                'warning-light': '#F59E0B20',
                'text-primary': '#F1F5F9',
                'text-secondary': '#94A3B8',
                'text-muted': '#64748B',
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
                mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
            },
            borderRadius: {
                'card': '8px',
                'input': '4px',
                'pill': '20px',
            },
            spacing: {
                '18': '4.5rem',
                '88': '22rem',
                '120': '30rem',
            },
            animation: {
                'fade-in': 'fadeIn 0.3s ease-out',
                'slide-in': 'slideIn 0.3s ease-out',
                'slide-up': 'slideUp 0.3s ease-out',
                'pulse-subtle': 'pulseSubtle 2s ease-in-out infinite',
                'glow': 'glow 2s ease-in-out infinite alternate',
            },
            keyframes: {
                fadeIn: {
                    '0%': { opacity: '0' },
                    '100%': { opacity: '1' },
                },
                slideIn: {
                    '0%': { transform: 'translateX(-10px)', opacity: '0' },
                    '100%': { transform: 'translateX(0)', opacity: '1' },
                },
                slideUp: {
                    '0%': { transform: 'translateY(10px)', opacity: '0' },
                    '100%': { transform: 'translateY(0)', opacity: '1' },
                },
                pulseSubtle: {
                    '0%, 100%': { opacity: '1' },
                    '50%': { opacity: '0.7' },
                },
                glow: {
                    '0%': { boxShadow: '0 0 5px #3B82F640' },
                    '100%': { boxShadow: '0 0 20px #3B82F640, 0 0 40px #3B82F620' },
                },
            },
            backgroundImage: {
                'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
            },
        },
    },
    plugins: [],
}
