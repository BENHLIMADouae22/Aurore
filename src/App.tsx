import { Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { CompanionDock } from '@/components/companion/CompanionDock';
import { AppShell } from '@/components/layout/AppShell';
import { Dashboard } from '@/pages/Dashboard';
import { Planning } from '@/pages/Planning';
import { Focus } from '@/pages/Focus';
import { Hydration } from '@/pages/Hydration';
import { Movements } from '@/pages/Movements';
import { Fasting } from '@/pages/Fasting';
import { Stats } from '@/pages/Stats';
import { SettingsPage } from '@/pages/Settings';
import { Onboarding } from '@/pages/Onboarding';
import { AppProvider, useApp, useDayRollover } from '@/state/AppStore';
import { useScheduler } from '@/state/useScheduler';
import { useTheme } from '@/state/useTheme';

function Loading() {
  return (
    <div className="grid min-h-screen place-items-center">
      <p className="animate-breathe font-display text-2xl text-plum-500 dark:text-blush-200">Aurore se prépare…</p>
    </div>
  );
}

function Shell() {
  useTheme();
  useScheduler();
  useDayRollover();
  const { ready, settings } = useApp();

  if (!ready) return <Loading />;
  if (!settings.onboarded) return <Onboarding />;

  return (
    <>
      <AppShell>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/planning" element={<Planning />} />
          <Route path="/concentration" element={<Focus />} />
          <Route path="/hydratation" element={<Hydration />} />
          <Route path="/mouvements" element={<Movements />} />
          <Route path="/jeune" element={<Fasting />} />
          <Route path="/statistiques" element={<Stats />} />
          <Route path="/parametres" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
      <CompanionDock />
    </>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <Shell />
      </AppProvider>
    </ErrorBoundary>
  );
}
