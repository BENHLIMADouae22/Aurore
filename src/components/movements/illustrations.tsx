import type { ReactNode } from 'react';

/**
 * Illustrations vectorielles dessinées dans le projet : aucune image distante.
 * Les couleurs suivent le thème via `currentColor` et deux variables CSS
 * définies dans `index.css` (`--illus-accent`, `--illus-soft`).
 */

interface FrameProps {
  alt: string;
  children: ReactNode;
  className?: string;
}

function Frame({ alt, children, className }: FrameProps) {
  return (
    <svg
      viewBox="0 0 160 160"
      role="img"
      aria-label={alt}
      className={className ?? 'h-full w-full text-plum-600 dark:text-blush-100'}
    >
      <circle cx="80" cy="80" r="72" fill="var(--illus-soft)" />
      <g fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </g>
    </svg>
  );
}

function Prop({ children }: { children: ReactNode }) {
  return (
    <g fill="none" stroke="var(--illus-accent)" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </g>
  );
}

const HEAD_RADIUS = 8.5;

function Head({ x, y }: { x: number; y: number }) {
  return <circle cx={x} cy={y} r={HEAD_RADIUS} />;
}

export function WalkIllustration({ alt }: { alt: string }) {
  return (
    <Frame alt={alt}>
      <Prop>
        <path d="M26 132 H134" />
        <path d="M32 58 q8 8 0 16" />
        <path d="M22 68 q8 8 0 16" />
      </Prop>
      <Head x={76} y={34} />
      <path d="M76 43 L74 82" />
      <path d="M74 55 L88 64 L92 76" />
      <path d="M74 55 L60 62 L56 50" />
      <path d="M74 82 L62 102 L56 122" />
      <path d="M74 82 L90 100 L96 120" />
      <path d="M56 122 L46 126" />
      <path d="M96 120 L106 124" />
    </Frame>
  );
}

export function AnkleCirclesIllustration({ alt }: { alt: string }) {
  return (
    <Frame alt={alt}>
      <Prop>
        <path d="M50 92 L50 46" />
        <path d="M44 92 H104" />
        <path d="M52 92 L52 128" />
        <path d="M100 92 L100 128" />
        <path d="M112 90 a22 22 0 1 1 -20 11" />
        <path d="M103 85 l11 4 -4 11" />
      </Prop>
      <Head x={64} y={40} />
      <path d="M64 49 L64 88" />
      <path d="M64 60 L78 74" />
      <path d="M64 88 L98 91" />
      <path d="M98 91 L107 112" />
      <path d="M107 112 L117 108" />
    </Frame>
  );
}

export function CalfRaisesIllustration({ alt }: { alt: string }) {
  return (
    <Frame alt={alt}>
      <Prop>
        <path d="M26 126 H140" />
        <path d="M96 74 H132" />
        <path d="M100 74 L100 126" />
        <path d="M128 74 L128 126" />
        <path d="M36 112 L36 88" />
        <path d="M30 96 L36 86 L42 96" />
      </Prop>
      <Head x={60} y={30} />
      <path d="M60 39 L60 80" />
      <path d="M60 50 L98 72" />
      <path d="M60 80 L54 110 L64 126" />
      <path d="M60 80 L66 110 L76 126" />
    </Frame>
  );
}

export function HamstringIllustration({ alt }: { alt: string }) {
  return (
    <Frame alt={alt}>
      <Prop>
        <path d="M26 130 H134" />
        <path d="M50 96 L50 54" />
        <path d="M44 96 H100" />
        <path d="M54 96 L54 128" />
        <path d="M96 96 L96 128" />
      </Prop>
      <Head x={100} y={56} />
      <path d="M66 92 L93 63" />
      <path d="M85 72 L104 84" />
      <path d="M66 92 L118 108" />
      <path d="M118 108 L113 96" />
      <path d="M66 92 L72 112 L64 128" />
    </Frame>
  );
}

