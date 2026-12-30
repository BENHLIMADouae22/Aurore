import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from '@/components/layout/AppShell';
import { AppProvider } from '@/state/AppStore';
import { useMediaQuery } from '@/state/useMediaQuery';
import { renderHook } from '@testing-library/react';

function mockViewport(width: number) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => {
    const min = /min-width:\s*(\d+)px/.exec(query);
    return {
      matches: min ? width >= Number(min[1]) : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    };
  });
}

describe('affichage responsive', () => {
  beforeEach(() => {
    mockViewport(1280);
  });

  it('expose les deux barres de navigation avec un libellé accessible', () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <AppShell>
            <p>Contenu</p>
          </AppShell>
        </AppProvider>
      </MemoryRouter>,
    );

    const navigations = screen.getAllByRole('navigation', { name: 'Navigation principale' });
    expect(navigations).toHaveLength(2);

    // La barre latérale (bureau) donne accès à toutes les pages.
    expect(within(navigations[0]).getAllByRole('link')).toHaveLength(8);
    // La barre inférieure (mobile) garde les cinq accès principaux.
    expect(within(navigations[1]).getAllByRole('link')).toHaveLength(5);
  });

  it('propose un lien d’évitement vers le contenu principal', () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <AppShell>
            <p>Contenu</p>
          </AppShell>
        </AppProvider>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Aller au contenu' })).toHaveAttribute('href', '#contenu');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'contenu');
  });

  it('détecte le point de rupture bureau', () => {
    mockViewport(1280);
    const desktop = renderHook(() => useMediaQuery('(min-width: 1024px)'));
    expect(desktop.result.current).toBe(true);

    mockViewport(390);
    const mobile = renderHook(() => useMediaQuery('(min-width: 1024px)'));
    expect(mobile.result.current).toBe(false);
  });
});
