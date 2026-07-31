'use client';

import React, { useState } from 'react';
import { Sun, Moon, Eye } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../lib/ThemeContext';

/**
 * Bouton unique de bascule de thème.
 * - Affiche une LUNE quand le mode sombre est actif (cliquer → passer en clair)
 * - Affiche un SOLEIL quand le mode clair est actif (cliquer → passer en sombre)
 * - Si l'utilisateur force le mode clair pendant la nuit (19h-7h), une modale
 *   de mise en garde sur la santé des yeux s'affiche avant d'appliquer.
 */
export const ThemeToggle: React.FC = () => {
  const { theme, isManualOverride, requestThemeChange, forceTheme } = useTheme();
  const [isHealthWarningOpen, setIsHealthWarningOpen] = useState(false);

  const handleToggle = () => {
    const target = theme === 'dark' ? 'light' : 'dark';
    const result = requestThemeChange(target);
    if (result === 'needs-confirmation') {
      setIsHealthWarningOpen(true);
    }
  };

  const handleConfirmLightAnyway = () => {
    forceTheme('light');
    setIsHealthWarningOpen(false);
  };

  const handleStayInDark = () => {
    setIsHealthWarningOpen(false);
  };

  return (
    <>
      <motion.button
        id="theme-toggle-btn"
        type="button"
        whileHover={{ scale: 1.08, rotate: theme === 'dark' ? -8 : 8 }}
        whileTap={{ scale: 0.9 }}
        onClick={handleToggle}
        title={
          theme === 'dark'
            ? 'Passer en mode clair'
            : 'Passer en mode sombre'
        }
        aria-label={theme === 'dark' ? 'Activer le mode clair' : 'Activer le mode sombre'}
        className={`relative p-2.5 rounded-xl border transition-all duration-300 cursor-pointer shadow-2xs ${
          theme === 'dark'
            ? 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-700 hover:border-slate-600'
            : 'bg-white/85 border-slate-200/80 text-amber-500 hover:bg-amber-50 hover:border-amber-200'
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={theme}
            initial={{ opacity: 0, rotate: -90, scale: 0.5 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 90, scale: 0.5 }}
            transition={{ duration: 0.2 }}
            className="block"
          >
            {theme === 'dark' ? (
              <Moon className="h-4.5 w-4.5" fill="currentColor" />
            ) : (
              <Sun className="h-4.5 w-4.5" />
            )}
          </motion.span>
        </AnimatePresence>

        {/* Petit point indiquant que le thème a été forcé manuellement */}
        {isManualOverride && (
          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-sky-500 border border-white dark:border-slate-900" />
        )}
      </motion.button>

      {/* Modale de mise en garde santé (forcer le clair pendant la nuit) */}
      <AnimatePresence>
        {isHealthWarningOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              id="health-warning-modal"
              initial={{ opacity: 0, scale: 0.92, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: 'spring', stiffness: 350, damping: 25 }}
              className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden p-6 text-center space-y-4 border border-slate-100 dark:border-slate-700"
            >
              <motion.div
                initial={{ rotate: -15, scale: 0.8 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 15, delay: 0.1 }}
                className="mx-auto w-12 h-12 bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-300 rounded-full flex items-center justify-center"
              >
                <Eye className="h-6 w-6" />
              </motion.div>

              <div className="space-y-1.5">
                <h3 className="text-base font-extrabold text-slate-800 dark:text-slate-100">
                  Protégez vos yeux
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Il fait nuit. Le mode clair n'est <strong className="text-amber-600 dark:text-amber-400">pas recommandé pour la santé de vos yeux</strong> dans un environnement sombre (fatigue visuelle, lumière bleue).
                </p>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  id="stay-dark-btn"
                  type="button"
                  onClick={handleStayInDark}
                  className="flex-1 py-2.5 rounded-xl font-bold text-white bg-[#3b6e36] hover:bg-[#2d5a27] text-xs transition-all shadow-md cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <Moon className="h-3.5 w-3.5" />
                  Rester en sombre
                </button>
                <motion.button
                  id="force-light-btn"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={handleConfirmLightAnyway}
                  className="flex-1 py-2.5 rounded-xl font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-xs transition-colors cursor-pointer"
                >
                  Passer en clair quand même
                </motion.button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
