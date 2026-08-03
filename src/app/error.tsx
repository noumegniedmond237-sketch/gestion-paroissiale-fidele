'use client';

import { useEffect } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

/**
 * Page d'erreur globale (remplace le script qui avalait silencieusement les erreurs).
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[Erreur globale]', error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center p-6 bg-slate-50">
      <div className="bg-white rounded-2xl shadow-md border border-rose-200 p-8 max-w-md text-center space-y-4">
        <div className="mx-auto w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h1 className="font-extrabold text-slate-800 text-lg">Une erreur inattendue est survenue</h1>
        <p className="text-xs text-slate-500 break-all">{error?.message ?? 'Erreur inconnue'}</p>
        <p className="text-xs text-slate-400">
          Vos données locales ne sont pas affectées. Rechargez la page pour reprendre.
        </p>
        <button
          onClick={reset}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3b6e36] hover:bg-[#2d5a27] text-white text-xs font-bold transition-colors"
        >
          <RotateCcw className="h-4 w-4" />
          Recharger la vue
        </button>
      </div>
    </div>
  );
}
