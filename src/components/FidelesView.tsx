import React, { useState, useMemo } from 'react';
import { 
  User, 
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
  Check,
  UserCheck,
  Building2,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Fidele, Offrande, Groupe } from '../types';
import { calculateAge, generateMatricule, downloadCSV } from '../lib/initialData';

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

  // Modals state
  const [selectedFidele, setSelectedFidele] = useState<Fidele | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [editingFidele, setEditingFidele] = useState<Fidele | null>(null);

  // Form states for NEW Fidele
  const [newForm, setNewForm] = useState({
    nom: '',
    prenom: '',
    sexe: 'M' as 'M' | 'F',
    dateNaissance: '',
    telephone: '',
    quartier: '',
    qualite: 'fidele'
  });

  // Extract list of unique neighborhoods
  const uniqueQuartiers = useMemo(() => {
    const list = fideles.map(f => f.quartier).filter(Boolean);
    return Array.from(new Set(list));
  }, [fideles]);

  // Filtered List
  const filteredFideles = useMemo(() => {
    return fideles.filter(f => {
      const query = searchTerm.toLowerCase();
      const matchesSearch = 
        f.nom.toLowerCase().includes(query) ||
        f.prenom.toLowerCase().includes(query) ||
        f.matricule.toLowerCase().includes(query) ||
        f.quartier.toLowerCase().includes(query) ||
        f.telephone.toLowerCase().includes(query) ||
        f.qualite.toLowerCase().includes(query);

      const matchesGender = genderFilter === 'all' || f.sexe === genderFilter;
      const matchesRole = roleFilter === 'all' || f.qualite === roleFilter;
      const matchesQuartier = quartierFilter === 'all' || f.quartier === quartierFilter;

      return matchesSearch && matchesGender && matchesRole && matchesQuartier;
    });
  }, [fideles, searchTerm, genderFilter, roleFilter, quartierFilter]);

  // Handle Create
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.nom.trim() || !newForm.prenom.trim()) {
      triggerNotification('Le nom et le prénom sont obligatoires.', 'warning');
      return;
    }

    const age = calculateAge(newForm.dateNaissance);
    let finalQualite = newForm.qualite;
    if (age !== null && age < 18 && !finalQualite) {
      finalQualite = 'enfant';
    }

    onAddFidele({
      nom: newForm.nom.trim(),
      prenom: newForm.prenom.trim(),
      sexe: newForm.sexe,
      dateNaissance: newForm.dateNaissance,
      telephone: newForm.telephone.trim(),
      quartier: newForm.quartier.trim(),
      qualite: finalQualite || 'fidele'
    });

    setIsAddModalOpen(false);
    setNewForm({
      nom: '',
      prenom: '',
      sexe: 'M',
      dateNaissance: '',
      telephone: '',
      quartier: '',
      qualite: 'fidele'
    });
  };

  // Handle Edit Submit
  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFidele || !editingFidele.nom.trim() || !editingFidele.prenom.trim()) {
      triggerNotification('Le nom et le prénom sont obligatoires.', 'warning');
      return;
    }

    onEditFidele(editingFidele);
    triggerNotification(`Fiche de ${editingFidele.nom} ${editingFidele.prenom} mise à jour.`, 'success');
    setEditingFidele(null);
  };

  // Export CSV
  const handleExportCSV = () => {
    if (fideles.length === 0) {
      triggerNotification('Aucune donnée à exporter.', 'warning');
      return;
    }

    let csv = 'Matricule;Nom;Prenom;Sexe;Qualite;Telephone;Quartier;DateNaissance;Age\n';
    filteredFideles.forEach(f => {
      const age = calculateAge(f.dateNaissance) ?? '';
      csv += `"${f.matricule}";"${f.nom}";"${f.prenom}";"${f.sexe}";"${f.qualite}";"${f.telephone}";"${f.quartier}";"${f.dateNaissance}";"${age}"\n`;
    });

    downloadCSV(csv, `liste_fideles_fidelite_${new Date().toISOString().split('T')[0]}.csv`);
    triggerNotification(`${filteredFideles.length} fidèles exportés en CSV avec succès.`, 'info');
  };

  // Calculations for selected detail modal
  const selectedFideleOfferings = useMemo(() => {
    if (!selectedFidele) return [];
    return offrandes.filter(o => o.fideleId === selectedFidele.id);
  }, [selectedFidele, offrandes]);

  const selectedFideleTotalAmount = useMemo(() => {
    return selectedFideleOfferings.reduce((sum, o) => sum + o.montant, 0);
  }, [selectedFideleOfferings]);

  const selectedFideleGroups = useMemo(() => {
    if (!selectedFidele) return [];
    return groupes.filter(g => g.membres.includes(selectedFidele.id)).map(g => g.nom);
  }, [selectedFidele, groupes]);

  return (
    <div className="space-y-6">
      
      {/* Search and Toolbar */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 p-5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Search Bar */}
          <div className="relative min-w-[240px] flex-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400 dark:text-slate-500" />
            <input
              id="searchFidele"
              type="text"
              placeholder="Rechercher par nom, matricule, téléphone, quartier..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36] text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 placeholder-slate-400 dark:placeholder-slate-500"
            />
          </div>

          {/* Gender Filter */}
          <select
            id="filterGender"
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36] bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
          >
            <option value="all">Tous les Sexe</option>
            <option value="M">Masculin (H)</option>
            <option value="F">Féminin (F)</option>
          </select>

          {/* Role Filter */}
          <select
            id="filterRole"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36] bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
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
              className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36] bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 capitalize"
            >
              <option value="all">Tous les Quartiers</option>
              {uniqueQuartiers.map(q => (
                <option key={q} value={q}>{q}</option>
              ))}
            </select>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleExportCSV}
            className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 px-4 py-2.5 rounded-xl font-bold text-xs inline-flex items-center gap-2 transition-all border border-slate-200 dark:border-slate-600"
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
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-2 font-medium">
        <span>Affichage de <strong>{filteredFideles.length}</strong> sur <strong>{fideles.length}</strong> fidèles enregistrés</span>
      </div>

      {/* Paroissiens Grid */}
      <motion.div 
        id="fidelesList" 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ staggerChildren: 0.05 }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
      >
        {filteredFideles.length > 0 ? (
          filteredFideles.map((fidel) => {
            const age = calculateAge(fidel.dateNaissance);
            return (
              <motion.div 
                key={fidel.id} 
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -4, transition: { duration: 0.15 } }}
                className="membre-card flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow"
              >
                <div>
                  {/* Top line with name and age tag */}
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <div>
                      <h4 className="font-extrabold text-base text-slate-800 dark:text-slate-100 leading-snug">{fidel.nom} {fidel.prenom}</h4>
                      <p className="text-[10px] font-mono font-bold text-[#3b6e36] dark:text-emerald-300 uppercase bg-emerald-50 dark:bg-emerald-900/30 px-2 py-0.5 rounded w-fit mt-0.5">
                        {fidel.matricule}
                      </p>
                    </div>

                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
                      age !== null && age < 18 
                        ? "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200" 
                        : fidel.sexe === 'F' 
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200" 
                        : "bg-emerald-800 text-white dark:bg-emerald-700"
                    }`}>
                      {age !== null ? `${age} ans` : fidel.sexe === 'F' ? 'Femme' : 'Homme'}
                    </span>
                  </div>

                  {/* Details */}
                  <div className="my-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300 border-t border-b border-slate-100 dark:border-slate-700 py-3">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-[#3b6e36] dark:text-emerald-400" /> Téléphone</span>
                      <strong className="text-slate-800 dark:text-slate-100">{fidel.telephone || "Non renseigné"}</strong>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" /> Quartier</span>
                      <strong className="text-slate-800 dark:text-slate-100 capitalize">{fidel.quartier || "Non renseigné"}</strong>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1.5"><SlidersHorizontal className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" /> Qualité / Rôle</span>
                      <span className="text-[10px] font-bold uppercase text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded">
                        {fidel.qualite}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="flex items-center gap-2 pt-1">
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    id={`btn-view-${fidel.id}`}
                    onClick={() => { setSelectedFidele(fidel); setIsViewModalOpen(true); }}
                    className="flex-1 py-1.5 px-3 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" /> Fiche
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    id={`btn-edit-${fidel.id}`}
                    onClick={() => setEditingFidele(fidel)}
                    className="flex-1 py-1.5 px-3 rounded-lg text-xs font-bold text-sky-800 dark:text-sky-300 bg-sky-50 dark:bg-sky-900/30 hover:bg-sky-100 dark:hover:bg-sky-900/50 transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Edit className="h-3.5 w-3.5" /> Modifier
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    id={`btn-delete-${fidel.id}`}
                    onClick={() => onDeleteFidele(fidel.id)}
                    className="py-1.5 px-2.5 rounded-lg text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-900/30 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors cursor-pointer"
                    title="Supprimer le fidèle"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </motion.button>
                </div>
              </motion.div>
            );
          })
        ) : (
          <div className="col-span-full py-16 text-center text-slate-400 dark:text-slate-500 bg-white/90 dark:bg-slate-800/90 backdrop-blur-md rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
            Aucun fidèle trouvé correspondant aux critères de recherche.
          </div>
        )}
      </motion.div>

      {/* MODAL: ADD NEW FIDELE */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div id="modal-add-fidele" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div 
              initial={{ opacity: 0, scale: 0.92, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden relative"
            >
            <div className="p-5 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
              <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-base flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-[#3b6e36] dark:text-emerald-400" />
                Enregistrer un Nouveau Paroissien
              </h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form id="addFideleForm" onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Nom de famille *</label>
                  <input
                    id="fidel-nom"
                    type="text"
                    value={newForm.nom}
                    onChange={(e) => setNewForm({ ...newForm, nom: e.target.value })}
                    placeholder="Ex: Noutsa"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Prénom *</label>
                  <input
                    id="fidel-prenom"
                    type="text"
                    value={newForm.prenom}
                    onChange={(e) => setNewForm({ ...newForm, prenom: e.target.value })}
                    placeholder="Ex: Joseph"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Sexe *</label>
                  <select
                    id="fidel-sexe"
                    value={newForm.sexe}
                    onChange={(e) => setNewForm({ ...newForm, sexe: e.target.value as 'M' | 'F' })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                    required
                  >
                    <option value="M">Masculin (H)</option>
                    <option value="F">Féminin (F)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Téléphone</label>
                  <input
                    id="fidel-phone"
                    type="text"
                    value={newForm.telephone}
                    onChange={(e) => setNewForm({ ...newForm, telephone: e.target.value })}
                    placeholder="Ex: +237612345678"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Date de Naissance</label>
                  <input
                    id="fidel-birth"
                    type="date"
                    value={newForm.dateNaissance}
                    onChange={(e) => setNewForm({ ...newForm, dateNaissance: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Quartier / Résidence</label>
                  <input
                    id="fidel-quartier"
                    type="text"
                    value={newForm.quartier}
                    onChange={(e) => setNewForm({ ...newForm, quartier: e.target.value })}
                    placeholder="Ex: Bastos"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Qualité / Rôle Paroissial</label>
                <select
                  id="fidel-qualite"
                  value={newForm.qualite}
                  onChange={(e) => setNewForm({ ...newForm, qualite: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                  >
                    <option value="fidele">Fidèle simple</option>
                    <option value="pasteur">Pasteur</option>
                    <option value="conseiller">Conseiller</option>
                    <option value="ancien">Ancien d'Église</option>
                    <option value="enfant">Enfant</option>
                  </select>
                </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs transition-colors cursor-pointer"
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
          <div id="modal-edit-fidele" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div 
              initial={{ opacity: 0, scale: 0.92, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden relative"
            >
              <div className="p-5 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
                <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-base flex items-center gap-2">
                  <Edit className="h-5 w-5 text-sky-600 dark:text-sky-400" />
                  Modifier le Paroissien ({editingFidele.matricule})
                </h3>
                <button onClick={() => setEditingFidele(null)} className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Nom *</label>
                    <input
                      type="text"
                      value={editingFidele.nom}
                      onChange={(e) => setEditingFidele({ ...editingFidele, nom: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Prénom *</label>
                    <input
                      type="text"
                      value={editingFidele.prenom}
                      onChange={(e) => setEditingFidele({ ...editingFidele, prenom: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Sexe</label>
                    <select
                      value={editingFidele.sexe}
                      onChange={(e) => setEditingFidele({ ...editingFidele, sexe: e.target.value as 'M' | 'F' })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                    >
                      <option value="M">Masculin</option>
                      <option value="F">Féminin</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Téléphone</label>
                    <input
                      type="text"
                      value={editingFidele.telephone}
                      onChange={(e) => setEditingFidele({ ...editingFidele, telephone: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Date Naissance</label>
                    <input
                      type="date"
                      value={editingFidele.dateNaissance}
                      onChange={(e) => setEditingFidele({ ...editingFidele, dateNaissance: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Quartier</label>
                    <input
                      type="text"
                      value={editingFidele.quartier}
                      onChange={(e) => setEditingFidele({ ...editingFidele, quartier: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Qualité / Rôle</label>
                  <select
                    value={editingFidele.qualite}
                    onChange={(e) => setEditingFidele({ ...editingFidele, qualite: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                  >
                    <option value="fidele">Fidèle simple</option>
                    <option value="pasteur">Pasteur</option>
                    <option value="conseiller">Conseiller</option>
                    <option value="ancien">Ancien d'Église</option>
                    <option value="enfant">Enfant</option>
                  </select>
                </div>

                <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setEditingFidele(null)}
                    className="px-4 py-2 rounded-xl font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs transition-colors cursor-pointer"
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
          <div id="modal-view-fidele" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div 
              initial={{ opacity: 0, scale: 0.92, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden relative"
            >
              <div className="p-5 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
                <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-base">Fiche Personnelle du Fidèle</h3>
                <button onClick={() => setIsViewModalOpen(false)} className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-6 space-y-5">
                
                {/* Header profile */}
                <div className="text-center space-y-1">
                  <div className="mx-auto h-16 w-16 bg-emerald-50 dark:bg-emerald-900/30 text-[#3b6e36] dark:text-emerald-300 rounded-full flex items-center justify-center font-extrabold text-xl shadow-inner">
                    {selectedFidele.nom.substring(0, 1)}{selectedFidele.prenom.substring(0, 1)}
                  </div>
                  <h3 className="font-black text-slate-800 dark:text-slate-100 text-lg">{selectedFidele.nom} {selectedFidele.prenom}</h3>
                  <span className="inline-block bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-mono text-[11px] font-bold px-2.5 py-0.5 rounded uppercase">
                    Matricule: {selectedFidele.matricule}
                  </span>
                </div>

                {/* Personal details */}
                <div className="space-y-2 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-700 text-xs divide-y divide-slate-200/60 dark:divide-slate-700/60">
                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> Téléphone:</span>
                    <strong className="text-slate-800 dark:text-slate-100">{selectedFidele.telephone || "Non renseigné"}</strong>
                  </div>

                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" /> Âge:</span>
                    <strong className="text-slate-800 dark:text-slate-100">
                      {selectedFidele.dateNaissance 
                        ? `${new Date(selectedFidele.dateNaissance).toLocaleDateString('fr-FR')} (${calculateAge(selectedFidele.dateNaissance)} ans)`
                        : "Non renseigné"}
                    </strong>
                  </div>

                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> Quartier:</span>
                    <strong className="text-slate-800 dark:text-slate-100 capitalize">{selectedFidele.quartier || "Non renseigné"}</strong>
                  </div>

                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" /> Rôle / Qualité:</span>
                    <strong className="text-slate-800 dark:text-slate-100 uppercase">{selectedFidele.qualite}</strong>
                  </div>
                </div>

                {/* Group memberships */}
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase">Groupes d'appartenance:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedFideleGroups.length > 0 ? (
                      selectedFideleGroups.map(name => (
                        <span key={name} className="bg-emerald-50 dark:bg-emerald-900/30 text-[#3b6e36] dark:text-emerald-300 border border-emerald-100 dark:border-emerald-800/60 font-semibold text-xs px-2.5 py-1 rounded-lg">
                          {name}
                        </span>
                      ))
                    ) : (
                      <p className="text-xs text-slate-400 dark:text-slate-500 italic">Inscrit dans aucun groupe</p>
                    )}
                  </div>
                </div>

                {/* Total Contributions */}
                <div className="bg-emerald-800 dark:bg-emerald-900 text-white p-4 rounded-xl text-center space-y-1 shadow-md">
                  <span className="text-[10px] uppercase font-bold text-emerald-200">Total Cumulé des Offrandes</span>
                  <h4 className="text-xl font-black">{selectedFideleTotalAmount.toLocaleString()} FCFA</h4>
                </div>

              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-700 flex justify-end">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setIsViewModalOpen(false)}
                  className="bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer"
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
