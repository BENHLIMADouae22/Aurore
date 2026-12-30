import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/App';
import { DEFAULT_SETTINGS } from '@/config/defaults';
import { addMinutes, createTimer, finishedAt, restoreTimer, startTimer } from '@/lib/focus';
import { redistributeRemaining } from '@/lib/hydration';
import { buildSchedule } from '@/lib/schedule';
import { buildTodayMeals } from '@/data/demo';
import { isValidTime } from '@/lib/time';
import { mergeSettings, saveSettings, setStorageAdapter } from '@/storage/repository';
import { MemoryAdapter } from '@/storage/memory';

const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

async function open(hour: number, minute: number, route = '/') {
  vi.setSystemTime(new Date(2026, 7, 24, hour, minute));
  setStorageAdapter(new MemoryAdapter());
  await saveSettings({ ...DEFAULT_SETTINGS, onboarded: true, soundEnabled: false });
  render(
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>,
  );
  await advance(1500);
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('tableau de bord', () => {
  it('laisse tourner un minuteur lancé après la fin de journée', async () => {
    await open(17, 0);
    fireEvent.click(screen.getAllByRole('button', { name: 'Démarrer' })[0]!);
    await advance(5000);
    expect(screen.getByText('Concentration en cours')).toBeInTheDocument();
  });

  it('ajoute l’eau quand on valide depuis la chronologie, puis l’annule', async () => {
    await open(9, 20);
    const row = screen.getAllByText('Boire 250 ml')[0]!.closest('li')!;
    fireEvent.click(within(row).getByRole('button', { name: 'Terminé' }));
    expect(screen.getByRole('img', { name: /hydratation : 17 %/ })).toBeInTheDocument();
    fireEvent.click(within(row).getByRole('button', { name: /Annuler/ }));
    expect(screen.getByRole('img', { name: /hydratation : 0 %/ })).toBeInTheDocument();
  });

  it('fait apparaître le compagnon à l’heure de la pause', async () => {
    await open(9, 49);
    expect(screen.queryByLabelText('Compagnon')).not.toBeInTheDocument();
    await advance(62_000);
    const dock = screen.getByLabelText('Compagnon');
    fireEvent.click(within(dock).getByRole('button', { name: 'C’est fait' }));
    expect(screen.queryByLabelText('Compagnon')).not.toBeInTheDocument();
    expect(screen.getByText('1 aujourd’hui')).toBeInTheDocument();
  });

  it('enchaîne la pause et compte la session', async () => {
    await open(17, 0);
    fireEvent.click(screen.getAllByRole('button', { name: 'Démarrer' })[0]!);
    vi.setSystemTime(new Date(2026, 7, 24, 17, 50, 2));
    await advance(1500);
    expect(screen.getByText('Pause courte en cours')).toBeInTheDocument();
    expect(screen.getByText('1 session aujourd’hui')).toBeInTheDocument();
  });
});

describe('saisies', () => {
  it('vider une heure ne casse plus l’application', async () => {
    await open(10, 0, '/parametres');
    const field = screen.getByLabelText('Début de journée');
    fireEvent.change(field, { target: { value: '' } });
    fireEvent.blur(field);
    expect(field).toHaveValue('09:00');
  });

  it('la fenêtre d’un repas garde le focus sur le champ pendant la frappe', async () => {
    await open(10, 0, '/jeune');
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter' }));
    const field = screen.getByLabelText('Nom du repas');
    field.focus();
    fireEvent.change(field, { target: { value: 'S' } });
    expect(field).toHaveFocus();
  });

  it('répare des réglages illisibles déjà enregistrés', () => {
    const merged = mergeSettings({ dayStart: '', focusMinutes: 0, waterGoalMl: Number.NaN });
    expect(merged.dayStart).toBe('09:00');
    expect(merged.focusMinutes).toBe(5);
    expect(merged.waterGoalMl).toBe(1500);
  });
});

describe('calculs aux limites', () => {
  const T0 = new Date(2026, 7, 24, 9).getTime();

  it('date une session finie hors ligne à son heure réelle', () => {
    const restored = restoreTimer(startTimer(createTimer(DEFAULT_SETTINGS, 'focus'), T0), DEFAULT_SETTINGS, T0 + 90 * 60_000);
    expect(finishedAt(restored, T0 + 90 * 60_000)).toBe(T0 + 50 * 60_000);
  });

  it('ajouter du temps ne change pas l’état du minuteur', () => {
    expect(addMinutes(createTimer(DEFAULT_SETTINGS, 'focus'), 5).status).toBe('idle');
  });

  it('accepte une fenêtre alimentaire qui se ferme à minuit', () => {
    const settings = { ...DEFAULT_SETTINGS, eatingEnd: '00:00' };
    expect(buildTodayMeals(settings).every((meal) => isValidTime(meal.time))).toBe(true);
    expect(buildSchedule(settings).find((event) => event.id === 'eating-closing')?.start).toBe(23 * 60 + 15);
  });

  it('ne propose plus de rattrapage d’eau une fois la journée finie', () => {
    expect(redistributeRemaining(DEFAULT_SETTINGS, 0, 22 * 60)).toEqual([]);
  });
});
