import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  X,
  Phone,
  MapPin,
  Calendar,
  Coins,
  Users,
  Copy,
  Check,
  ChevronRight,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Fidele, Offrande, Groupe } from '../types';
import { calculateAge } from '../lib/initialData';

interface HeaderQuickSearchProps {
  fideles: Fidele[];
  groupes: Groupe[];
  offrandes: Offrande[];
  setActiveTab: (tab: string) => void;
}

export const HeaderQuickSearch: React.FC<HeaderQuickSearchProps> = ({
  fideles,
  groupes,
  offrandes,
  setActiveTab,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [selectedFidele, setSelectedFidele] = useState<Fidele | null>(null);
  const [copiedMatricule, setCopiedMatricule] = useState(false);

  // Badge clavier adapté à l'OS (⌘ sous macOS, Ctrl ailleurs)
  const isMac = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform || navigator.userAgent);
  const shortcutLabel = isMac ? '⌘K' : 'Ctrl K';
  
  const searchInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Global Keyboard listener for Cmd+K / Ctrl+K and Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setIsOpen(true);
      } else if (e.key === 'Escape') {
        setIsOpen(false);
        if (selectedFidele) {
          setSelectedFidele(null);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedFidele]);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter fideles based on nom, prenom, matricule
  const searchResults = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return [];

    return fideles.filter(f => {
      const nom = (f.nom || '').toLowerCase();
      const prenom = (f.prenom || '').toLowerCase();
      const matricule = (f.matricule || '').toLowerCase();
      const fullName1 = `${nom} ${prenom}`;
      const fullName2 = `${prenom} ${nom}`;

      return (
        matricule.includes(term) ||
        nom.includes(term) ||
        prenom.includes(term) ||
        fullName1.includes(term) ||
        fullName2.includes(term)
      );
    }).slice(0, 7); // Limiter à 7 résultats dans le menu déroulant
  }, [searchTerm, fideles]);

  const handleSelectFidele = (fidele: Fidele) => {
    setSelectedFidele(fidele);
    setIsOpen(false);
    setSearchTerm(''); // réouvrir la recherche ne doit pas resservir d'anciens résultats
  };

  const copyMatricule = (matricule: string) => {
    navigator.clipboard
      .writeText(matricule)
      .then(() => {
        setCopiedMatricule(true);
        setTimeout(() => setCopiedMatricule(false), 2000);
      })
      .catch(() => {
        console.warn('[QuickSearch] Copie presse-papiers indisponible (contexte non sécurisé).');
      });
  };

  const getQualiteBadge = (qualite: string) => {
    switch (qualite?.toLowerCase()) {
      case 'pasteur':
        return { label: 'Pasteur / Révérend', bg: 'bg-purple-100 text-purple-800 border-purple-200' };
      case 'conseiller':
        return { label: 'Conseiller', bg: 'bg-indigo-100 text-indigo-800 border-indigo-200' };
      case 'ancien':
        return { label: 'Ancien d’Église', bg: 'bg-amber-100 text-amber-800 border-amber-200' };
      case 'enfant':
        return { label: 'Enfant', bg: 'bg-rose-100 text-rose-800 border-rose-200' };
      default:
        return { label: 'Fidèle', bg: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
    }
  };

  // Groups for selected fidele
  const selectedFideleGroupes = useMemo(() => {
    if (!selectedFidele) return [];
    return groupes.filter(g => g.membres.includes(selectedFidele.id));
  }, [selectedFidele, groupes]);

  // Total Offrandes for selected fidele
  const selectedFideleTotalOffrandes = useMemo(() => {
    if (!selectedFidele) return 0;
    return offrandes
      .filter(o => o.fideleId === selectedFidele.id)
      .reduce((sum, o) => sum + (o.montant || 0), 0);
  }, [selectedFidele, offrandes]);

  return (
    <div ref={containerRef} className="relative w-full max-w-xs md:max-w-md lg:max-w-lg">
      
      {/* Input de recherche rapide */}
      <div className="relative flex items-center">
        <Search className="absolute left-3.5 h-4 w-4 text-slate-400 pointer-events-none" />
        
        <input
          id="header-quick-search-input"
          ref={searchInputRef}
          type="text"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="Recherche rapide (Nom, Prénom, Matricule)..."
          className="w-full pl-10 pr-16 py-2 bg-slate-100/90 hover:bg-slate-100 focus:bg-white text-xs font-medium text-slate-800 placeholder-slate-400 rounded-xl border border-slate-200/80 focus:border-[#3b6e36] focus:ring-2 focus:ring-[#3b6e36]/20 outline-none transition-all duration-150 shadow-sm"
        />

        <div className="absolute right-2.5 flex items-center gap-1">
          {searchTerm ? (
            <button
              id="header-search-clear-btn"
              type="button"
              onClick={() => {
                setSearchTerm('');
                setIsOpen(false);
              }}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 bg-slate-200/70 border border-slate-300/60 rounded-md">
              {shortcutLabel}
            </kbd>
          )}
        </div>
      </div>

      {/* Menu Déroulant des Résultats */}
      <AnimatePresence>
        {isOpen && searchTerm.trim() !== '' && (
          <motion.div
            id="header-search-results-dropdown"
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 right-0 top-full mt-2 z-50 bg-white rounded-2xl shadow-xl border border-slate-200/90 overflow-hidden divide-y divide-slate-100 max-h-80 overflow-y-auto"
          >
            <div className="px-3.5 py-2 bg-slate-50/80 flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <span>Résultats ({searchResults.length})</span>
              <span className="text-[10px] text-slate-400 font-normal">Cliquez pour afficher la fiche</span>
            </div>

            {searchResults.length > 0 ? (
              searchResults.map((fidele, idx) => {
                const qualiteInfo = getQualiteBadge(fidele.qualite);
                return (
                  <button
                    key={`header-search-res-${fidele.id}-${idx}`}
                    id={`fidele-search-result-${fidele.id}`}
                    onClick={() => handleSelectFidele(fidele)}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-emerald-50/60 transition-colors flex items-center justify-between group cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 shadow-sm ${
                        fidele.sexe === 'F' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-[#3b6e36]'
                      }`}>
                        {fidele.prenom?.[0] || fidele.nom?.[0] || 'F'}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-slate-800 truncate group-hover:text-[#3b6e36] transition-colors">
                            {fidele.prenom} {fidele.nom}
                          </p>
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border shrink-0 ${qualiteInfo.bg}`}>
                            {qualiteInfo.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                          <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 font-semibold text-[10px]">
                            {fidele.matricule}
                          </span>
                          {fidele.quartier && (
                            <span className="truncate">
                              &bull; {fidele.quartier}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-[#3b6e36] group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
                  </button>
                );
              })
            ) : (
              <div className="p-6 text-center text-xs text-slate-500 space-y-1">
                <p className="font-bold text-slate-700">Aucun fidèle trouvé</p>
                <p className="text-[11px] text-slate-400">
                  Aucun membre ne correspond à &quot;{searchTerm}&quot;
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Petite Carte Flottante d'Informations Principales du Fidèle */}
      <AnimatePresence>
        {selectedFidele && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div
              id="fidele-floating-card"
              initial={{ opacity: 0, scale: 0.9, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="bg-white rounded-2xl shadow-2xl border border-slate-200/90 w-full max-w-sm overflow-hidden text-slate-800 relative"
            >
              {/* Entête avec couleur thématique */}
              <div className="bg-gradient-to-r from-[#2c5328] to-[#3b6e36] p-4 text-white relative">
                <button
                  id="close-fidele-floating-card"
                  type="button"
                  onClick={() => setSelectedFidele(null)}
                  className="absolute top-3 right-3 p-1 rounded-full bg-black/20 hover:bg-black/40 text-white transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>

                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-base shadow-md border-2 border-white/30 shrink-0 ${
                    selectedFidele.sexe === 'F' ? 'bg-rose-500 text-white' : 'bg-emerald-600 text-white'
                  }`}>
                    {selectedFidele.prenom?.[0] || selectedFidele.nom?.[0] || 'F'}
                  </div>

                  <div className="min-w-0 pr-6">
                    <h3 className="text-base font-black truncate leading-tight">
                      {selectedFidele.prenom} {selectedFidele.nom}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="font-mono text-[11px] font-bold bg-white/20 backdrop-blur-sm px-2 py-0.5 rounded-md tracking-wide">
                        {selectedFidele.matricule}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyMatricule(selectedFidele.matricule)}
                        className="p-1 rounded bg-white/10 hover:bg-white/20 text-white transition-colors text-[10px] flex items-center gap-1 cursor-pointer"
                        title="Copier le matricule"
                      >
                        {copiedMatricule ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Corps de la carte avec les informations principales */}
              <div className="p-4 space-y-3.5 text-xs">
                
                {/* Badge de Qualité / Statut */}
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="text-slate-400 font-medium">Qualité Paroissiale:</span>
                  <span className={`px-2.5 py-1 rounded-lg font-bold border text-[11px] ${getQualiteBadge(selectedFidele.qualite).bg}`}>
                    {getQualiteBadge(selectedFidele.qualite).label}
                  </span>
                </div>

                {/* Grille d'infos de contact & adresse */}
                <div className="grid grid-cols-1 gap-2.5 bg-slate-50/80 p-3 rounded-xl border border-slate-100">
                  
                  {/* Téléphone */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-slate-500">
                      <Phone className="h-3.5 w-3.5 text-emerald-700" />
                      <span>Téléphone:</span>
                    </div>
                    {selectedFidele.telephone ? (
                      <a 
                        href={`tel:${selectedFidele.telephone}`} 
                        className="font-bold text-slate-800 hover:text-[#3b6e36] transition-colors"
                      >
                        {selectedFidele.telephone}
                      </a>
                    ) : (
                      <span className="text-slate-400 italic">Non renseigné</span>
                    )}
                  </div>

                  {/* Quartier / Domicile */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-slate-500">
                      <MapPin className="h-3.5 w-3.5 text-rose-500" />
                      <span>Quartier:</span>
                    </div>
                    <span className="font-bold text-slate-800">
                      {selectedFidele.quartier || 'Non renseigné'}
                    </span>
                  </div>

                  {/* Sexe & Âge */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-slate-500">
                      <Calendar className="h-3.5 w-3.5 text-blue-500" />
                      <span>Âge / Sexe:</span>
                    </div>
                    <span className="font-bold text-slate-800">
                      {selectedFidele.sexe === 'M' ? 'Masculin' : 'Féminin'} 
                      {calculateAge(selectedFidele.dateNaissance) !== null 
                        ? ` (${calculateAge(selectedFidele.dateNaissance)} ans)`
                        : ''}
                    </span>
                  </div>
                </div>

                {/* Groupes & Mouvements */}
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-slate-500 font-bold text-[11px]">
                    <Users className="h-3.5 w-3.5 text-[#3b6e36]" />
                    <span>Groupes & Mouvements ({selectedFideleGroupes.length}):</span>
                  </div>
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {selectedFideleGroupes.length > 0 ? (
                      selectedFideleGroupes.map(g => (
                        <span key={g.id} className="bg-emerald-50 text-[#3b6e36] border border-emerald-200/80 px-2 py-0.5 rounded-md text-[10px] font-bold">
                          {g.nom}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-400 text-[11px] italic">Aucun groupe rattaché</span>
                    )}
                  </div>
                </div>

                {/* Total des Contributions / Offrandes */}
                <div className="flex items-center justify-between p-2.5 bg-amber-50/70 border border-amber-200/70 rounded-xl text-amber-900">
                  <div className="flex items-center gap-2">
                    <Coins className="h-4 w-4 text-amber-600" />
                    <span className="font-bold text-[11px]">Cumul des Offrandes:</span>
                  </div>
                  <span className="font-black text-xs">
                    {selectedFideleTotalOffrandes.toLocaleString('fr-FR')} FCFA
                  </span>
                </div>

              </div>

              {/* Actions de bas de carte */}
              <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedFidele(null)}
                  className="px-3 py-2 rounded-xl text-slate-600 hover:bg-slate-200/70 text-xs font-bold transition-colors cursor-pointer"
                >
                  Fermer
                </button>

                <button
                  id="go-to-fidele-registre-btn"
                  type="button"
                  onClick={() => {
                    setSelectedFidele(null);
                    setActiveTab('fideles');
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#3b6e36] hover:bg-[#2c5328] text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
                >
                  <span>Voir dans le Registre</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
