import React from 'react';
import { 
  BarChart3, 
  User, 
  Church, 
  DollarSign, 
  Users, 
  FileSpreadsheet, 
  Settings, 
  LogOut
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (open: boolean) => void;
  handleLogout: () => void;
  fidelesCount: number;
  groupesCount: number;
  offrandesCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isMobileMenuOpen,
  setIsMobileMenuOpen,
  handleLogout,
  fidelesCount,
  groupesCount,
  offrandesCount,
}) => {
  const [isConfirmLogoutOpen, setIsConfirmLogoutOpen] = React.useState(false);

  const navItems = [
    { id: 'dashboard', label: 'Tableau de Bord', icon: BarChart3 },
    { id: 'fideles', label: 'Gestion des Fidèles', icon: User, badge: fidelesCount },
    { id: 'sainte-cene', label: 'Sainte Cène', icon: Church },
    { id: 'offrandes', label: 'Offrandes & Dîmes', icon: DollarSign, badge: offrandesCount },
    { id: 'groupes', label: 'Groupes & Mouvements', icon: Users, badge: groupesCount },
    { id: 'finances', label: 'Rapports & Synthèses', icon: FileSpreadsheet },
    { id: 'settings', label: 'Sauvegarde & Données', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-xs md:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar Container */}
      <aside className={`sidebar dark:border-r dark:border-slate-800 flex flex-col shrink-0 p-5 fixed md:static inset-y-0 left-0 z-40 w-64 transform ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 transition-transform duration-300 ease-in-out`}>
        
        {/* Brand Header */}
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="text-center mb-6"
        >
          <div className="logo-container">
            <motion.div 
              whileHover={{ scale: 1.05, rotate: 2 }}
              whileTap={{ scale: 0.95 }}
              className="logo cursor-pointer"
            >
              <img 
                src="https://res.cloudinary.com/dijdlwwhc/image/upload/v1783952109/background_cmimsb.jpg" 
                alt="Logo Paroissial" 
                className="w-full h-full object-cover"
              />
            </motion.div>
          </div>
          <h5 className="font-extrabold text-lg text-slate-800 dark:text-slate-100 tracking-tight">Fidélité</h5>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Gestion Paroissiale</p>
        </motion.div>

        {/* Navigation items */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto pr-1">
          {navItems.map((item, index) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <motion.button
                key={item.id}
                id={`tab-${item.id}`}
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.05 * index }}
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between nav-link relative overflow-hidden ${isActive ? 'active' : ''}`}
              >
                <div className="flex items-center gap-3 z-10">
                  <Icon className={`h-4 w-4 shrink-0 transition-colors duration-200 ${isActive ? 'text-[#3b6e36] dark:text-emerald-300' : 'text-slate-400 dark:text-slate-500'}`} />
                  <span className="text-xs font-semibold">{item.label}</span>
                </div>
                {item.badge !== undefined && item.badge > 0 && (
                  <motion.span 
                    layout
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full z-10 ${isActive ? 'bg-[#3b6e36] dark:bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}
                  >
                    {item.badge}
                  </motion.span>
                )}
                {isActive && (
                  <motion.div
                    layoutId="activeTabIndicator"
                    className="absolute inset-0 bg-[#edf7eb] dark:bg-emerald-900/30 border-l-4 border-[#3b6e36] dark:border-emerald-400 rounded-xl -z-0"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
              </motion.button>
            );
          })}
        </nav>

        {/* Sidebar Footer with Logout */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-700 mt-auto">
          <motion.button
            id="logoutBtn"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setIsConfirmLogoutOpen(true)}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:hover:bg-rose-900/50 dark:text-rose-300 transition-all duration-200 cursor-pointer shadow-2xs"
          >
            <LogOut className="h-4 w-4" />
            Déconnexion
          </motion.button>
        </div>

      </aside>

      {/* Confirmation Modal de Déconnexion */}
      <AnimatePresence>
        {isConfirmLogoutOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div 
              initial={{ opacity: 0, scale: 0.92, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden p-6 text-center space-y-4 border border-slate-100 dark:border-slate-700"
            >
              <div className="mx-auto w-12 h-12 bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-300 rounded-full flex items-center justify-center">
                <LogOut className="h-6 w-6" />
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-slate-800 dark:text-slate-100">
                  Confirmer la Déconnexion
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Êtes-vous sûr de vouloir vous déconnecter de la plateforme Fidélité ?
                </p>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsConfirmLogoutOpen(false)}
                  className="flex-1 py-2.5 rounded-xl font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-xs transition-colors cursor-pointer"
                >
                  Annuler
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => {
                    setIsConfirmLogoutOpen(false);
                    handleLogout();
                  }}
                  className="flex-1 py-2.5 rounded-xl font-bold text-white bg-rose-600 hover:bg-rose-700 text-xs transition-all shadow-md cursor-pointer"
                >
                  Se déconnecter
                </motion.button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

