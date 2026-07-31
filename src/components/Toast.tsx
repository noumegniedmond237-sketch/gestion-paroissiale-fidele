import React from 'react';
import { X, CheckCircle2, AlertTriangle, Info, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AppNotification } from '../types';

interface ToastProps {
  notification: AppNotification | null;
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ notification, onClose }) => {
  const bgColors = {
    success: 'bg-emerald-800 dark:bg-emerald-900 text-white shadow-emerald-900/20 border-emerald-700/50 dark:border-emerald-700',
    danger: 'bg-rose-700 dark:bg-rose-900 text-white shadow-rose-900/20 border-rose-600/50 dark:border-rose-700',
    warning: 'bg-amber-600 dark:bg-amber-700 text-white shadow-amber-900/20 border-amber-500/50 dark:border-amber-600',
    info: 'bg-sky-700 dark:bg-sky-900 text-white shadow-sky-900/20 border-sky-600/50 dark:border-sky-700',
  };

  const Icons = {
    success: CheckCircle2,
    danger: AlertCircle,
    warning: AlertTriangle,
    info: Info,
  };

  return (
    <AnimatePresence>
      {notification && (
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.9, x: 20 }}
          animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
          exit={{ opacity: 0, y: -20, scale: 0.9, x: 20 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl border backdrop-blur-md max-w-md ${bgColors[notification.type]}`}
        >
          {React.createElement(Icons[notification.type] || Info, { className: "h-5 w-5 shrink-0" })}
          <span className="text-sm font-semibold tracking-wide">{notification.message}</span>
          <motion.button 
            whileHover={{ scale: 1.15, rotate: 90 }}
            whileTap={{ scale: 0.9 }}
            onClick={onClose}
            className="ml-auto p-1 rounded-lg hover:bg-white/20 transition-colors"
            aria-label="Fermer la notification"
          >
            <X className="h-4 w-4" />
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

