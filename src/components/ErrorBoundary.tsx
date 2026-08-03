'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

/**
 * Pare-choc d'erreurs React : une erreur de rendu dans une vue ne fait plus
 * planter toute l'application (complète la suppression du script qui avalait
 * silencieusement les erreurs globales).
 */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message ?? 'Erreur inconnue' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center p-10">
          <div className="bg-white rounded-2xl shadow-md border border-rose-200 p-8 max-w-md text-center space-y-4">
            <div className="mx-auto w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="font-extrabold text-slate-800">Une erreur est survenue dans cette vue</h2>
            <p className="text-xs text-slate-500 break-all">{this.state.message}</p>
            <p className="text-xs text-slate-400">
              Vos données sont en sécurité (sauvegarde automatique). Vous pouvez changer d'onglet ou recharger la page.
            </p>
            <button
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3b6e36] hover:bg-[#2d5a27] text-white text-xs font-bold transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
              Réessayer
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
