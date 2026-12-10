import { Sparkles } from 'lucide-react';
import { SAMPLE_PROMPTS, type SamplePrompt } from '../lib/samples';

type SampleChipsProps = {
  onSelect: (sample: SamplePrompt) => void;
  activeText: string;
};

export function SampleChips({ onSelect, activeText }: SampleChipsProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
        <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent-fg)' }} aria-hidden="true" />
        <span>Try a sample request</span>
      </div>
      <div className="app-ui flex flex-wrap gap-1.5" role="group" aria-label="Sample client requests">
        {SAMPLE_PROMPTS.map((sample) => {
          const isSelected = activeText.trim() === sample.text.trim();
          return (
            <button
              key={sample.id}
              type="button"
              onClick={() => onSelect(sample)}
              aria-pressed={isSelected}
              className="app-ui rounded-full px-3 py-1.5 text-xs font-medium border cursor-pointer transition-all hover:-translate-y-0.5"
              style={
                isSelected
                  ? {
                      background: 'var(--accent-soft)',
                      borderColor: 'var(--accent-start)',
                      color: 'var(--accent-fg)',
                    }
                  : {
                      background: 'var(--bg-subtle)',
                      borderColor: 'var(--border-glass)',
                      color: 'var(--text-secondary)',
                    }
              }
            >
              {sample.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
