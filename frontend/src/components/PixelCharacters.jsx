/**
 * CSS Pixel Art Pokémon-style Characters
 * Pure CSS box-shadow pixel art — no images needed
 * Inspired by Gen 1-2 GameBoy sprites
 */
import { useEffect, useState } from 'react';

// ── CSS box-shadow pixel art helper ──────────────────────────────────────────
// Converts a simple 2D color map into a single div using box-shadows
// Each '.' = transparent, letter = pixel color

const PIXEL_SIZE = 5; // px

function makePixelShadow(grid, colorMap) {
  const shadows = [];
  grid.forEach((row, rowIdx) => {
    [...row].forEach((char, colIdx) => {
      if (char === '.' || char === ' ') return;
      const color = colorMap[char] || '#ffffff';
      shadows.push(`${(colIdx + 1) * PIXEL_SIZE}px ${(rowIdx + 1) * PIXEL_SIZE}px 0 ${color}`);
    });
  });
  return shadows.join(', ');
}

// ── Pikachu-inspired sprite (yellow mouse Pokémon) ───────────────────────────
const PIKACHU_GRID = [
  '.BBBBBBBBBB.',
  'BYYYYYYYYYYY',
  'BYYRYBYYRYYR',
  'BYYYYYYYYYYB',
  'BYYWWYWWYYYR',
  'BYYYYYYYYYYY',
  '.BYYYYYYYYB.',
  '..BBYBBBYBB.',
  '.BBB.B.B.BBB',
  '.B.........B',
];
const PIKACHU_COLORS = {
  Y: '#FFCB05', // yellow
  R: '#1a1a1a', // dark (eyes/outline)
  B: '#1a1a1a', // black outline
  W: '#ffffff', // white (eye highlight)
  r: '#E3350D', // red cheeks
};

// ── Gengar-style sprite (ghost Pokémon) ─────────────────────────────────────
const GENGAR_GRID = [
  '..PPPPPPPP..',
  '.PPPPPPPPPP.',
  'PPWPPPPPPWPP',
  'PPBBPPPPBBPP',
  'PPWPPPPPPWPP',
  'PPPPPRPPPPP.',
  'PPPPPPPPPPPP',
  '.P.P.P.P.PP.',
  '..P...P...P.',
];
const GENGAR_COLORS = {
  P: '#6830a8', // purple
  W: '#ffffff', // white
  B: '#1a1a1a', // black
  r: '#E3350D', // red mouth
};

// ── Bulbasaur-ish sprite (green starter) ─────────────────────────────────────
const BULBA_GRID = [
  '..GGGGGGGG..',
  '.GBGGGGGBGG.',
  'GGGGGGGGGGG.',
  'GDGDGGDGDGGG',
  'GGGGGGGGGGG.',
  '.GGGGGGGGG..',
  '..GGTTTGG...',
  '.TTTTTTTTTT.',
  '.T.........T',
];
const BULBA_COLORS = {
  G: '#2a8a3a', // green
  B: '#1a1a1a', // black
  D: '#1a5a20', // dark green spot
  T: '#5c3a1a', // brown legs
};

// ── Shared pixel sprite renderer ──────────────────────────────────────────────
function PixelSprite({ grid, colorMap, scale = 1, label, labelColor = '#FFCB05', hpPercent = 80 }) {
  const shadow = makePixelShadow(grid, colorMap);
  const width  = (grid[0]?.length + 1) * PIXEL_SIZE * scale;
  const height = (grid.length  + 1) * PIXEL_SIZE * scale;

  const hpClass =
    hpPercent > 50 ? 'hp-bar-fill hp-high' :
    hpPercent > 20 ? 'hp-bar-fill hp-medium' :
                     'hp-bar-fill hp-low';

  return (
    <div className="flex flex-col items-center select-none pointer-events-none">
      {/* Pixel sprite canvas */}
      <div style={{ position: 'relative', width, height }}>
        <div
          style={{
            position: 'absolute',
            top: 0, left: 0,
            width: PIXEL_SIZE * scale,
            height: PIXEL_SIZE * scale,
            boxShadow: shadow.split(', ').map(s => {
              // Scale the shadow positions
              return s.replace(/(-?\d+)px (-?\d+)px/, (m, x, y) =>
                `${parseInt(x)*scale}px ${parseInt(y)*scale}px`
              );
            }).join(', '),
            imageRendering: 'pixelated',
          }}
        />
      </div>

      {/* Name badge */}
      {label && (
        <div
          className="font-silk mt-2 text-center"
          style={{ fontSize: '0.45rem', color: labelColor, letterSpacing: '0.05em', textShadow: '1px 1px 0 #000' }}
        >
          {label}
        </div>
      )}

      {/* HP bar */}
      <div className="mt-1" style={{ width: width * 0.8 }}>
        <div style={{ fontSize: '0.3rem', color: 'rgba(232,232,232,0.4)', fontFamily: 'Silkscreen', marginBottom: 2, textAlign: 'center' }}>HP</div>
        <div className="hp-bar-wrap">
          <div className={hpClass} style={{ width: `${hpPercent}%` }} />
        </div>
      </div>
    </div>
  );
}

