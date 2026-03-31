import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  getSessionInfo, getRoundQuestions, submitRound, getRoundResults,
} from '../api/client';
import { PokemonBackground, InlinePokeball } from '../components/PixelCharacters';
import {
  playMenuClick, playSelect, playCorrect, playWrong,
  playRoundStart, playHover, playError, playTextBlip,
} from '../utils/soundEngine';

// ── Constants ─────────────────────────────────────────────────────────────────
const DIFF = {
  easy:   { label: 'EASY',   color: '#3ddd6c', bg: 'rgba(61,221,108,0.08)',   border: 'rgba(61,221,108,0.5)'  },
  medium: { label: 'MEDIUM', color: '#FFCB05', bg: 'rgba(255,203,5,0.08)',    border: 'rgba(255,203,5,0.5)'   },
  hard:   { label: 'HARD',   color: '#FF6B35', bg: 'rgba(255,107,53,0.08)',   border: 'rgba(255,107,53,0.5)'  },
  expert: { label: 'EXPERT', color: '#E3350D', bg: 'rgba(227,53,13,0.08)',    border: 'rgba(227,53,13,0.5)'   },
};

// ── Typewriter hook ───────────────────────────────────────────────────────────
function useTypewriter(text, speed = 22, active = true) {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!active || !text) { setDisplayed(text || ''); setDone(true); return; }
    setDisplayed('');
    setDone(false);
    let i = 0;
    timerRef.current = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i % 4 === 0) playTextBlip();
      if (i >= text.length) {
        clearInterval(timerRef.current);
        setDone(true);
      }
    }, speed);
    return () => clearInterval(timerRef.current);
  }, [text, active]);

  // Click to skip
  const skip = () => {
    clearInterval(timerRef.current);
    setDisplayed(text);
    setDone(true);
  };

  return { displayed, done, skip };
}

// ── HP Bar ────────────────────────────────────────────────────────────────────
function HpBar({ percent, label = 'HP', showLabel = true }) {
  const cls = percent > 50 ? 'hp-high' : percent > 20 ? 'hp-medium' : 'hp-low';
  return (
    <div style={{ minWidth: 80 }}>
      {showLabel && (
        <div className="font-pixel" style={{ fontSize: '0.4rem', color: '#e8e8e8', marginBottom: 3, textShadow: '1px 1px 0 #000' }}>
          {label}
        </div>
      )}
      <div className="hp-bar-wrap">
        <div className={`hp-bar-fill ${cls}`} style={{ width: `${Math.max(0, percent)}%`, transition: 'width 0.6s steps(10)' }} />
      </div>
    </div>
  );
}

// ── Round Nav ─────────────────────────────────────────────────────────────────
function RoundNav({ totalRounds, currentRound, completedUpTo, onSelectRound }) {
  return (
    <div className="flex gap-1 flex-wrap justify-center">
      {Array.from({ length: totalRounds }, (_, i) => {
        const r = i + 1;
        const isDone    = r < completedUpTo;
        const isCurrent = r === currentRound;
        const isLocked  = r > completedUpTo;
        return (
          <button
            key={r}
            disabled={isLocked}
            onClick={() => { if (!isLocked) { onSelectRound(r); playMenuClick(); } }}
            onMouseEnter={() => !isLocked && playHover()}
            className={`round-pill ${isCurrent ? 'current' : isDone ? 'done' : 'locked'}`}
          >
            {r}
          </button>
        );
      })}
    </div>
  );
}

