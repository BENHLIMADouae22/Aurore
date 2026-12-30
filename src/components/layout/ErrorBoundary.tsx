import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from '@/components/ui';

/** Évite l'écran blanc : une erreur d'affichage laisse toujours un moyen de repartir. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[aurore] erreur d’affichage', error, info.componentStack);
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <h1 className="text-2xl">Un problème est survenu</h1>
          <p className="mt-2 text-sm">Vos données sont conservées sur cet appareil.</p>
          <Button className="mt-4" variant="primary" onClick={() => window.location.reload()}>
            Recharger Aurore
          </Button>
        </div>
      </div>
    );
  }
}
