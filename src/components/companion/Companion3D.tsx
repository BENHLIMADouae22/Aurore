import { useEffect, useRef, useState } from 'react';
import type { CompanionMood } from '@/lib/companion';
import { cx } from '@/components/ui';
import { useApp } from '@/state/AppStore';
import { useMediaQuery } from '@/state/useMediaQuery';
import type { CompanionScene } from './scene';

const ALT: Record<CompanionMood, string> = {
  idle: 'Le compagnon vous regarde en souriant',
  focus: 'Le compagnon travaille sur son ordinateur',
  break: 'Le compagnon vous fait signe et s’étire',
  water: 'Le compagnon boit un verre d’eau',
  movement: 'Le compagnon fait des sauts en écartant les bras',
  lunch: 'Le compagnon mange un bol',
  goodbye: 'Le compagnon vous dit au revoir',
};

const FALLBACK: Record<CompanionMood, string> = {
  idle: '🙂',
  focus: '👩‍💻',
  break: '🙋‍♀️',
  water: '🥤',
  movement: '🤸‍♀️',
  lunch: '🥗',
  goodbye: '👋',
};

/**
 * Personnage 3D. Three.js n'est chargé qu'au premier affichage ; sans WebGL,
 * une illustration simple prend le relais.
 */
export function Companion3D({ mood, talkKey, className }: { mood: CompanionMood; talkKey?: string; className?: string }) {
  const { settings } = useApp();
  const systemReduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const animated = !settings.reduceMotion && !systemReduced;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<CompanionScene | null>(null);
  const [failed, setFailed] = useState(() => typeof WebGLRenderingContext === 'undefined');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (failed || !canvas) return;
    let cancelled = false;
    let created: CompanionScene | null = null;
    let observer: ResizeObserver | null = null;

    import('./scene')
      .then(({ CompanionScene: SceneClass }) => {
        if (cancelled) return;
        created = new SceneClass(canvas, animated);
        observer = new ResizeObserver(() => created?.resize());
        observer.observe(canvas);
        created.start();
        setScene(created);
      })
      .catch((error) => {
        console.warn('[aurore] affichage 3D indisponible', error);
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      observer?.disconnect();
      created?.dispose();
      setScene(null);
    };
  }, [animated, failed]);

  useEffect(() => {
    scene?.setMood(mood);
  }, [scene, mood]);

  useEffect(() => {
    if (talkKey) scene?.talk(3.5);
  }, [scene, talkKey]);

  return (
    <div role="img" aria-label={ALT[mood]} className={cx('relative', className)}>
      {failed ? (
        <span aria-hidden="true" className="grid h-full w-full place-items-center text-7xl">
          {FALLBACK[mood]}
        </span>
      ) : (
        // La clé force un nouveau canvas : un contexte WebGL libéré ne peut pas resservir.
        <canvas key={String(animated)} ref={canvasRef} className="block h-full w-full" />
      )}
    </div>
  );
}
