import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react';
import { X } from 'lucide-react';

export function cx(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ');
}

/* ---------------------------------------------------------------- Button */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  block?: boolean;
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-plum-600 text-cream-50 hover:bg-plum-500 active:bg-plum-700 shadow-soft dark:bg-blush-300 dark:text-plum-900 dark:hover:bg-blush-200',
  secondary:
    'bg-white text-plum-600 border border-cream-300 hover:border-blush-300 hover:bg-blush-50 dark:bg-plum-800 dark:text-cream-100 dark:border-white/10 dark:hover:bg-plum-700',
  ghost: 'text-plum-500 hover:bg-blush-100/70 dark:text-cream-200 dark:hover:bg-white/5',
  danger: 'bg-blush-500 text-white hover:bg-blush-600',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'text-sm px-3 py-1.5 gap-1.5 rounded-lg',
  md: 'text-sm px-4 py-2.5 gap-2 rounded-xl',
  lg: 'text-base px-5 py-3 gap-2.5 rounded-xl2',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', icon, block, className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cx(
        'inline-flex items-center justify-center font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-45',
        VARIANTS[variant],
        SIZES[size],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
});

/* ------------------------------------------------------------------ Card */

export function Card({
  children,
  className,
  as: Tag = 'section',
}: {
  children: ReactNode;
  className?: string;
  as?: 'section' | 'div' | 'article' | 'li';
}) {
  return <Tag className={cx('card', className)}>{children}</Tag>;
}

export function SectionTitle({
  eyebrow,
  title,
  action,
}: {
  eyebrow?: string;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        {eyebrow ? <p className="eyebrow mb-1">{eyebrow}</p> : null}
        <h2 className="text-xl text-plum-700 dark:text-cream-100">{title}</h2>
      </div>
      {action}
    </div>
  );
}

/* ------------------------------------------------------------ ProgressRing */

interface ProgressRingProps {
  ratio: number;
  size?: number;
  thickness?: number;
  gradient?: [string, string];
  label?: ReactNode;
  ariaLabel: string;
  className?: string;
}

export function ProgressRing({
  ratio,
  size = 148,
  thickness = 12,
  gradient = ['#DA8F98', '#A793D2'],
  label,
  ariaLabel,
  className,
}: ProgressRingProps) {
  const gradientId = useId().replace(/:/g, '');
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, ratio));

  return (
    <div className={cx('relative inline-flex items-center justify-center', className)} style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`${ariaLabel} : ${Math.round(clamped * 100)} %`}
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={gradient[0]} />
            <stop offset="100%" stopColor={gradient[1]} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--ring-track)" strokeWidth={thickness} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(.22,.9,.28,1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{label}</div>
    </div>
  );
}

/* --------------------------------------------------------------- ProgressBar */

export function ProgressBar({ ratio, ariaLabel }: { ratio: number; ariaLabel: string }) {
  const clamped = Math.max(0, Math.min(1, ratio));
  return (
    <div
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuenow={Math.round(clamped * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2.5 w-full overflow-hidden rounded-full bg-cream-200 dark:bg-plum-700"
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-blush-300 to-lavender-400 transition-[width] duration-500"
        style={{ width: `${clamped * 100}%` }}
      />
    </div>
  );
}

/* -------------------------------------------------------------- Form fields */

interface FieldProps {
  label: string;
  hint?: string;
  children: (id: string) => ReactNode;
}

export function Field({ label, hint, children }: FieldProps) {
  const id = useId();
  return (
    <div>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {children(id)}
      {hint ? <p className="mt-1 text-xs text-plum-400 dark:text-blush-200/70">{hint}</p> : null}
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx('input', props.className)} />;
}

export function Select({ children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props} className={cx('input', props.className)}>
      {children}
    </select>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-2">
      <span>
        <span className="block text-sm font-medium text-plum-600 dark:text-cream-100">{label}</span>
        {description ? <span className="block text-xs text-plum-400 dark:text-blush-200/70">{description}</span> : null}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cx(
          'relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors duration-200',
          checked ? 'bg-blush-400' : 'bg-cream-300 dark:bg-plum-600',
        )}
      >
        <span
          className={cx(
            'absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200',
            checked ? 'translate-x-[1.4rem]' : 'translate-x-0.5',
          )}
        />
      </button>
    </label>
  );
}

/* -------------------------------------------------------------- Chip / Badge */

export function Chip({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: 'neutral' | 'blush' | 'lavender' | 'sage' | 'peach';
  className?: string;
}) {
  const tones = {
    neutral: 'bg-cream-200 text-plum-500 dark:bg-plum-700 dark:text-cream-200',
    blush: 'bg-blush-100 text-blush-600 dark:bg-blush-400/20 dark:text-blush-200',
    lavender: 'bg-lavender-100 text-lavender-600 dark:bg-lavender-400/20 dark:text-lavender-200',
    sage: 'bg-sage-200 text-sage-500 dark:bg-sage-400/20 dark:text-sage-200',
    peach: 'bg-peach-100 text-peach-500 dark:bg-peach-400/20 dark:text-peach-200',
  } as const;
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium', tones[tone], className)}>
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ Modal */

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Ne dépend que de `open` : sinon chaque frappe redonnerait le focus à la fenêtre.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    document.addEventListener('keydown', onKey);
    ref.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-plum-900/35 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-xl3 border border-white/70 bg-cream-50 p-6 shadow-lift animate-fade-up sm:rounded-xl3 dark:border-white/10 dark:bg-plum-800"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-xl">
            {title}
          </h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Fermer">
            <X size={18} aria-hidden="true" />
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- Empty state */

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="rounded-xl2 border border-dashed border-cream-300 px-5 py-8 text-center dark:border-white/10">
      <p className="font-display text-lg text-plum-600 dark:text-cream-100">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-plum-400 dark:text-blush-200/70">{description}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}
