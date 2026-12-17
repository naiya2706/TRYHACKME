import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';

type TutorialStep = {
  title: string;
  description: string;
  targets: string[];
};

const STEPS: TutorialStep[] = [
  {
    title: 'Start with the client’s words',
    description: 'Paste the client’s message here. BriefReady keeps the original text so every confirmed detail can be checked against its exact quote.',
    targets: ['[data-tour="input"]'],
  },
  {
    title: 'Generate or try an example',
    description: 'Generate a brief from your request, or use Try an example and the English, Hinglish, or email-style samples to explore.',
    targets: ['[data-tour="generate-actions"]'],
  },
  {
    title: 'Check the source',
    description: 'The original request stays visible here. Highlights link directly to the details detected by the rules.',
    targets: ['[data-tour="original"]'],
  },
  {
    title: 'Review the draft and score',
    description: 'Confirmed items have exact quotes. Unclear wording needs clarification, and Missing decisions are prompts—not invented requirements. The score is a guide, not a quality rating.',
    targets: [
      '[data-tour="score"]',
      '[data-tour="confirmed"]',
      '[data-tour="unclear"]',
      '[data-tour="missing"]',
    ],
  },
  {
    title: 'Merge a client reply',
    description: 'Paste a clarification here and merge it. New findings are analyzed against the combined text, and conflicting values stay visible until you choose.',
    targets: ['[data-tour="reply"]', '[data-tour="merge-reply"]'],
  },
  {
    title: 'Send the questions',
    description: 'Review the questions, then open Copy / Export and choose Share questions. The answer link contains the brief title and questions, not the original request.',
    targets: ['[data-tour="questions"]', '[data-tour="share-questions"]'],
  },
  {
    title: 'Copy or export your brief',
    description: 'Use these options to copy the brief or download Markdown, JSON, PDF, DOCX, and a restorable backup.',
    targets: ['[data-tour="copy-menu"]'],
  },
  {
    title: 'Your workspace controls',
    description: 'Open history, switch themes, replay this tutorial, or ask Brief Saathi about using the app.',
    targets: ['[data-tour="header-tools"]', '[data-tour="saathi"]'],
  },
];

type SpotlightRect = {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
};

type GuidedTutorialProps = {
  onFinish: () => void;
};

function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