// ── Round Start Screen (Wild Pokémon encounter style) ─────────────────────────
function RoundStartScreen({ roundNumber, totalRounds, onBegin, completedUpTo, onSelectRound }) {
  const [phase, setPhase] = useState('flash'); // flash | slide | ready

  useEffect(() => {
    playRoundStart();
    const t1 = setTimeout(() => setPhase('slide'), 400);
    const t2 = setTimeout(() => setPhase('ready'), 900);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [roundNumber]);

  if (phase === 'flash') {
    return (
      <div style={{
        position: 'fixed', inset: 0, background: '#fff',
        animation: 'gbFlash 0.12s steps(2) 2', zIndex: 100,
      }} />
    );
  }

  return (
    <div
      className="flex flex-col items-center justify-center flex-1 px-4 py-8"
      style={{ animation: 'fadeIn 0.3s ease-out' }}
    >
      {/* "Wild encounter" banner */}
      <div
        className="w-full max-w-md mb-6 pokemon-dialog p-4 text-center"
        style={{ animation: phase === 'slide' ? 'slideDown 0.3s ease-out' : 'none' }}
      >
        <div className="font-silk mb-1" style={{ fontSize: '0.55rem', color: 'rgba(232,232,232,0.45)', letterSpacing: '0.1em' }}>
          A WILD ROUND APPEARED!
        </div>
        <div
          className="font-pixel"
          style={{
            fontSize: 'clamp(2rem, 8vw, 3.5rem)',
            color: '#FFCB05',
            textShadow: '5px 5px 0 #000, 0 0 20px rgba(255,203,5,0.5)',
          }}
        >
          ROUND {roundNumber}
        </div>
        <div className="font-silk mt-2" style={{ fontSize: '0.5rem', color: 'rgba(232,232,232,0.4)', lineHeight: 2 }}>
          10 QUESTIONS · MIXED DIFFICULTY<br />
          <span style={{ color: 'rgba(232,232,232,0.25)' }}>ANSWERS SHOWN AFTER ROUND</span>
        </div>
      </div>

      {/* Round pills */}
      <div className="mb-8">
        <RoundNav
          totalRounds={totalRounds}
          currentRound={roundNumber}
          completedUpTo={completedUpTo}
          onSelectRound={onSelectRound}
        />
      </div>

      {/* Begin button */}
      <button
        onClick={onBegin}
        onMouseEnter={() => playHover()}
        className="btn-pixel text-white"
        style={{
          background: '#E3350D',
          borderColor: '#E3350D',
          fontSize: '0.75rem',
          padding: '0.9rem 3rem',
          boxShadow: '5px 5px 0 #000, 0 0 15px rgba(227,53,13,0.4)',
          letterSpacing: '0.1em',
        }}
      >
        ▶ BEGIN ROUND {roundNumber}
      </button>
      <div className="font-silk mt-4" style={{ fontSize: '0.45rem', color: 'rgba(232,232,232,0.2)' }}>
        {totalRounds - roundNumber} ROUNDS REMAINING
      </div>
    </div>
  );
}

// ── Question View (Battle screen layout) ─────────────────────────────────────
function QuestionView({ question, questionNumber, total, selectedAnswer, onSelect, answered }) {
  const diff = DIFF[question.difficulty] || DIFF.medium;
  const optionKeys = Object.keys(question.options);
  const { displayed, done, skip } = useTypewriter(question.question_text, 18, true);

  return (
    <div className="flex flex-col h-full" style={{ animation: 'slideUp 0.2s ease-out' }}>
      {/* Type + difficulty badge */}
      <div className="flex items-center justify-between mb-2 px-1">
        <div className="font-silk" style={{ fontSize: '0.45rem', color: 'rgba(232,232,232,0.35)', letterSpacing: '0.08em' }}>
          {question.question_type.replace(/_/g, ' ').toUpperCase()}
        </div>
        <div
          className="font-silk px-2 py-1"
          style={{
            fontSize: '0.45rem',
            color: diff.color,
            background: diff.bg,
            border: `2px solid ${diff.border}`,
            letterSpacing: '0.08em',
            boxShadow: '2px 2px 0 #000',
          }}
        >
          {diff.label}
        </div>
      </div>

      {/* Question dialog box — main text area */}
      <div
        className="pokemon-dialog p-4 mb-3 cursor-pointer flex-shrink-0"
        onClick={skip}
        title="Click to skip typewriter"
      >
        <div className="font-silk mb-2" style={{ fontSize: '0.4rem', color: 'rgba(232,232,232,0.35)', letterSpacing: '0.08em' }}>
          Q{questionNumber} / {total}
        </div>
        {/* Scanline over text */}
        <div style={{ position: 'relative', minHeight: 60 }}>
          <div style={{
            position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none',
            background: 'repeating-linear-gradient(180deg, transparent 0px, transparent 3px, rgba(0,0,0,0.04) 3px, rgba(0,0,0,0.04) 4px)',
          }} />
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: '0.9rem', color: '#e8e8e8', lineHeight: 1.65, margin: 0 }}>
            {displayed}
            {!done && <span className="typewriter-cursor" />}
          </p>
        </div>
        {done && (
          <div className="font-silk mt-2" style={{ fontSize: '0.38rem', color: 'rgba(232,232,232,0.2)', textAlign: 'right' }}>
            ▼ select answer
          </div>
        )}
      </div>

      {/* Options — battle menu style */}
      <div className="grid grid-cols-1 gap-1.5 flex-shrink-0">
        {optionKeys.map(key => (
          <button
            key={key}
            onClick={() => { if (!answered) { onSelect(key); } }}
            onMouseEnter={() => playHover()}
            disabled={answered}
            className={`battle-option ${
              answered && selectedAnswer === key ? 'selected-opt' : ''
            }`}
            style={{ width: '100%' }}
          >
            <span
              className="font-pixel flex-shrink-0"
              style={{ fontSize: '0.45rem', opacity: 0.5, minWidth: 18 }}
            >
              {key}.
            </span>
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: '0.82rem', lineHeight: 1.4 }}>
              {question.options[key]}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Round Review ──────────────────────────────────────────────────────────────
function RoundReview({ results, sessionXpTotal, onNext, isLastRound, roundNumber, totalRounds }) {
  const [expanded, setExpanded] = useState(null);
  const accuracy = results.accuracy_percent;
  const scoreColor = accuracy >= 60 ? '#3ddd6c' : accuracy >= 40 ? '#FFCB05' : '#E3350D';
  const verdict = accuracy >= 70 ? 'SUPER EFFECTIVE!' : accuracy >= 40 ? 'EFFECTIVE' : 'NOT VERY EFFECTIVE...';

  return (
    <div className="w-full max-w-2xl mx-auto" style={{ animation: 'fadeIn 0.3s ease-out' }}>

      {/* Score dialog */}
      <div className="pokemon-dialog p-5 mb-4 text-center">
        <div className="font-silk mb-2" style={{ fontSize: '0.5rem', color: '#FFCB05', letterSpacing: '0.1em', textShadow: '2px 2px 0 #000' }}>
          ROUND {roundNumber} COMPLETE!
        </div>
        <div
          className="font-pixel"
          style={{
            fontSize: 'clamp(2rem, 8vw, 3rem)',
            color: scoreColor,
            textShadow: `4px 4px 0 #000, 0 0 15px ${scoreColor}80`,
            animation: 'pop 0.4s steps(6)',
          }}
        >
          {results.correct_count}/{results.total_questions}
        </div>
        <div className="font-silk mt-1" style={{ fontSize: '0.55rem', color: scoreColor, textShadow: '1px 1px 0 #000' }}>
          {verdict}
        </div>
        <div style={{ fontSize: '0.75rem', color: 'rgba(232,232,232,0.5)', marginTop: 4, fontFamily: 'Silkscreen' }}>
          {results.accuracy_percent}% accuracy
        </div>
        <div className="flex items-center justify-center gap-4 mt-3">
          <span className="font-pixel" style={{ fontSize: '0.55rem', color: '#FFCB05', textShadow: '2px 2px 0 #000' }}>+{results.round_xp} XP</span>
          <span style={{ color: 'rgba(232,232,232,0.25)', fontSize: '0.6rem' }}>·</span>
          <span className="font-silk" style={{ fontSize: '0.45rem', color: 'rgba(232,232,232,0.4)' }}>TOTAL: {sessionXpTotal} XP</span>
        </div>
      </div>

      {/* Questions review */}
      <div className="space-y-2 mb-5">
        {results.questions.map((q, i) => (
          <div
            key={q.question_id}
            style={{
              border: `3px solid ${q.is_correct ? 'rgba(61,221,108,0.5)' : 'rgba(224,48,48,0.5)'}`,
              background: q.is_correct ? 'rgba(61,221,108,0.06)' : 'rgba(224,48,48,0.06)',
              animation: `slideUp ${0.1 + i * 0.04}s ease-out`,
              boxShadow: '3px 3px 0 #000',
            }}
          >
            <button
              className="w-full text-left px-3 py-2.5 flex items-start gap-2.5"
              onClick={() => { setExpanded(expanded === i ? null : i); playMenuClick(); }}
              style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}
            >
              <span style={{ fontSize: '1rem', flexShrink: 0, marginTop: 2 }}>
                {q.is_correct ? '✅' : '❌'}
              </span>
              <div className="flex-1 min-w-0">
                <p style={{ fontFamily: 'Inter', fontSize: '0.82rem', color: '#e8e8e8', lineHeight: 1.5, margin: 0 }}>{q.question_text}</p>
                <div className="flex gap-3 mt-1.5 flex-wrap">
                  <span className="font-silk" style={{ fontSize: '0.42rem', color: q.is_correct ? '#3ddd6c' : '#ff6060' }}>
                    YOUR ANSWER: {q.selected_answer || '—'}
                  </span>
                  {!q.is_correct && (
                    <span className="font-silk" style={{ fontSize: '0.42rem', color: '#3ddd6c' }}>
                      CORRECT: {q.correct_answer}
                    </span>
                  )}
                  {q.xp_earned > 0 && (
                    <span className="font-pixel" style={{ fontSize: '0.37rem', color: '#FFCB05' }}>+{q.xp_earned} XP</span>
                  )}
                </div>
              </div>
              <span style={{ color: 'rgba(232,232,232,0.3)', fontSize: '0.6rem', flexShrink: 0, marginTop: 4 }}>
                {expanded === i ? '▲' : '▼'}
              </span>
            </button>

            {expanded === i && (
              <div
                className="px-3 pb-3 pt-2 space-y-1.5"
                style={{
                  borderTop: '2px solid rgba(232,232,232,0.08)',
                  animation: 'slideDown 0.15s ease-out',
                }}
              >
                {Object.entries(q.options).map(([key, value]) => {
                  let cls = 'neutral-opt';
                  if (key === q.correct_answer) cls = 'correct-opt';
                  else if (key === q.selected_answer && !q.is_correct) cls = 'wrong-opt';
                  return (
                    <div key={key} className={`battle-option ${cls}`} style={{ cursor: 'default' }}>
                      <span className="font-pixel" style={{ fontSize: '0.42rem', opacity: 0.5, minWidth: 18 }}>{key}.</span>
                      <span style={{ fontFamily: 'Inter', fontSize: '0.8rem' }}>{value}</span>
                      {key === q.correct_answer && <span className="font-silk ml-auto" style={{ fontSize: '0.4rem', color: '#3ddd6c', flexShrink: 0 }}>✓ CORRECT</span>}
                      {key === q.selected_answer && !q.is_correct && <span className="font-silk ml-auto" style={{ fontSize: '0.4rem', color: '#ff6060', flexShrink: 0 }}>✗ YOUR PICK</span>}
                    </div>
                  );
                })}

                {/* Explanation */}
                <div className="mt-2 p-3" style={{ background: 'rgba(0,0,0,0.4)', border: '2px solid rgba(232,232,232,0.08)' }}>
                  <div className="font-silk mb-1" style={{ fontSize: '0.4rem', color: 'rgba(232,232,232,0.3)', letterSpacing: '0.08em' }}>EXPLANATION</div>
                  <p style={{ fontFamily: 'Inter', fontSize: '0.8rem', color: 'rgba(232,232,232,0.75)', lineHeight: 1.55, margin: 0 }}>{q.explanation}</p>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <button
        onClick={onNext}
        onMouseEnter={() => playHover()}
        className="btn-pixel w-full"
        style={{
          background: isLastRound ? '#FFCB05' : '#0075BE',
          borderColor: isLastRound ? '#FFCB05' : '#0075BE',
          color: isLastRound ? '#0f0f1a' : '#fff',
          fontSize: '0.7rem',
          padding: '0.9rem',
          boxShadow: '5px 5px 0 #000',
        }}
      >
        {isLastRound ? '🏆 FINAL RESULTS' : `▶ ROUND ${roundNumber + 1}`}
      </button>
    </div>
  );
}

// ── Main Quiz Page ────────────────────────────────────────────────────────────
export default function QuizPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const [phase, setPhase] = useState('loading');
  const [sessionInfo, setSessionInfo] = useState(null);
  const [viewingRound, setViewingRound] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [roundResults, setRoundResults] = useState(null);
  const [sessionXpTotal, setSessionXpTotal] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showBackConfirm, setShowBackConfirm] = useState(false);
  const [effectMsg, setEffectMsg] = useState(''); // "SUPER EFFECTIVE!" etc.

  const loadSession = useCallback(async () => {
    try {
      const res = await getSessionInfo(sessionId);
      setSessionInfo(res.data);
      setViewingRound(res.data.current_round);
      setSessionXpTotal(res.data.total_xp);
      setPhase('round_start');
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load session.');
      setPhase('error');
    }
  }, [sessionId]);

  useEffect(() => { loadSession(); }, [loadSession]);

  const loadRound = async (roundNum) => {
    setError('');
    try {
      const res = await getRoundQuestions(sessionId, roundNum);
      setQuestions(res.data.questions);
      setQuestionIdx(0);
      setAnswers({});
      setViewingRound(roundNum);
      setPhase('answering');
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load round.');
    }
  };

  const reviewCompletedRound = async (roundNum) => {
    setError('');
    try {
      const res = await getRoundResults(sessionId, roundNum);
      setRoundResults({ ...res.data, is_last_round: false });
      setViewingRound(roundNum);
      setPhase('results');
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not load round review.');
    }
  };

  const handleRoundNavClick = (roundNum) => {
    const completedUpTo = sessionInfo?.current_round || 1;
    if (roundNum < completedUpTo)       reviewCompletedRound(roundNum);
    else if (roundNum === completedUpTo){ setViewingRound(roundNum); setPhase('round_start'); }
  };

  const handleSelect = (key) => {
    const q = questions[questionIdx];
    const alreadyAnswered = answers[q.question_id];
    if (alreadyAnswered) return;
    playSelect();
    setAnswers(prev => ({ ...prev, [q.question_id]: key }));
    // Auto-advance after short delay
    setTimeout(() => {
      if (questionIdx < questions.length - 1) {
        setQuestionIdx(i => i + 1);
        playMenuClick();
      }
    }, 350);
  };

  const handleSubmitRound = async () => {
    const unanswered = questions.filter(q => !answers[q.question_id]);
    if (unanswered.length > 0) {
      setError(`${unanswered.length} question${unanswered.length > 1 ? 's' : ''} still unanswered!`);
      playError();
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const payload = questions.map(q => ({
        question_id: q.question_id,
        selected_answer: answers[q.question_id],
      }));
      const res = await submitRound(sessionId, viewingRound, payload);
      setRoundResults(res.data);
      setSessionXpTotal(res.data.session_xp_total);
      const si = await getSessionInfo(sessionId);
      setSessionInfo(si.data);
      // Play sound based on accuracy
      if (res.data.accuracy_percent >= 60) playCorrect(); else playWrong();
      setPhase('results');
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to submit.');
      playError();
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextRound = () => {
    if (roundResults?.is_last_round) {
      navigate(`/results/${sessionId}`);
    } else {
      const next = sessionInfo?.current_round || viewingRound + 1;
      setViewingRound(next);
      setRoundResults(null);
      setPhase('round_start');
    }
  };

  const answeredCount   = Object.keys(answers).length;
  const currentQ        = questions[questionIdx];
  const totalRounds     = sessionInfo?.total_rounds || 10;
  const completedUpTo   = sessionInfo?.current_round || 1;
  const progressPercent = questions.length > 0 ? (answeredCount / questions.length) * 100 : 0;

  // ── Loading & error states ─────────────────────────────────────────────────
  if (phase === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center relative">
        <PokemonBackground />
        <div className="relative z-20 flex flex-col items-center gap-4">
          <div style={{ animation: 'pokeballSpin 1.2s steps(8) infinite' }}>
            <InlinePokeball size={56} />
          </div>
          <div className="font-pixel" style={{ fontSize: '0.6rem', color: '#FFCB05', textShadow: '2px 2px 0 #000', animation: 'blink 1s steps(1) infinite' }}>
            LOADING...
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'error') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-5 p-6 relative">
        <PokemonBackground />
        <div className="relative z-20 text-center">
          <div style={{ fontSize: '3rem' }}>💥</div>
          <div className="font-pixel mt-3" style={{ fontSize: '0.6rem', color: '#E3350D' }}>{error}</div>
          <button onClick={() => { navigate('/'); playMenuClick(); }} className="btn-pixel mt-6 text-white" style={{ background: '#0075BE', borderColor: '#0075BE', fontSize: '0.6rem' }}>← HOME</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col relative">
      <PokemonBackground />

      {/* ── Back confirm overlay ───────────────────────────────────── */}
      {showBackConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-5"
          style={{ background: 'rgba(0,0,0,0.85)', animation: 'fadeIn 0.15s ease-out' }}
        >
          <div className="pokemon-dialog p-6 max-w-xs w-full text-center">
            <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>🚪</div>
            <div className="font-pixel mb-2" style={{ fontSize: '0.6rem', color: '#FFCB05', textShadow: '2px 2px 0 #000' }}>LEAVE BATTLE?</div>
            <p className="font-silk mb-5" style={{ fontSize: '0.5rem', color: 'rgba(232,232,232,0.6)', lineHeight: 2 }}>
              Progress is saved.<br />Resume from home screen.
            </p>
            <div className="flex gap-2">
              <button onClick={() => { setShowBackConfirm(false); playMenuClick(); }} className="btn-pixel flex-1" style={{ background: '#1a1a2e', borderColor: 'rgba(232,232,232,0.3)', color: '#e8e8e8', fontSize: '0.55rem' }}>STAY</button>
              <button onClick={() => { navigate('/'); }} className="btn-pixel flex-1 text-white" style={{ background: '#E3350D', borderColor: '#E3350D', fontSize: '0.55rem' }}>LEAVE</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Top Bar ───────────────────────────────────────────────── */}
      <div
        className="relative z-30 flex items-center justify-between px-3 py-2 flex-shrink-0"
        style={{
          background: '#0f0f1a',
          borderBottom: '3px solid #e8e8e8',
          boxShadow: '0 3px 0 #000',
        }}
      >
        <button
          onClick={() => { setShowBackConfirm(true); playMenuClick(); }}
          onMouseEnter={() => playHover()}
          className="btn-pixel"
          style={{ background: '#1e1e30', borderColor: 'rgba(232,232,232,0.3)', color: 'rgba(232,232,232,0.6)', fontSize: '0.45rem', padding: '0.4rem 0.8rem' }}
        >
          ← HOME
        </button>

        {/* Round nav */}
        <div className="flex-1 mx-2">
          <RoundNav
            totalRounds={totalRounds}
            currentRound={viewingRound}
            completedUpTo={completedUpTo}
            onSelectRound={handleRoundNavClick}
          />
        </div>

        {/* XP counter */}
        <div className="font-pixel flex-shrink-0" style={{ fontSize: '0.5rem', color: '#FFCB05', textShadow: '2px 2px 0 #000' }}>
          ⚡{sessionXpTotal}
        </div>
      </div>

      {/* ── Main content ──────────────────────────────────────────── */}
      <div className="relative z-20 flex-1 flex flex-col overflow-y-auto">

        {/* ROUND START */}
        {phase === 'round_start' && (
          <RoundStartScreen
            roundNumber={viewingRound}
            totalRounds={totalRounds}
            onBegin={() => loadRound(viewingRound)}
            completedUpTo={completedUpTo}
            onSelectRound={handleRoundNavClick}
          />
        )}

        {/* ANSWERING */}
        {phase === 'answering' && currentQ && (
          <div className="flex flex-col p-3 md:p-4 flex-1">
            {/* Progress — HP bar style */}
            <div className="max-w-2xl mx-auto w-full mb-3">
              <div className="flex justify-between font-silk mb-1" style={{ fontSize: '0.42rem', color: 'rgba(232,232,232,0.35)' }}>
                <span>{answeredCount}/{questions.length} answered</span>
                <span>Q{questionIdx + 1} of {questions.length}</span>
              </div>
              <HpBar percent={100 - progressPercent} label="ROUND PROGRESS" showLabel={false} />
              <div style={{ width: `${progressPercent}%`, height: 6, background: '#FFCB05', transition: 'width 0.4s steps(8)', boxShadow: '0 0 6px rgba(255,203,5,0.5)', marginTop: 2 }} />
            </div>

            <div className="max-w-2xl mx-auto w-full flex-1">
              <QuestionView
                question={currentQ}
                questionNumber={questionIdx + 1}
                total={questions.length}
                selectedAnswer={answers[currentQ.question_id]}
                onSelect={handleSelect}
                answered={!!answers[currentQ.question_id]}
              />
            </div>

            {/* Nav buttons */}
            <div className="max-w-2xl mx-auto w-full mt-3 flex gap-2">
              <button
                onClick={() => { setQuestionIdx(i => i - 1); playMenuClick(); }}
                disabled={questionIdx === 0}
                onMouseEnter={() => playHover()}
                className="btn-pixel flex-1"
                style={{
                  background: '#1e1e30',
                  borderColor: 'rgba(232,232,232,0.25)',
                  color: 'rgba(232,232,232,0.5)',
                  fontSize: '0.55rem',
                  padding: '0.6rem',
                }}
              >
                ← PREV
              </button>

              {questionIdx < questions.length - 1 ? (
                <button
                  onClick={() => { setQuestionIdx(i => i + 1); playMenuClick(); }}
                  onMouseEnter={() => playHover()}
                  className="btn-pixel flex-1 text-white"
                  style={{ background: '#0075BE', borderColor: '#0075BE', fontSize: '0.55rem', padding: '0.6rem' }}
                >
                  NEXT →
                </button>
              ) : (
                <button
                  onClick={handleSubmitRound}
                  disabled={submitting || answeredCount < questions.length}
                  onMouseEnter={() => playHover()}
                  className="btn-pixel flex-1 text-white"
                  style={{
                    background: answeredCount === questions.length && !submitting ? '#3ddd6c' : '#1e1e30',
                    borderColor: answeredCount === questions.length && !submitting ? '#3ddd6c' : 'rgba(232,232,232,0.2)',
                    color: answeredCount === questions.length && !submitting ? '#0f1a0f' : 'rgba(232,232,232,0.3)',
                    fontSize: '0.55rem',
                    padding: '0.6rem',
                    boxShadow: answeredCount === questions.length ? '4px 4px 0 #000, 0 0 12px rgba(61,221,108,0.4)' : '2px 2px 0 #000',
                  }}
                >
                  {submitting ? (
                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                      <InlinePokeball size={14} spinning />⏳
                    </span>
                  ) : '✅ SUBMIT ROUND'}
                </button>
              )}
            </div>

            {error && (
              <div
                className="max-w-2xl mx-auto w-full mt-2 px-3 py-2 font-silk"
                style={{
                  background: 'rgba(227,53,13,0.1)', border: '2px solid #E3350D',
                  color: '#ff7070', fontSize: '0.5rem', boxShadow: '2px 2px 0 #000',
                  animation: 'shake 0.4s steps(4)',
                }}
              >
                ⚠ {error}
              </div>
            )}
          </div>
        )}

        {/* RESULTS */}
        {phase === 'results' && roundResults && (
          <div className="p-3 md:p-4">
            <RoundReview
              results={roundResults}
              sessionXpTotal={sessionXpTotal}
              onNext={handleNextRound}
              isLastRound={roundResults.is_last_round}
              roundNumber={viewingRound}
              totalRounds={totalRounds}
            />
          </div>
        )}
      </div>
    </div>
  );
}
