import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Trash2,
  Eye,
  Edit,
  Download,
  Phone,
  MapPin,
  CalendarDays,
  SlidersHorizontal,
  X,
  UserCheck,
  Building2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Fidele, Offrande, Groupe, QualiteFidele } from '../types';
import { calculateAge, normalizeQuartier } from '../lib/initialData';
import { downloadTextFile, csvRow, formatMontant } from '../lib/format';
import { todayLocalISO, formatDateFr, sortByDateDesc } from '../lib/dates';
import { QUALITES_FIDELE } from '../lib/constants';
import { usePagination } from '../hooks/usePagination';
import { PaginationBar } from './PaginationBar';

interface FidelesViewProps {
  fideles: Fidele[];
  offrandes: Offrande[];
  groupes: Groupe[];
  onAddFidele: (newFidele: Omit<Fidele, 'id' | 'matricule'>) => void;
  onEditFidele: (updatedFidele: Fidele) => void;
  onDeleteFidele: (id: number) => void;
  isAddModalOpen: boolean;
  setIsAddModalOpen: (open: boolean) => void;
  triggerNotification: (message: string, type?: 'success' | 'danger' | 'warning' | 'info') => void;
}

type SortMode = 'recent' | 'nom' | 'matricule';

const EMPTY_FORM = {
  nom: '',
  prenom: '',
  sexe: 'M' as 'M' | 'F',
  dateNaissance: '',
  telephone: '',
  quartier: '',
  qualite: 'fidele' as QualiteFidele
};

