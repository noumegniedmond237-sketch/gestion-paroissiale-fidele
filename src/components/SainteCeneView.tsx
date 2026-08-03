import React, { useMemo, useState } from 'react';
import {
  Church,
  Plus,
  Trash2,
  UserCheck,
  CalendarDays,
  Search
} from 'lucide-react';
import { motion } from 'framer-motion';
import { SainteCene, Fidele, Groupe } from '../types';
import { snapshotFidele, displayParticipant } from '../lib/schemas';
import { todayLocalISO, formatDateFr, sortByDateDesc, isFutureDate } from '../lib/dates';
import { formatNombre } from '../lib/format';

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
  // Form State — IDs numériques, célébrant volontairement vide (pas de valeur fictive pré-remplie)
  const [dateCelebration, setDateCelebration] = useState<string>(todayLocalISO());
  const [celebrant, setCelebrant] = useState<string>('');
  const [selectedParticipantIds, setSelectedParticipantIds] = useState<number[]>([]);
  const [searchFideleTerm, setSearchFideleTerm] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Toggle single participant
  const toggleParticipant = (id: number) => {
    setSelectedParticipantIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Liste filtrée par la recherche
  const filteredFidelesSelection = useMemo(() => {
    const q = searchFideleTerm.trim().toLowerCase();
    if (!q) return fideles;
    return fideles.filter(f =>
      f.nom.toLowerCase().includes(q) ||
      f.prenom.toLowerCase().includes(q) ||
      f.matricule.toLowerCase().includes(q)
    );
  }, [fideles, searchFideleTerm]);

  // « Tout cocher » respecte le filtre de recherche actif (comportement attendu)
  const allFilteredSelected = filteredFidelesSelection.length > 0
    && filteredFidelesSelection.every((f) => selectedParticipantIds.includes(f.id));

  const handleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredIds = new Set(filteredFidelesSelection.map((f) => f.id));
      setSelectedParticipantIds((prev) => prev.filter((id) => !filteredIds.has(id)));
    } else {
      setSelectedParticipantIds((prev) =>
        Array.from(new Set([...prev, ...filteredFidelesSelection.map((f) => f.id)]))
      );
    }
  };

  // Quick Select Group members
  const handleSelectGroup = (groupMemberIds: number[], groupName: string) => {
    setSelectedParticipantIds((prev) => Array.from(new Set([...prev, ...groupMemberIds])));
    triggerNotification(`Membres du groupe ${groupName} ajoutés à la sélection.`, 'info');
  };

  // Submit Handler — unicité de la date, célébrant requis, snapshots d'identité
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (selectedParticipantIds.length === 0) {
      triggerNotification('Veuillez cocher au moins un fidèle participant.', 'warning');
      return;
    }
    if (!celebrant.trim()) {
      triggerNotification('Veuillez renseigner le nom du célébrant / officiant.', 'warning');
      return;
    }

    const dateFinale = dateCelebration || todayLocalISO();
    if (isFutureDate(dateFinale)) {
      triggerNotification("La date de la célébration ne peut pas être dans le futur.", 'warning');
      return;
    }

    // Unicité métier : une seule célébration par date
    if (sainteCene.some((sc) => sc.date === dateFinale)) {
      triggerNotification(`Un registre existe déjà pour le ${formatDateFr(dateFinale)}. Supprimez-le d'abord si nécessaire.`, 'danger');
      return;
    }

    // Snapshots d'identité : le registre historique survit à la suppression des fidèles
    const participants = selectedParticipantIds
      .map((id) => fideles.find((f) => f.id === id))
      .filter((f): f is Fidele => f !== undefined)
      .map(snapshotFidele);

    const count = participants.length;

    setIsSubmitting(true);
    onAddSainteCene({
      date: dateFinale,
      celebrant: celebrant.trim(),
      participants
    });

    setSelectedParticipantIds([]);
    setCelebrant('');
    triggerNotification(`Célébration enregistrée avec ${count} communiants !`, 'success');
    setTimeout(() => setIsSubmitting(false), 400);
  };

  // Historique trié par date réelle décroissante
  const sortedRegistres = useMemo(() => sortByDateDesc(sainteCene), [sainteCene]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

      {/* Recording Form */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/90 backdrop-blur-md p-6 rounded-2xl shadow-sm border border-slate-200 h-fit space-y-4"
      >
        <h3 className="font-extrabold text-slate-800 text-base flex items-center gap-2">
          <Church className="h-5 w-5 text-rose-700" />
          Enregistrer Célébration Sainte Cène
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="sc-date" className="block text-xs font-bold uppercase text-slate-500 mb-1">Date du Culte / Communion *</label>
            <input
              id="sc-date"
              type="date"
              value={dateCelebration}
              max={todayLocalISO()}
              onChange={(e) => setDateCelebration(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
              required
            />
          </div>

          <div>
            <label htmlFor="sc-celebrant" className="block text-xs font-bold uppercase text-slate-500 mb-1">Célébrant / Officiant *</label>
            <input
              id="sc-celebrant"
              type="text"
              value={celebrant}
              onChange={(e) => setCelebrant(e.target.value)}
              placeholder="Ex: Rév. Jean Dupont"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
              required
            />
          </div>

          {/* Quick Group Select Shortcuts */}
          {groupes.length > 0 && (
            <div className="space-y-1.5">
              <span className="block text-[11px] font-bold uppercase text-slate-400">Raccourci par Groupe :</span>
              <div className="flex flex-wrap gap-1">
                {groupes.map((g) => (
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    key={`sc-group-shortcut-${g.id}`}
                    type="button"
                    onClick={() => handleSelectGroup(g.membres, g.nom)}
                    className="text-[10px] font-extrabold bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1 rounded-lg border border-slate-200 transition-colors cursor-pointer"
                  >
                    + {g.nom}
                  </motion.button>
                ))}
              </div>
            </div>
          )}

          {/* Participants Selection Box */}
          <div className="space-y-2 border border-slate-200 p-3 rounded-xl bg-slate-50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">
                Cocher les Communiants ({selectedParticipantIds.length}/{fideles.length})
              </span>
              <button
                type="button"
                onClick={handleSelectAllFiltered}
                className="text-[11px] font-bold text-[#3b6e36] hover:underline cursor-pointer"
                title="Appliqué à la liste filtrée ci-dessous"
              >
                {allFilteredSelected ? "Tout décocher" : "Tout cocher"} (filtrés)
              </button>
            </div>

            <div className="relative">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Filtrer la liste..."
                value={searchFideleTerm}
                onChange={(e) => setSearchFideleTerm(e.target.value)}
                className="w-full pl-8 pr-2 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none bg-white"
              />
            </div>

            <div className="max-h-48 overflow-y-auto divide-y divide-slate-200/60 bg-white border border-slate-200 rounded-lg">
              {filteredFidelesSelection.map((f) => {
                const isSelected = selectedParticipantIds.includes(f.id);
                return (
                  <label
                    key={`sc-fidele-select-${f.id}`}
                    className={`flex items-center justify-between p-2 cursor-pointer transition-colors text-xs ${
                      isSelected ? "bg-rose-50/60 font-bold text-rose-900" : "hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {/* Vraie case à cocher (clavier & lecteurs d'écran) */}
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleParticipant(f.id)}
                        className="h-4 w-4 shrink-0 accent-rose-700 cursor-pointer"
                      />
                      <span>{f.nom} {f.prenom}</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">{f.matricule}</span>
                  </label>
                );
              })}
              {filteredFidelesSelection.length === 0 && (
                <p className="p-3 text-xs text-slate-400 text-center">Aucun fidèle ne correspond au filtre.</p>
              )}
            </div>
          </div>

          <motion.button
            whileHover={isSubmitting ? undefined : { scale: 1.02 }}
            whileTap={isSubmitting ? undefined : { scale: 0.98 }}
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl font-bold text-white bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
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
          className="bg-white/90 backdrop-blur-md p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between"
        >
          <div>
            <h3 className="font-extrabold text-slate-800 text-base flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-rose-700" />
              Registre Historique de la Sainte Cène
            </h3>
            <p className="text-xs text-slate-400">Consultez les fidèles qui ont pris la communion lors des précédents cultes</p>
          </div>
          <span className="text-xs font-bold bg-rose-50 text-rose-700 px-3 py-1 rounded-full border border-rose-100">
            {formatNombre(sainteCene.length)} célébration(s)
          </span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ staggerChildren: 0.05, delayChildren: 0.15 }}
          className="space-y-4"
        >
          {sortedRegistres.length > 0 ? (
            sortedRegistres.map((sc) => (
              <motion.div
                key={`sc-card-${sc.id}`}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -2 }}
                className="bg-white/90 backdrop-blur-md p-5 rounded-2xl shadow-sm hover:shadow-md border border-slate-200 space-y-3 transition-shadow"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h4 className="font-black text-slate-800 text-sm flex items-center gap-2 capitalize">
                      <CalendarDays className="h-4 w-4 text-rose-700" />
                      Culte du {formatDateFr(sc.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                    </h4>
                    {sc.celebrant && (
                      <span className="text-xs text-slate-500">Officiant: <strong>{sc.celebrant}</strong></span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-extrabold bg-rose-100 text-rose-800 px-3 py-1 rounded-full">
                      {formatNombre(sc.participants.length)} communiants
                    </span>
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={() => onDeleteSainteCene(sc.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Supprimer ce registre"
                    >
                      <Trash2 className="h-4 w-4" />
                    </motion.button>
                  </div>
                </div>

                {/* Participant Badges — identités snapshotées (survivent aux suppressions) */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {sc.participants.map((p) => {
                    const estArchive = p.fideleId === null;
                    return (
                      <span
                        key={`sc-p-${sc.id}-${p.matricule || p.nom}`}
                        className={`text-xs font-medium px-2.5 py-1 rounded-lg border ${
                          estArchive
                            ? "bg-slate-50 border-slate-200 text-slate-400 italic"
                            : "bg-slate-100 border-slate-200 text-slate-700"
                        }`}
                        title={p.matricule ? `Matricule: ${p.matricule}` : 'Ancien fidèle (archive)'}
                      >
                        {displayParticipant(p)}
                      </span>
                    );
                  })}
                </div>
              </motion.div>
            ))
          ) : (
            <div className="bg-white/90 backdrop-blur-md p-12 rounded-2xl border border-slate-200 text-center text-slate-400">
              Aucune célébration de la Sainte Cène répertoriée.
            </div>
          )}
        </motion.div>
      </div>

    </div>
  );
};
