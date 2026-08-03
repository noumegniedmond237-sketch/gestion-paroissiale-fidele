import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Printer,
  Users,
  DollarSign,
  PieChart as PieChartIcon,
  FileDown,
  Church,
  ShieldAlert
} from 'lucide-react';
import { Fidele, Offrande, Groupe, SainteCene, Parametres } from '../types';
import { formatMontant, formatNombre } from '../lib/format';
import { formatDateFr, isWithinPeriod, sortByDateDesc } from '../lib/dates';
import { getTypeOffrandeInfo, TYPES_OFFRANDE_KEYS, SEUILS_ABSENCE_COMMUNION } from '../lib/constants';
import {
  computeDemographie,
  computeSumsByType,
  computeAdjustedPercents,
  computePresenceStats,
  findAbsentsProlonges,
} from '../lib/stats';

interface ReportsViewProps {
  fideles: Fidele[];
  offrandes: Offrande[];
  groupes: Groupe[];
  sainteCene: SainteCene[];
  parametres: Parametres;
  triggerNotification?: (message: string, type?: 'success' | 'danger' | 'warning' | 'info') => void;
}

type PeriodMode = 'all' | 'year' | 'range';

export const ReportsView: React.FC<ReportsViewProps> = ({
  fideles,
  offrandes,
  groupes,
  sainteCene,
  parametres,
  triggerNotification,
}) => {
  // ─── Sélecteur de période ─────────────────────────────────────────────────
  const [periodMode, setPeriodMode] = useState<PeriodMode>('all');
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [rangeFrom, setRangeFrom] = useState('');
  const [rangeTo, setRangeTo] = useState('');
  const [seuilAbsence, setSeuilAbsence] = useState<number>(3);
  const [isExporting, setIsExporting] = useState(false);

  const periodFrom = periodMode === 'year' ? `${selectedYear}-01-01` : periodMode === 'range' ? (rangeFrom || null) : null;
  const periodTo = periodMode === 'year' ? `${selectedYear}-12-31` : periodMode === 'range' ? (rangeTo || null) : null;

  const periodLabel = periodMode === 'all'
    ? 'Depuis l’ouverture des registres'
    : periodMode === 'year'
      ? `Exercice ${selectedYear}`
      : `Du ${rangeFrom ? formatDateFr(rangeFrom) : '…'} au ${rangeTo ? formatDateFr(rangeTo) : '…'}`;

  const availableYears = useMemo(() => {
    const years = new Set<number>();
    offrandes.forEach((o) => { const y = parseInt(o.date.slice(0, 4), 10); if (!isNaN(y)) years.add(y); });
    sainteCene.forEach((sc) => { const y = parseInt(sc.date.slice(0, 4), 10); if (!isNaN(y)) years.add(y); });
    years.add(new Date().getFullYear());
    return Array.from(years).sort((a, b) => b - a);
  }, [offrandes, sainteCene]);

  // Données filtrées par la période (finances + célébrations uniquement)
  const filteredOffrandes = useMemo(
    () => offrandes.filter((o) => isWithinPeriod(o.date, periodFrom, periodTo)),
    [offrandes, periodFrom, periodTo]
  );
  const filteredCelebrations = useMemo(
    () => sortByDateDesc(sainteCene.filter((sc) => isWithinPeriod(sc.date, periodFrom, periodTo))),
    [sainteCene, periodFrom, periodTo]
  );

  // ─── Calculs ──────────────────────────────────────────────────────────────
  const demographie = useMemo(() => computeDemographie(fideles), [fideles]);
  const totalOffrandes = filteredOffrandes.reduce((acc, curr) => acc + curr.montant, 0);

  const categorySums = useMemo(() => computeSumsByType(filteredOffrandes), [filteredOffrandes]);
  // Ne garder que les catégories avec un montant > 0, et ajuster les % pour sommer exactement à 100,0
  const activeCategories = useMemo(
    () => Object.keys(categorySums).filter((k) => categorySums[k] > 0),
    [categorySums]
  );
  const adjustedPercents = useMemo(
    () => computeAdjustedPercents(Object.fromEntries(activeCategories.map((k) => [k, categorySums[k]]))),
    [activeCategories, categorySums]
  );

  const presenceStats = useMemo(
    () => computePresenceStats(fideles, sainteCene, periodFrom, periodTo),
    [fideles, sainteCene, periodFrom, periodTo]
  );
  const absentsProlonges = useMemo(
    () => findAbsentsProlonges(presenceStats, seuilAbsence),
    [presenceStats, seuilAbsence]
  );

  const handlePrint = () => window.print();

  // ─── Export PDF (jsPDF chargé dynamiquement pour ne pas alourdir le bundle) ──
  const handleExportPDF = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      // Résolution robuste des exports (interop CJS/ESM : jspdf expose la classe en export
      // NOMMÉ dans certains bundles, autotable la fonction en default nested).
      const modJspdf = await import('jspdf');
      const jsPDF = ((modJspdf as unknown as { jsPDF?: typeof import('jspdf').jsPDF }).jsPDF
        ?? (modJspdf as { default: typeof import('jspdf').jsPDF }).default) as typeof import('jspdf').jsPDF;
      const modAT = await import('jspdf-autotable');
      const atDefault = (modAT as { default?: unknown }).default as Record<string, unknown> | undefined;
      const autoTable = (((atDefault?.default ?? atDefault?.autoTable ?? atDefault)
        ?? modAT) as unknown) as typeof import('jspdf-autotable').default;

      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();

      // En-tête officiel
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text(parametres.paroisseNom.toUpperCase(), pageWidth / 2, 46, { align: 'center' });
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text('Direction Générale des Registres & de la Comptabilité Paroissiale', pageWidth / 2, 62, { align: 'center' });
      doc.setTextColor(100);
      doc.text(`Période : ${periodLabel}  —  Édité le ${formatDateFr(new Date().toISOString().slice(0, 10))}`, pageWidth / 2, 76, { align: 'center' });
      doc.setTextColor(0);
      doc.setDrawColor(30);
      doc.setLineWidth(1.5);
      doc.line(40, 86, pageWidth - 40, 86);

      let cursorY = 100;

      // I. Démographie
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('I. STATISTIQUES DÉMOGRAPHIQUES', 40, cursorY);
      autoTable(doc, {
        startY: cursorY + 8,
        head: [['Effectif total', 'Hommes (adultes)', 'Femmes (adultes)', 'Enfants (<18)']],
        body: [[
          formatNombre(demographie.total),
          formatNombre(demographie.hommes),
          formatNombre(demographie.femmes),
          formatNombre(demographie.enfants),
        ]],
        theme: 'grid',
        styles: { fontSize: 9, halign: 'center' },
        headStyles: { fillColor: [59, 110, 54] },
        margin: { left: 40, right: 40 },
      });
      cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 22;

      // II. Bilan financier
      doc.text('II. BILAN FINANCIER', 40, cursorY);
      autoTable(doc, {
        startY: cursorY + 8,
        head: [['Catégorie de recette', 'Total collecté (FCFA)', 'Part (%)']],
        body: [
          ...activeCategories.map((k) => [
            getTypeOffrandeInfo(k).label,
            formatNombre(categorySums[k]),
            `${adjustedPercents[k]} %`,
          ]),
          [
            { content: 'TOTAL', styles: { fontStyle: 'bold' as const } },
            { content: formatNombre(totalOffrandes), styles: { fontStyle: 'bold' as const } },
            { content: '100,0 %', styles: { fontStyle: 'bold' as const } },
          ],
        ],
        theme: 'striped',
        styles: { fontSize: 9 },
        columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' } },
        headStyles: { fillColor: [59, 110, 54] },
        margin: { left: 40, right: 40 },
      });
      cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100);
      doc.text(`${filteredOffrandes.length} versement(s) sur la période — moyenne : ${filteredOffrandes.length > 0 ? formatMontant(Math.round(totalOffrandes / filteredOffrandes.length)) : '—'}`, 40, cursorY + 8);
      doc.setTextColor(0);
      cursorY += 30;

      // III. Sainte Cène
      if (cursorY > 700) { doc.addPage(); cursorY = 50; }
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('III. SAINTE CÈNE — CÉLÉBRATIONS DE LA PÉRIODE', 40, cursorY);
      autoTable(doc, {
        startY: cursorY + 8,
        head: [['Date du culte', 'Célébrant', 'Communiants']],
        body: filteredCelebrations.slice(0, 20).map((sc) => [
          formatDateFr(sc.date),
          sc.celebrant ?? '—',
          formatNombre(sc.participants.length),
        ]),
        theme: 'striped',
        styles: { fontSize: 9 },
        columnStyles: { 2: { halign: 'right' } },
        headStyles: { fillColor: [190, 18, 60] },
        margin: { left: 40, right: 40 },
      });
      cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 22;

      // IV. Suivi pastoral des communions (absents prolongés)
      if (cursorY > 650) { doc.addPage(); cursorY = 50; }
      doc.text(`IV. SUIVI PASTORAL — ABSENTS PROLONGÉS (≥ ${seuilAbsence} MOIS)`, 40, cursorY);
      autoTable(doc, {
        startY: cursorY + 8,
        head: [['Fidèle', 'Communions (période)', 'Dernière communion', 'Comptage (mois)']],
        body: absentsProlonges.slice(0, 40).map((p) => [
          `${p.fidele.nom} ${p.fidele.prenom}`,
          formatNombre(p.communions),
          p.derniereCommunion ? formatDateFr(p.derniereCommunion) : 'Jamais',
          p.moisDepuisDerniere === null ? '—' : formatNombre(p.moisDepuisDerniere),
        ]),
        theme: 'striped',
        styles: { fontSize: 8 },
        headStyles: { fillColor: [217, 119, 6] },
        margin: { left: 40, right: 40 },
      });
      cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 50;

      // Signatures
      if (cursorY > 720) { doc.addPage(); cursorY = 80; }
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text('Le Secrétaire Paroissial', 80, cursorY);
      doc.text('Le Pasteur Président', pageWidth - 80, cursorY, { align: 'right' });

      doc.save(`rapport_paroissial_${new Date().toISOString().slice(0, 10)}.pdf`);
      triggerNotification?.('Rapport PDF généré et téléchargé avec succès.', 'success');
    } catch (e) {
      console.error('[PDF] Échec de génération:', e);
      triggerNotification?.("Échec de la génération du PDF (voir console).", 'danger');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">

      {/* Printable Header Bar + contrôles */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-extrabold text-slate-800 text-lg flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-[#3b6e36]" />
              Synthèse &amp; Rapports Paroissiaux
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">Rapport statistique financier, démographique et pastoral — <strong className="text-[#3b6e36]">{periodLabel}</strong></p>
          </div>

          <div className="flex items-center gap-2 no-print">
            <button
              onClick={handleExportPDF}
              disabled={isExporting}
              className="bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white px-4 py-2.5 rounded-xl font-bold text-xs inline-flex items-center gap-2 shadow-sm transition-all"
              title="Générer un document PDF téléchargeable"
            >
              <FileDown className="h-4 w-4" /> {isExporting ? 'Génération…' : 'Export PDF'}
            </button>
            <button
              onClick={handlePrint}
              className="bg-[#3b6e36] hover:bg-[#2d5a27] text-white px-4 py-2.5 rounded-xl font-bold text-xs inline-flex items-center gap-2 shadow-sm transition-all"
            >
              <Printer className="h-4 w-4" /> Imprimer
            </button>
          </div>
        </div>

        {/* Sélecteur de période */}
        <div className="flex flex-wrap items-center gap-2 no-print border-t border-slate-100 pt-3">
          <span className="text-xs font-bold text-slate-500 uppercase">Période :</span>
          <select
            value={periodMode}
            onChange={(e) => setPeriodMode(e.target.value as PeriodMode)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36] bg-white text-slate-700 font-medium"
            aria-label="Mode de période"
          >
            <option value="all">Tout l'historique</option>
            <option value="year">Exercice annuel</option>
            <option value="range">Plage personnalisée</option>
          </select>

          {periodMode === 'year' && (
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36] bg-white text-slate-700 font-medium"
              aria-label="Année d'exercice"
            >
              {availableYears.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          )}

          {periodMode === 'range' && (
            <>
              <input type="date" value={rangeFrom} onChange={(e) => setRangeFrom(e.target.value)} aria-label="Début" className="px-2 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]" />
              <span className="text-slate-400 text-xs font-bold">→</span>
              <input type="date" value={rangeTo} onChange={(e) => setRangeTo(e.target.value)} aria-label="Fin" className="px-2 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#3b6e36]" />
            </>
          )}
        </div>
      </div>

      {/* Main Print Container */}
      <div className="space-y-6 bg-white p-8 rounded-2xl shadow-sm border border-slate-200">

        {/* Church Official Letterhead for Print */}
        <div className="text-center pb-6 border-b-2 border-slate-800 space-y-1">
          <h2 className="text-2xl font-black uppercase text-slate-900 tracking-wider">{parametres.paroisseNom}</h2>
          <p className="text-xs font-semibold text-slate-600">Direction Générale des Registres &amp; de la Comptabilité Paroissiale</p>
          <p className="text-[11px] text-slate-400">
            Période : {periodLabel} &bull; Édité le {formatDateFr(new Date().toISOString().slice(0, 10), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>

        {/* Section 1: Démographie (catégories exclusives — somme = total) */}
        <div className="space-y-3">
          <h4 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-2">
            <Users className="h-4 w-4 text-[#3b6e36]" />
            I. Statistiques Démographiques des Paroissiens
          </h4>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Effectif Total</span>
              <h3 className="text-xl font-black text-slate-800 mt-1">{demographie.total}</h3>
            </div>
            <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
              <span className="text-[10px] font-bold text-emerald-700 uppercase">Hommes (adultes)</span>
              <h3 className="text-xl font-black text-emerald-900 mt-1">{demographie.hommes}</h3>
            </div>
            <div className="bg-amber-50 p-4 rounded-xl border border-amber-100">
              <span className="text-[10px] font-bold text-amber-700 uppercase">Femmes (adultes)</span>
              <h3 className="text-xl font-black text-amber-900 mt-1">{demographie.femmes}</h3>
            </div>
            <div className="bg-rose-50 p-4 rounded-xl border border-rose-100">
              <span className="text-[10px] font-bold text-rose-700 uppercase">Enfants (&lt;18)</span>
              <h3 className="text-xl font-black text-rose-900 mt-1">{demographie.enfants}</h3>
            </div>
          </div>
        </div>

        {/* Section 2: Finances (période) */}
        <div className="space-y-3 pt-4">
          <h4 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-2">
            <DollarSign className="h-4 w-4 text-[#3b6e36]" />
            II. Bilan Financier — {periodLabel}
          </h4>

          <div className="bg-emerald-900 text-white p-6 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-xs uppercase font-bold text-emerald-200">Total Recettes de la Période</span>
              <h2 className="text-3xl font-black mt-1">{formatMontant(totalOffrandes)}</h2>
            </div>
            <div className="text-right text-xs text-emerald-200">
              <p>Nombre de versements: <strong>{filteredOffrandes.length}</strong></p>
              <p>Moyenne par versement: <strong>{filteredOffrandes.length > 0 ? formatMontant(Math.round(totalOffrandes / filteredOffrandes.length)) : '—'}</strong></p>
            </div>
          </div>

          {activeCategories.length > 0 ? (
            <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden mt-3">
              <thead>
                <tr className="bg-slate-100 font-bold text-slate-700 border-b border-slate-200">
                  <th className="p-3">Catégorie de Recette</th>
                  <th className="p-3">Total Collecté</th>
                  <th className="p-3 text-right">Part (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeCategories.map((k, idx) => (
                  <tr key={k}>
                    <td className="p-3 font-semibold text-slate-800">{idx + 1}. {getTypeOffrandeInfo(k).label}</td>
                    <td className="p-3 font-bold text-slate-900">{formatMontant(categorySums[k])}</td>
                    <td className="p-3 text-right text-slate-500">{adjustedPercents[k]}%</td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-extrabold text-slate-800">
                  <td className="p-3">TOTAL</td>
                  <td className="p-3">{formatMontant(totalOffrandes)}</td>
                  <td className="p-3 text-right">100,0%</td>
                </tr>
              </tbody>
            </table>
          ) : (
            <p className="text-xs text-slate-400 italic py-4 text-center">Aucun versement enregistré sur cette période.</p>
          )}
        </div>

        {/* Section 3: Groups & Communions (listes bornées pour l'impression) */}
        <div className="space-y-3 pt-4">
          <h4 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-2">
            <PieChartIcon className="h-4 w-4 text-[#3b6e36]" />
            III. Activités Spirituelles &amp; Mouvements
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl border border-slate-200 space-y-2">
              <span className="font-bold text-slate-700 block">Associations &amp; Mouvements ({groupes.length})</span>
              <ul className="space-y-1 text-slate-600">
                {groupes.slice(0, 15).map(g => (
                  <li key={g.id} className="flex justify-between border-b border-slate-100 pb-1">
                    <span>{g.nom}</span>
                    <strong>{g.membres.length} membres</strong>
                  </li>
                ))}
                {groupes.length > 15 && (
                  <li className="text-slate-400 italic">… et {groupes.length - 15} autre(s) groupe(s)</li>
                )}
              </ul>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 space-y-2">
              <span className="font-bold text-slate-700 block">Sainte Cène — Célébrations de la période ({filteredCelebrations.length})</span>
              <ul className="space-y-1 text-slate-600">
                {filteredCelebrations.slice(0, 15).map(sc => (
                  <li key={sc.id} className="flex justify-between border-b border-slate-100 pb-1">
                    <span>Culte du {formatDateFr(sc.date)}</span>
                    <strong>{sc.participants.length} communiants</strong>
                  </li>
                ))}
                {filteredCelebrations.length > 15 && (
                  <li className="text-slate-400 italic">… et {filteredCelebrations.length - 15} autre(s) célébration(s)</li>
                )}
                {filteredCelebrations.length === 0 && (
                  <li className="text-slate-400 italic">Aucune célébration sur cette période.</li>
                )}
              </ul>
            </div>
          </div>
        </div>

        {/* Section 4: Suivi pastoral des communions */}
        <div className="space-y-3 pt-4">
          <h4 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-2">
            <Church className="h-4 w-4 text-rose-700" />
            IV. Suivi Pastoral de la Communion
            <span className="no-print ml-auto flex items-center gap-1.5 normal-case font-semibold text-slate-500 text-xs">
              Seuil d'absence :
              <select
                value={seuilAbsence}
                onChange={(e) => setSeuilAbsence(parseInt(e.target.value, 10))}
                className="px-2 py-1 rounded-lg border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
                aria-label="Seuil d'absence en mois"
              >
                {SEUILS_ABSENCE_COMMUNION.map((s) => <option key={s} value={s}>{s} mois</option>)}
              </select>
            </span>
          </h4>

          {absentsProlonges.length > 0 ? (
            <div className="border border-amber-200 bg-amber-50/50 rounded-xl overflow-hidden">
              <p className="px-4 py-2.5 text-xs font-bold text-amber-800 flex items-center gap-2 border-b border-amber-200/70">
                <ShieldAlert className="h-4 w-4" />
                {absentsProlonges.length} fidèle(s) sans communion depuis au moins {seuilAbsence} mois (ou jamais) — à visiter en priorité :
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-slate-500 uppercase bg-white/60 border-b border-amber-200/60">
                      <th className="px-4 py-2">Fidèle</th>
                      <th className="px-4 py-2">Matricule</th>
                      <th className="px-4 py-2">Communions (période)</th>
                      <th className="px-4 py-2">Dernière communion</th>
                      <th className="px-4 py-2 text-right">Absence (mois)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-100">
                    {absentsProlonges.map((p) => (
                      <tr key={p.fidele.id} className="text-slate-700">
                        <td className="px-4 py-2 font-bold">{p.fidele.nom} {p.fidele.prenom}</td>
                        <td className="px-4 py-2 font-mono text-[11px]">{p.fidele.matricule}</td>
                        <td className="px-4 py-2">{p.communions}</td>
                        <td className="px-4 py-2">{p.derniereCommunion ? formatDateFr(p.derniereCommunion) : <em className="text-rose-600">Jamais</em>}</td>
                        <td className="px-4 py-2 text-right font-extrabold text-amber-800">
                          {p.moisDepuisDerniere === null ? '—' : p.moisDepuisDerniere}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic py-3 text-center">
              Excellent : aucun fidèle n'est absent de la communion depuis {seuilAbsence} mois ou plus.
            </p>
          )}

          {/* Table de présence individuelle complète (triée par fidélité) */}
          <details className="no-print group">
            <summary className="text-xs font-bold text-[#3b6e36] cursor-pointer hover:underline">
              Voir le détail de présence de tous les fidèles ({presenceStats.length})
            </summary>
            <div className="mt-2 border border-slate-200 rounded-xl overflow-hidden max-h-80 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 sticky top-0">
                  <tr className="text-slate-500 uppercase border-b border-slate-200">
                    <th className="px-4 py-2">Fidèle</th>
                    <th className="px-4 py-2">Communions (période)</th>
                    <th className="px-4 py-2">Dernière communion</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[...presenceStats].sort((a, b) => b.communions - a.communions).map((p) => (
                    <tr key={p.fidele.id}>
                      <td className="px-4 py-2 font-semibold text-slate-700">{p.fidele.nom} {p.fidele.prenom}</td>
                      <td className="px-4 py-2">{p.communions}</td>
                      <td className="px-4 py-2 text-slate-500">{p.derniereCommunion ? formatDateFr(p.derniereCommunion) : 'Jamais'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </div>

        {/* Signatures for Print */}
        <div className="pt-12 grid grid-cols-2 text-center text-xs text-slate-700 border-t border-slate-200 mt-8">
          <div>
            <p className="font-extrabold uppercase">Le Secrétaire Paroissial</p>
            <div className="h-16"></div>
            <p className="text-slate-400 italic">Signature &amp; Cachet</p>
          </div>
          <div>
            <p className="font-extrabold uppercase">Le Pasteur Président</p>
            <div className="h-16"></div>
            <p className="text-slate-400 italic">Signature &amp; Cachet</p>
          </div>
        </div>

      </div>

    </div>
  );
};
