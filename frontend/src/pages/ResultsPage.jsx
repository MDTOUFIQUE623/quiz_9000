import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getSessionSummary } from '../api/client';
import { PokemonBackground, InlinePokeball } from '../components/PixelCharacters';
import { playVictory, playMenuClick, playHover, playWrong } from '../utils/soundEngine';

function getRank(accuracy) {
  if (accuracy >= 90) return { label: 'LEGENDARY',  color: '#FFCB05', emoji: '👑', desc: 'CHAMPION TRAINER!' };
  if (accuracy >= 75) return { label: 'MASTER',     color: '#a060ff', emoji: '🏆', desc: 'ELITE FOUR LEVEL!' };
  if (accuracy >= 60) return { label: 'EXPERT',     color: '#0075BE', emoji: '⭐', desc: 'GYM LEADER LEVEL!' };
  if (accuracy >= 45) return { label: 'TRAINER',    color: '#3ddd6c', emoji: '🌿', desc: 'RISING TRAINER!'  };
  return               { label: 'ROOKIE',    color: '#FF6B35', emoji: '🔥', desc: 'KEEP TRAINING!'   };
}

// Confetti star burst
function StarBurst({ count = 16 }) {
  const stars = Array.from({ length: count }, (_, i) => ({
    id: i,
    angle: (360 / count) * i,
    dist: 60 + Math.random() * 40,
    delay: Math.random() * 0.5,
    size: 8 + Math.random() * 8,
    color: ['#FFCB05', '#E3350D', '#0075BE', '#3ddd6c', '#a060ff'][Math.floor(Math.random() * 5)],
  }));

  return (
    <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', pointerEvents: 'none' }}>
      {stars.map(s => (
        <div
          key={s.id}
          style={{
            position: 'absolute',
            width: s.size,
            height: s.size,
            background: s.color,
            imageRendering: 'pixelated',
            animation: `pop 0.5s steps(4) ${s.delay}s both`,
            transform: `rotate(${s.angle}deg) translateX(${s.dist}px)`,
            boxShadow: `0 0 4px ${s.color}`,
          }}
        />
      ))}
    </div>
  );
}

