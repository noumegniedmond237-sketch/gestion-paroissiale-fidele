'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';

export type ThemeMode = 'light' | 'dark';
export type ThemePreference = 'auto' | 'light' | 'dark';

interface ThemeContextType {
  /** Thème actuellement appliqué (après calcul intelligent) */
  theme: ThemeMode;
  /** Préférence brute choisie par l'utilisateur */
  preference: ThemePreference;
  /** Indique si l'utilisateur a explicitement forcé un thème */
  isManualOverride: boolean;
  /** Indique si c'est actuellement la "nuit" (19h - 7h) */
  isNightTime: boolean;
  /**
   * Tentative de bascule vers un thème.
   * Retourne 'applied' si appliqué directement, 'needs-confirmation' si une confirmation santé est requise.
   */
  requestThemeChange: (target: ThemeMode) => 'applied' | 'needs-confirmation';
  /** Force le thème sans vérification (utilisé après la modale de confirmation) */
  forceTheme: (target: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const STORAGE_KEY = 'fidelite_theme_preference';
const NIGHT_START_HOUR = 19; // 19h00
const NIGHT_END_HOUR = 7;    // 07h00

function isNightNow(date: Date = new Date()): boolean {
  const h = date.getHours();
  return h >= NIGHT_START_HOUR || h < NIGHT_END_HOUR;
}

function systemTheme(): ThemeMode {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Logique de détection intelligente :
 * - Si l'utilisateur a forcé un thème manuellement → on le respecte.
 * - Sinon, la nuit (19h - 7h) prime : mode sombre automatique, sans demander l'avis.
 * - Le jour : on suit le thème du système.
 */
function computeTheme(preference: ThemePreference, now: Date = new Date()): ThemeMode {
  if (preference !== 'auto') return preference;
  if (isNightNow(now)) return 'dark';
  return systemTheme();
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [preference, setPreference] = useState<ThemePreference>('auto');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [isNightTime, setIsNightTime] = useState<boolean>(false);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Applique la classe dark sur <html>
  const applyThemeClass = useCallback((mode: ThemeMode) => {
    const root = document.documentElement;
    if (mode === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    root.style.colorScheme = mode;
  }, []);

  // Recalcule le thème à partir de la préférence et de l'heure
  const recalculate = useCallback((pref: ThemePreference) => {
    const now = new Date();
    const computed = computeTheme(pref, now);
    setTheme(computed);
    setIsNightTime(isNightNow(now));
    applyThemeClass(computed);
  }, [applyThemeClass]);

  // Initialisation : charge la préférence stockée, écoute le système, vérifie l'heure toutes les minutes
  useEffect(() => {
    let initialPref: ThemePreference = 'auto';
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'light' || stored === 'dark' || stored === 'auto') {
        initialPref = stored;
      }
    } catch {
      /* stockage indisponible */
    }
    setPreference(initialPref);
    recalculate(initialPref);

    // Suivi du thème système en temps réel
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemChange = () => {
      setPreference(prev => {
        // Ne recalcule automatiquement que si l'utilisateur n'a pas forcé de thème
        if (prev === 'auto') recalculate('auto');
        return prev;
      });
    };
    media.addEventListener('change', onSystemChange);

    // Vérification périodique de l'heure (bascule automatique à 19h et 7h)
    tickRef.current = setInterval(() => {
      setPreference(prev => {
        if (prev === 'auto') recalculate('auto');
        else setIsNightTime(isNightNow());
        return prev;
      });
    }, 60 * 1000);

    return () => {
      media.removeEventListener('change', onSystemChange);
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [recalculate]);

  const requestThemeChange = useCallback((target: ThemeMode): 'applied' | 'needs-confirmation' => {
    // Règle santé : forcer le mode CLAIR pendant la nuit (19h-7h) nécessite une confirmation
    if (target === 'light' && isNightNow()) {
      return 'needs-confirmation';
    }
    setPreference(target);
    try { localStorage.setItem(STORAGE_KEY, target); } catch { /* ignore */ }
    recalculate(target);
    return 'applied';
  }, [recalculate]);

  const forceTheme = useCallback((target: ThemeMode) => {
    setPreference(target);
    try { localStorage.setItem(STORAGE_KEY, target); } catch { /* ignore */ }
    recalculate(target);
  }, [recalculate]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        preference,
        isManualOverride: preference !== 'auto',
        isNightTime,
        requestThemeChange,
        forceTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextType {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme doit être utilisé à l\'intérieur de <ThemeProvider>');
  return ctx;
}
