'use client';

import React, { useState, useEffect } from 'react';
import { Menu, X, Church } from 'lucide-react';
import { Fidele, Offrande, Groupe, SainteCene, Parametres, AppNotification, AppData, AppCounters } from '../types';
import { generateMatricule } from '../lib/initialData';
import { loadAppData, saveAppData, getDefaultData, SESSION_KEY } from '../lib/storage';

import { Sidebar } from '../components/Sidebar';
import { LoginScreen } from '../components/LoginScreen';
import { Toast } from '../components/Toast';
import { HeaderQuickSearch } from '../components/HeaderQuickSearch';
import { ErrorBoundary } from '../components/ErrorBoundary';

import { DashboardView } from '../components/DashboardView';
import { FidelesView } from '../components/FidelesView';
import { GroupesView } from '../components/GroupesView';
import { OffrandesView } from '../components/OffrandesView';
import { SainteCeneView } from '../components/SainteCeneView';
import { ReportsView } from '../components/ReportsView';
import { SettingsView } from '../components/SettingsView';

/** Écran de chargement affiché pendant l'hydratation des données locales. */
function LoadingSplash() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center space-y-4">
        <div className="mx-auto h-16 w-16 rounded-full bg-[#3b6e36] text-white flex items-center justify-center animate-pulse shadow-lg">
          <Church className="h-8 w-8" />
        </div>
        <p className="text-sm font-bold text-slate-500">Chargement de l'espace paroissial…</p>
      </div>
    </div>
  );
}

