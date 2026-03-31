import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getStatus } from '../api/client';
import { PokemonBackground, InlinePokeball } from '../components/PixelCharacters';
import { playRoundStart, playTextBlip } from '../utils/soundEngine';

const POLL_INTERVAL = 3000;

// Pokédex-style loading messages
const LOADING_MESSAGES = [
  'Reading your document...',
  'Scanning content pages...',
  'Identifying key concepts...',
  'Generating battle questions...',
  'Crafting tricky traps...',
  'Building case scenarios...',
  'Designing expert challenges...',
  'Mixing difficulty levels...',
  'Preparing the arena...',
  'Finalizing the gauntlet...',
];

// Typewriter component
function TypewriterText({ text, speed = 30, onDone }) {
  const [displayed, setDisplayed] = useState('');

  useEffect(() => {
    setDisplayed('');
    if (!text) return;
    let i = 0;
    const timer = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i % 3 === 0) playTextBlip();
      if (i >= text.length) {
        clearInterval(timer);
        onDone?.();
      }
    }, speed);
    return () => clearInterval(timer);
  }, [text]);

  return (
    <span>
      {displayed}
      {displayed.length < text?.length && <span className="typewriter-cursor" />}
    </span>
  );
}

export default function GeneratingPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [messageIdx, setMessageIdx] = useState(0);
  const [error, setError] = useState('');
  const [flashActive, setFlashActive] = useState(true);
  const [showContent, setShowContent] = useState(false);

  // Battle encounter flash effect on mount
  useEffect(() => {
    playRoundStart();
    const t1 = setTimeout(() => setFlashActive(false), 600);
    const t2 = setTimeout(() => setShowContent(true), 700);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  // Rotate messages
  useEffect(() => {
    const interval = setInterval(() => {
      setMessageIdx(i => (i + 1) % LOADING_MESSAGES.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // Poll backend
  useEffect(() => {
    let timer;
    const poll = async () => {
      try {
        const res = await getStatus(sessionId);
        const { status, error: genError } = res.data;
        if (status === 'ready') {
          navigate(`/quiz/${sessionId}`);
        } else if (status === 'error') {
          setError(genError || 'Generation failed. Please try again.');
        } else {
          timer = setTimeout(poll, POLL_INTERVAL);
        }
      } catch {
        setError('Cannot reach the backend. Is it running?');
      }
    };
    poll();
    return () => clearTimeout(timer);
  }, [sessionId, navigate]);

  // Battle flash overlay
  if (flashActive) {
    return (
      <div style={{
        position: 'fixed', inset: 0, background: '#fff',
        zIndex: 9999, animation: 'gbFlash 0.15s steps(2) 3',
      }} />
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 relative">
        <PokemonBackground />
        <div className="relative z-20 flex flex-col items-center gap-4">
          <div style={{ fontSize: '3rem' }}>💥</div>
          <div className="pokemon-dialog p-5 max-w-sm w-full text-center">
            <div className="font-pixel mb-3" style={{ fontSize: '0.65rem', color: '#E3350D', textShadow: '2px 2px 0 #000' }}>
              GENERATION FAILED!
            </div>
            <p className="font-silk" style={{ fontSize: '0.55rem', color: 'rgba(232,232,232,0.7)', lineHeight: 2 }}>{error}</p>
            <button
              onClick={() => navigate('/')}
              className="btn-pixel mt-4 text-white w-full"
              style={{ background: '#0075BE', borderColor: '#0075BE', fontSize: '0.6rem' }}
            >
              ← TRY AGAIN
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <PokemonBackground />

      {showContent && (
        <div className="relative z-20 flex flex-col items-center w-full max-w-sm" style={{ animation: 'fadeIn 0.3s ease-out' }}>

          {/* Spinning Pokéball */}
          <div className="mb-6" style={{ animation: 'pokeballSpin 1.5s steps(8) infinite' }}>
            <InlinePokeball size={72} />
          </div>

          {/* Title */}
          <div className="font-pixel text-center mb-4" style={{
            fontSize: '0.75rem', color: '#FFCB05',
            textShadow: '3px 3px 0 #000, 0 0 15px rgba(255,203,5,0.5)',
            letterSpacing: '0.08em',
          }}>
            GENERATING QUESTIONS
          </div>

          {/* Pokédex-style dialog */}
          <div className="pokemon-dialog w-full p-4 mb-4">
            {/* Red top bar (Pokédex style) */}
            <div style={{
              background: '#E3350D',
              margin: '-16px -16px 12px -16px',
              padding: '6px 12px',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}>
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#fff', border: '2px solid rgba(0,0,0,0.4)' }} />
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#ff9999', border: '2px solid rgba(0,0,0,0.3)' }} />
              <div className="font-silk ml-2" style={{ fontSize: '0.5rem', color: '#fff', textShadow: '1px 1px 0 rgba(0,0,0,0.5)' }}>POKÉDEX v9000</div>
            </div>

            {/* Scanline effect on message area */}
            <div style={{ position: 'relative', overflow: 'hidden', minHeight: 48 }}>
              <div style={{
                position: 'absolute', inset: 0,
                background: 'repeating-linear-gradient(180deg, transparent 0px, transparent 3px, rgba(0,0,0,0.06) 3px, rgba(0,0,0,0.06) 4px)',
                pointerEvents: 'none', zIndex: 1,
              }} />
              <div className="font-silk" style={{ fontSize: '0.6rem', color: '#e8e8e8', lineHeight: 2, padding: '4px 0' }}>
                <TypewriterText text={LOADING_MESSAGES[messageIdx]} speed={28} key={messageIdx} />
              </div>
            </div>
          </div>

          {/* Stats — Pokédex entry style */}
          <div className="flex gap-3 w-full">
            {[
              { label: 'QUESTIONS', value: '100', color: '#FFCB05' },
              { label: 'ROUNDS',    value: '10',  color: '#0075BE' },
              { label: 'TYPES',     value: '22',  color: '#3ddd6c' },
            ].map(({ label, value, color }) => (
              <div key={label} className="battle-panel flex-1 p-3 text-center">
                <div className="font-pixel" style={{ fontSize: '1rem', color, textShadow: `2px 2px 0 #000, 0 0 10px ${color}80` }}>{value}</div>
                <div className="font-silk mt-1" style={{ fontSize: '0.4rem', color: 'rgba(232,232,232,0.4)', letterSpacing: '0.08em' }}>{label}</div>
              </div>
            ))}
          </div>

          {/* Wait message */}
          <div className="font-silk text-center mt-6" style={{ fontSize: '0.45rem', color: 'rgba(232,232,232,0.25)', letterSpacing: '0.05em', lineHeight: 2 }}>
            THIS MAY TAKE 1–3 MINUTES<br/>
            <span style={{ color: 'rgba(232,232,232,0.15)' }}>DO NOT CLOSE THIS WINDOW</span>
          </div>
        </div>
      )}
    </div>
  );
}
