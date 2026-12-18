import { useEffect, useRef, useState } from 'react';
import { ParticleAgent, type ParticleAgentState } from './ui/particle-agent';

type LandingPageProps = {
  onComplete: () => void;
};

const LOAD_DURATION = 5000;
const FADE_DURATION = 360;

function canUseParticleHero(): boolean {
  if (
    typeof window === 'undefined' ||
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    return false;
  }

  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export function LandingPage({ onComplete }: LandingPageProps) {
  const [progress, setProgress] = useState(0);
  const [isLeaving, setIsLeaving] = useState(false);
  const [useParticleHero] = useState(canUseParticleHero);
  const startedAt = useRef<number | null>(null);
  const completed = useRef(false);

  useEffect(() => {
    const finish = () => {
      if (completed.current) return;
      completed.current = true;
      setProgress(100);
      setIsLeaving(true);
      if (reducedMotion) {
        onComplete();
      } else {
        window.setTimeout(onComplete, FADE_DURATION);
      }
    };

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setProgress(100);
      const timer = window.setTimeout(finish, 180);
      window.addEventListener('keydown', finish);
      return () => {
        window.clearTimeout(timer);
        window.removeEventListener('keydown', finish);
      };
    }

    let animationFrame = 0;
    const updateProgress = (time: number) => {
      if (startedAt.current === null) startedAt.current = time;
      const elapsed = time - startedAt.current;
      const next = Math.min(100, Math.round((elapsed / LOAD_DURATION) * 100));
      setProgress(next);
      if (next >= 100) {
        finish();
      } else {
        animationFrame = window.requestAnimationFrame(updateProgress);
      }
    };
    const keyListener = () => finish();
    animationFrame = window.requestAnimationFrame(updateProgress);
    window.addEventListener('keydown', keyListener);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener('keydown', keyListener);
    };
  }, [onComplete]);

  const particleState: ParticleAgentState =
    progress > 0 && progress < 100 && !isLeaving ? 'thinking' : 'idle';

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className={`landing-screen ${useParticleHero ? 'landing-screen--particle' : 'landing-screen--static'}${isLeaving ? ' landing-screen--leaving' : ''}`}
    >
      <a className="skip-link" href="#main-content">Skip to main content</a>
      {useParticleHero && (
        <div className="landing-particle-layer" aria-hidden="true">
          <ParticleAgent state={particleState} followCursor={true} className="absolute inset-0 h-full w-full" />
        </div>
      )}
      <div className="landing-content">
        <div className="landing-brand" aria-label="BriefReady">
          <svg
            aria-hidden="true"
            className="landing-logo"
            viewBox="0 0 48 48"
            fill="none"
          >
            <rect x="7" y="6" width="34" height="36" rx="11" fill="url(#briefready-logo-gradient)" />
            <path d="M17 17h14M17 23h10M17 29l4 4 10-11" stroke="white" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" />
            <defs>
              <linearGradient id="briefready-logo-gradient" x1="7" y1="6" x2="41" y2="42" gradientUnits="userSpaceOnUse">
                <stop stopColor="#52A9D0" />
                <stop offset="1" stopColor="#326FBD" />
              </linearGradient>
            </defs>
          </svg>
          <span>BriefReady</span>
        </div>

        <p className="landing-eyebrow">REQUEST CLARIFICATION TOOL</p>
        <h1>Clarify before you build.</h1>

        <section className="landing-progress" aria-label="Preparing your workspace">
          <div className="landing-progress-heading">
            <span>Preparing your workspace</span>
            <span aria-live="polite">{progress}%</span>
          </div>
          <div
            className="landing-progress-track"
            role="progressbar"
            aria-label="Workspace loading progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <div className="landing-progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <p>Loading your brief workspace</p>
        </section>
      </div>
    </main>
  );
}
