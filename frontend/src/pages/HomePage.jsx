import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { uploadFile, uploadText, startGeneration, listSessions } from '../api/client';
import { PokemonBackground, LeftCharacters, RightCharacters, InlinePokeball } from '../components/PixelCharacters';
import {
  playMenuClick, playSelect, playTab, playError, playPokeballThrow, playHover,
} from '../utils/soundEngine';

const ACCEPTED = '.pdf,.docx,.doc,.txt';

const STATUS_CONFIG = {
  in_progress: { text: 'IN PROGRESS', color: '#FFCB05', dot: '#FFCB05' },
  ready:       { text: 'READY',       color: '#3ddd6c', dot: '#3ddd6c' },
  completed:   { text: 'COMPLETED',   color: 'rgba(232,232,232,0.35)', dot: 'rgba(232,232,232,0.25)' },
};

// ── Typewriter text hook ──────────────────────────────────────────────────────
function useTypewriter(text, speed = 40) {
  const [displayed, setDisplayed] = useState('');
  useEffect(() => {
    setDisplayed('');
    if (!text) return;
    let i = 0;
    const timer = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) clearInterval(timer);
    }, speed);
    return () => clearInterval(timer);
  }, [text, speed]);
  return displayed;
}

// ── Blinking "Press Start" ─────────────────────────────────────────────────────
function PressStart() {
  const [vis, setVis] = useState(true);
  useEffect(() => {
    const t = setInterval(() => setVis(v => !v), 600);
    return () => clearInterval(t);
  }, []);
  return (
    <div
      className="font-silk text-center mt-1"
      style={{
        fontSize: '0.65rem',
        color: '#e8e8e8',
        opacity: vis ? 1 : 0,
        letterSpacing: '0.08em',
        textShadow: '2px 2px 0 #000',
        transition: 'none',
      }}
    >
      ▶ PRESS START ◀
    </div>
  );
}

