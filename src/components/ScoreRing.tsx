import { useEffect, useState } from 'react';

type ScoreRingProps = {
  score: number;
};

export function getScoreStatus(score: number): {
  label: string;
  color: string;
  bg: string;
  border: string;
} {
  if (score >= 75) {
    return {
      label: 'Ready',
      color: 'var(--green-fg)',
      bg: 'var(--green-bg)',
      border: 'var(--green-border)',
    };
  }
  if (score >= 45) {
    return {
      label: 'Almost ready',
      color: 'var(--amber-fg)',
      bg: 'var(--amber-bg)',
      border: 'var(--amber-border)',
    };
  }
  return {
    label: 'Needs clarification',
    color: 'var(--rose-fg)',
    bg: 'var(--rose-bg)',
    border: 'var(--rose-border)',
  };
}

export function ScoreRing({ score }: ScoreRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const [displayScore, setDisplayScore] = useState(clamped);

  useEffect(() => {
    setDisplayScore(clamped);
  }, [clamped]);

  const radius = 25;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (displayScore / 100) * circumference;
  const status = getScoreStatus(clamped);

  return (
    <div className="app-ui flex items-center gap-3 shrink-0">
      <div
        className="relative w-16 h-16 flex items-center justify-center"
        role="img"
        aria-label={`Brief completeness ${clamped} percent, status: ${status.label}`}
      >
        <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
          <circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            stroke="var(--border-glass)"
            strokeWidth="5.5"
          />
          <circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            stroke={status.color}
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{
              transition: 'stroke-dashoffset 500ms cubic-bezier(0.22, 1, 0.36, 1), stroke 300ms ease',
            }}
          />
        </svg>
        <span className="absolute text-sm font-bold tabular-nums text-[var(--text-primary)]">
          {clamped}%
        </span>
      </div>

      <div className="flex flex-col items-start gap-1">
        <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
          Completeness
        </span>
        <span
          className="app-ui inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold border"
          style={{
            color: status.color,
            background: status.bg,
            borderColor: status.border,
          }}
        >
          {status.label}
        </span>
      </div>
    </div>
  );
}
