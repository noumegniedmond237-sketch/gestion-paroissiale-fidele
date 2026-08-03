import React, { useEffect, useState } from 'react';
import { Lock, User as UserIcon, Eye, EyeOff, ShieldCheck, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { verifyPassword, getLockRemainingSeconds } from '../lib/auth';

interface LoginScreenProps {
  onLoginSuccess: () => void;
  triggerNotification: (message: string, type?: 'success' | 'danger' | 'warning' | 'info') => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLoginSuccess,
  triggerNotification,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [lockedSecondsLeft, setLockedSecondsLeft] = useState(0);

  // Compte à rebours de verrouillage anti-force brute
  useEffect(() => {
    if (lockedSecondsLeft <= 0) return;
    const timer = setInterval(() => {
      const remaining = getLockRemainingSeconds();
      setLockedSecondsLeft(remaining);
      if (remaining <= 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lockedSecondsLeft > 0]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isChecking || lockedSecondsLeft > 0) return;

    if (username.trim().toLowerCase() !== 'admin') {
      setError("Identifiant inconnu.");
      return;
    }

    setIsChecking(true);
    setError('');
    try {
      const result = await verifyPassword(password);
      if (result.success) {
        onLoginSuccess();
        triggerNotification("Connexion réussie ! Bienvenue dans l'application Fidélité.", 'success');
      } else if (result.lockedSeconds > 0) {
        setLockedSecondsLeft(result.lockedSeconds);
        setError(`Trop de tentatives infructueuses. Réessayez dans ${Math.ceil(result.lockedSeconds / 60)} minute(s).`);
        triggerNotification('Compte temporairement verrouillé.', 'danger');
      } else {
        setError(`Mot de passe incorrect. ${result.remainingAttempts} tentative(s) restante(s).`);
        triggerNotification('Mot de passe incorrect.', 'danger');
      }
    } finally {
      setIsChecking(false);
    }
  };

  const isDisabled = isChecking || lockedSecondsLeft > 0;

  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-transparent">
      <motion.div
        id="loginContainer"
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        className="login-container w-full max-w-md shadow-2xl"
      >
        <div className="login-header text-center mb-6">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1, type: 'spring', stiffness: 300 }}
            className="logo-container"
          >
            <div className="logo ring-4 ring-white/80 shadow-lg">
              <img
                src="/assets/parish-logo.jpg"
                alt="Logo Paroissial"
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>
          <motion.h2
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-2xl font-black tracking-tight text-slate-800 font-sans mt-3"
          >
            Espace Paroissial
          </motion.h2>
          <motion.p
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.25 }}
            className="text-xs font-semibold text-slate-500 mt-1"
          >
            Connectez-vous pour gérer les membres et le culte
          </motion.p>
        </div>

        <motion.form
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          id="loginForm"
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          <div>
            <label htmlFor="username" className="block text-xs font-bold uppercase text-slate-500 mb-1.5">Identifiant Admin</label>
            <div className="relative">
              <UserIcon className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Entrez votre identifiant"
                autoComplete="username"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3b6e36] text-sm transition-all bg-white/70 focus:bg-white"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-bold uppercase text-slate-500 mb-1.5">Mot de passe</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Entrez votre mot de passe"
                autoComplete="current-password"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3b6e36] text-sm transition-all bg-white/70 focus:bg-white"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 transition-colors"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              role="alert"
              className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-700 text-center shadow-sm"
            >
              {error}
            </motion.div>
          )}

          <motion.button
            id="btn-login"
            whileHover={isDisabled ? undefined : { scale: 1.02 }}
            whileTap={isDisabled ? undefined : { scale: 0.97 }}
            type="submit"
            disabled={isDisabled}
            className="w-full py-3 px-4 rounded-xl font-bold text-white bg-[#3b6e36] hover:bg-[#2d5a27] disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200 shadow-lg shadow-emerald-900/20 text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            {isChecking ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            {lockedSecondsLeft > 0
              ? `Verrouillé (${lockedSecondsLeft}s)`
              : isChecking ? 'Vérification…' : 'Se Connecter'}
          </motion.button>
        </motion.form>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-6 pt-4 border-t border-slate-100 text-center"
        >
          <p className="mt-3 text-[11px] text-slate-400">
            Fidélité &copy; {new Date().getFullYear()} - Application de Gestion Paroissiale
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
};
