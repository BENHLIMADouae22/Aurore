import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BellOff,
  CalendarClock,
  Droplets,
  LayoutDashboard,
  Menu,
  Salad,
  Settings as SettingsIcon,
  Timer,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Button, Chip, cx } from '@/components/ui';
import { useApp } from '@/state/AppStore';
import { useNow } from '@/state/useNow';
import { greetingFor } from '@/lib/companion';
import { formatLongDate } from '@/lib/time';
import { notificationSupport } from '@/lib/notifications';

interface NavItem {
  to: string;
  label: string;
  short: string;
  icon: ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Tableau de bord', short: 'Accueil', icon: <LayoutDashboard size={19} aria-hidden="true" /> },
  { to: '/planning', label: 'Planning', short: 'Planning', icon: <CalendarClock size={19} aria-hidden="true" /> },
  { to: '/concentration', label: 'Concentration', short: 'Focus', icon: <Timer size={19} aria-hidden="true" /> },
  { to: '/hydratation', label: 'Hydratation', short: 'Eau', icon: <Droplets size={19} aria-hidden="true" /> },
  { to: '/mouvements', label: 'Mouvements', short: 'Bouger', icon: <Activity size={19} aria-hidden="true" /> },
  { to: '/jeune', label: 'Jeûne et repas', short: 'Repas', icon: <Salad size={19} aria-hidden="true" /> },
  { to: '/statistiques', label: 'Statistiques', short: 'Stats', icon: <BarChart3 size={19} aria-hidden="true" /> },
  { to: '/parametres', label: 'Paramètres', short: 'Réglages', icon: <SettingsIcon size={19} aria-hidden="true" /> },
];

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-blush-300 to-lavender-400 text-white shadow-soft"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M4 16a8 8 0 0 1 16 0" />
          <path d="M2 20h20" />
          <path d="M12 3v2M4.5 6.5 6 8M19.5 6.5 18 8" />
        </svg>
      </span>
      <span>
        <span className="block font-display text-lg leading-tight text-plum-700 dark:text-cream-100">Aurore</span>
        <span className="block text-xs text-plum-400 dark:text-blush-200/70">ma journée sereine</span>
      </span>
    </div>
  );
}

const NOTE_DURATION_MS = 8000;

