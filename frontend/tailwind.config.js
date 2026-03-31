/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        pixel:    ['"Press Start 2P"', 'cursive'],
        vt323:    ['"VT323"', 'monospace'],
        silk:     ['"Silkscreen"', 'cursive'],
        sans:     ['Inter', 'sans-serif'],
      },
      colors: {
        poke: {
          // Gen 1-2 GameBoy palette
          red:       '#E3350D',
          blue:      '#0075BE',
          yellow:    '#FFCB05',
          darkblue:  '#003A8C',
          black:     '#0f0f1a',
          darkbg:    '#151525',
          gray:      '#1e1e30',
          midgray:   '#2a2a40',
          lightgray: '#3a3a55',
          white:     '#e8e8e8',
          cream:     '#f8f0d8',   // GameBoy dialog text color
          green:     '#3ddd6c',   // GameBoy green HP
          hpgreen:   '#00c060',
          hpyellow:  '#f0c000',
          hpred:     '#e03030',
          purple:    '#6830a8',
          darkpurple:'#2c1654',
          orange:    '#FF6B35',
          teal:      '#00BFA5',
          // GameBoy screen filters
          gbgreen:   '#8bac0f',   // classic DMG-01 green tint
          gbdark:    '#0f380f',   // darkest GameBoy green
        },
      },
      boxShadow: {
        // Pokemon dialog — thick border with inner highlight
        'dialog':       '4px 4px 0 #000, inset 2px 2px 0 rgba(255,255,255,0.15), inset -2px -2px 0 rgba(0,0,0,0.4)',
        'dialog-lg':    '6px 6px 0 #000, inset 3px 3px 0 rgba(255,255,255,0.15), inset -3px -3px 0 rgba(0,0,0,0.4)',
        'pixel':        '4px 4px 0px rgba(0,0,0,0.9)',
        'pixel-lg':     '6px 6px 0px rgba(0,0,0,0.9)',
        'pixel-inset':  'inset 2px 2px 0px rgba(255,255,255,0.2), inset -2px -2px 0px rgba(0,0,0,0.5)',
        'glow-yellow':  '0 0 12px rgba(255, 203, 5, 0.7), 0 0 24px rgba(255, 203, 5, 0.3)',
        'glow-blue':    '0 0 12px rgba(0, 117, 190, 0.7), 0 0 24px rgba(0, 117, 190, 0.3)',
        'glow-red':     '0 0 12px rgba(227, 53, 13, 0.7), 0 0 24px rgba(227, 53, 13, 0.3)',
        'glow-green':   '0 0 12px rgba(61, 221, 108, 0.7)',
      },
      animation: {
        'blink':        'blink 1s steps(1) infinite',
        'float-bob':    'floatBob 3s steps(8) infinite',
        'walk':         'walk 0.5s steps(2) infinite',
        'bounce-slow':  'bounce 2s steps(4) infinite',
        'pulse-fast':   'pulse 0.8s steps(2) infinite',
        'slide-up':     'slideUp 0.2s steps(4) forwards',
        'slide-down':   'slideDown 0.2s steps(4) forwards',
        'fade-in':      'fadeIn 0.3s ease-out',
        'shake':        'shake 0.4s steps(4)',
        'pop':          'pop 0.3s steps(6) forwards',
        'gb-flash':     'gbFlash 0.1s steps(2) 3',
        'scanline':     'scanline 8s linear infinite',
        'cursor-blink': 'blink 0.7s steps(1) infinite',
        'hp-drain':     'hpDrain 1s steps(20) forwards',
      },
      keyframes: {
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0' },
        },
        floatBob: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':      { transform: 'translateY(-8px)' },
        },
        slideUp: {
          '0%':   { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)',    opacity: '1' },
        },
        slideDown: {
          '0%':   { transform: 'translateY(-20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)',      opacity: '1' },
        },
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%':      { transform: 'translateX(-6px)' },
          '40%':      { transform: 'translateX(6px)' },
          '60%':      { transform: 'translateX(-6px)' },
          '80%':      { transform: 'translateX(6px)' },
        },
        pop: {
          '0%':   { transform: 'scale(0.7)', opacity: '0' },
          '70%':  { transform: 'scale(1.1)' },
          '100%': { transform: 'scale(1)',   opacity: '1' },
        },
        gbFlash: {
          '0%':   { filter: 'brightness(1)' },
          '50%':  { filter: 'brightness(3) invert(1)' },
          '100%': { filter: 'brightness(1)' },
        },
        scanline: {
          '0%':   { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' },
        },
      },
    },
  },
  plugins: [],
};
