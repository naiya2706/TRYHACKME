import { StrictMode, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { AnswerPage } from './components/AnswerPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import './index.css';
import { markLandingSeen, shouldShowLanding } from './lib/onboarding';
import { readRawStorage } from './hooks/useLocalStorage';

const savedTheme = readRawStorage('briefready:theme', 'light');
if (savedTheme === 'light' || savedTheme === 'dark') {
  document.documentElement.dataset.theme = savedTheme;
}

function Root() {
  const [hash, setHash] = useState(window.location.hash);
  const [showLanding, setShowLanding] = useState(
    () => !window.location.hash.startsWith('#/answer') && shouldShowLanding()
  );

  useEffect(() => {
    const updateHash = () => setHash(window.location.hash);
    window.addEventListener('hashchange', updateHash);
    return () => window.removeEventListener('hashchange', updateHash);
  }, []);

  const completeLanding = useCallback(() => {
    markLandingSeen();
    setShowLanding(false);
  }, []);

  if (hash.startsWith('#/answer')) return <AnswerPage key={hash} />;
  if (showLanding) return <LandingPage onComplete={completeLanding} />;
  return <App />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <Root />
    </ErrorBoundary>
  </StrictMode>
);