export function HipFlexorIllustration({ alt }: { alt: string }) {
  return (
    <Frame alt={alt}>
      <Prop>
        <path d="M26 126 H136" />
      </Prop>
      <Head x={74} y={32} />
      <path d="M74 41 L77 80" />
      <path d="M76 56 L64 72" />
      <path d="M76 56 L90 72" />
      <path d="M77 80 L101 98 L101 124" />
      <path d="M77 80 L54 106 L42 122" />
      <path d="M42 122 L34 117" />
    </Frame>
  );
}

export function ChairSquatIllustration({ alt }: { alt: string }) {
  return (
    <Frame alt={alt}>
      <Prop>
        <path d="M26 130 H142" />
        <path d="M136 100 L136 58" />
        <path d="M92 100 H140" />
        <path d="M96 100 L96 128" />
        <path d="M132 100 L132 128" />
      </Prop>
      <Head x={68} y={52} />
      <path d="M94 90 L74 61" />
      <path d="M78 66 L50 62" />
      <path d="M94 90 L64 100 L62 126" />
      <path d="M94 94 L72 106 L70 128" />
      <path d="M62 126 L74 129" />
    </Frame>
  );
}

export function SeatedLegExtensionIllustration({ alt }: { alt: string }) {
  return (
    <Frame alt={alt}>
      <Prop>
        <path d="M26 130 H134" />
        <path d="M46 92 L46 44" />
        <path d="M40 92 H92" />
        <path d="M50 92 L50 128" />
        <path d="M88 92 L88 128" />
      </Prop>
      <Head x={60} y={38} />
      <path d="M60 47 L60 88" />
      <path d="M60 58 L76 70" />
      <path d="M60 88 L124 92" />
      <path d="M124 92 L119 80" />
      <path d="M60 88 L68 108 L60 128" />
    </Frame>
  );
}

export function BackHipStretchIllustration({ alt }: { alt: string }) {
  return (
    <Frame alt={alt}>
      <Prop>
        <path d="M26 130 H134" />
        <path d="M46 94 L46 46" />
        <path d="M40 94 H96" />
        <path d="M50 94 L50 128" />
        <path d="M92 94 L92 128" />
      </Prop>
      <Head x={84} y={54} />
      <path d="M64 90 L79 63" />
      <path d="M75 70 L96 82" />
      <path d="M64 90 L75 112 L68 128" />
      <path d="M64 90 L101 97 L79 111" />
      <path d="M79 111 L69 106" />
    </Frame>
  );
}

export function PostureIllustration({ alt }: { alt: string }) {
  return (
    <Frame alt={alt}>
      <Prop>
        <path d="M92 86 H150" />
        <path d="M144 86 L144 130" />
        <path d="M112 86 V44 H144 V86" />
        <path d="M46 98 L46 52" />
        <path d="M38 98 H84" />
        <path d="M50 98 L50 130" />
      </Prop>
      <g stroke="var(--illus-accent)" strokeWidth="2.2" strokeDasharray="5 6" fill="none">
        <path d="M62 30 V96" />
        <path d="M72 53 H112" />
      </g>
      <Head x={62} y={53} />
      <path d="M62 62 L62 94" />
      <path d="M62 72 L100 86" />
      <path d="M62 94 L96 96 L98 124" />
      <path d="M98 124 L110 130" />
    </Frame>
  );
}

export const MOVEMENT_ILLUSTRATIONS: Record<string, (props: { alt: string }) => JSX.Element> = {
  walk: WalkIllustration,
  'ankle-circles': AnkleCirclesIllustration,
  'calf-raises': CalfRaisesIllustration,
  'hamstring-stretch': HamstringIllustration,
  'hip-flexor': HipFlexorIllustration,
  'chair-squats': ChairSquatIllustration,
  'seated-leg-extension': SeatedLegExtensionIllustration,
  'back-hip-stretch': BackHipStretchIllustration,
  'posture-reset': PostureIllustration,
};

export function MovementIllustration({ id, alt }: { id: string; alt: string }) {
  const Component = MOVEMENT_ILLUSTRATIONS[id] ?? WalkIllustration;
  return <Component alt={alt} />;
}
