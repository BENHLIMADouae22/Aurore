import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { ReactElement } from 'react';
import { Dashboard } from '@/pages/Dashboard';
import { Planning } from '@/pages/Planning';
import { Focus } from '@/pages/Focus';
import { Hydration } from '@/pages/Hydration';
import { Movements } from '@/pages/Movements';
import { Fasting } from '@/pages/Fasting';
import { Stats } from '@/pages/Stats';
import { SettingsPage } from '@/pages/Settings';
import { Onboarding } from '@/pages/Onboarding';
import { AppProvider, useApp } from '@/state/AppStore';

/** Reproduit la garde de <App /> : les pages ne s'affichent qu'une fois les données chargées. */
function ReadyGate({ children }: { children: ReactElement }) {
  const { ready } = useApp();
  return ready ? children : <p>Chargement</p>;
}

async function renderPage(page: ReactElement) {
  const result = render(
    <MemoryRouter>
      <AppProvider>
        <ReadyGate>{page}</ReadyGate>
      </AppProvider>
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.queryByText('Chargement')).not.toBeInTheDocument());
  return result;
}

describe('rendu des pages', () => {
  it('affiche le tableau de bord avec la prochaine action et la chronologie', async () => {
    await renderPage(<Dashboard />);
    expect(screen.getByText('Prochaine action')).toBeInTheDocument();
    expect(screen.getByText('Le fil de la journée')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Progression de l’hydratation/ })).toBeInTheDocument();
  });

  it('affiche le planning avec les trois durées de la journée', async () => {
    await renderPage(<Planning />);
    expect(screen.getByText('Présence totale')).toBeInTheDocument();
    expect(screen.getByText('6 h 30')).toBeInTheDocument();
    expect(screen.getByText('5 h 30')).toBeInTheDocument();
    expect(screen.getByText('1 h')).toBeInTheDocument();
  });

  it('permet d’ajouter une tâche et de la relier à une session', async () => {
    const user = userEvent.setup();
    await renderPage(<Focus />);
    await user.type(screen.getByLabelText('Nouvelle tâche'), 'Préparer la réunion');
    await user.click(screen.getByRole('button', { name: 'Ajouter' }));

    // La tâche apparaît dans la liste et devient sélectionnable pour le minuteur.
    expect(await screen.findAllByText('Préparer la réunion')).toHaveLength(2);
    const picker = screen.getByLabelText('Tâche associée');
    await user.selectOptions(picker, screen.getByRole('option', { name: 'Préparer la réunion' }));
    expect(screen.getByText('0 / 1 session effectuées')).toBeInTheDocument();
  });

  it('enregistre une prise d’eau depuis les boutons rapides', async () => {
    const user = userEvent.setup();
    await renderPage(<Hydration />);
    await user.click(screen.getByRole('button', { name: '250 ml' }));
    expect(await screen.findByText('Ce que vous avez bu')).toBeInTheDocument();
    expect(screen.getAllByText('250 ml').length).toBeGreaterThan(1);
  });

  it('affiche les neuf mouvements avec leur illustration décrite', async () => {
    await renderPage(<Movements />);
    expect(screen.getAllByRole('img')).toHaveLength(9);
    expect(screen.getByText('Rotations des chevilles')).toBeInTheDocument();
    expect(screen.getByText(/ne remplacent pas un avis médical/)).toBeInTheDocument();
  });

  it('affiche l’état du jeûne et l’assiette équilibrée', async () => {
    await renderPage(<Fasting />);
    expect(screen.getByText('Protocole 16/8')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Assiette équilibrée/ })).toBeInTheDocument();
  });

  it('affiche les statistiques hebdomadaires', async () => {
    await renderPage(<Stats />);
    expect(screen.getByText('Résumé du jour')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Eau bue par jour/ })).toBeInTheDocument();
  });

  it('permet de modifier un réglage depuis les paramètres', async () => {
    const user = userEvent.setup();
    await renderPage(<SettingsPage />);
    const goal = screen.getByLabelText('Objectif d’eau (ml)');
    await user.clear(goal);
    await user.type(goal, '2000');
    expect(goal).toHaveValue(2000);
  });

  it('déroule les cinq étapes de l’onboarding', async () => {
    const user = userEvent.setup();
    await renderPage(<Onboarding />);
    expect(screen.getByText('Étape 1 sur 5')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Continuer/ }));
    expect(screen.getByText('Étape 2 sur 5')).toBeInTheDocument();
    expect(screen.getByText(/de temps de travail réel/)).toBeInTheDocument();
  });
});