// XP fill bar
function XpBar({ current, max = 1500 }) {
  const [pct, setPct] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setPct(Math.min((current / max) * 100, 100)), 300);
    return () => clearTimeout(t);
  }, [current, max]);

  return (
    <div>
      <div className="flex justify-between font-silk mb-1" style={{ fontSize: '0.42rem', color: 'rgba(232,232,232,0.4)' }}>
        <span>XP EARNED</span>
        <span>{current} / {max}</span>
      </div>
      <div className="xp-bar-wrap">
        <div className="xp-bar-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function ResultsPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [showBurst, setShowBurst] = useState(false);

  useEffect(() => {
    getSessionSummary(sessionId)
      .then(res => {
        setSummary(res.data);
        const accuracy = res.data.accuracy_percent;
        // Sound + burst based on performance
        setTimeout(() => {
          if (accuracy >= 50) {
            playVictory();
            setShowBurst(true);
          } else {
            playWrong();
          }
        }, 400);
      })
      .catch(err => setError(err.response?.data?.detail || 'Failed to load results.'));
  }, [sessionId]);

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-5 p-6 relative">
        <PokemonBackground />
        <div className="relative z-20 font-pixel text-center" style={{ fontSize: '0.6rem', color: '#E3350D' }}>{error}</div>
        <button onClick={() => navigate('/')} className="btn-pixel relative z-20 text-white" style={{ background: '#0075BE', borderColor: '#0075BE', fontSize: '0.6rem' }}>← HOME</button>
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="min-h-screen flex items-center justify-center relative">
        <PokemonBackground />
        <div className="relative z-20 flex flex-col items-center gap-3">
          <div style={{ animation: 'pokeballSpin 1.2s steps(8) infinite' }}>
            <InlinePokeball size={52} />
          </div>
          <div className="font-pixel" style={{ fontSize: '0.55rem', color: '#FFCB05', animation: 'blink 1s steps(1) infinite' }}>LOADING RESULTS...</div>
        </div>
      </div>
    );
  }

  const rank = getRank(summary.accuracy_percent);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-5 relative overflow-hidden" style={{ animation: 'fadeIn 0.4s ease-out' }}>
      <PokemonBackground />

      <div className="relative z-20 w-full max-w-sm">

        {/* ── Rank / Victory banner ─────────────────────────── */}
        <div className="text-center mb-6">
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <div style={{ fontSize: '5rem', animation: 'pop 0.5s steps(6) 0.2s both' }}>
              {rank.emoji}
            </div>
            {showBurst && <StarBurst count={14} />}
          </div>

          <div
            className="font-pixel mt-2 mb-1"
            style={{
              fontSize: 'clamp(1.2rem, 5vw, 1.8rem)',
              color: rank.color,
              textShadow: `4px 4px 0 #000, 0 0 20px ${rank.color}80`,
              animation: 'pop 0.4s steps(6) 0.4s both',
            }}
          >
            {rank.label}
          </div>
          <div className="font-silk" style={{ fontSize: '0.55rem', color: rank.color, textShadow: '1px 1px 0 #000', opacity: 0.9 }}>
            {rank.desc}
          </div>
          <div className="font-silk mt-1" style={{ fontSize: '0.45rem', color: 'rgba(232,232,232,0.4)', letterSpacing: '0.08em' }}>
            QUIZ COMPLETE!
          </div>
        </div>

        {/* ── Stats card — Pokédex entry style ──────────────── */}
        <div className="pokemon-dialog p-4 mb-4" style={{ animation: 'slideUp 0.3s ease-out 0.3s both' }}>
          {/* Red header bar */}
          <div style={{
            background: '#E3350D',
            margin: '-16px -16px 12px -16px',
            padding: '5px 12px',
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#fff', border: '2px solid rgba(0,0,0,0.4)' }} />
            <div className="font-silk" style={{ fontSize: '0.45rem', color: '#fff', textShadow: '1px 1px 0 rgba(0,0,0,0.5)' }}>BATTLE RESULTS</div>
          </div>

          <div className="grid grid-cols-2 gap-2 mb-4">
            {[
              { label: 'CORRECT',  value: summary.total_correct,   color: '#3ddd6c' },
              { label: 'TOTAL',    value: summary.total_answered,  color: '#e8e8e8' },
              { label: 'ACCURACY', value: `${summary.accuracy_percent}%`, color: '#0075BE' },
              { label: 'TOTAL XP', value: summary.total_xp,        color: '#FFCB05' },
            ].map(({ label, value, color }) => (
              <div key={label} className="battle-panel p-3 text-center">
                <div
                  className="font-pixel"
                  style={{
                    fontSize: 'clamp(1rem, 4vw, 1.4rem)',
                    color,
                    textShadow: `2px 2px 0 #000, 0 0 10px ${color}60`,
                    marginBottom: 4,
                  }}
                >
                  {value}
                </div>
                <div className="font-silk" style={{ fontSize: '0.38rem', color: 'rgba(232,232,232,0.4)', letterSpacing: '0.08em' }}>{label}</div>
              </div>
            ))}
          </div>

          {/* XP bar */}
          <XpBar current={summary.total_xp} max={1500} />
        </div>

        {/* ── CTA Buttons ───────────────────────────────────── */}
        <div className="flex flex-col gap-2" style={{ animation: 'slideUp 0.3s ease-out 0.5s both' }}>
          <button
            id="play-again-btn"
            onClick={() => { navigate('/'); playMenuClick(); }}
            onMouseEnter={() => playHover()}
            className="btn-pixel w-full text-white"
            style={{
              background: '#E3350D',
              borderColor: '#E3350D',
              fontSize: '0.7rem',
              padding: '0.9rem',
              boxShadow: '5px 5px 0 #000, 0 0 15px rgba(227,53,13,0.35)',
              letterSpacing: '0.08em',
            }}
          >
            ⚡ PLAY AGAIN
          </button>
          <button
            id="new-document-btn"
            onClick={() => { navigate('/'); playMenuClick(); }}
            onMouseEnter={() => playHover()}
            className="btn-pixel w-full"
            style={{
              background: '#1e1e30',
              borderColor: 'rgba(232,232,232,0.25)',
              color: 'rgba(232,232,232,0.6)',
              fontSize: '0.55rem',
              padding: '0.7rem',
            }}
          >
            ← NEW DOCUMENT
          </button>
        </div>

        {/* Footer */}
        <div className="text-center mt-5 font-silk" style={{ fontSize: '0.38rem', color: 'rgba(232,232,232,0.15)', letterSpacing: '0.1em', lineHeight: 2 }}>
          QUIZMASTER 9000 · GEN 1-2 EDITION<br/>
          THANKS FOR PLAYING!
        </div>
      </div>
    </div>
  );
}
