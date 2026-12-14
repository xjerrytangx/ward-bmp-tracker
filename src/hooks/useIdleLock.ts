import { useEffect, useRef } from 'react';
import type { IdleLockMinutes } from '../types/bmp';

interface UseIdleLockOptions {
  idleMinutes: IdleLockMinutes;
  disabled: boolean;
  onIdle: () => void;
}

export function useIdleLock({ idleMinutes, disabled, onIdle }: UseIdleLockOptions): void {
  const onIdleRef = useRef(onIdle);
  onIdleRef.current = onIdle;

  useEffect(() => {
    if (disabled || idleMinutes <= 0) {
      return;
    }

    const timeoutMs = idleMinutes * 60 * 1000;
    let timerId: number | null = null;
    let lastActivityAt = Date.now();

    const resetTimer = () => {
      const now = Date.now();
      // Throttle timer resets from noisy pointer/scroll events
      if (timerId !== null && now - lastActivityAt < 1000) {
        return;
      }
      lastActivityAt = now;
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
      timerId = window.setTimeout(() => {
        onIdleRef.current();
      }, timeoutMs);
    };

    // Start initial countdown
    timerId = window.setTimeout(() => {
      onIdleRef.current();
    }, timeoutMs);

    const events: Array<keyof WindowEventMap> = [
      'pointerdown',
      'keydown',
      'touchstart',
      'scroll',
      'mousemove',
    ];

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (Date.now() - lastActivityAt >= timeoutMs) {
          onIdleRef.current();
        } else {
          resetTimer();
        }
      }
    };

    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [idleMinutes, disabled]);
}
