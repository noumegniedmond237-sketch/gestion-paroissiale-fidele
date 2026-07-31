import React, { useMemo } from 'react';
import { 
  FileSpreadsheet, 
  Printer, 
  TrendingUp, 
  Users, 
  DollarSign, 
  PieChart as PieChartIcon,
  CheckCircle2,
  CalendarDays
} from 'lucide-react';
import { Fidele, Offrande, Groupe, SainteCene } from '../types';
import { calculateAge } from '../lib/initialData';

interface ReportsViewProps {
  fideles: Fidele[];
  offrandes: Offrande[];
  groupes: Groupe[];
  sainteCene: SainteCene[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  fideles,
  offrandes,
  groupes,
  sainteCene,
}) => {
  // Calculations
  const totalFideles = fideles.length;
  const menCount = fideles.filter(f => f.sexe === 'M').length;
  const womenCount = fideles.filter(f => f.sexe === 'F').length;

  const childrenCount = fideles.filter(f => {
    const a = calculateAge(f.dateNaissance);
    return (a !== null && a < 18) || f.qualite === 'enfant';
  }).length;

  const totalOffrandes = offrandes.reduce((acc, curr) => acc + curr.montant, 0);

  // Group breakdown
  const categorySums = useMemo(() => {
    const sums: { [key: string]: number } = {
      travaux: 0,
      recoltes: 0,
      saintecene: 0,
      dime: 0,
      don: 0
    };
    offrandes.forEach(o => {
      if (o.type in sums) {
        sums[o.type] += o.montant;
      } else {
        sums.travaux += o.montant;
      }
    });
    return sums;
  }, [offrandes]);

  // Handle Print
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      
      {/* Printable Header Bar */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-lg flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-[#3b6e36] dark:text-emerald-400" />
            Synthèse &amp; Rapports Paroissiaux Globaux
          </h3>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Rapport statistique financier et démographique officiel</p>
        </div>

        <button
          onClick={handlePrint}
          className="bg-[#3b6e36] hover:bg-[#2d5a27] text-white px-5 py-2.5 rounded-xl font-bold text-xs inline-flex items-center gap-2 shadow-xs transition-all no-print"
        >
          <Printer className="h-4 w-4" /> Imprimer le Rapport
        </button>
      </div>

      {/* Main Print Container */}
      <div className="space-y-6 bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700">
        
        {/* Church Official Letterhead for Print */}
        <div className="text-center pb-6 border-b-2 border-slate-800 dark:border-slate-600 space-y-1">
          <h2 className="text-2xl font-black uppercase text-slate-900 dark:text-slate-100 tracking-wider">Église Évangélique &bull; Paroisse Fidélité</h2>
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Direction Générale des Registres &amp; de la Comptabilité Paroissiale</p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500">Édité le {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>

        {/* Section 1: Demographics */}
        <div className="space-y-3">
          <h4 className="font-extrabold text-slate-800 dark:text-slate-100 text-sm uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
            <Users className="h-4 w-4 text-[#3b6e36] dark:text-emerald-400" />
            I. Statistiques Démographiques des Paroissiens
          </h4>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            <div className="bg-slate-50 dark:bg-slate-700/50 p-4 rounded-xl border border-slate-200 dark:border-slate-600">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase">Effectif Total</span>
              <h3 className="text-xl font-black text-slate-800 dark:text-slate-100 mt-1">{totalFideles}</h3>
            </div>
            <div className="bg-emerald-50 dark:bg-emerald-900/20 p-4 rounded-xl border border-emerald-100 dark:border-emerald-800/60">
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase">Hommes (M)</span>
              <h3 className="text-xl font-black text-emerald-900 dark:text-emerald-200 mt-1">{menCount}</h3>
            </div>
            <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-xl border border-amber-100 dark:border-amber-800/60">
              <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 uppercase">Femmes (F)</span>
              <h3 className="text-xl font-black text-amber-900 dark:text-amber-200 mt-1">{womenCount}</h3>
            </div>
            <div className="bg-rose-50 dark:bg-rose-900/20 p-4 rounded-xl border border-rose-100 dark:border-rose-800/60">
              <span className="text-[10px] font-bold text-rose-700 dark:text-rose-300 uppercase">Enfants (&lt;18)</span>
              <h3 className="text-xl font-black text-rose-900 dark:text-rose-200 mt-1">{childrenCount}</h3>
            </div>
          </div>
        </div>

        {/* Section 2: Finances */}
        <div className="space-y-3 pt-4">
          <h4 className="font-extrabold text-slate-800 dark:text-slate-100 text-sm uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
            <DollarSign className="h-4 w-4 text-[#3b6e36] dark:text-emerald-400" />
            II. Bilan Financier Général
          </h4>

          <div className="bg-emerald-900 dark:bg-emerald-900 text-white p-6 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-xs uppercase font-bold text-emerald-200">Total Recettes Cumulées</span>
              <h2 className="text-3xl font-black mt-1">{totalOffrandes.toLocaleString()} FCFA</h2>
            </div>
            <div className="text-right text-xs text-emerald-200">
              <p>Nombre de versements: <strong>{offrandes.length}</strong></p>
              <p>Moyenne par versement: <strong>{offrandes.length > 0 ? Math.round(totalOffrandes / offrandes.length).toLocaleString() : 0} FCFA</strong></p>
            </div>
          </div>

          {/* Table Breakdown */}
          <table className="w-full text-left text-xs border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden mt-3">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-700 font-bold text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-600">
                <th className="p-3">Catégorie de Recette</th>
                <th className="p-3">Total Collecté</th>
                <th className="p-3 text-right">Part (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
              <tr>
                <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">1. Travaux de construction / Rénovation</td>
                <td className="p-3 font-bold text-slate-900 dark:text-slate-100">{categorySums.travaux.toLocaleString()} FCFA</td>
                <td className="p-3 text-right text-slate-500 dark:text-slate-400">
                  {totalOffrandes > 0 ? ((categorySums.travaux / totalOffrandes) * 100).toFixed(1) : 0}%
                </td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">2. Fête des Récoltes &amp; Moisson</td>
                <td className="p-3 font-bold text-slate-900 dark:text-slate-100">{categorySums.recoltes.toLocaleString()} FCFA</td>
                <td className="p-3 text-right text-slate-500 dark:text-slate-400">
                  {totalOffrandes > 0 ? ((categorySums.recoltes / totalOffrandes) * 100).toFixed(1) : 0}%
                </td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">3. Offrandes de la Sainte Cène</td>
                <td className="p-3 font-bold text-slate-900 dark:text-slate-100">{categorySums.saintecene.toLocaleString()} FCFA</td>
                <td className="p-3 text-right text-slate-500 dark:text-slate-400">
                  {totalOffrandes > 0 ? ((categorySums.saintecene / totalOffrandes) * 100).toFixed(1) : 0}%
                </td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">4. Dîmes Mensuelles des Paroissiens</td>
                <td className="p-3 font-bold text-slate-900 dark:text-slate-100">{categorySums.dime.toLocaleString()} FCFA</td>
                <td className="p-3 text-right text-slate-500 dark:text-slate-400">
                  {totalOffrandes > 0 ? ((categorySums.dime / totalOffrandes) * 100).toFixed(1) : 0}%
                </td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">5. Dons &amp; Actions de grâce</td>
                <td className="p-3 font-bold text-slate-900 dark:text-slate-100">{categorySums.don.toLocaleString()} FCFA</td>
                <td className="p-3 text-right text-slate-500 dark:text-slate-400">
                  {totalOffrandes > 0 ? ((categorySums.don / totalOffrandes) * 100).toFixed(1) : 0}%
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Section 3: Groups & Communions */}
        <div className="space-y-3 pt-4">
          <h4 className="font-extrabold text-slate-800 dark:text-slate-100 text-sm uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
            <PieChartIcon className="h-4 w-4 text-[#3b6e36] dark:text-emerald-400" />
            III. Activités Spirituelles &amp; Mouvements
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
              <span className="font-bold text-slate-700 dark:text-slate-200 block">Associations &amp; Mouvements ({groupes.length})</span>
              <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                {groupes.map(g => (
                  <li key={g.id} className="flex justify-between border-b border-slate-100 dark:border-slate-700 pb-1">
                    <span>{g.nom}</span>
                    <strong>{g.membres.length} membres</strong>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
              <span className="font-bold text-slate-700 dark:text-slate-200 block">Sainte Cène - Registre Célébrations ({sainteCene.length})</span>
              <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                {sainteCene.map(sc => (
                  <li key={sc.id} className="flex justify-between border-b border-slate-100 dark:border-slate-700 pb-1">
                    <span>Culte du {new Date(sc.date).toLocaleDateString('fr-FR')}</span>
                    <strong>{sc.participants.length} communiants</strong>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Signatures for Print */}
        <div className="pt-12 grid grid-cols-2 text-center text-xs text-slate-700 dark:text-slate-300 border-t border-slate-200 dark:border-slate-700 mt-8">
          <div>
            <p className="font-extrabold uppercase">Le Secrétaire Paroissial</p>
            <div className="h-16"></div>
            <p className="text-slate-400 dark:text-slate-500 italic">Signature &amp; Cachet</p>
          </div>
          <div>
            <p className="font-extrabold uppercase">Le Pasteur Président</p>
            <div className="h-16"></div>
            <p className="text-slate-400 dark:text-slate-500 italic">Signature &amp; Cachet</p>
          </div>
        </div>

      </div>

    </div>
  );
};
