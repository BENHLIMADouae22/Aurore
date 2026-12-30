import type { PointerEvent, ReactNode } from 'react';
import { cx } from './index';

const MAX_DEGREES = 9;

/** Carte qui s'incline en 3D vers le pointeur. L'effet est coupé par « Réduire les animations ». */
export function TiltCard({ children, className }: { children: ReactNode; className?: string }) {
  const move = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    event.currentTarget.style.setProperty('--tilt-x', `${(-y * MAX_DEGREES).toFixed(2)}deg`);
    event.currentTarget.style.setProperty('--tilt-y', `${(x * MAX_DEGREES).toFixed(2)}deg`);
  };
  const reset = (event: PointerEvent<HTMLElement>) => {
    event.currentTarget.style.removeProperty('--tilt-x');
    event.currentTarget.style.removeProperty('--tilt-y');
  };

  return (
    <section className={cx('card tilt', className)} onPointerMove={move} onPointerLeave={reset}>
      {children}
    </section>
  );
}
