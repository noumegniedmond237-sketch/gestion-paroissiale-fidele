import React, { useState } from 'react';
import { Lock, User as UserIcon, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';

interface LoginScreenProps {
  onLoginSuccess: () => void;
  triggerNotification: (message: string, type?: 'success' | 'danger' | 'warning' | 'info') => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLoginSuccess,
  triggerNotification,
}) => {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim() === 'admin' && password === 'admin') {
      setError('');
      onLoginSuccess();
      triggerNotification("Connexion réussie ! Bienvenue dans l'application Fidélité.", 'success');
    } else {
      setError('Identifiants incorrects (Compte démo: admin / admin)');
      triggerNotification('Identifiants de connexion incorrects', 'danger');
    }
  };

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
            <div className="logo ring-4 ring-white/80 dark:ring-slate-700/80 shadow-lg">
              <img 
                src="https://res.cloudinary.com/dijdlwwhc/image/upload/v1783952109/background_cmimsb.jpg" 
                alt="Logo Paroissial" 
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>
          <motion.h2 
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-2xl font-black tracking-tight text-slate-800 dark:text-slate-100 font-sans mt-3"
          >
            Espace Paroissial
          </motion.h2>
          <motion.p
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.25 }}
            className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1"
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
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">Identifiant Admin</label>
            <div className="relative">
              <UserIcon className="absolute left-3.5 top-3 h-4 w-4 text-slate-400 dark:text-slate-500" />
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Entrez votre identifiant"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#3b6e36] text-sm transition-all bg-white/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1.5">Mot de passe</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400 dark:text-slate-500" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Entrez votre mot de passe"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#3b6e36] text-sm transition-all bg-white/70 dark:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-3 bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 rounded-xl text-xs font-bold text-rose-700 dark:text-rose-300 text-center shadow-2xs"
            >
              {error}
            </motion.div>
          )}

          <motion.button
            id="btn-login"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            type="submit"
            className="w-full py-3 px-4 rounded-xl font-bold text-white bg-[#3b6e36] hover:bg-[#2d5a27] transition-all duration-200 shadow-lg shadow-emerald-900/20 text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4" />
            Se Connecter
          </motion.button>
        </motion.form>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-700 text-center"
        >
          <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">
            Accès de démonstration : <strong className="text-slate-700 dark:text-slate-300">admin</strong> / <strong className="text-slate-700 dark:text-slate-300">admin</strong>
          </p>
          <p className="mt-3 text-[11px] text-slate-400 dark:text-slate-500">
            Fidélité &copy; {new Date().getFullYear()} - Application de Gestion Paroissiale
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
};

