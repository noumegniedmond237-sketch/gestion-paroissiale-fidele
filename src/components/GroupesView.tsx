import React, { useState } from 'react';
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
  Info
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

  // Modals
  const [managingGroup, setManagingGroup] = useState<Groupe | null>(null);
  const [editingGroup, setEditingGroup] = useState<Groupe | null>(null);
  const [selectedMemberToAdd, setSelectedMemberToAdd] = useState<string>('');

  // Create Group Handler
  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNom.trim()) {
      triggerNotification('Le nom du groupe est obligatoire.', 'warning');
      return;
    }

    onCreateGroup({
      nom: newNom.trim(),
      description: newDesc.trim(),
      horaire: newHoraire.trim() || undefined
    });

    setNewNom('');
    setNewDesc('');
    setNewHoraire('');
    triggerNotification(`Groupe "${newNom.trim()}" créé avec succès !`, 'success');
  };

  // Edit Group Handler
  const handleEditGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGroup || !editingGroup.nom.trim()) {
      triggerNotification('Le nom du groupe est obligatoire.', 'warning');
      return;
    }

    onEditGroup(editingGroup);
    setEditingGroup(null);
    triggerNotification(`Groupe "${editingGroup.nom}" mis à jour avec succès.`, 'success');
  };

  // Add Member
  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!managingGroup || !selectedMemberToAdd) return;

    const fidelId = parseInt(selectedMemberToAdd, 10);
    onAddMemberToGroup(managingGroup.id, fidelId);

    // Update local managing group preview state
    setManagingGroup({
      ...managingGroup,
      membres: [...managingGroup.membres, fidelId]
    });

    setSelectedMemberToAdd('');
    const f = fideles.find(x => x.id === fidelId);
    triggerNotification(`Membre ${f?.nom} ajouté à ${managingGroup.nom}.`, 'success');
  };

  // Remove Member
  const handleRemoveMember = (fidelId: number) => {
    if (!managingGroup) return;

    onRemoveMemberFromGroup(managingGroup.id, fidelId);

    setManagingGroup({
      ...managingGroup,
      membres: managingGroup.membres.filter(id => id !== fidelId)
    });

    const f = fideles.find(x => x.id === fidelId);
    triggerNotification(`Membre ${f?.nom} retiré de ${managingGroup.nom}.`, 'info');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* List of Groups */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="lg:col-span-2 bg-white/90 dark:bg-slate-800/90 backdrop-blur-md rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col min-h-[500px]"
      >
        <div className="p-5 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-base flex items-center gap-2">
              <Users className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              Groupes &amp; Mouvements Actifs
            </h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Associations, chorales et conseils paroissiaux</p>
          </div>
          <span className="text-xs font-bold bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 px-3 py-1 rounded-full border border-amber-100 dark:border-amber-800/60">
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
                className="border border-slate-200 dark:border-slate-700 rounded-2xl p-4 bg-slate-50/50 dark:bg-slate-900/40 hover:bg-white dark:hover:bg-slate-800 hover:shadow-md hover:border-[#3b6e36] dark:hover:border-emerald-500/50 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-black text-slate-800 dark:text-slate-100 text-base">{g.nom}</h4>
                    <div className="flex items-center gap-1">
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        onClick={() => setEditingGroup(g)}
                        className="p-1 rounded text-slate-400 dark:text-slate-500 hover:text-sky-600 dark:hover:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-900/30 transition-colors cursor-pointer"
                        title="Modifier le groupe"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </motion.button>
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        onClick={() => onDeleteGroup(g.id)}
                        className="p-1 rounded text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-900/30 transition-colors cursor-pointer"
                        title="Supprimer le groupe"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </motion.button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{g.description || "Aucune description renseignée."}</p>

                  {g.horaire && (
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-2">
                      <Clock className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                      <span>{g.horaire}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-slate-700 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#3b6e36] dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/30 px-2.5 py-1 rounded-lg border border-emerald-100 dark:border-emerald-800/60">
                    {g.membres.length} membre(s)
                  </span>

                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setManagingGroup(g)}
                    className="text-xs font-bold text-slate-800 dark:text-slate-900 bg-amber-400 hover:bg-amber-500 dark:bg-amber-400 dark:hover:bg-amber-300 px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                  >
                    <Users className="h-3.5 w-3.5" />
                    Gérer Membres
                  </motion.button>
                </div>
              </motion.div>
            ))
          ) : (
            <div className="col-span-2 py-16 text-center text-slate-400 dark:text-slate-500">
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
        className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-md p-6 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 h-fit space-y-4"
      >
        <h4 className="font-extrabold text-slate-800 dark:text-slate-100 text-base flex items-center gap-2">
          <FolderPlus className="h-5 w-5 text-[#3b6e36] dark:text-emerald-400" />
          Créer un Nouveau Groupe
        </h4>

        <form onSubmit={handleCreateGroup} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Nom du Groupe / Mouvement *</label>
            <input
              type="text"
              value={newNom}
              onChange={(e) => setNewNom(e.target.value)}
              placeholder="Ex: Chorale Hosana"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Description / Objectif</label>
            <textarea
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Ex: Animation des cultes et répétitions dominicales..."
              rows={3}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Horaires / Jours de Réunion</label>
            <input
              type="text"
              value={newHoraire}
              onChange={(e) => setNewHoraire(e.target.value)}
              placeholder="Ex: Samedi de 17h00 à 19h00"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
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
          <div id="modal-manage-members" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div 
              initial={{ opacity: 0, scale: 0.92, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden relative flex flex-col max-h-[90vh]"
            >
              
              <div className="p-5 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
                <div>
                  <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-base">{managingGroup.nom}</h3>
                  <p className="text-xs text-slate-400 dark:text-slate-500">Gestion des membres du groupe ({managingGroup.membres.length})</p>
                </div>
                <button onClick={() => setManagingGroup(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-5 space-y-4 overflow-y-auto flex-1">
                
                {/* Add member select form */}
                <form onSubmit={handleAddMember} className="bg-slate-50 dark:bg-slate-900/50 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">Inscrire un Paroissien</label>
                  <div className="flex items-center gap-2">
                    <select
                      value={selectedMemberToAdd}
                      onChange={(e) => setSelectedMemberToAdd(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36] bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                    >
                      <option value="">-- Choisir un fidèle à ajouter --</option>
                      {fideles
                        .filter(f => !managingGroup.membres.includes(f.id))
                        .map(f => (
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
                </form>

                {/* Members List */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-500 uppercase dark:text-slate-400">Membres Actuels dans ce groupe :</h4>
                  <div className="divide-y divide-slate-100 dark:divide-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
                    {managingGroup.membres.length > 0 ? (
                      managingGroup.membres.map(mId => {
                        const f = fideles.find(x => x.id === mId);
                        if (!f) return null;
                        return (
                          <div key={mId} className="p-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors text-xs">
                            <div>
                              <strong className="text-slate-800 dark:text-slate-100 block">{f.nom} {f.prenom}</strong>
                              <span className="text-slate-400 dark:text-slate-500">{f.telephone || f.quartier || f.qualite} &bull; {f.matricule}</span>
                            </div>

                            <motion.button
                              whileTap={{ scale: 0.9 }}
                              type="button"
                              onClick={() => handleRemoveMember(f.id)}
                              className="p-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg font-bold transition-colors inline-flex items-center gap-1 cursor-pointer"
                              title="Retirer du groupe"
                            >
                              <UserX className="h-4 w-4" />
                            </motion.button>
                          </div>
                        );
                      })
                    ) : (
                      <p className="p-4 text-xs text-slate-400 dark:text-slate-500 text-center">Aucun membre dans ce groupe pour le moment.</p>
                    )}
                  </div>
                </div>

              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-700 flex justify-end">
                <button
                  onClick={() => setManagingGroup(null)}
                  className="bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer"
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
          <div id="modal-edit-group" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div 
              initial={{ opacity: 0, scale: 0.92, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden relative"
            >
              <div className="p-5 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
                <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-base">Modifier le Groupe</h3>
                <button onClick={() => setEditingGroup(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleEditGroup} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Nom du Groupe *</label>
                  <input
                    type="text"
                    value={editingGroup.nom}
                    onChange={(e) => setEditingGroup({ ...editingGroup, nom: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Description</label>
                  <textarea
                    value={editingGroup.description}
                    onChange={(e) => setEditingGroup({ ...editingGroup, description: e.target.value })}
                    rows={3}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Horaire / Réunion</label>
                  <input
                    type="text"
                    value={editingGroup.horaire || ''}
                    onChange={(e) => setEditingGroup({ ...editingGroup, horaire: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                  />
                </div>

                <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setEditingGroup(null)}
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

    </div>
  );
};
