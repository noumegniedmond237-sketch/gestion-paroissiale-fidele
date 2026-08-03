import React, { useMemo, useState } from 'react';
import {
  Users,
  Plus,
  Trash2,
  FolderPlus,
  Clock,
  UserPlus,
  UserX,
  X,
  Edit,
  Search
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Groupe, Fidele } from '../types';

interface GroupesViewProps {
  groupes: Groupe[];
  fideles: Fidele[];
  onCreateGroup: (newGroup: Omit<Groupe, 'id' | 'membres'>) => void;
  onEditGroup: (updatedGroup: Groupe) => void;
  onDeleteGroup: (groupId: number) => void;
  onAddMemberToGroup: (groupId: number, fideleId: number) => void;
  onRemoveMemberFromGroup: (groupId: number, fideleId: number) => void;
  triggerNotification: (message: string, type?: 'success' | 'danger' | 'warning' | 'info') => void;
}

export const GroupesView: React.FC<GroupesViewProps> = ({
  groupes,
  fideles,
  onCreateGroup,
  onEditGroup,
  onDeleteGroup,
  onAddMemberToGroup,
  onRemoveMemberFromGroup,
  triggerNotification,
}) => {
  // Form for New Group
  const [newNom, setNewNom] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newHoraire, setNewHoraire] = useState('');

  // Modals — on stocke un ID et on DÉRIVE le groupe des props (source unique, jamais désynchronisée)
  const [managingGroupId, setManagingGroupId] = useState<number | null>(null);
  const [editingGroup, setEditingGroup] = useState<Groupe | null>(null);
  const [selectedMemberToAdd, setSelectedMemberToAdd] = useState<string>('');
  const [memberSearch, setMemberSearch] = useState('');

  const managingGroup = useMemo(
    () => (managingGroupId !== null ? groupes.find((g) => g.id === managingGroupId) ?? null : null),
    [groupes, managingGroupId]
  );

  // Fidèles ajoutables (non membres), filtrés par la recherche locale
  const addableFideles = useMemo(() => {
    if (!managingGroup) return [];
    const q = memberSearch.trim().toLowerCase();
    return fideles
      .filter((f) => !managingGroup.membres.includes(f.id))
      .filter((f) => !q || f.nom.toLowerCase().includes(q) || f.prenom.toLowerCase().includes(q) || f.matricule.toLowerCase().includes(q))
      .slice(0, 50);
  }, [managingGroup, fideles, memberSearch]);

  // Avertissement (non bloquant) si un groupe du même nom existe déjà
  const warnIfDuplicateName = (nom: string, exceptId?: number): boolean => {
    const normalized = nom.trim().toLowerCase();
    const duplicate = groupes.some((g) => g.nom.trim().toLowerCase() === normalized && g.id !== exceptId);
    if (duplicate) {
      triggerNotification(`Attention : un groupe portant un nom similaire (« ${nom.trim()} ») existe déjà.`, 'warning');
    }
    return duplicate;
  };

  // Create Group Handler
  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const nom = newNom.trim();
    if (!nom) {
      triggerNotification('Le nom du groupe est obligatoire.', 'warning');
      return;
    }

    warnIfDuplicateName(nom);

    onCreateGroup({
      nom,
      description: newDesc.trim(),
      horaire: newHoraire.trim() || undefined
    });

    setNewNom('');
    setNewDesc('');
    setNewHoraire('');
    triggerNotification(`Groupe "${nom}" créé avec succès !`, 'success');
  };

  // Edit Group Handler
  const handleEditGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGroup || !editingGroup.nom.trim()) {
      triggerNotification('Le nom du groupe est obligatoire.', 'warning');
      return;
    }

    warnIfDuplicateName(editingGroup.nom, editingGroup.id);

    onEditGroup({
      ...editingGroup,
      nom: editingGroup.nom.trim(),
      description: editingGroup.description.trim(),
      horaire: editingGroup.horaire?.trim() || undefined,
    });
    setEditingGroup(null);
    triggerNotification(`Groupe "${editingGroup.nom.trim()}" mis à jour avec succès.`, 'success');
  };

  // Add Member — messaging robuste (plus jamais "Membre undefined")
  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!managingGroup || !selectedMemberToAdd) return;

    const fidelId = parseInt(selectedMemberToAdd, 10);
    const f = fideles.find((x) => x.id === fidelId);
    if (!f) {
      triggerNotification("Ce fidèle n'existe plus.", 'warning');
      setSelectedMemberToAdd('');
      return;
    }

    onAddMemberToGroup(managingGroup.id, fidelId);
    setSelectedMemberToAdd('');
    triggerNotification(`Membre ${f.nom} ${f.prenom} ajouté à ${managingGroup.nom}.`, 'success');
  };

  // Remove Member
  const handleRemoveMember = (fidelId: number) => {
    if (!managingGroup) return;
    onRemoveMemberFromGroup(managingGroup.id, fidelId);

    const f = fideles.find((x) => x.id === fidelId);
    triggerNotification(`Membre ${f ? `${f.nom} ${f.prenom}` : `#${fidelId}`} retiré de ${managingGroup.nom}.`, 'info');
  };

  const closeManagingModal = () => {
    setManagingGroupId(null);
    setSelectedMemberToAdd('');
    setMemberSearch('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

      {/* List of Groups */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="lg:col-span-2 bg-white/90 backdrop-blur-md rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col min-h-[500px]"
      >
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-slate-800 text-base flex items-center gap-2">
              <Users className="h-5 w-5 text-amber-600" />
              Groupes &amp; Mouvements Actifs
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">Associations, chorales et conseils paroissiaux</p>
          </div>
          <span className="text-xs font-bold bg-amber-50 text-amber-700 px-3 py-1 rounded-full border border-amber-100">
            {groupes.length} groupes
          </span>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ staggerChildren: 0.05 }}
          className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 overflow-y-auto flex-1"
        >
          {groupes.length > 0 ? (
            groupes.map((g) => (
              <motion.div
                key={g.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -3 }}
                className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50 hover:bg-white hover:shadow-md hover:border-[#3b6e36] transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-black text-slate-800 text-base">{g.nom}</h4>
                    <div className="flex items-center gap-1">
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        onClick={() => setEditingGroup(g)}
                        className="p-1 rounded text-slate-400 hover:text-sky-600 hover:bg-sky-50 transition-colors cursor-pointer"
                        title="Modifier le groupe"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </motion.button>
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        onClick={() => onDeleteGroup(g.id)}
                        className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Supprimer le groupe"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </motion.button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{g.description || "Aucune description renseignée."}</p>

                  {g.horaire && (
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 mt-2">
                      <Clock className="h-3 w-3 text-amber-600" />
                      <span>{g.horaire}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#3b6e36] bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">
                    {g.membres.length} membre(s)
                  </span>

                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setManagingGroupId(g.id)}
                    className="text-xs font-bold text-slate-800 bg-amber-400 hover:bg-amber-500 px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <Users className="h-3.5 w-3.5" />
                    Gérer Membres
                  </motion.button>
                </div>
              </motion.div>
            ))
          ) : (
            <div className="col-span-2 py-16 text-center text-slate-400">
              Aucun groupe ou mouvement paroissial répertorié.
            </div>
          )}
        </motion.div>
      </motion.div>

      {/* Form: Create Group */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white/90 backdrop-blur-md p-6 rounded-2xl shadow-sm border border-slate-200 h-fit space-y-4"
      >
        <h4 className="font-extrabold text-slate-800 text-base flex items-center gap-2">
          <FolderPlus className="h-5 w-5 text-[#3b6e36]" />
          Créer un Nouveau Groupe
        </h4>

        <form onSubmit={handleCreateGroup} className="space-y-4">
          <div>
            <label htmlFor="groupe-nom" className="block text-xs font-bold uppercase text-slate-500 mb-1">Nom du Groupe / Mouvement *</label>
            <input
              id="groupe-nom"
              type="text"
              value={newNom}
              onChange={(e) => setNewNom(e.target.value)}
              placeholder="Ex: Chorale Hosana"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
              required
            />
          </div>

          <div>
            <label htmlFor="groupe-desc" className="block text-xs font-bold uppercase text-slate-500 mb-1">Description / Objectif</label>
            <textarea
              id="groupe-desc"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Ex: Animation des cultes et répétitions dominicales..."
              rows={3}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
            />
          </div>

          <div>
            <label htmlFor="groupe-horaire" className="block text-xs font-bold uppercase text-slate-500 mb-1">Horaires / Jours de Réunion</label>
            <input
              id="groupe-horaire"
              type="text"
              value={newHoraire}
              onChange={(e) => setNewHoraire(e.target.value)}
              placeholder="Ex: Samedi de 17h00 à 19h00"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
            />
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            className="w-full py-2.5 rounded-xl font-bold text-white bg-[#3b6e36] hover:bg-[#2d5a27] text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Créer le Groupe
          </motion.button>
        </form>
      </motion.div>

      {/* MODAL: MANAGE MEMBERS OF A GROUP */}
      <AnimatePresence>
        {managingGroup && (
          <div id="modal-manage-members" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden relative flex flex-col max-h-[90vh]"
            >

              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <div>
                  <h3 className="font-extrabold text-slate-800 text-base">{managingGroup.nom}</h3>
                  <p className="text-xs text-slate-400">Gestion des membres du groupe ({managingGroup.membres.length})</p>
                </div>
                <button onClick={closeManagingModal} aria-label="Fermer" className="text-slate-400 hover:text-slate-600 transition-colors">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-5 space-y-4 overflow-y-auto flex-1">

                {/* Add member select form */}
                <form onSubmit={handleAddMember} className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                  <label htmlFor="groupe-member-search" className="block text-xs font-bold uppercase text-slate-600">Inscrire un Paroissien</label>

                  {/* Recherche locale pour guider le select (utile avec beaucoup de fidèles) */}
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      id="groupe-member-search"
                      type="text"
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      placeholder="Filtrer les fidèles ajoutables..."
                      className="w-full pl-8 pr-2 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none bg-white"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={selectedMemberToAdd}
                      onChange={(e) => setSelectedMemberToAdd(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36] bg-white text-slate-800"
                      aria-label="Fidèle à ajouter"
                    >
                      <option value="">-- Choisir un fidèle à ajouter --</option>
                      {addableFideles.map(f => (
                        <option key={f.id} value={f.id}>
                          {f.nom} {f.prenom} ({f.matricule})
                        </option>
                      ))}
                    </select>

                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      type="submit"
                      disabled={!selectedMemberToAdd}
                      className="bg-[#3b6e36] hover:bg-[#2d5a27] text-white px-3.5 py-2 rounded-xl font-bold text-xs disabled:opacity-50 transition-all shrink-0 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <UserPlus className="h-3.5 w-3.5" /> Ajouter
                    </motion.button>
                  </div>
                  {memberSearch && addableFideles.length === 0 && (
                    <p className="text-[11px] text-slate-400 italic">Aucun fidèle ajoutable ne correspond à « {memberSearch} ».</p>
                  )}
                </form>

                {/* Members List */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-500 uppercase">Membres Actuels dans ce groupe :</h4>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
                    {managingGroup.membres.length > 0 ? (
                      managingGroup.membres.map(mId => {
                        const f = fideles.find(x => x.id === mId);
                        if (!f) return null;
                        return (
                          <div key={mId} className="p-3 flex items-center justify-between hover:bg-slate-50 transition-colors text-xs">
                            <div>
                              <strong className="text-slate-800 block">{f.nom} {f.prenom}</strong>
                              <span className="text-slate-400">{f.telephone || f.quartier || f.qualite} &bull; {f.matricule}</span>
                            </div>

                            <motion.button
                              whileTap={{ scale: 0.9 }}
                              type="button"
                              onClick={() => handleRemoveMember(f.id)}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg font-bold transition-colors inline-flex items-center gap-1 cursor-pointer"
                              title="Retirer du groupe"
                            >
                              <UserX className="h-4 w-4" />
                            </motion.button>
                          </div>
                        );
                      })
                    ) : (
                      <p className="p-4 text-xs text-slate-400 text-center">Aucun membre dans ce groupe pour le moment.</p>
                    )}
                  </div>
                </div>

              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
                <button
                  onClick={closeManagingModal}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Fermer
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: EDIT GROUP */}
      <AnimatePresence>
        {editingGroup && (
          <div id="modal-edit-group" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden relative"
            >
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <h3 className="font-extrabold text-slate-800 text-base">Modifier le Groupe</h3>
                <button onClick={() => setEditingGroup(null)} aria-label="Fermer" className="text-slate-400 hover:text-slate-600 transition-colors">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleEditGroup} className="p-6 space-y-4">
                <div>
                  <label htmlFor="edit-groupe-nom" className="block text-xs font-bold uppercase text-slate-500 mb-1">Nom du Groupe *</label>
                  <input
                    id="edit-groupe-nom"
                    type="text"
                    value={editingGroup.nom}
                    onChange={(e) => setEditingGroup({ ...editingGroup, nom: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="edit-groupe-desc" className="block text-xs font-bold uppercase text-slate-500 mb-1">Description</label>
                  <textarea
                    id="edit-groupe-desc"
                    value={editingGroup.description}
                    onChange={(e) => setEditingGroup({ ...editingGroup, description: e.target.value })}
                    rows={3}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                  />
                </div>

                <div>
                  <label htmlFor="edit-groupe-horaire" className="block text-xs font-bold uppercase text-slate-500 mb-1">Horaire / Réunion</label>
                  <input
                    id="edit-groupe-horaire"
                    type="text"
                    value={editingGroup.horaire || ''}
                    onChange={(e) => setEditingGroup({ ...editingGroup, horaire: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                  />
                </div>

                <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setEditingGroup(null)}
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

    </div>
  );
};
