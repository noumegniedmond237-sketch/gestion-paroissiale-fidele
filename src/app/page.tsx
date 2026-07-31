'use client';

import React, { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import { Fidele, Offrande, Groupe, SainteCene, AppNotification } from '../types';
import { 
  DEFAULT_FIDELES, 
  DEFAULT_OFFRANDES, 
  DEFAULT_GROUPES, 
  DEFAULT_SAINTE_CENE,
  generateMatricule
} from '../lib/initialData';

import { Sidebar } from '../components/Sidebar';
import { LoginScreen } from '../components/LoginScreen';
import { Toast } from '../components/Toast';
import { HeaderQuickSearch } from '../components/HeaderQuickSearch';
import { ThemeToggle } from '../components/ThemeToggle';

import { DashboardView } from '../components/DashboardView';
import { FidelesView } from '../components/FidelesView';
import { GroupesView } from '../components/GroupesView';
import { OffrandesView } from '../components/OffrandesView';
import { SainteCeneView } from '../components/SainteCeneView';
import { ReportsView } from '../components/ReportsView';
import { SettingsView } from '../components/SettingsView';

export default function ParoisseApp() {
  // Authentication & Navigation
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // App Datasets State
  const [fideles, setFideles] = useState<Fidele[]>([]);
  const [offrandes, setOffrandes] = useState<Offrande[]>([]);
  const [groupes, setGroupes] = useState<Groupe[]>([]);
  const [sainteCene, setSainteCene] = useState<SainteCene[]>([]);

  // UI Modals State
  const [isAddFideleModalOpen, setIsAddFideleModalOpen] = useState(false);

  // Toast Notification State
  const [notification, setNotification] = useState<AppNotification | null>(null);

  const triggerNotification = (message: string, type: 'success' | 'danger' | 'warning' | 'info' = 'success') => {
    setNotification({ message, type });
  };

  // Load state from localStorage on initial render
  useEffect(() => {
    try {
      const savedAuth = localStorage.getItem("fidelite_isLoggedIn");
      if (savedAuth === "true") {
        setIsLoggedIn(true);
      }

      const savedData = localStorage.getItem("appData");
      if (savedData) {
        const parsed = JSON.parse(savedData);
        setFideles(parsed.fideles || DEFAULT_FIDELES);
        setOffrandes(parsed.offrandes || DEFAULT_OFFRANDES);
        setGroupes(parsed.groupes || DEFAULT_GROUPES);
        setSainteCene(parsed.sainteCene || DEFAULT_SAINTE_CENE);
      } else {
        setFideles(DEFAULT_FIDELES);
        setOffrandes(DEFAULT_OFFRANDES);
        setGroupes(DEFAULT_GROUPES);
        setSainteCene(DEFAULT_SAINTE_CENE);
      }
    } catch (e) {
      console.error("Erreur lors du chargement des données:", e);
      setFideles(DEFAULT_FIDELES);
      setOffrandes(DEFAULT_OFFRANDES);
      setGroupes(DEFAULT_GROUPES);
      setSainteCene(DEFAULT_SAINTE_CENE);
    }
  }, []);

  // Sync state changes to localStorage
  const saveAppDataToStorage = (
    newFideles: Fidele[],
    newOffrandes: Offrande[],
    newGroupes: Groupe[],
    newSainteCene: SainteCene[]
  ) => {
    try {
      localStorage.setItem("appData", JSON.stringify({
        fideles: newFideles,
        offrandes: newOffrandes,
        groupes: newGroupes,
        sainteCene: newSainteCene
      }));
    } catch (e) {
      console.error("Erreur de sauvegarde locale:", e);
    }
  };

  // Auto-dismiss toast after 4 seconds
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Auth Functions
  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
    localStorage.setItem("fidelite_isLoggedIn", "true");
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    localStorage.removeItem("fidelite_isLoggedIn");
    triggerNotification("Déconnexion réussie.", "info");
  };

  // Fidele CRUD Handlers
  const handleAddFidele = (newFideleData: Omit<Fidele, 'id' | 'matricule'>) => {
    const newId = fideles.length > 0 ? Math.max(...fideles.map(f => f.id)) + 1 : 1;
    const matricule = generateMatricule(fideles.length);

    const created: Fidele = {
      ...newFideleData,
      id: newId,
      matricule
    };

    const updated = [created, ...fideles];
    setFideles(updated);
    saveAppDataToStorage(updated, offrandes, groupes, sainteCene);
    triggerNotification(`Fidèle ${created.nom} ${created.prenom} créé (${created.matricule}).`, 'success');
  };

  const handleEditFidele = (updatedFidele: Fidele) => {
    const updatedList = fideles.map(f => f.id === updatedFidele.id ? updatedFidele : f);
    setFideles(updatedList);
    saveAppDataToStorage(updatedList, offrandes, groupes, sainteCene);
  };

  const handleDeleteFidele = (id: number) => {
    const fidel = fideles.find(f => f.id === id);
    if (!fidel) return;

    if (window.confirm(`Êtes-vous sûr de vouloir supprimer ${fidel.nom} ${fidel.prenom} ?`)) {
      const updatedList = fideles.filter(f => f.id !== id);
      setFideles(updatedList);

      // Clean up from groups
      const updatedGroups = groupes.map(g => ({
        ...g,
        membres: g.membres.filter(mId => mId !== id)
      }));
      setGroupes(updatedGroups);

      saveAppDataToStorage(updatedList, offrandes, updatedGroups, sainteCene);
      triggerNotification(`Fidèle ${fidel.nom} supprimé.`, 'info');
    }
  };

  // Offrande CRUD Handlers
  const handleAddOffrande = (newOffrandeData: Omit<Offrande, 'id'>) => {
    const newId = offrandes.length > 0 ? Math.max(...offrandes.map(o => o.id)) + 1 : 1;
    const created: Offrande = { ...newOffrandeData, id: newId };

    const updated = [...offrandes, created];
    setOffrandes(updated);
    saveAppDataToStorage(fideles, updated, groupes, sainteCene);
  };

  const handleDeleteOffrande = (id: number) => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer cette ligne d'offrande ?")) {
      const updated = offrandes.filter(o => o.id !== id);
      setOffrandes(updated);
      saveAppDataToStorage(fideles, updated, groupes, sainteCene);
      triggerNotification("Ligne d'offrande supprimée.", 'info');
    }
  };

  // Groupes CRUD Handlers
  const handleCreateGroup = (newGroupData: Omit<Groupe, 'id' | 'membres'>) => {
    const newId = groupes.length > 0 ? Math.max(...groupes.map(g => g.id)) + 1 : 1;
    const created: Groupe = { ...newGroupData, id: newId, membres: [] };

    const updated = [...groupes, created];
    setGroupes(updated);
    saveAppDataToStorage(fideles, offrandes, updated, sainteCene);
  };

  const handleEditGroup = (updatedGroup: Groupe) => {
    const updated = groupes.map(g => g.id === updatedGroup.id ? updatedGroup : g);
    setGroupes(updated);
    saveAppDataToStorage(fideles, offrandes, updated, sainteCene);
  };

  const handleDeleteGroup = (groupId: number) => {
    const g = groupes.find(x => x.id === groupId);
    if (!g) return;

    if (window.confirm(`Supprimer définitivement le groupe "${g.nom}" ?`)) {
      const updated = groupes.filter(x => x.id !== groupId);
      setGroupes(updated);
      saveAppDataToStorage(fideles, offrandes, updated, sainteCene);
      triggerNotification(`Groupe "${g.nom}" supprimé.`, 'info');
    }
  };

  const handleAddMemberToGroup = (groupId: number, fideleId: number) => {
    const updated = groupes.map(g => {
      if (g.id === groupId && !g.membres.includes(fideleId)) {
        return { ...g, membres: [...g.membres, fideleId] };
      }
      return g;
    });
    setGroupes(updated);
    saveAppDataToStorage(fideles, offrandes, updated, sainteCene);
  };

  const handleRemoveMemberFromGroup = (groupId: number, fideleId: number) => {
    const updated = groupes.map(g => {
      if (g.id === groupId) {
        return { ...g, membres: g.membres.filter(id => id !== fideleId) };
      }
      return g;
    });
    setGroupes(updated);
    saveAppDataToStorage(fideles, offrandes, updated, sainteCene);
  };

  // Sainte Cène Handlers
  const handleAddSainteCene = (newSCData: Omit<SainteCene, 'id'>) => {
    const newId = sainteCene.length > 0 ? Math.max(...sainteCene.map(sc => sc.id)) + 1 : 1;
    const created: SainteCene = { ...newSCData, id: newId };

    const updated = [...sainteCene, created];
    setSainteCene(updated);
    saveAppDataToStorage(fideles, offrandes, groupes, updated);
  };

  const handleDeleteSainteCene = (id: number) => {
    if (window.confirm("Supprimer ce registre de Sainte Cène ?")) {
      const updated = sainteCene.filter(sc => sc.id !== id);
      setSainteCene(updated);
      saveAppDataToStorage(fideles, offrandes, groupes, updated);
      triggerNotification("Registre supprimé.", 'info');
    }
  };

  // Backup Data Handlers
  const handleRestoreData = (restored: { fideles: Fidele[]; offrandes: Offrande[]; groupes: Groupe[]; sainteCene: SainteCene[] }) => {
    setFideles(restored.fideles);
    setOffrandes(restored.offrandes);
    setGroupes(restored.groupes);
    setSainteCene(restored.sainteCene);
    saveAppDataToStorage(restored.fideles, restored.offrandes, restored.groupes, restored.sainteCene);
  };

  const handleResetToDefaults = () => {
    setFideles(DEFAULT_FIDELES);
    setOffrandes(DEFAULT_OFFRANDES);
    setGroupes(DEFAULT_GROUPES);
    setSainteCene(DEFAULT_SAINTE_CENE);
    saveAppDataToStorage(DEFAULT_FIDELES, DEFAULT_OFFRANDES, DEFAULT_GROUPES, DEFAULT_SAINTE_CENE);
    triggerNotification("Base de données réinitialisée aux valeurs par défaut.", 'info');
  };

  // If not logged in, render clean modern Login screen
  if (!isLoggedIn) {
    return (
      <>
        <Toast notification={notification} onClose={() => setNotification(null)} />
        <LoginScreen onLoginSuccess={handleLoginSuccess} triggerNotification={triggerNotification} />
      </>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-transparent font-sans text-slate-800 dark:text-slate-100">

      {/* Toast Notification Container */}
      <Toast notification={notification} onClose={() => setNotification(null)} />

      {/* Navigation Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isMobileMenuOpen={isMobileMenuOpen}
        setIsMobileMenuOpen={setIsMobileMenuOpen}
        handleLogout={handleLogout}
        fidelesCount={fideles.length}
        groupesCount={groupes.length}
        offrandesCount={offrandes.length}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        
        {/* Top Header Bar */}
        <header className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-700/80 px-6 py-4 flex items-center justify-between shrink-0 shadow-2xs">
          <div className="flex items-center gap-3">
            {/* Mobile Hamburger toggle */}
            <button
              id="mobile-menu-toggle"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 md:hidden"
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <div>
              <h1 className="text-lg font-black text-slate-800 dark:text-slate-100 tracking-tight capitalize">
                {activeTab === 'dashboard' && 'Tableau de Bord General'}
                {activeTab === 'fideles' && 'Gestion des Fideles & Paroissiens'}
                {activeTab === 'sainte-cene' && 'Registre de la Sainte Cene'}
                {activeTab === 'offrandes' && 'Gestion des Offrandes & Dimes'}
                {activeTab === 'groupes' && 'Groupes, Associations & Mouvements'}
                {activeTab === 'finances' && 'Rapports & Syntheses Globales'}
                {activeTab === 'settings' && 'Sauvegarde & Maintenance'}
              </h1>
              <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">Paroisse Fidelite &bull; Espace Administrateur</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <HeaderQuickSearch
              fideles={fideles}
              groupes={groupes}
              offrandes={offrandes}
              setActiveTab={setActiveTab}
            />
            <ThemeToggle />
            <span className="hidden xl:inline-flex text-xs font-bold bg-emerald-50 dark:bg-emerald-900/30 text-[#3b6e36] dark:text-emerald-300 px-3 py-1.5 rounded-xl border border-emerald-100 dark:border-emerald-800/60 shrink-0">
              Session Active (Admin)
            </span>
          </div>
        </header>

        {/* Dynamic View Tab Body */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {activeTab === 'dashboard' && (
            <DashboardView
              fideles={fideles}
              offrandes={offrandes}
              groupes={groupes}
              sainteCene={sainteCene}
              setActiveTab={setActiveTab}
              openAddFideleModal={() => { setActiveTab('fideles'); setIsAddFideleModalOpen(true); }}
            />
          )}

          {activeTab === 'fideles' && (
            <FidelesView
              fideles={fideles}
              offrandes={offrandes}
              groupes={groupes}
              onAddFidele={handleAddFidele}
              onEditFidele={handleEditFidele}
              onDeleteFidele={handleDeleteFidele}
              isAddModalOpen={isAddFideleModalOpen}
              setIsAddModalOpen={setIsAddFideleModalOpen}
              triggerNotification={triggerNotification}
            />
          )}

          {activeTab === 'groupes' && (
            <GroupesView
              groupes={groupes}
              fideles={fideles}
              onCreateGroup={handleCreateGroup}
              onEditGroup={handleEditGroup}
              onDeleteGroup={handleDeleteGroup}
              onAddMemberToGroup={handleAddMemberToGroup}
              onRemoveMemberFromGroup={handleRemoveMemberFromGroup}
              triggerNotification={triggerNotification}
            />
          )}

          {activeTab === 'offrandes' && (
            <OffrandesView
              offrandes={offrandes}
              fideles={fideles}
              onAddOffrande={handleAddOffrande}
              onDeleteOffrande={handleDeleteOffrande}
              triggerNotification={triggerNotification}
            />
          )}

          {activeTab === 'sainte-cene' && (
            <SainteCeneView
              sainteCene={sainteCene}
              fideles={fideles}
              groupes={groupes}
              onAddSainteCene={handleAddSainteCene}
              onDeleteSainteCene={handleDeleteSainteCene}
              triggerNotification={triggerNotification}
            />
          )}

          {activeTab === 'finances' && (
            <ReportsView
              fideles={fideles}
              offrandes={offrandes}
              groupes={groupes}
              sainteCene={sainteCene}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              fideles={fideles}
              offrandes={offrandes}
              groupes={groupes}
              sainteCene={sainteCene}
              onRestoreData={handleRestoreData}
              onResetToDefaults={handleResetToDefaults}
              triggerNotification={triggerNotification}
            />
          )}
        </main>

      </div>
    </div>
  );
}