export default function ParoisseApp() {
  // Authentification & Navigation
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Flag d'hydratation : tant que les données locales ne sont pas chargées,
  // on n'affiche RIEN (évite le flash de listes vides / de déconnexion intempestive).
  const [hydrated, setHydrated] = useState(false);

  // Jeux de données applicatifs
  const [fideles, setFideles] = useState<Fidele[]>([]);
  const [offrandes, setOffrandes] = useState<Offrande[]>([]);
  const [groupes, setGroupes] = useState<Groupe[]>([]);
  const [sainteCene, setSainteCene] = useState<SainteCene[]>([]);
  const [parametres, setParametres] = useState<Parametres>({ paroisseNom: 'Paroisse Fidélité' });
  // Compteurs d'allocation d'ids (strictement monotones — aucune réutilisation d'id supprimé)
  const [counters, setCounters] = useState<AppCounters>({ fidele: 1, offrande: 1, groupe: 1, sainteCene: 1 });

  // UI Modals State
  const [isAddFideleModalOpen, setIsAddFideleModalOpen] = useState(false);

  // Toast Notification State
  const [notification, setNotification] = useState<AppNotification | null>(null);

  const triggerNotification = (message: string, type: 'success' | 'danger' | 'warning' | 'info' = 'success') => {
    setNotification({ message, type });
  };

  // ─── Chargement initial unique (validé + migré) ───────────────────────────
  useEffect(() => {
    const { data, migrated, hadCorruption, warnings } = loadAppData();
    setFideles(data.fideles);
    setOffrandes(data.offrandes);
    setGroupes(data.groupes);
    setSainteCene(data.sainteCene);
    setParametres(data.parametres);
    setCounters(data.counters);

    try {
      if (localStorage.getItem(SESSION_KEY) === 'true') setIsLoggedIn(true);
    } catch { /* stockage indisponible */ }

    if (hadCorruption) {
      setNotification({
        message: "Les données locales étaient corrompues : une copie de secours a été conservée et la base a été réinitialisée.",
        type: 'danger',
      });
    } else if (migrated) {
      setNotification({ message: "Vos données ont été migrées vers le nouveau format (v3).", type: 'info' });
    } else if (warnings.length > 0) {
      setNotification({ message: warnings[0], type: 'warning' });
    }

    setHydrated(true);
  }, []);

  // ─── Persistance automatique (source unique) ──────────────────────────────
  // Toute mutation d'état est écrite en localStorage, debouncée : plus aucun
  // handler n'a à penser à sauvegarder — les oublis sont impossibles.
  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      const ok = saveAppData({ fideles, offrandes, groupes, sainteCene, parametres, counters });
      if (!ok) {
        setNotification({
          message: "⚠️ Échec de la sauvegarde locale (stockage plein ou indisponible). Exportez une sauvegarde JSON !",
          type: 'danger',
        });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [fideles, offrandes, groupes, sainteCene, parametres, counters, hydrated]);

  // Auto-dismiss toast after 4 seconds
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // ─── Authentification ─────────────────────────────────────────────────────
  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
    try { localStorage.setItem(SESSION_KEY, 'true'); } catch { /* noop */ }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    try { localStorage.removeItem(SESSION_KEY); } catch { /* noop */ }
    triggerNotification("Déconnexion réussie.", "info");
  };

  // ─── CRUD Fidèles ─────────────────────────────────────────────────────────
  /**
   * Alloue un identifiant via les compteurs STRICTEMENT monotones persistés.
   * Un id alloué n'est jamais réutilisé, même après suppression de sa fiche
   * (intégrité des matricules et des références historiques garantie).
   */
  const allocateId = (kind: keyof AppCounters): number => {
    const id = counters[kind];
    setCounters((prev) => ({ ...prev, [kind]: prev[kind] + 1 }));
    return id;
  };

  const handleAddFidele = (newFideleData: Omit<Fidele, 'id' | 'matricule'>) => {
    const newId = allocateId('fidele');
    const created: Fidele = { ...newFideleData, id: newId, matricule: generateMatricule(newId) };
    setFideles([created, ...fideles]);
    triggerNotification(`Fidèle ${created.nom} ${created.prenom} créé (${created.matricule}).`, 'success');
  };

  const handleEditFidele = (updatedFidele: Fidele) => {
    setFideles(fideles.map((f) => (f.id === updatedFidele.id ? updatedFidele : f)));
  };

  const handleDeleteFidele = (id: number) => {
    const fidel = fideles.find((f) => f.id === id);
    if (!fidel) return;

    const nbOffrandes = offrandes.filter((o) => o.fideleId === id).length;
    const nbPresences = sainteCene.filter((sc) => sc.participants.some((p) => p.fideleId === id)).length;

    const consequences =
      (nbOffrandes > 0 || nbPresences > 0)
        ? `\n\nSon historique (${nbOffrandes} offrande(s), ${nbPresences} communion(s)) sera conservé à titre d'archive. Il sera retiré de ses groupes.`
        : '';

    if (window.confirm(`Êtes-vous sûr de vouloir supprimer ${fidel.nom} ${fidel.prenom} ?${consequences}`)) {
      setFideles(fideles.filter((f) => f.id !== id));
      // Purge référentielle : le fidèle quitte tous ses groupes.
      // Les offrandes/registres historiques conservent leur snapshot d'identité.
      setGroupes(groupes.map((g) => ({ ...g, membres: g.membres.filter((mId) => mId !== id) })));
      triggerNotification(`Fidèle ${fidel.nom} ${fidel.prenom} supprimé.`, 'info');
    }
  };

  // ─── CRUD Offrandes ───────────────────────────────────────────────────────
  const handleAddOffrande = (newOffrandeData: Omit<Offrande, 'id'>) => {
    const created: Offrande = { ...newOffrandeData, id: allocateId('offrande') };
    setOffrandes([...offrandes, created]);
  };

  const handleDeleteOffrande = (id: number) => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer cette ligne d'offrande ?")) {
      setOffrandes(offrandes.filter((o) => o.id !== id));
      triggerNotification("Ligne d'offrande supprimée.", 'info');
    }
  };

  // ─── CRUD Groupes ─────────────────────────────────────────────────────────
  const handleCreateGroup = (newGroupData: Omit<Groupe, 'id' | 'membres'>) => {
    const created: Groupe = { ...newGroupData, id: allocateId('groupe'), membres: [] };
    setGroupes([...groupes, created]);
  };

  const handleEditGroup = (updatedGroup: Groupe) => {
    setGroupes(groupes.map((g) => (g.id === updatedGroup.id ? updatedGroup : g)));
  };

  const handleDeleteGroup = (groupId: number) => {
    const g = groupes.find((x) => x.id === groupId);
    if (!g) return;

    if (window.confirm(`Supprimer définitivement le groupe "${g.nom}" ? (${g.membres.length} membre(s) seront désaffectés)`)) {
      setGroupes(groupes.filter((x) => x.id !== groupId));
      triggerNotification(`Groupe "${g.nom}" supprimé.`, 'info');
    }
  };

  const handleAddMemberToGroup = (groupId: number, fideleId: number) => {
    setGroupes(groupes.map((g) =>
      g.id === groupId && !g.membres.includes(fideleId)
        ? { ...g, membres: [...g.membres, fideleId] }
        : g
    ));
  };

  const handleRemoveMemberFromGroup = (groupId: number, fideleId: number) => {
    setGroupes(groupes.map((g) =>
      g.id === groupId
        ? { ...g, membres: g.membres.filter((id) => id !== fideleId) }
        : g
    ));
  };

  // ─── Sainte Cène ──────────────────────────────────────────────────────────
  const handleAddSainteCene = (newSCData: Omit<SainteCene, 'id'>) => {
    const created: SainteCene = { ...newSCData, id: allocateId('sainteCene') };
    setSainteCene([...sainteCene, created]);
  };

  const handleDeleteSainteCene = (id: number) => {
    if (window.confirm("Supprimer ce registre de Sainte Cène ?")) {
      setSainteCene(sainteCene.filter((sc) => sc.id !== id));
      triggerNotification("Registre supprimé.", 'info');
    }
  };

  // ─── Paramètres & Sauvegarde ──────────────────────────────────────────────
  const handleRestoreData = (restored: AppData) => {
    setFideles(restored.fideles);
    setOffrandes(restored.offrandes);
    setGroupes(restored.groupes);
    setSainteCene(restored.sainteCene);
    setParametres(restored.parametres);
    setCounters(restored.counters);
  };

  const handleResetToDefaults = () => {
    const defaults = getDefaultData();
    setFideles(defaults.fideles);
    setOffrandes(defaults.offrandes);
    setGroupes(defaults.groupes);
    setSainteCene(defaults.sainteCene);
    setParametres(defaults.parametres);
    setCounters(defaults.counters);
    triggerNotification("Base de données réinitialisée aux valeurs de démonstration.", 'info');
  };

  const handleSaveParametres = (newParams: Parametres) => {
    setParametres(newParams);
    triggerNotification("Paramètres de la paroisse enregistrés.", 'success');
  };

  // ─── Rendu ────────────────────────────────────────────────────────────────
  if (!hydrated) {
    return <LoadingSplash />;
  }

  if (!isLoggedIn) {
    return (
      <>
        <Toast notification={notification} onClose={() => setNotification(null)} />
        <LoginScreen onLoginSuccess={handleLoginSuccess} triggerNotification={triggerNotification} />
      </>
    );
  }

  const TAB_TITLES: Record<string, string> = {
    dashboard: 'Tableau de Bord Général',
    fideles: 'Gestion des Fidèles & Paroissiens',
    'sainte-cene': 'Registre de la Sainte Cène',
    offrandes: 'Gestion des Offrandes & Dîmes',
    groupes: 'Groupes, Associations & Mouvements',
    finances: 'Rapports & Synthèses Globales',
    settings: 'Sauvegarde, Paramètres & Sécurité',
  };

  return (
    <div className="flex h-screen overflow-hidden bg-transparent font-sans text-slate-800">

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
        <header className="bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-6 py-4 flex items-center justify-between shrink-0 shadow-sm">
          <div className="flex items-center gap-3">
            {/* Mobile Hamburger toggle */}
            <button
              id="mobile-menu-toggle"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 md:hidden"
              aria-label="Ouvrir le menu de navigation"
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <div>
              <h1 className="text-lg font-black text-slate-800 tracking-tight">
                {TAB_TITLES[activeTab] ?? 'Tableau de Bord'}
              </h1>
              <p className="text-xs text-slate-400 font-medium">{parametres.paroisseNom} &bull; Espace Administrateur</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <HeaderQuickSearch
              fideles={fideles}
              groupes={groupes}
              offrandes={offrandes}
              setActiveTab={setActiveTab}
            />
            <span className="hidden xl:inline-flex text-xs font-bold bg-emerald-50 text-[#3b6e36] px-3 py-1.5 rounded-xl border border-emerald-100 shrink-0">
              Session Active (Admin)
            </span>
          </div>
        </header>

        {/* Dynamic View Tab Body */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <ErrorBoundary>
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
                parametres={parametres}
                triggerNotification={triggerNotification}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                fideles={fideles}
                offrandes={offrandes}
                groupes={groupes}
                sainteCene={sainteCene}
                parametres={parametres}
                counters={counters}
                onRestoreData={handleRestoreData}
                onResetToDefaults={handleResetToDefaults}
                onSaveParametres={handleSaveParametres}
                triggerNotification={triggerNotification}
              />
            )}
          </ErrorBoundary>
        </main>

      </div>
    </div>
  );
}