function AlertStack() {
  const { alerts, dismissAlert, setEventStatus } = useApp();

  // Une simple information s'efface seule ; une action attend une réponse.
  const note = alerts.find((alert) => !alert.actionable);
  const noteId = note?.id;
  const noteDate = note?.createdAt;
  useEffect(() => {
    if (!noteId) return;
    const timeout = window.setTimeout(() => dismissAlert(noteId), NOTE_DURATION_MS);
    return () => window.clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noteId, noteDate]);

  if (alerts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-40 flex flex-col items-center gap-2 px-3" role="status" aria-live="polite">
      {alerts.map((alert) => (
        <div
          key={alert.id}
          className="pointer-events-auto w-full max-w-md rounded-xl2 border border-white/70 bg-white/95 p-4 shadow-lift animate-fade-up dark:border-white/10 dark:bg-plum-800/95"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-medium text-plum-700 dark:text-cream-100">{alert.title}</p>
              <p className="mt-0.5 text-sm text-plum-500 dark:text-blush-200/80">{alert.body}</p>
            </div>
            <Button variant="ghost" size="sm" aria-label="Fermer l’alerte" onClick={() => dismissAlert(alert.id)}>
              <X size={16} aria-hidden="true" />
            </Button>
          </div>
          {alert.actionable && alert.eventId ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  setEventStatus(alert.eventId as string, 'done');
                  dismissAlert(alert.id);
                }}
              >
                Terminé
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setEventStatus(alert.eventId as string, 'snoozed');
                  dismissAlert(alert.id);
                }}
              >
                Reporter 5 min
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setEventStatus(alert.eventId as string, 'skipped');
                  dismissAlert(alert.id);
                }}
              >
                Ignorer
              </Button>
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function NotificationNotice() {
  const location = useLocation();
  const support = notificationSupport();
  if (support === 'granted' || location.pathname === '/parametres') return null;

  return (
    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl2 border border-peach-200 bg-peach-50 px-4 py-3 text-sm text-plum-600 dark:border-peach-300/20 dark:bg-peach-300/10 dark:text-cream-100">
      <BellOff size={18} aria-hidden="true" className="text-peach-500" />
      <p className="flex-1">
        {support === 'unsupported'
          ? 'Ce navigateur ne gère pas les notifications système. Aurore affichera les rappels dans l’application.'
          : 'Les notifications système ne sont pas autorisées. Les rappels s’afficheront dans l’application.'}
      </p>
      <NavLink
        to="/parametres"
        className="rounded-lg bg-white px-3 py-1.5 font-medium text-plum-600 shadow-soft dark:bg-plum-700 dark:text-cream-100"
      >
        Régler
      </NavLink>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const now = useNow(1000);
  const { day } = useApp();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const waterCount = day.water.length;

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen lg:flex">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2"
      >
        Aller au contenu
      </a>

      <aside className="hidden w-64 shrink-0 border-r border-cream-300/60 bg-white/50 p-6 backdrop-blur lg:flex lg:flex-col dark:border-white/5 dark:bg-plum-800/40">
        <Brand />
        <nav aria-label="Navigation principale" className="mt-8 flex flex-1 flex-col gap-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cx(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-white text-plum-700 shadow-soft dark:bg-plum-700 dark:text-cream-50'
                    : 'text-plum-500 hover:bg-white/70 dark:text-cream-200/80 dark:hover:bg-white/5',
                )
              }
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="card-quiet mt-6">
          <p className="eyebrow">Aujourd’hui</p>
          <p className="mt-1 text-sm text-plum-500 dark:text-blush-200/80">
            {waterCount} prise{waterCount > 1 ? 's' : ''} d’eau · {day.movements.length} mouvement
            {day.movements.length > 1 ? 's' : ''}
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-cream-300/60 bg-cream-50/80 px-4 py-3 backdrop-blur lg:px-8 dark:border-white/5 dark:bg-plum-900/70">
          <div className="flex items-center justify-between gap-4">
            <div className="lg:hidden">
              <Brand />
            </div>
            <div className="hidden lg:block">
              <p className="eyebrow">{formatLongDate(now)}</p>
              <h1 className="text-2xl">{greetingFor(now.getHours())}</h1>
            </div>
            <div className="flex items-center gap-2">
              <Chip tone="lavender" className="tabular-nums">
                <time dateTime={now.toISOString()}>
                  {now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                </time>
              </Chip>
              <Button
                variant="ghost"
                size="sm"
                className="lg:hidden"
                aria-label="Ouvrir le menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
              >
                <Menu size={20} aria-hidden="true" />
              </Button>
            </div>
          </div>
          <p className="mt-1 text-xs text-plum-400 lg:hidden dark:text-blush-200/70">{formatLongDate(now)}</p>
        </header>

        {menuOpen ? (
          <div className="fixed inset-0 z-40 bg-plum-900/30 backdrop-blur-sm lg:hidden" onClick={() => setMenuOpen(false)}>
            <nav
              aria-label="Toutes les pages"
              className="ml-auto h-full w-72 border-l border-white/60 bg-cream-50 p-5 shadow-lift animate-fade-up dark:border-white/10 dark:bg-plum-800"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-5 flex items-center justify-between">
                <Brand />
                <Button variant="ghost" size="sm" aria-label="Fermer le menu" onClick={() => setMenuOpen(false)}>
                  <X size={18} aria-hidden="true" />
                </Button>
              </div>
              <ul className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      className={({ isActive }) =>
                        cx(
                          'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium',
                          isActive
                            ? 'bg-white text-plum-700 shadow-soft dark:bg-plum-700 dark:text-cream-50'
                            : 'text-plum-500 dark:text-cream-200/80',
                        )
                      }
                    >
                      {item.icon}
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        ) : null}

        <AlertStack />

        <main id="contenu" className="flex-1 px-4 pb-28 pt-5 lg:px-8 lg:pb-10">
          <NotificationNotice />
          <div key={location.pathname} className="page-enter">
            {children}
          </div>
        </main>

        <nav
          aria-label="Navigation principale"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-cream-300/70 bg-cream-50/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden dark:border-white/5 dark:bg-plum-900/95"
        >
          <ul className="grid grid-cols-5">
            {NAV_ITEMS.slice(0, 5).map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    cx(
                      'flex flex-col items-center gap-1 px-1 py-2.5 text-[0.68rem] font-medium transition-colors',
                      isActive ? 'text-blush-500 dark:text-blush-200' : 'text-plum-400 dark:text-cream-200/70',
                    )
                  }
                >
                  {item.icon}
                  {item.short}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}

export { NAV_ITEMS };
