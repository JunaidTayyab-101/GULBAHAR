/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FAF6EF', cream: '#F3EDE0', parchment: '#EFE6D4',
        forest: '#1E3A2F', pine: '#2A4A3B', sage: '#8FA998', mist: '#DCE5DB',
        clay: '#B56545', claydark: '#96503A', ink: '#22302A', stonewarm: '#7A7466'
      },
      fontFamily: {
        serif: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Manrope', 'Inter', 'system-ui', 'sans-serif']
      },
      borderRadius: { DEFAULT: '2px', sm: '2px', md: '4px', lg: '6px' },
      letterSpacing: { widest2: '0.22em' }
    }
  },
  plugins: []
}