// ── Floating animation wrapper ────────────────────────────────────────────────
function FloatingSprite({ children, delay = 0 }) {
  return (
    <div
      style={{
        animation: `floatBob 3s ease-in-out ${delay}s infinite`,
      }}
    >
      {children}
    </div>
  );
}

// ── Fireflies decorative layer ────────────────────────────────────────────────
function Fireflies({ count = 8 }) {
  const [flies] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      id: i,
      left:  `${10 + Math.random() * 80}%`,
      top:   `${20 + Math.random() * 60}%`,
      delay: `${Math.random() * 4}s`,
      dur:   `${3 + Math.random() * 3}s`,
      size:  Math.random() > 0.5 ? 3 : 2,
    }))
  );
  return (
    <>
      {flies.map(f => (
        <div
          key={f.id}
          className="firefly"
          style={{
            left: f.left,
            top: f.top,
            width: f.size,
            height: f.size,
            animationDelay: f.delay,
            animationDuration: f.dur,
            boxShadow: `0 0 4px 1px rgba(255,203,5,0.6)`,
          }}
        />
      ))}
    </>
  );
}

// ── Background scene ──────────────────────────────────────────────────────────
export function PokemonBackground() {
  return (
    <>
      <div className="pokemon-bg" />
      <div className="pokemon-ground" />
      <div className="pokemon-trees-left" />
      <div className="pokemon-trees-right" />
      <Fireflies count={10} />
      <div className="scanlines-overlay" />
    </>
  );
}

// ── Left sidebar characters ───────────────────────────────────────────────────
export function LeftCharacters() {
  return (
    <div
      className="fixed left-3 top-0 h-full flex flex-col items-center justify-center gap-14 pointer-events-none z-10"
      style={{ opacity: 0.85 }}
    >
      <FloatingSprite delay={0}>
        <PixelSprite
          grid={PIKACHU_GRID}
          colorMap={PIKACHU_COLORS}
          scale={1}
          label="PIKACHU"
          labelColor="#FFCB05"
          hpPercent={78}
        />
      </FloatingSprite>
      <FloatingSprite delay={1.8}>
        <PixelSprite
          grid={BULBA_GRID}
          colorMap={BULBA_COLORS}
          scale={1}
          label="BULBASAUR"
          labelColor="#3ddd6c"
          hpPercent={55}
        />
      </FloatingSprite>
    </div>
  );
}

// ── Right sidebar characters ──────────────────────────────────────────────────
export function RightCharacters() {
  return (
    <div
      className="fixed right-3 top-0 h-full flex flex-col items-center justify-center gap-14 pointer-events-none z-10"
      style={{ opacity: 0.85 }}
    >
      <FloatingSprite delay={1}>
        <div style={{ transform: 'scaleX(-1)' }}>
          <PixelSprite
            grid={GENGAR_GRID}
            colorMap={GENGAR_COLORS}
            scale={1}
            label="GENGAR"
            labelColor="#9a60e0"
            hpPercent={92}
          />
        </div>
      </FloatingSprite>
      <FloatingSprite delay={2.5}>
        {/* Pokéball decoration */}
        <div className="flex flex-col items-center gap-1">
          <div className="pokeball" style={{ width: 40, height: 40 }}>
            <div className="pokeball-top" />
            <div className="pokeball-mid" />
            <div className="pokeball-bot" />
            <div className="pokeball-btn" />
          </div>
          <div style={{ fontSize: '0.35rem', fontFamily: 'Silkscreen', color: 'rgba(232,232,232,0.4)' }}>POKÉBALL</div>
        </div>
      </FloatingSprite>
    </div>
  );
}

// ── Mute button (global, always visible) ─────────────────────────────────────
export function MuteButton({ muted, onToggle }) {
  return (
    <button
      className="mute-btn"
      onClick={onToggle}
      title={muted ? 'Unmute sounds' : 'Mute sounds'}
      aria-label={muted ? 'Unmute' : 'Mute'}
    >
      {muted ? '🔇' : '🔊'}
    </button>
  );
}

// ── Inline sprite ─────────────────────────────────────────────────────────────
export function InlinePokeball({ size = 40, spinning = false }) {
  return (
    <div
      className="pokeball"
      style={{
        width: size, height: size,
        animation: spinning ? 'pokeballSpin 1.2s steps(8) infinite' : 'none',
      }}
    >
      <div className="pokeball-top" />
      <div className="pokeball-mid" />
      <div className="pokeball-bot" />
      <div className="pokeball-btn" />
    </div>
  );
}
