import React, { useState, useMemo } from 'react';
import {
  DollarSign,
  Plus,
  Trash2,
  Search,
  Download,
  CreditCard,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Offrande, Fidele, TypeOffrande } from '../types';
import { downloadTextFile, csvRow, parseMontant, formatMontant } from '../lib/format';
import { todayLocalISO, formatDateFr, isFutureDate, isWithinPeriod } from '../lib/dates';
import { getTypeOffrandeInfo, TYPES_OFFRANDE_KEYS } from '../lib/constants';
import { displayDonateur } from '../lib/schemas';
import { usePagination } from '../hooks/usePagination';
import { PaginationBar } from './PaginationBar';
import { SortableTh, SortState, applySort } from './SortableTh';

interface OffrandesViewProps {
  offrandes: Offrande[];
  fideles: Fidele[];
  onAddOffrande: (newOffrande: Omit<Offrande, 'id'>) => void;
  onDeleteOffrande: (id: number) => void;
  triggerNotification: (message: string, type?: 'success' | 'danger' | 'warning' | 'info') => void;
}

type SortKey = 'date' | 'donateur' | 'type' | 'montant';

export const OffrandesView: React.FC<OffrandesViewProps> = ({
  offrandes,
  fideles,
  onAddOffrande,
  onDeleteOffrande,
  triggerNotification,
}) => {
  // Form State
  const [fideleId, setFideleId] = useState<string>('');
  const [typeOffrande, setTypeOffrande] = useState<TypeOffrande>('travaux');
  const [montant, setMontant] = useState<string>('');
  const [dateOffrande, setDateOffrande] = useState<string>(todayLocalISO());
  const [note, setNote] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Sort State
  const [sort, setSort] = useState<SortState<SortKey>>({ key: 'date', direction: 'desc' });

  // Submit Handler — montant strict (format FR accepté), pas de date future, anti double-clic
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const parsedAmount = parseMontant(montant);
    if (parsedAmount === null || parsedAmount <= 0) {
      triggerNotification('Le montant doit être un nombre positif valide (ex: 25000 ou 12500,50).', 'warning');
      return;
    }
    if (parsedAmount > 1_000_000_000) {
      triggerNotification('Montant aberrant : veuillez vérifier la saisie.', 'warning');
      return;
    }

    const dateFinale = dateOffrande || todayLocalISO();
    if (isFutureDate(dateFinale)) {
      triggerNotification("La date du versement ne peut pas être dans le futur.", 'warning');
      return;
    }

    const fidId = fideleId ? parseInt(fideleId, 10) : null;
    const donateur = fidId !== null ? fideles.find((f) => f.id === fidId) : undefined;

    setIsSubmitting(true);
    onAddOffrande({
      fideleId: fidId,
      donateurNom: donateur ? `${donateur.nom} ${donateur.prenom}` : null,
      type: typeOffrande,
      montant: parsedAmount,
      date: dateFinale,
      note: note.trim() || undefined
    });

    setMontant('');
    setNote('');
    setFideleId('');
    triggerNotification(`Offrande de ${formatMontant(parsedAmount)} enregistrée !`, 'success');
    setTimeout(() => setIsSubmitting(false), 400);
  };

  // Filtered + sorted list
  const sortedOffrandes = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    const filtered = offrandes.filter(o => {
      const donateur = displayDonateur(o, fideles).toLowerCase();
      const info = getTypeOffrandeInfo(o.type);

      const matchesSearch = !query ||
        donateur.includes(query) ||
        info.label.toLowerCase().includes(query) ||
        info.short.toLowerCase().includes(query) ||
        (o.note && o.note.toLowerCase().includes(query)) ||
        o.montant.toString() === query;

      const matchesType = filterType === 'all' || o.type === filterType;
      const matchesPeriod = isWithinPeriod(o.date, dateFrom || null, dateTo || null);

      return matchesSearch && matchesType && matchesPeriod;
    });

    return applySort<Offrande, SortKey>(filtered, sort, {
      date: (o) => o.date,
      donateur: (o) => displayDonateur(o, fideles).toLowerCase(),
      type: (o) => getTypeOffrandeInfo(o.type).short,
      montant: (o) => o.montant,
    });
  }, [offrandes, fideles, searchTerm, filterType, dateFrom, dateTo, sort]);

  const pagination = usePagination(sortedOffrandes, 10);

  const totalFilteredSum = useMemo(() => {
    return sortedOffrandes.reduce((acc, curr) => acc + curr.montant, 0);
  }, [sortedOffrandes]);

  // Export CSV — respecte les filtres ET le tri courants, cellules échappées
  const handleExportCSV = () => {
    if (sortedOffrandes.length === 0) {
      triggerNotification('Aucune donnée financière à exporter.', 'warning');
      return;
    }

    let csv = csvRow(['Date', 'Type', 'Montant_FCFA', 'Fidele_Matricule', 'Donateur_Nom', 'Donateur_Prenom', 'Note']);
    sortedOffrandes.forEach(o => {
      const f = o.fideleId !== null ? fideles.find(x => x.id === o.fideleId) : undefined;
      const nomDonateur = f?.nom ?? (o.donateurNom ?? 'Anonyme');
      const prenomDonateur = f?.prenom ?? '';
      csv += csvRow([o.date, getTypeOffrandeInfo(o.type).short, o.montant, f?.matricule ?? '', nomDonateur, prenomDonateur, o.note ?? '']);
    });

    downloadTextFile(csv, `historique_offrandes_${todayLocalISO()}.csv`, 'text/csv;charset=utf-8;', true);
    triggerNotification(`${sortedOffrandes.length} versement(s) exporté(s) en CSV.`, 'info');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

      {/* Form: Enregistrer Offrande */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/90 backdrop-blur-md p-6 rounded-2xl shadow-sm border border-slate-200 h-fit space-y-4"
      >
        <h3 className="font-extrabold text-slate-800 text-base flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-[#3b6e36]" />
          Nouveau Versement d'Offrande
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="offrande-donateur" className="block text-xs font-bold uppercase text-slate-500 mb-1">Paroissien (Optionnel)</label>
            <select
              id="offrande-donateur"
              value={fideleId}
              onChange={(e) => setFideleId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36] bg-white text-slate-800"
            >
              <option value="">-- Donateur anonyme / Culte général --</option>
              {fideles.map((f) => (
                <option key={`offrande-fidele-opt-${f.id}`} value={f.id}>
                  {f.nom} {f.prenom} ({f.matricule})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="offrande-type" className="block text-xs font-bold uppercase text-slate-500 mb-1">Nature / Type de Versement *</label>
            <select
              id="offrande-type"
              value={typeOffrande}
              onChange={(e) => setTypeOffrande(e.target.value as TypeOffrande)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36] bg-white text-slate-800 font-medium"
              required
            >
              <option value="travaux">Travaux de construction / Rénovation</option>
              <option value="recoltes">Fête des Récoltes &amp; Moisson</option>
              <option value="saintecene">Sainte Cène</option>
              <option value="dime">Dîme Mensuelle</option>
              <option value="don">Don &amp; Action de Grâce</option>
            </select>
          </div>

          <div>
            <label htmlFor="offrande-montant" className="block text-xs font-bold uppercase text-slate-500 mb-1">Montant Versé (FCFA) *</label>
            <input
              id="offrande-montant"
              type="text"
              inputMode="decimal"
              value={montant}
              onChange={(e) => setMontant(e.target.value)}
              placeholder="Ex: 25000 ou 12500,50"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-extrabold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
              required
            />
          </div>

          <div>
            <label htmlFor="offrande-date" className="block text-xs font-bold uppercase text-slate-500 mb-1">Date du Versement *</label>
            <input
              id="offrande-date"
              type="date"
              value={dateOffrande}
              max={todayLocalISO()}
              onChange={(e) => setDateOffrande(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
              required
            />
          </div>

          <div>
            <label htmlFor="offrande-note" className="block text-xs font-bold uppercase text-slate-500 mb-1">Note / Détail supplémentaire</label>
            <input
              id="offrande-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex: Reçu #1042 / Chèque"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
            />
          </div>

          <motion.button
            whileHover={isSubmitting ? undefined : { scale: 1.02 }}
            whileTap={isSubmitting ? undefined : { scale: 0.98 }}
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl font-bold text-white bg-[#3b6e36] hover:bg-[#2d5a27] disabled:opacity-60 text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Enregistrer l'Offrande
          </motion.button>
        </form>
      </motion.div>

      {/* History Table & Filter */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="lg:col-span-2 bg-white/90 backdrop-blur-md rounded-2xl shadow-sm border border-slate-200 p-5 space-y-4 flex flex-col justify-between"
      >

        {/* Header & Filter Toolbar */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-extrabold text-slate-800 text-base flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-[#3b6e36]" />
                Historique des Versements Financiers
              </h3>
              <p className="text-xs text-slate-400">Total sélectionné: <strong className="text-emerald-700">{formatMontant(totalFilteredSum)}</strong></p>
            </div>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleExportCSV}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-xl font-bold text-xs inline-flex items-center gap-1.5 transition-colors border border-slate-200 self-start sm:self-auto cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </motion.button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Rechercher par nom, note..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
              />
            </div>

            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36] bg-white text-slate-700 font-medium"
              aria-label="Filtrer par nature"
            >
              <option value="all">Toutes les natures</option>
              {TYPES_OFFRANDE_KEYS.map((k) => (
                <option key={k} value={k}>{getTypeOffrandeInfo(k).label}</option>
              ))}
            </select>

            <div className="flex items-center gap-1" title="Filtrer par période">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="px-2 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                aria-label="Date de début de période"
                title="Du"
              />
              <span className="text-slate-400 text-xs font-bold">→</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="px-2 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                aria-label="Date de fin de période"
                title="Au"
              />
            </div>
          </div>
        </div>

        {/* History Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-xl flex-1">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase">
                <SortableTh columnKey="date" label="Date" sort={sort} onSort={setSort} />
                <SortableTh columnKey="donateur" label="Donateur" sort={sort} onSort={setSort} />
                <SortableTh columnKey="type" label="Nature" sort={sort} onSort={setSort} />
                <SortableTh columnKey="montant" label="Montant" sort={sort} onSort={setSort} />
                <th className="p-3">Note</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagination.paged.length > 0 ? (
                pagination.paged.map((o) => {
                  const estArchive = o.fideleId !== null && !fideles.some(x => x.id === o.fideleId);
                  const donateur = displayDonateur(o, fideles);
                  return (
                    <motion.tr
                      key={`offrande-table-row-${o.id}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="p-3 font-medium text-slate-600 whitespace-nowrap">
                        {formatDateFr(o.date)}
                      </td>
                      <td className="p-3 font-extrabold text-slate-800">
                        {estArchive
                          ? <span className="text-slate-500 italic" title="Fidèle supprimé — archive">{donateur} (archive)</span>
                          : donateur === 'Anonyme'
                            ? <span className="text-slate-400 font-normal italic">Anonyme</span>
                            : donateur}
                      </td>
                      <td className="p-3">
                        <span className="font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                          {getTypeOffrandeInfo(o.type).short}
                        </span>
                      </td>
                      <td className="p-3 font-black text-emerald-800 whitespace-nowrap">
                        {formatMontant(o.montant)}
                      </td>
                      <td className="p-3 text-slate-500 max-w-[150px] truncate">
                        {o.note || "-"}
                      </td>
                      <td className="p-3 text-right">
                        <motion.button
                          whileTap={{ scale: 0.9 }}
                          onClick={() => onDeleteOffrande(o.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Supprimer la ligne"
                        >
                          <Trash2 className="h-4 w-4" />
                        </motion.button>
                      </td>
                    </motion.tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    Aucun versement ne correspond à vos critères.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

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

      </motion.div>

    </div>
  );
};