export function GuidedTutorial({ onFinish }: GuidedTutorialProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [rects, setRects] = useState<SpotlightRect[]>([]);
  const [tooltipStyle, setTooltipStyle] = useState<CSSProperties>({});
  const [arrowDirection, setArrowDirection] = useState<'up' | 'down'>('up');
  const [viewport, setViewport] = useState({ width: window.innerWidth, height: window.innerHeight });
  const tooltipRef = useRef<HTMLElement | null>(null);
  const nextButtonRef = useRef<HTMLButtonElement | null>(null);
  const skipButtonRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const backButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const step = STEPS[stepIndex];

  useEffect(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    nextButtonRef.current?.focus();
    return () => previousFocusRef.current?.focus();
  }, []);

  useEffect(() => {
    nextButtonRef.current?.focus();
    const copyMenuButton = document.querySelector<HTMLButtonElement>('[data-tour="copy-menu"]');
    if (stepIndex === 5 && copyMenuButton?.getAttribute('aria-expanded') !== 'true') {
      copyMenuButton?.click();
    } else if (stepIndex === 7 && copyMenuButton?.getAttribute('aria-expanded') === 'true') {
      copyMenuButton.click();
    }
    const first = document.querySelector<HTMLElement>(step.targets[0]);
    first?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'center',
      inline: 'nearest',
    });

    let frame = 0;
    const update = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
      const found = step.targets.flatMap((selector) => {
        const element = document.querySelector<HTMLElement>(selector);
        if (!element) return [];
        const bounds = element.getBoundingClientRect();
        if (bounds.width <= 0 || bounds.height <= 0) return [];
        return [{
          x: Math.max(4, bounds.left - 6),
          y: Math.max(4, bounds.top - 6),
          width: Math.min(window.innerWidth - Math.max(4, bounds.left - 6) - 4, bounds.width + 12),
          height: Math.min(window.innerHeight - Math.max(4, bounds.top - 6) - 4, bounds.height + 12),
          radius: 16,
        }];
      });
      setRects(found);

      const target = found[0];
      if (!target) return;
      const isMobile = window.innerWidth < 640;
      const tooltipHeight = tooltipRef.current?.offsetHeight ?? 250;
      const tooltipWidth = isMobile ? Math.min(window.innerWidth - 32, 440) : 400;
      const center = target.x + target.width / 2;
      const left = Math.max(16, Math.min(window.innerWidth - tooltipWidth - 16, center - tooltipWidth / 2));
      if (isMobile) {
        setArrowDirection('down');
        setTooltipStyle({
          left: 16,
          width: 'calc(100vw - 32px)',
          bottom: 'calc(5rem + env(safe-area-inset-bottom))',
          top: 'auto',
          '--tour-arrow-left': `${Math.max(18, Math.min(tooltipWidth - 38, center - left - 12))}px`,
        } as CSSProperties);
        return;
      }

      const belowTop = target.y + target.height + 18;
      const aboveTop = target.y - tooltipHeight - 18;
      const placeBelow = belowTop + tooltipHeight <= window.innerHeight - 24 || aboveTop < 16;
      const top = placeBelow
        ? Math.min(belowTop, window.innerHeight - tooltipHeight - 16)
        : Math.max(16, aboveTop);
      setArrowDirection(placeBelow ? 'up' : 'down');
      setTooltipStyle({
        left,
        top,
        width: tooltipWidth,
        '--tour-arrow-left': `${Math.max(18, Math.min(tooltipWidth - 38, center - left - 12))}px`,
      } as CSSProperties);
    };

    const scheduleUpdate = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(update);
    };
    const timer = window.setTimeout(update, 100);
    window.addEventListener('resize', scheduleUpdate);
    window.addEventListener('scroll', scheduleUpdate, true);
    return () => {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', scheduleUpdate);
      window.removeEventListener('scroll', scheduleUpdate, true);
    };
  }, [step, stepIndex]);

  useEffect(() => {
    const handleKeys = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onFinish();
      } else if (event.key === 'Tab') {
        const focusable = [
          closeButtonRef.current,
          backButtonRef.current,
          nextButtonRef.current,
          skipButtonRef.current,
        ].filter(
          (element): element is HTMLButtonElement => element !== null
        );
        if (focusable.length < 2) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeys);
    return () => window.removeEventListener('keydown', handleKeys);
  }, [onFinish]);

  const spotlightRects = rects.map((rect) => (
    <rect
      key={`${rect.x}:${rect.y}:${rect.width}:${rect.height}`}
      x={rect.x}
      y={rect.y}
      width={rect.width}
      height={rect.height}
      rx={rect.radius}
      fill="black"
    />
  ));

  return (
    <>
      <svg
        aria-hidden="true"
        className="tour-backdrop"
        width={viewport.width}
        height={viewport.height}
        viewBox={`0 0 ${viewport.width} ${viewport.height}`}
        preserveAspectRatio="none"
      >
        <defs>
          <mask id="briefready-tour-mask" maskUnits="userSpaceOnUse">
            <rect width={viewport.width} height={viewport.height} fill="white" />
            {spotlightRects}
          </mask>
        </defs>
        <rect
          width={viewport.width}
          height={viewport.height}
          fill="rgb(5 18 28 / 72%)"
          mask="url(#briefready-tour-mask)"
        />
      </svg>

      {rects.map((rect) => (
        <div
          key={`outline-${rect.x}:${rect.y}:${rect.width}:${rect.height}`}
          className="tour-spotlight"
          aria-hidden="true"
          style={{
            left: rect.x,
            top: rect.y,
            width: rect.width,
            height: rect.height,
            borderRadius: rect.radius,
          }}
        />
      ))}

      <section
        ref={tooltipRef}
        className={`tour-tooltip tour-tooltip--${arrowDirection}`}
        style={tooltipStyle}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-description"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="tour-step-count" aria-live="polite">
              {stepIndex + 1} of {STEPS.length}
            </p>
            <h2 id="tour-title" tabIndex={-1}>{step.title}</h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="tour-close"
            aria-label="Close tutorial"
            onClick={onFinish}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <p id="tour-description">{step.description}</p>
        <div className="tour-navigation">
          <button
            ref={backButtonRef}
            type="button"
            className="tour-back-button"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((current) => Math.max(0, current - 1))}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </button>
          <button
            ref={nextButtonRef}
            type="button"
            className="tour-next-button"
            onClick={() =>
              stepIndex === STEPS.length - 1
                ? onFinish()
                : setStepIndex((current) => Math.min(STEPS.length - 1, current + 1))
            }
          >
            {stepIndex === STEPS.length - 1 ? 'Finish' : 'Next'}
            {stepIndex !== STEPS.length - 1 && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </section>

      <button
        ref={skipButtonRef}
        type="button"
        className="tour-skip-fixed"
        onClick={onFinish}
      >
        Skip tutorial
      </button>
    </>
  );
}
