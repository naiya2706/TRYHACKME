import { useEffect } from 'react';

type HotkeyHandlers = {
  onGenerate: () => void;
  onCopyMarkdown: () => void;
  onFocusInput: () => void;
  onToggleHelp: () => void;
};

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  return target.isContentEditable;
}

export function useHotkeys(handlers: HotkeyHandlers) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;

      if (mod && event.key === 'Enter') {
        event.preventDefault();
        handlers.onGenerate();
        return;
      }

      if (mod && event.shiftKey && event.key.toLowerCase() === 'c') {
        event.preventDefault();
        handlers.onCopyMarkdown();
        return;
      }

      if (mod && !event.shiftKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        handlers.onFocusInput();
        return;
      }

      if (!mod && !event.altKey && event.key === '?' && !isEditableTarget(event.target)) {
        event.preventDefault();
        handlers.onToggleHelp();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlers]);
}
