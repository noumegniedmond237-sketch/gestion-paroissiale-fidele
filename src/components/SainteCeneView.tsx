import React, { useState } from 'react';
import { 
  Church, 
  Plus, 
  Trash2, 
  UserCheck, 
  CalendarDays, 
  CheckSquare, 
  Square, 
  Users,
  Search
} from 'lucide-react';
import { motion } from 'framer-motion';
import { SainteCene, Fidele, Groupe } from '../types';

interface SainteCeneViewProps {
  sainteCene: SainteCene[];
  fideles: Fidele[];
  groupes: Groupe[];
  onAddSainteCene: (newSC: Omit<SainteCene, 'id'>) => void;
  onDeleteSainteCene: (id: number) => void;
  triggerNotification: (message: string, type?: 'success' | 'danger' | 'warning' | 'info') => void;
}

export const SainteCeneView: React.FC<SainteCeneViewProps> = ({
  sainteCene,
  fideles,
  groupes,
  onAddSainteCene,
  onDeleteSainteCene,
  triggerNotification,
}) => {
  // Form State
  const [dateCelebration, setDateCelebration] = useState<string>(new Date().toISOString().split('T')[0]);
  const [celebrant, setCelebrant] = useState<string>('Rév. Pasteur');
  const [selectedParticipantIds, setSelectedParticipantIds] = useState<string[]>([]);
  const [searchFideleTerm, setSearchFideleTerm] = useState('');

  // Toggle single participant
  const toggleParticipant = (idStr: string) => {
    if (selectedParticipantIds.includes(idStr)) {
      setSelectedParticipantIds(selectedParticipantIds.filter(x => x !== idStr));
    } else {
      setSelectedParticipantIds([...selectedParticipantIds, idStr]);
    }
  };

  // Quick Select All
  const handleSelectAll = () => {
    if (selectedParticipantIds.length === fideles.length) {
      setSelectedParticipantIds([]);
    } else {
      setSelectedParticipantIds(fideles.map(f => f.id.toString()));
    }
  };

  // Quick Select Group members
  const handleSelectGroup = (groupMemberIds: number[]) => {
    const stringIds = groupMemberIds.map(id => id.toString());
    const newSet = new Set([...selectedParticipantIds, ...stringIds]);
    setSelectedParticipantIds(Array.from(newSet));
    triggerNotification('Membres du groupe ajoutés à la sélection.', 'info');
  };

  // Submit Handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedParticipantIds.length === 0) {
      triggerNotification('Veuillez cocher au moins un fidèle participant.', 'warning');
      return;
    }

    onAddSainteCene({
      date: dateCelebration || new Date().toISOString().split('T')[0],
      celebrant: celebrant.trim() || undefined,
      participants: selectedParticipantIds
    });

    setSelectedParticipantIds([]);
    triggerNotification(`Célébration enregistrée avec ${selectedParticipantIds.length} communiants !`, 'success');
  };

  // Filtered Fideles for selection checkbox list
  const filteredFidelesSelection = fideles.filter(f => {
    const q = searchFideleTerm.toLowerCase();
    return f.nom.toLowerCase().includes(q) || f.prenom.toLowerCase().includes(q) || f.matricule.toLowerCase().includes(q);
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Recording Form */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-md p-6 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 h-fit space-y-4"
      >
        <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-base flex items-center gap-2">
          <Church className="h-5 w-5 text-rose-700 dark:text-rose-400" />
          Enregistrer Célébration Sainte Cène
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Date du Culte / Communion *</label>
            <input
              type="date"
              value={dateCelebration}
              onChange={(e) => setDateCelebration(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Célébrant / Officiant</label>
            <input
              type="text"
              value={celebrant}
              onChange={(e) => setCelebrant(e.target.value)}
              placeholder="Ex: Rév. Jean Dupont"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
            />
          </div>

          {/* Quick Group Select Shortcuts */}
          {groupes.length > 0 && (
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold uppercase text-slate-400 dark:text-slate-500">Raccourci par Groupe :</label>
              <div className="flex flex-wrap gap-1">
                {groupes.map((g, idx) => (
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    key={`sc-group-shortcut-${g.id}-${idx}`}
                    type="button"
                    onClick={() => handleSelectGroup(g.membres)}
                    className="text-[10px] font-extrabold bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-600 transition-colors cursor-pointer"
                  >
                    + {g.nom}
                  </motion.button>
                ))}
              </div>
            </div>
          )}

          {/* Participants Selection Box */}
          <div className="space-y-2 border border-slate-200 dark:border-slate-700 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Cocher les Communiants ({selectedParticipantIds.length}/{fideles.length})
              </span>
              <button
                type="button"
                onClick={handleSelectAll}
                className="text-[11px] font-bold text-[#3b6e36] dark:text-emerald-400 hover:underline cursor-pointer"
              >
                {selectedParticipantIds.length === fideles.length ? "Tout décocher" : "Tout cocher"}
              </button>
            </div>

            <div className="relative">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                placeholder="Filtrer la liste..."
                value={searchFideleTerm}
                onChange={(e) => setSearchFideleTerm(e.target.value)}
                className="w-full pl-8 pr-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-600 text-xs focus:outline-none bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="max-h-48 overflow-y-auto divide-y divide-slate-200/60 dark:divide-slate-700 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
              {filteredFidelesSelection.map((f, idx) => {
                const isSelected = selectedParticipantIds.includes(f.id.toString());
                return (
                  <label
                    key={`sc-fidele-select-${f.id}-${idx}`}
                    onClick={() => toggleParticipant(f.id.toString())}
                    className={`flex items-center justify-between p-2 cursor-pointer transition-colors text-xs ${
                      isSelected ? "bg-rose-50/60 dark:bg-rose-900/30 font-bold text-rose-900 dark:text-rose-200" : "hover:bg-slate-50 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {isSelected ? (
                        <CheckSquare className="h-4 w-4 text-rose-700 shrink-0" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-300 shrink-0" />
                      )}
                      <span>{f.nom} {f.prenom}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">{f.matricule}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            className="w-full py-3 rounded-xl font-bold text-white bg-rose-700 hover:bg-rose-800 text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Enregistrer le Registre
          </motion.button>
        </form>
      </motion.div>

      {/* History Cards */}
      <div className="lg:col-span-2 space-y-4">
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-md p-5 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 flex items-center justify-between"
        >
          <div>
            <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-base flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-rose-700 dark:text-rose-400" />
              Registre Historique de la Sainte Cène
            </h3>
            <p className="text-xs text-slate-400 dark:text-slate-500">Consultez les fidèles qui ont pris la communion lors des précédents cultes</p>
          </div>
          <span className="text-xs font-bold bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 px-3 py-1 rounded-full border border-rose-100 dark:border-rose-800/60">
            {sainteCene.length} célébration(s)
          </span>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ staggerChildren: 0.05, delayChildren: 0.15 }}
          className="space-y-4"
        >
          {sainteCene.length > 0 ? (
            [...sainteCene].reverse().map((sc, idx) => (
              <motion.div 
                key={`sc-card-${sc.id}-${idx}`} 
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -2 }}
                className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-md p-5 rounded-2xl shadow-xs hover:shadow-md border border-slate-200 dark:border-slate-700 space-y-3 transition-shadow"
              >
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
                  <div>
                    <h4 className="font-black text-slate-800 dark:text-slate-100 text-sm flex items-center gap-2">
                      <CalendarDays className="h-4 w-4 text-rose-700 dark:text-rose-400" />
                      Culte du {new Date(sc.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                    </h4>
                    {sc.celebrant && (
                      <span className="text-xs text-slate-500 dark:text-slate-400">Officiant: <strong>{sc.celebrant}</strong></span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-extrabold bg-rose-100 dark:bg-rose-900/40 text-rose-800 dark:text-rose-200 px-3 py-1 rounded-full">
                      {sc.participants.length} communiants
                    </span>
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={() => onDeleteSainteCene(sc.id)}
                      className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-colors cursor-pointer"
                      title="Supprimer ce registre"
                    >
                      <Trash2 className="h-4 w-4" />
                    </motion.button>
                  </div>
                </div>

                {/* Participant Badges */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {sc.participants.map((pId, pIdx) => {
                    const f = fideles.find(x => x.id.toString() === pId.toString());
                    return (
                      <span key={`sc-p-${sc.id}-${pId}-${pIdx}`} className="bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-xs font-medium px-2.5 py-1 rounded-lg">
                        {f ? `${f.nom} ${f.prenom}` : `FID #${pId}`}
                      </span>
                    );
                  })}
                </div>
              </motion.div>
            ))
          ) : (
            <div className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-md p-12 rounded-2xl border border-slate-200 dark:border-slate-700 text-center text-slate-400 dark:text-slate-500">
              Aucune célébration de la Sainte Cène répertoriée.
            </div>
          )}
        </motion.div>
      </div>

    </div>
  );
};
