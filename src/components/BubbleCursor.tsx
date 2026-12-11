import { useEffect, useRef } from 'react';

export function BubbleCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;

    const moveCursor = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      cursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0) translate(-50%, -50%)`;
      cursor.dataset.visible = 'true';
    };
    const hideCursor = () => {
      delete cursor.dataset.visible;
    };

    document.addEventListener('pointermove', moveCursor, { passive: true });
    document.documentElement.addEventListener('pointerleave', hideCursor);
    window.addEventListener('blur', hideCursor);

    return () => {
      document.removeEventListener('pointermove', moveCursor);
      document.documentElement.removeEventListener('pointerleave', hideCursor);
      window.removeEventListener('blur', hideCursor);
    };
  }, []);

  return <div ref={cursorRef} className="bubble-cursor" aria-hidden="true" />;
}