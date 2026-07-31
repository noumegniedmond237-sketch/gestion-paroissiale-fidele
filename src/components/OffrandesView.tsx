import React, { useState, useMemo } from 'react';
import { 
  DollarSign, 
  Plus, 
  Trash2, 
  Search, 
  Download, 
  CalendarDays, 
  CreditCard, 
  FileText,
  UserCheck
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Offrande, Fidele } from '../types';
import { downloadCSV } from '../lib/initialData';

interface OffrandesViewProps {
  offrandes: Offrande[];
  fideles: Fidele[];
  onAddOffrande: (newOffrande: Omit<Offrande, 'id'>) => void;
  onDeleteOffrande: (id: number) => void;
  triggerNotification: (message: string, type?: 'success' | 'danger' | 'warning' | 'info') => void;
}

export const OffrandesView: React.FC<OffrandesViewProps> = ({
  offrandes,
  fideles,
  onAddOffrande,
  onDeleteOffrande,
  triggerNotification,
}) => {
  // Form State
  const [fideleId, setFideleId] = useState<string>('');
  const [typeOffrande, setTypeOffrande] = useState<string>('travaux');
  const [montant, setMontant] = useState<string>('');
  const [dateOffrande, setDateOffrande] = useState<string>(new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState<string>('');

  // Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('all');

  // Submit Handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(montant);
    if (!parsedAmount || parsedAmount <= 0) {
      triggerNotification('Le montant doit être un chiffre positif.', 'warning');
      return;
    }

    const fidId = fideleId ? parseInt(fideleId, 10) : 0;

    onAddOffrande({
      fideleId: fidId,
      type: typeOffrande,
      montant: parsedAmount,
      date: dateOffrande || new Date().toISOString().split('T')[0],
      note: note.trim() || undefined
    });

    setMontant('');
    setNote('');
    triggerNotification(`Offrande de ${parsedAmount.toLocaleString()} FCFA enregistrée !`, 'success');
  };

  // Filtered list
  const filteredOffrandes = useMemo(() => {
    return offrandes.filter(o => {
      const f = fideles.find(x => x.id === o.fideleId);
      const query = searchTerm.toLowerCase();
      
      const matchesSearch = 
        (f && (f.nom.toLowerCase().includes(query) || f.prenom.toLowerCase().includes(query) || f.matricule.toLowerCase().includes(query))) ||
        o.type.toLowerCase().includes(query) ||
        (o.note && o.note.toLowerCase().includes(query)) ||
        o.montant.toString().includes(query);

      const matchesType = filterType === 'all' || o.type === filterType;

      return matchesSearch && matchesType;
    });
  }, [offrandes, fideles, searchTerm, filterType]);

  const totalFilteredSum = useMemo(() => {
    return filteredOffrandes.reduce((acc, curr) => acc + curr.montant, 0);
  }, [filteredOffrandes]);

  // Export CSV
  const handleExportCSV = () => {
    if (filteredOffrandes.length === 0) {
      triggerNotification('Aucune donnée financière à exporter.', 'warning');
      return;
    }

    let csv = 'Date;Type;Montant_FCFA;Fidele_Matricule;Fidele_Nom;Fidele_Prenom;Note\n';
    filteredOffrandes.forEach(o => {
      const f = fideles.find(x => x.id === o.fideleId);
      csv += `"${o.date}";"${o.type}";"${o.montant}";"${f?.matricule || ''}";"${f?.nom || 'Anonyme'}";"${f?.prenom || ''}";"${o.note || ''}"\n`;
    });

    downloadCSV(csv, `historique_offrandes_${new Date().toISOString().split('T')[0]}.csv`);
    triggerNotification('Historique des offrandes exporté en CSV.', 'info');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Form: Enregistrer Offrande */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-md p-6 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 h-fit space-y-4"
      >
        <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-base flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-[#3b6e36] dark:text-emerald-400" />
          Nouveau Versement d'Offrande
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Paroissien (Optionnel)</label>
            <select
              value={fideleId}
              onChange={(e) => setFideleId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36] text-slate-800 dark:text-slate-100"
            >
              <option value="">-- Donateur anonyme / Culte général --</option>
              {fideles.map((f, idx) => (
                <option key={`offrande-fidele-opt-${f.id}-${idx}`} value={f.id}>
                  {f.nom} {f.prenom} ({f.matricule})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Nature / Type de Versement *</label>
            <select
              value={typeOffrande}
              onChange={(e) => setTypeOffrande(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36] text-slate-800 dark:text-slate-100 font-medium"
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
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Montant Versé (FCFA) *</label>
            <input
              type="number"
              value={montant}
              onChange={(e) => setMontant(e.target.value)}
              placeholder="Ex: 25000"
              min="1"
              step="500"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm font-extrabold text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Date du Versement *</label>
            <input
              type="date"
              value={dateOffrande}
              onChange={(e) => setDateOffrande(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">Note / Détail supplémentaire</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex: Reçu #1042 / Chèque"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
            />
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            className="w-full py-3 rounded-xl font-bold text-white bg-[#3b6e36] hover:bg-[#2d5a27] text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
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
        className="lg:col-span-2 bg-white/90 dark:bg-slate-800/90 backdrop-blur-md rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 p-5 space-y-4 flex flex-col justify-between"
      >
        
        {/* Header & Filter Toolbar */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-700 pb-3">
            <div>
              <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-base flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-[#3b6e36] dark:text-emerald-400" />
                Historique des Versements Financiers
              </h3>
              <p className="text-xs text-slate-400">Total sélectionné: <strong className="text-emerald-700">{totalFilteredSum.toLocaleString()} FCFA</strong></p>
            </div>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleExportCSV}
              className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 px-3 py-1.5 rounded-xl font-bold text-xs inline-flex items-center gap-1.5 transition-colors border border-slate-200 dark:border-slate-600 self-start sm:self-auto cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </motion.button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                placeholder="Rechercher par nom, note..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
              />
            </div>

            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36] text-slate-700 dark:text-slate-200 font-medium"
            >
              <option value="all">Toutes les natures</option>
              <option value="travaux">Travaux de l'Église</option>
              <option value="recoltes">Fête des Récoltes</option>
              <option value="saintecene">Sainte Cène</option>
              <option value="dime">Dîmes</option>
              <option value="don">Dons</option>
            </select>
          </div>
        </div>

        {/* History Table */}
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl flex-1">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold uppercase">
                <th className="p-3">Date</th>
                <th className="p-3">Donateur</th>
                <th className="p-3">Nature</th>
                <th className="p-3">Montant</th>
                <th className="p-3">Note</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {filteredOffrandes.length > 0 ? (
                [...filteredOffrandes].reverse().map((o, idx) => {
                  const f = fideles.find(x => x.id === o.fideleId);
                  return (
                    <motion.tr 
                      key={`offrande-table-row-${o.id}-${idx}`} 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-700/40 transition-colors"
                    >
                      <td className="p-3 font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {new Date(o.date).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="p-3 font-extrabold text-slate-800 dark:text-slate-100">
                        {f ? `${f.nom} ${f.prenom}` : <span className="text-slate-400 font-normal italic dark:text-slate-500">Anonyme</span>}
                      </td>
                      <td className="p-3">
                        <span className="capitalize font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded text-[11px]">
                          {o.type === 'travaux' ? "Travaux Église" : o.type === 'recoltes' ? "Fête Récoltes" : o.type === 'saintecene' ? "Sainte Cène" : o.type === 'dime' ? "Dîme" : "Don"}
                        </span>
                      </td>
                      <td className="p-3 font-black text-emerald-800 dark:text-emerald-300">
                        {o.montant.toLocaleString()} FCFA
                      </td>
                      <td className="p-3 text-slate-500 dark:text-slate-400 max-w-[150px] truncate">
                        {o.note || "-"}
                      </td>
                      <td className="p-3 text-right">
                        <motion.button
                          whileTap={{ scale: 0.9 }}
                          onClick={() => onDeleteOffrande(o.id)}
                          className="p-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-colors cursor-pointer"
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
                  <td colSpan={6} className="p-8 text-center text-slate-400 dark:text-slate-500">
                    Aucun versement ne correspond à votre recherche.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

      </motion.div>

    </div>
  );
};
