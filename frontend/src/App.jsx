import { useState, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './pages/HomePage';
import GeneratingPage from './pages/GeneratingPage';
import QuizPage from './pages/QuizPage';
import ResultsPage from './pages/ResultsPage';
import { MuteButton } from './components/PixelCharacters';
import { setMuted, isMuted } from './utils/soundEngine';

export default function App() {
  const [muted, setMutedState] = useState(false);

  const toggleMute = useCallback(() => {
    const next = !muted;
    setMutedState(next);
    setMuted(next);
  }, [muted]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"                       element={<HomePage />} />
        <Route path="/generating/:sessionId"  element={<GeneratingPage />} />
        <Route path="/quiz/:sessionId"        element={<QuizPage />} />
        <Route path="/results/:sessionId"     element={<ResultsPage />} />
        <Route path="*"                       element={<Navigate to="/" replace />} />
      </Routes>
      {/* Global mute button — always on top */}
      <MuteButton muted={muted} onToggle={toggleMute} />
    </BrowserRouter>
  );
}
