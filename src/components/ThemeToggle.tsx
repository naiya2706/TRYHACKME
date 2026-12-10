import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { readRawStorage, writeRawStorage } from '../hooks/useLocalStorage';

export type ThemeMode = 'light' | 'dark';

const THEME_KEY = 'briefready:theme';

function applyTheme(mode: ThemeMode) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.theme = mode;
}

export function ThemeToggle() {
  const [mode, setMode] = useState<ThemeMode>(() => {
    const saved = readRawStorage(THEME_KEY, 'light');
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    applyTheme(mode);
    writeRawStorage(THEME_KEY, mode);
  }, [mode]);

  const options: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
  ];

  return (
    <div
      role="group"
      aria-label="Color theme"
      className="app-ui inline-flex items-center rounded-full p-1 border"
      style={{
        background: 'var(--bg-subtle)',
        borderColor: 'var(--border-glass)',
      }}
    >
      {options.map(({ value, label, icon: Icon }) => {
        const active = mode === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => setMode(value)}
            aria-label={`Theme: ${label}`}
            aria-pressed={active}
            title={`Theme: ${label}`}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium cursor-pointer transition-all"
            style={
              active
                ? {
                    background: 'var(--bg-glass-strong)',
                    color: 'var(--text-primary)',
                    boxShadow: '0 2px 8px -2px oklch(0.2 0.03 270 / 0.18)',
                  }
                : {
                    color: 'var(--text-muted)',
                  }
            }
          >
            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