export const FidelesView: React.FC<FidelesViewProps> = ({
  fideles,
  offrandes,
  groupes,
  onAddFidele,
  onEditFidele,
  onDeleteFidele,
  isAddModalOpen,
  setIsAddModalOpen,
  triggerNotification,
}) => {
  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [genderFilter, setGenderFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [quartierFilter, setQuartierFilter] = useState<string>('all');
  const [sortMode, setSortMode] = useState<SortMode>('recent');

  // Modals state
  const [selectedFideleId, setSelectedFideleId] = useState<number | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [editingFidele, setEditingFidele] = useState<Fidele | null>(null);

  // Form states for NEW Fidele
  const [newForm, setNewForm] = useState(EMPTY_FORM);

  // Fiche détail DÉRIVÉE des props (toujours à jour, pas de snapshot stale)
  const selectedFidele = useMemo(
    () => (selectedFideleId !== null ? fideles.find((f) => f.id === selectedFideleId) ?? null : null),
    [fideles, selectedFideleId]
  );

  // Quartiers uniques NORMALISÉS (évite les entrées "Bastos" / "bastos" distinctes)
  const uniqueQuartiers = useMemo(() => {
    const map = new Map<string, string>();
    fideles.forEach((f) => {
      const q = normalizeQuartier(f.quartier);
      if (q && !map.has(q.toLowerCase())) map.set(q.toLowerCase(), q);
    });
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b, 'fr'));
  }, [fideles]);

  // Filtered List (recherche trimée)
  const filteredFideles = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return fideles.filter(f => {
      const matchesSearch = !query ||
        (f.nom ?? '').toLowerCase().includes(query) ||
        (f.prenom ?? '').toLowerCase().includes(query) ||
        (f.matricule ?? '').toLowerCase().includes(query) ||
        (f.quartier ?? '').toLowerCase().includes(query) ||
        (f.telephone ?? '').toLowerCase().includes(query) ||
        (f.qualite ?? '').toLowerCase().includes(query);

      const matchesGender = genderFilter === 'all' || f.sexe === genderFilter;
      const matchesRole = roleFilter === 'all' || f.qualite === roleFilter;
      const matchesQuartier = quartierFilter === 'all' ||
        normalizeQuartier(f.quartier).toLowerCase() === quartierFilter.toLowerCase();

      return matchesSearch && matchesGender && matchesRole && matchesQuartier;
    });
  }, [fideles, searchTerm, genderFilter, roleFilter, quartierFilter]);

  // Tri configurable
  const sortedFideles = useMemo(() => {
    const list = [...filteredFideles];
    if (sortMode === 'nom') {
      list.sort((a, b) => `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`, 'fr', { sensitivity: 'base' }));
    } else if (sortMode === 'matricule') {
      list.sort((a, b) => a.matricule.localeCompare(b.matricule));
    }
    return list; // 'recent' = ordre d'insertion (nouveaux en tête)
  }, [filteredFideles, sortMode]);

  const pagination = usePagination(sortedFideles, 12);

  // Qualité finale : un mineur est TOUJOURS qualifié "enfant" (auto-qualification réparée)
  const resolveQualite = (qualiteSaisie: QualiteFidele, dateNaissance: string): QualiteFidele => {
    const age = calculateAge(dateNaissance);
    if (age !== null && age < 18) return 'enfant';
    return qualiteSaisie;
  };

  // Handle Create
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nom = newForm.nom.trim().replace(/\s+/g, ' ');
    const prenom = newForm.prenom.trim().replace(/\s+/g, ' ');
    if (!nom || !prenom) {
      triggerNotification('Le nom et le prénom sont obligatoires.', 'warning');
      return;
    }

    // Alerte doublon (non bloquante) : même nom + prénom déjà enregistré
    const doublon = fideles.find(
      (f) => f.nom.trim().toLowerCase() === nom.toLowerCase() && f.prenom.trim().toLowerCase() === prenom.toLowerCase()
    );
    if (doublon && !window.confirm(`Un fidèle « ${doublon.nom} ${doublon.prenom} » (${doublon.matricule}) existe déjà. Créer quand même une nouvelle fiche ?`)) {
      return;
    }

    onAddFidele({
      nom,
      prenom,
      sexe: newForm.sexe,
      dateNaissance: newForm.dateNaissance,
      telephone: newForm.telephone.trim(),
      quartier: normalizeQuartier(newForm.quartier),
      qualite: resolveQualite(newForm.qualite, newForm.dateNaissance)
    });

    setIsAddModalOpen(false);
    setNewForm(EMPTY_FORM);
  };

  // Handle Edit Submit — mêmes normalisations qu'à la création (trim + quartier + qualité)
  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFidele) return;
    const nom = editingFidele.nom.trim().replace(/\s+/g, ' ');
    const prenom = editingFidele.prenom.trim().replace(/\s+/g, ' ');
    if (!nom || !prenom) {
      triggerNotification('Le nom et le prénom sont obligatoires.', 'warning');
      return;
    }

    onEditFidele({
      ...editingFidele,
      nom,
      prenom,
      telephone: editingFidele.telephone.trim(),
      quartier: normalizeQuartier(editingFidele.quartier),
      qualite: resolveQualite(editingFidele.qualite, editingFidele.dateNaissance),
    });
    triggerNotification(`Fiche de ${nom} ${prenom} mise à jour.`, 'success');
    setEditingFidele(null);
  };

  // Export CSV — garde sur la liste FILTRÉE, cellules échappées
  const handleExportCSV = () => {
    if (sortedFideles.length === 0) {
      triggerNotification('Aucun fidèle ne correspond aux filtres : rien à exporter.', 'warning');
      return;
    }

    let csv = csvRow(['Matricule', 'Nom', 'Prenom', 'Sexe', 'Qualite', 'Telephone', 'Quartier', 'DateNaissance', 'Age']);
    sortedFideles.forEach(f => {
      csv += csvRow([f.matricule, f.nom, f.prenom, f.sexe, f.qualite, f.telephone, f.quartier, f.dateNaissance, calculateAge(f.dateNaissance) ?? '']);
    });

    downloadTextFile(csv, `liste_fideles_fidelite_${todayLocalISO()}.csv`, 'text/csv;charset=utf-8;', true);
    triggerNotification(`${sortedFideles.length} fidèles exportés en CSV avec succès.`, 'info');
  };

  // Données de la fiche détail
  const selectedFideleOfferings = useMemo(() => {
    if (!selectedFidele) return [];
    return sortByDateDesc(offrandes.filter(o => o.fideleId === selectedFidele.id));
  }, [selectedFidele, offrandes]);

  const selectedFideleTotalAmount = useMemo(() => {
    return selectedFideleOfferings.reduce((sum, o) => sum + o.montant, 0);
  }, [selectedFideleOfferings]);

  const selectedFideleGroups = useMemo(() => {
    if (!selectedFidele) return [];
    return groupes.filter(g => g.membres.includes(selectedFidele.id));
  }, [selectedFidele, groupes]);

  const openFiche = (f: Fidele) => {
    setSelectedFideleId(f.id);
    setIsViewModalOpen(true);
  };

  return (
    <div className="space-y-6">

      {/* Search and Toolbar */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">

        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Search Bar */}
          <div className="relative min-w-[240px] flex-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              id="searchFidele"
              type="text"
              placeholder="Rechercher par nom, matricule, téléphone, quartier..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36] text-slate-800"
            />
          </div>

          {/* Gender Filter */}
          <select
            id="filterGender"
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36] bg-white text-slate-700"
            aria-label="Filtrer par sexe"
          >
            <option value="all">Tous les Sexes</option>
            <option value="M">Masculin (H)</option>
            <option value="F">Féminin (F)</option>
          </select>

          {/* Role Filter */}
          <select
            id="filterRole"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36] bg-white text-slate-700"
            aria-label="Filtrer par rôle"
          >
            <option value="all">Tous les Rôles</option>
            <option value="pasteur">Pasteurs</option>
            <option value="conseiller">Conseillers</option>
            <option value="ancien">Anciens d'Église</option>
            <option value="fidele">Fidèles simples</option>
            <option value="enfant">Enfants</option>
          </select>

          {/* Neighborhood Filter */}
          {uniqueQuartiers.length > 0 && (
            <select
              id="filterQuartier"
              value={quartierFilter}
              onChange={(e) => setQuartierFilter(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36] bg-white text-slate-700"
              aria-label="Filtrer par quartier"
            >
              <option value="all">Tous les Quartiers</option>
              {uniqueQuartiers.map(q => (
                <option key={q} value={q}>{q}</option>
              ))}
            </select>
          )}

          {/* Sort */}
          <select
            id="sortFidele"
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36] bg-white text-slate-700"
            aria-label="Trier les fidèles"
          >
            <option value="recent">Tri : ajouts récents</option>
            <option value="nom">Tri : nom (A→Z)</option>
            <option value="matricule">Tri : matricule</option>
          </select>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleExportCSV}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-xl font-bold text-xs inline-flex items-center gap-2 transition-all border border-slate-200"
            title="Exporter en fichier Excel/CSV"
          >
            <Download className="h-4 w-4" />
            Exporter CSV
          </button>

          <button
            id="btn-add-fidele-trigger"
            onClick={() => setIsAddModalOpen(true)}
            className="bg-[#3b6e36] hover:bg-[#2d5a27] text-white px-5 py-2.5 rounded-xl font-bold text-xs inline-flex items-center gap-2 shadow-sm transition-all"
          >
            <Plus className="h-4 w-4" />
            Nouveau Fidèle
          </button>
        </div>

      </div>

      {/* Counter summary bar */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-2 font-medium">
        <span>Affichage de <strong>{sortedFideles.length}</strong> sur <strong>{fideles.length}</strong> fidèles enregistrés</span>
      </div>

      {/* Paroissiens Grid (paginée) */}
      <motion.div
        id="fidelesList"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ staggerChildren: 0.05 }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
      >
        {pagination.paged.length > 0 ? (
          pagination.paged.map((fidel) => {
            const age = calculateAge(fidel.dateNaissance);
            return (
              <motion.div
                key={fidel.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -4, transition: { duration: 0.15 } }}
                className="membre-card flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow"
              >
                <div>
                  {/* Top line with name and age tag */}
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <div>
                      <h4 className="font-extrabold text-base text-slate-800 leading-snug">{fidel.nom} {fidel.prenom}</h4>
                      <p className="text-[10px] font-mono font-bold text-[#3b6e36] uppercase bg-emerald-50 px-2 py-0.5 rounded w-fit mt-0.5">
                        {fidel.matricule}
                      </p>
                    </div>

                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
                      age !== null && age < 18
                        ? "bg-rose-100 text-rose-800"
                        : fidel.sexe === 'F'
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-800 text-white"
                    }`}>
                      {age !== null && age >= 0 ? `${age} ans` : fidel.sexe === 'F' ? 'Femme' : 'Homme'}
                    </span>
                  </div>

                  {/* Details */}
                  <div className="my-3 space-y-1.5 text-xs text-slate-600 border-t border-b border-slate-100 py-3">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-[#3b6e36]" /> Téléphone</span>
                      <strong className="text-slate-800">{fidel.telephone || "Non renseigné"}</strong>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-amber-600" /> Quartier</span>
                      <strong className="text-slate-800 capitalize">{fidel.quartier || "Non renseigné"}</strong>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 flex items-center gap-1.5"><SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" /> Qualité / Rôle</span>
                      <span className="text-[10px] font-bold uppercase text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        {QUALITES_FIDELE[fidel.qualite] ?? fidel.qualite}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="flex items-center gap-2 pt-1">
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    id={`btn-view-${fidel.id}`}
                    onClick={() => openFiche(fidel)}
                    className="flex-1 py-1.5 px-3 rounded-lg text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" /> Fiche
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    id={`btn-edit-${fidel.id}`}
                    onClick={() => setEditingFidele(fidel)}
                    className="flex-1 py-1.5 px-3 rounded-lg text-xs font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Edit className="h-3.5 w-3.5" /> Modifier
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    id={`btn-delete-${fidel.id}`}
                    onClick={() => onDeleteFidele(fidel.id)}
                    className="py-1.5 px-2.5 rounded-lg text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 transition-colors cursor-pointer"
                    title="Supprimer le fidèle"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </motion.button>
                </div>
              </motion.div>
            );
          })
        ) : (
          <div className="col-span-full py-16 text-center text-slate-400 bg-white/90 backdrop-blur-md rounded-2xl border border-slate-200 p-6">
            Aucun fidèle trouvé correspondant aux critères de recherche.
          </div>
        )}
      </motion.div>

      <PaginationBar
        currentPage={pagination.currentPage}
        totalPages={pagination.totalPages}
        pageSize={pagination.pageSize}
        totalItems={pagination.totalItems}
        rangeStart={pagination.rangeStart}
        rangeEnd={pagination.rangeEnd}
        onPageChange={pagination.setCurrentPage}
        onPageSizeChange={pagination.setPageSize}
      />

      {/* MODAL: ADD NEW FIDELE */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div id="modal-add-fidele" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden relative"
            >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-extrabold text-slate-800 text-base flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-[#3b6e36]" />
                Enregistrer un Nouveau Paroissien
              </h3>
              <button onClick={() => setIsAddModalOpen(false)} aria-label="Fermer" className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form id="addFideleForm" onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="fidel-nom" className="block text-xs font-bold uppercase text-slate-500 mb-1">Nom de famille *</label>
                  <input
                    id="fidel-nom"
                    type="text"
                    value={newForm.nom}
                    onChange={(e) => setNewForm({ ...newForm, nom: e.target.value })}
                    placeholder="Ex: Noutsa"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="fidel-prenom" className="block text-xs font-bold uppercase text-slate-500 mb-1">Prénom *</label>
                  <input
                    id="fidel-prenom"
                    type="text"
                    value={newForm.prenom}
                    onChange={(e) => setNewForm({ ...newForm, prenom: e.target.value })}
                    placeholder="Ex: Joseph"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="fidel-sexe" className="block text-xs font-bold uppercase text-slate-500 mb-1">Sexe *</label>
                  <select
                    id="fidel-sexe"
                    value={newForm.sexe}
                    onChange={(e) => setNewForm({ ...newForm, sexe: e.target.value as 'M' | 'F' })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                    required
                  >
                    <option value="M">Masculin (H)</option>
                    <option value="F">Féminin (F)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="fidel-phone" className="block text-xs font-bold uppercase text-slate-500 mb-1">Téléphone</label>
                  <input
                    id="fidel-phone"
                    type="text"
                    value={newForm.telephone}
                    onChange={(e) => setNewForm({ ...newForm, telephone: e.target.value })}
                    placeholder="Ex: +237612345678"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="fidel-birth" className="block text-xs font-bold uppercase text-slate-500 mb-1">Date de Naissance</label>
                  <input
                    id="fidel-birth"
                    type="date"
                    value={newForm.dateNaissance}
                    max={todayLocalISO()}
                    onChange={(e) => setNewForm({ ...newForm, dateNaissance: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                  />
                </div>
                <div>
                  <label htmlFor="fidel-quartier" className="block text-xs font-bold uppercase text-slate-500 mb-1">Quartier / Résidence</label>
                  <input
                    id="fidel-quartier"
                    type="text"
                    value={newForm.quartier}
                    onChange={(e) => setNewForm({ ...newForm, quartier: e.target.value })}
                    placeholder="Ex: Bastos"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="fidel-qualite" className="block text-xs font-bold uppercase text-slate-500 mb-1">Qualité / Rôle Paroissial</label>
                <select
                  id="fidel-qualite"
                  value={newForm.qualite}
                  onChange={(e) => setNewForm({ ...newForm, qualite: e.target.value as QualiteFidele })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                >
                  <option value="fidele">Fidèle simple</option>
                  <option value="pasteur">Pasteur</option>
                  <option value="conseiller">Conseiller</option>
                  <option value="ancien">Ancien d'Église</option>
                  <option value="enfant">Enfant</option>
                </select>
                <p className="text-[10px] text-slate-400 mt-1 italic">Un fidèle de moins de 18 ans est automatiquement qualifié « Enfant ».</p>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl font-bold text-slate-500 hover:bg-slate-100 text-xs transition-colors cursor-pointer"
                >
                  Annuler
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  className="px-5 py-2 rounded-xl font-bold text-white bg-[#3b6e36] hover:bg-[#2d5a27] text-xs transition-all shadow-md cursor-pointer"
                >
                  Enregistrer
                </motion.button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
      </AnimatePresence>

      {/* MODAL: EDIT FIDELE */}
      <AnimatePresence>
        {editingFidele && (
          <div id="modal-edit-fidele" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden relative"
            >
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <h3 className="font-extrabold text-slate-800 text-base flex items-center gap-2">
                  <Edit className="h-5 w-5 text-sky-600" />
                  Modifier le Paroissien ({editingFidele.matricule})
                </h3>
                <button onClick={() => setEditingFidele(null)} aria-label="Fermer" className="text-slate-400 hover:text-slate-600 transition-colors">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="edit-fidel-nom" className="block text-xs font-bold uppercase text-slate-500 mb-1">Nom *</label>
                    <input
                      id="edit-fidel-nom"
                      type="text"
                      value={editingFidele.nom}
                      onChange={(e) => setEditingFidele({ ...editingFidele, nom: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-fidel-prenom" className="block text-xs font-bold uppercase text-slate-500 mb-1">Prénom *</label>
                    <input
                      id="edit-fidel-prenom"
                      type="text"
                      value={editingFidele.prenom}
                      onChange={(e) => setEditingFidele({ ...editingFidele, prenom: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="edit-fidel-sexe" className="block text-xs font-bold uppercase text-slate-500 mb-1">Sexe</label>
                    <select
                      id="edit-fidel-sexe"
                      value={editingFidele.sexe}
                      onChange={(e) => setEditingFidele({ ...editingFidele, sexe: e.target.value as 'M' | 'F' })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                    >
                      <option value="M">Masculin</option>
                      <option value="F">Féminin</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="edit-fidel-phone" className="block text-xs font-bold uppercase text-slate-500 mb-1">Téléphone</label>
                    <input
                      id="edit-fidel-phone"
                      type="text"
                      value={editingFidele.telephone}
                      onChange={(e) => setEditingFidele({ ...editingFidele, telephone: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="edit-fidel-birth" className="block text-xs font-bold uppercase text-slate-500 mb-1">Date Naissance</label>
                    <input
                      id="edit-fidel-birth"
                      type="date"
                      value={editingFidele.dateNaissance}
                      max={todayLocalISO()}
                      onChange={(e) => setEditingFidele({ ...editingFidele, dateNaissance: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-fidel-quartier" className="block text-xs font-bold uppercase text-slate-500 mb-1">Quartier</label>
                    <input
                      id="edit-fidel-quartier"
                      type="text"
                      value={editingFidele.quartier}
                      onChange={(e) => setEditingFidele({ ...editingFidele, quartier: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="edit-fidel-qualite" className="block text-xs font-bold uppercase text-slate-500 mb-1">Qualité / Rôle</label>
                  <select
                    id="edit-fidel-qualite"
                    value={editingFidele.qualite}
                    onChange={(e) => setEditingFidele({ ...editingFidele, qualite: e.target.value as QualiteFidele })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                  >
                    <option value="fidele">Fidèle simple</option>
                    <option value="pasteur">Pasteur</option>
                    <option value="conseiller">Conseiller</option>
                    <option value="ancien">Ancien d'Église</option>
                    <option value="enfant">Enfant</option>
                  </select>
                </div>

                <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setEditingFidele(null)}
                    className="px-4 py-2 rounded-xl font-bold text-slate-500 hover:bg-slate-100 text-xs transition-colors cursor-pointer"
                  >
                    Annuler
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    className="px-5 py-2 rounded-xl font-bold text-white bg-sky-600 hover:bg-sky-700 text-xs transition-all shadow-md cursor-pointer"
                  >
                    Mettre à jour
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: VIEW FIDELE DETAILS */}
      <AnimatePresence>
        {isViewModalOpen && selectedFidele && (
          <div id="modal-view-fidele" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden relative"
            >
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <h3 className="font-extrabold text-slate-800 text-base">Fiche Personnelle du Fidèle</h3>
                <button onClick={() => setIsViewModalOpen(false)} aria-label="Fermer" className="text-slate-400 hover:text-slate-600 transition-colors">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">

                {/* Header profile */}
                <div className="text-center space-y-1">
                  <div className="mx-auto h-16 w-16 bg-emerald-50 text-[#3b6e36] rounded-full flex items-center justify-center font-extrabold text-xl shadow-inner">
                    {selectedFidele.nom.substring(0, 1)}{selectedFidele.prenom.substring(0, 1)}
                  </div>
                  <h3 className="font-black text-slate-800 text-lg">{selectedFidele.nom} {selectedFidele.prenom}</h3>
                  <span className="inline-block bg-slate-100 text-slate-600 font-mono text-[11px] font-bold px-2.5 py-0.5 rounded uppercase">
                    Matricule: {selectedFidele.matricule}
                  </span>
                </div>

                {/* Personal details */}
                <div className="space-y-2 bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs divide-y divide-slate-200/60">
                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-400 flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> Téléphone:</span>
                    <strong className="text-slate-800">{selectedFidele.telephone || "Non renseigné"}</strong>
                  </div>

                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-400 flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" /> Âge:</span>
                    <strong className="text-slate-800">
                      {selectedFidele.dateNaissance && calculateAge(selectedFidele.dateNaissance) !== null
                        ? `${formatDateFr(selectedFidele.dateNaissance)} (${calculateAge(selectedFidele.dateNaissance)} ans)`
                        : "Non renseigné"}
                    </strong>
                  </div>

                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-400 flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> Quartier:</span>
                    <strong className="text-slate-800 capitalize">{selectedFidele.quartier || "Non renseigné"}</strong>
                  </div>

                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-400 flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" /> Rôle / Qualité:</span>
                    <strong className="text-slate-800 uppercase">{QUALITES_FIDELE[selectedFidele.qualite] ?? selectedFidele.qualite}</strong>
                  </div>
                </div>

                {/* Group memberships (clés stables = id du groupe) */}
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-400 uppercase">Groupes d'appartenance:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedFideleGroups.length > 0 ? (
                      selectedFideleGroups.map(g => (
                        <span key={g.id} className="bg-emerald-50 text-[#3b6e36] border border-emerald-100 font-semibold text-xs px-2.5 py-1 rounded-lg">
                          {g.nom}
                        </span>
                      ))
                    ) : (
                      <p className="text-xs text-slate-400 italic">Inscrit dans aucun groupe</p>
                    )}
                  </div>
                </div>

                {/* Total Contributions + détail par versement */}
                <div className="bg-emerald-800 text-white p-4 rounded-xl text-center space-y-1 shadow-md">
                  <span className="text-[10px] uppercase font-bold text-emerald-200">Total Cumulé des Offrandes</span>
                  <h4 className="text-xl font-black">{formatMontant(selectedFideleTotalAmount)}</h4>
                </div>

                {selectedFideleOfferings.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-slate-400 uppercase">Détail des versements ({selectedFideleOfferings.length}) :</span>
                    <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-44 overflow-y-auto">
                      {selectedFideleOfferings.map((o) => (
                        <div key={o.id} className="flex items-center justify-between px-3 py-2 text-xs">
                          <span className="text-slate-500">
                            {formatDateFr(o.date)}
                            {o.note ? <span className="text-slate-400 italic"> — {o.note}</span> : null}
                          </span>
                          <strong className="text-emerald-800 whitespace-nowrap">{formatMontant(o.montant)}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setIsViewModalOpen(false)}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Fermer
                </motion.button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