export default function HomePage() {
  const [tab, setTab]             = useState('file');
  const [dragging, setDragging]   = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [pastedText, setPastedText] = useState('');
  const [textTitle, setTextTitle]  = useState('');
  const [loading, setLoading]      = useState(false);
  const [error, setError]          = useState('');
  const [sessions, setSessions]    = useState([]);
  const [started, setStarted]      = useState(false);
  const fileRef = useRef(null);
  const navigate = useNavigate();
  const subtitle = useTypewriter('Upload any document — battle 100 questions across 10 rounds!', 35);

  useEffect(() => {
    listSessions()
      .then(r => setSessions(r.data))
      .catch(() => {});
  }, []);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) { setSelectedFile(file); playSelect(); }
  };

  const handleSubmit = async () => {
    setError('');
    playPokeballThrow();
    setStarted(true);
    setLoading(true);
    try {
      let docRes;
      if (tab === 'file') {
        if (!selectedFile) { setError('Please choose a file first!'); setLoading(false); setStarted(false); playError(); return; }
        docRes = await uploadFile(selectedFile);
      } else {
        if (!pastedText.trim()) { setError('Please paste some text!'); setLoading(false); setStarted(false); playError(); return; }
        docRes = await uploadText(pastedText, textTitle || 'Pasted Text');
      }
      const genRes = await startGeneration(docRes.data.document_id);
      navigate(`/generating/${genRes.data.session_id}`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Backend not reachable. Is it running?');
      playError();
      setLoading(false);
      setStarted(false);
    }
  };

  const resumeSession = (s) => {
    playMenuClick();
    if (s.status === 'completed') navigate(`/results/${s.session_id}`);
    else                          navigate(`/quiz/${s.session_id}`);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background scene */}
      <PokemonBackground />
      <LeftCharacters />
      <RightCharacters />

      {/* Main content */}
      <div className="relative z-20 w-full max-w-lg">

        {/* ── TITLE SCREEN ─────────────────────────────────────────── */}
        <div className="text-center mb-6" style={{ animation: 'slideDown 0.4s ease-out' }}>
          {/* Pokeball icon */}
          <div className="flex justify-center mb-3">
            <InlinePokeball size={48} spinning={loading} />
          </div>
          {/* Main title */}
          <div
            className="font-pixel mb-1"
            style={{
              fontSize: 'clamp(1.1rem, 4vw, 1.5rem)',
              color: '#FFCB05',
              textShadow: '4px 4px 0 #000, 0 0 20px rgba(255,203,5,0.5)',
              letterSpacing: '0.05em',
              animation: 'titlePulse 3s ease-in-out infinite',
            }}
          >
            QUIZMASTER
          </div>
          <div
            className="font-pixel"
            style={{
              fontSize: 'clamp(1.8rem, 7vw, 2.6rem)',
              color: '#0075BE',
              textShadow: '5px 5px 0 #000, 2px 2px 0 #003A8C',
              letterSpacing: '0.08em',
            }}
          >
            9000
          </div>
          <PressStart />
          {/* Typewriter subtitle */}
          <p className="font-silk mt-4 text-center" style={{ fontSize: '0.52rem', color: 'rgba(232,232,232,0.55)', lineHeight: 1.8 }}>
            {subtitle}
            {subtitle.length < 63 && <span className="typewriter-cursor" />}
          </p>
        </div>

        {/* ── CONTINUE SESSIONS ─────────────────────────────────────── */}
        {sessions.length > 0 && (
          <div className="mb-4" style={{ animation: 'fadeIn 0.5s ease-out' }}>
            <div className="font-silk mb-2" style={{ fontSize: '0.55rem', color: 'rgba(232,232,232,0.4)', letterSpacing: '0.1em' }}>
              ── CONTINUE PLAYING ──
            </div>
            <div className="space-y-1.5">
              {sessions.map(s => {
                const st = STATUS_CONFIG[s.status] || STATUS_CONFIG.completed;
                return (
                  <button
                    key={s.session_id}
                    onClick={() => resumeSession(s)}
                    onMouseEnter={() => playHover()}
                    className="w-full text-left battle-panel px-3 py-2.5 flex items-center gap-3 hover:brightness-125 transition-none"
                    style={{ fontFamily: 'Silkscreen' }}
                  >
                    <div style={{ width: 8, height: 8, background: st.dot, flexShrink: 0, imageRendering: 'pixelated' }} />
                    <div className="flex-1 min-w-0">
                      <div style={{ fontSize: '0.62rem', color: '#e8e8e8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', textShadow: '1px 1px 0 #000' }}>
                        {s.document_name}
                      </div>
                      <div style={{ fontSize: '0.45rem', color: 'rgba(232,232,232,0.4)', marginTop: 2 }}>
                        ROUND {Math.min(s.current_round, s.total_rounds)}/{s.total_rounds} · {s.total_xp} XP
                      </div>
                    </div>
                    <div style={{ fontSize: '0.5rem', color: st.color, fontFamily: 'Silkscreen', flexShrink: 0 }}>{st.text}</div>
                    <div style={{ color: 'rgba(232,232,232,0.4)', fontSize: '0.7rem' }}>▶</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ── UPLOAD DIALOG BOX ─────────────────────────────────────── */}
        <div className="pokemon-dialog p-5" style={{ animation: 'slideUp 0.4s ease-out' }}>
          {sessions.length > 0 && (
            <div className="font-silk mb-3" style={{ fontSize: '0.5rem', color: 'rgba(232,232,232,0.35)', letterSpacing: '0.1em' }}>── NEW QUIZ ──</div>
          )}

          {/* Tabs — battle menu style */}
          <div className="flex gap-2 mb-4">
            {[
              { id: 'file', label: '📄 FILE' },
              { id: 'text', label: '✏️ TEXT' },
            ].map(t => (
              <button
                key={t.id}
                onClick={() => { setTab(t.id); playTab(); }}
                onMouseEnter={() => playHover()}
                className="flex-1 btn-pixel"
                style={{
                  background: tab === t.id ? '#0075BE' : '#1a1a2e',
                  color:      tab === t.id ? '#fff'   : 'rgba(232,232,232,0.45)',
                  borderColor:tab === t.id ? '#0075BE': 'rgba(255,255,255,0.2)',
                  fontSize: '0.6rem',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* File drop zone */}
          {tab === 'file' && (
            <div
              onDragOver={e => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => { fileRef.current?.click(); playMenuClick(); }}
              onMouseEnter={() => playHover()}
              style={{
                border: `3px dashed ${
                  dragging ? '#FFCB05' :
                  selectedFile ? '#3ddd6c' :
                  'rgba(232,232,232,0.2)'
                }`,
                background: dragging ? 'rgba(255,203,5,0.05)' :
                            selectedFile ? 'rgba(61,221,108,0.05)' :
                            'transparent',
                padding: '2rem 1rem',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'none',
              }}
            >
              <input
                ref={fileRef}
                type="file"
                accept={ACCEPTED}
                className="hidden"
                onChange={e => { setSelectedFile(e.target.files[0]); playSelect(); }}
              />
              {selectedFile ? (
                <>
                  <div style={{ fontSize: '2rem', marginBottom: 8 }}>✅</div>
                  <div className="font-silk" style={{ fontSize: '0.55rem', color: '#3ddd6c', textShadow: '1px 1px 0 #000' }}>{selectedFile.name}</div>
                  <div style={{ fontSize: '0.45rem', color: 'rgba(232,232,232,0.35)', marginTop: 6, fontFamily: 'Silkscreen' }}>
                    {(selectedFile.size / 1024).toFixed(1)} KB · Click to change
                  </div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: '2.5rem', marginBottom: 10 }}>📂</div>
                  <div className="font-silk" style={{ fontSize: '0.6rem', color: 'rgba(232,232,232,0.7)', lineHeight: 2 }}>
                    DROP FILE HERE<br />
                    <span style={{ fontSize: '0.5rem', color: 'rgba(232,232,232,0.35)' }}>or click to browse</span>
                  </div>
                  <div style={{ fontSize: '0.45rem', color: 'rgba(232,232,232,0.25)', marginTop: 8, fontFamily: 'Silkscreen' }}>
                    PDF · DOCX · TXT · max 10MB
                  </div>
                </>
              )}
            </div>
          )}

          {/* Text input */}
          {tab === 'text' && (
            <div className="space-y-3">
              <input
                type="text"
                placeholder="TITLE (optional)"
                value={textTitle}
                onChange={e => setTextTitle(e.target.value)}
                className="w-full px-3 py-2"
                style={{
                  background: '#0f0f1a',
                  border: '3px solid rgba(232,232,232,0.2)',
                  color: '#e8e8e8',
                  fontFamily: 'Silkscreen',
                  fontSize: '0.6rem',
                  outline: 'none',
                  letterSpacing: '0.05em',
                }}
                onFocus={e => { playHover(); e.target.style.borderColor = '#0075BE'; }}
                onBlur={e  => { e.target.style.borderColor = 'rgba(232,232,232,0.2)'; }}
              />
              <textarea
                placeholder="Paste your notes, chapters, or content here..."
                value={pastedText}
                onChange={e => setPastedText(e.target.value)}
                rows={8}
                style={{
                  width: '100%',
                  background: '#0f0f1a',
                  border: '3px solid rgba(232,232,232,0.2)',
                  color: '#e8e8e8',
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '0.8rem',
                  outline: 'none',
                  resize: 'none',
                  padding: '0.6rem',
                  lineHeight: 1.6,
                }}
                onFocus={e => { playHover(); e.target.style.borderColor = '#0075BE'; }}
                onBlur={e  => { e.target.style.borderColor = 'rgba(232,232,232,0.2)'; }}
              />
              <div className="text-right font-silk" style={{ fontSize: '0.45rem', color: 'rgba(232,232,232,0.3)' }}>
                {pastedText.length} chars
                {pastedText.length > 0 && pastedText.length < 200 && (
                  <span style={{ color: '#E3350D', marginLeft: 8 }}>need {200 - pastedText.length} more</span>
                )}
              </div>
            </div>
          )}

          {/* Error message — dialog style */}
          {error && (
            <div
              className="mt-3 px-3 py-2 font-silk"
              style={{
                background: 'rgba(227,53,13,0.12)',
                border: '3px solid #E3350D',
                color: '#ff7070',
                fontSize: '0.55rem',
                lineHeight: 1.8,
                boxShadow: '3px 3px 0 #000',
                animation: 'shake 0.4s steps(4)',
              }}
            >
              ⚠ {error}
            </div>
          )}

          {/* Start button — big red battle button */}
          <button
            id="start-quiz-btn"
            onClick={handleSubmit}
            disabled={loading}
            onMouseEnter={() => playHover()}
            className="btn-pixel w-full mt-4 text-white"
            style={{
              background:  loading ? '#1a1a2e' : '#E3350D',
              borderColor: loading ? 'rgba(232,232,232,0.2)' : '#E3350D',
              color: loading ? 'rgba(232,232,232,0.4)' : '#fff',
              fontSize: '0.75rem',
              padding: '0.9rem',
              letterSpacing: '0.1em',
              boxShadow: loading ? '2px 2px 0 #000' : '5px 5px 0 #000, 0 0 15px rgba(227,53,13,0.4)',
            }}
          >
            {loading ? (
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <InlinePokeball size={16} spinning />
                UPLOADING...
              </span>
            ) : '⚡ START QUIZ BATTLE'}
          </button>
        </div>

        {/* Footer */}
        <div className="text-center mt-4 font-silk" style={{ fontSize: '0.45rem', color: 'rgba(232,232,232,0.2)', letterSpacing: '0.08em', lineHeight: 2 }}>
          100 QUESTIONS · 10 ROUNDS · 22 QUESTION TYPES<br/>
          <span style={{ color: 'rgba(232,232,232,0.12)' }}>GEN 1-2 GAMEBOY EDITION</span>
        </div>
      </div>
    </div>
  );
}
