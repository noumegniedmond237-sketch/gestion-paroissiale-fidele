import React, { useRef } from 'react';
import { 
  Settings, 
  Download, 
  Upload, 
  RotateCcw, 
  ShieldCheck, 
  HardDrive, 
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { Fidele, Offrande, Groupe, SainteCene } from '../types';

interface SettingsViewProps {
  fideles: Fidele[];
  offrandes: Offrande[];
  groupes: Groupe[];
  sainteCene: SainteCene[];
  onRestoreData: (data: { fideles: Fidele[]; offrandes: Offrande[]; groupes: Groupe[]; sainteCene: SainteCene[] }) => void;
  onResetToDefaults: () => void;
  triggerNotification: (message: string, type?: 'success' | 'danger' | 'warning' | 'info') => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  fideles,
  offrandes,
  groupes,
  sainteCene,
  onRestoreData,
  onResetToDefaults,
  triggerNotification,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Backup Download JSON
  const handleExportJSON = () => {
    const fullBackup = {
      version: "2.0",
      exportDate: new Date().toISOString(),
      data: {
        fideles,
        offrandes,
        groupes,
        sainteCene
      }
    };

    const jsonStr = JSON.stringify(fullBackup, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `sauvegarde_fidelite_paroissiale_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    triggerNotification('Sauvegarde JSON de la base de données téléchargée avec succès !', 'success');
  };

  // Import JSON Backup
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        const data = parsed.data || parsed;

        if (!data || !Array.isArray(data.fideles) || !Array.isArray(data.offrandes)) {
          triggerNotification('Format de fichier JSON de sauvegarde invalide.', 'danger');
          return;
        }

        onRestoreData({
          fideles: data.fideles || [],
          offrandes: data.offrandes || [],
          groupes: data.groupes || [],
          sainteCene: data.sainteCene || []
        });

        triggerNotification('Restauration de la base de données effectuée avec succès !', 'success');
      } catch (err) {
        triggerNotification('Erreur lors de la lecture du fichier JSON.', 'danger');
      }
    };
    reader.readAsText(file);

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700">
        <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-lg flex items-center gap-2">
          <Settings className="h-5 w-5 text-[#3b6e36] dark:text-emerald-400" />
          Sauvegarde &amp; Maintenance des Données
        </h3>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
          Gérez l'archivage, la restauration ou la réinitialisation de la base de données paroissiale.
        </p>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Export Card */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-[#3b6e36] dark:text-emerald-300 flex items-center justify-center font-bold">
              <Download className="h-5 w-5" />
            </div>
            <h4 className="font-extrabold text-slate-800 dark:text-slate-100 text-base">Exporter une Sauvegarde (JSON)</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Téléchargez une copie de sécurité complète contenant l'intégralité des fidèles ({fideles.length}), offrandes ({offrandes.length}), groupes et cérémonies.
            </p>
          </div>

          <button
            onClick={handleExportJSON}
            className="w-full py-3 rounded-xl font-bold text-white bg-[#3b6e36] hover:bg-[#2d5a27] text-xs transition-all shadow-xs flex items-center justify-center gap-2"
          >
            <Download className="h-4 w-4" />
            Télécharger la Sauvegarde JSON
          </button>
        </div>

        {/* Import Card */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="h-10 w-10 rounded-xl bg-sky-50 dark:bg-sky-900/30 text-sky-600 dark:text-sky-300 flex items-center justify-center font-bold">
              <Upload className="h-5 w-5" />
            </div>
            <h4 className="font-extrabold text-slate-800 dark:text-slate-100 text-base">Restaurer depuis un Fichier</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Importez un fichier JSON préalablement sauvegardé pour remplacer les données actuelles de la paroisse.
            </p>
          </div>

          <div>
            <input
              type="file"
              ref={fileInputRef}
              accept=".json"
              onChange={handleImportJSON}
              className="hidden"
              id="jsonFileInput"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-3 rounded-xl font-bold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-xs transition-all border border-slate-200 dark:border-slate-600 flex items-center justify-center gap-2"
            >
              <Upload className="h-4 w-4 text-sky-600" />
              Sélectionner le Fichier JSON
            </button>
          </div>
        </div>

      </div>

      {/* Reset Section */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-xs border border-rose-200 dark:border-rose-900/50 space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-300 rounded-xl shrink-0 mt-0.5">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h4 className="font-extrabold text-slate-800 dark:text-slate-100 text-base">Réinitialiser les Données aux Valeurs de Démonstration</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Cette action supprimera toutes vos modifications récentes et réinitialisera l'application aux données initiales de test de la paroisse.
            </p>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-700 flex justify-end">
          <button
            onClick={() => {
              if (window.confirm("Êtes-vous sûr de vouloir réinitialiser la base de données aux valeurs par défaut ?")) {
                onResetToDefaults();
              }
            }}
            className="px-5 py-2.5 rounded-xl font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-900/30 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-xs transition-colors flex items-center gap-2"
          >
            <RotateCcw className="h-4 w-4" />
            Réinitialiser les données
          </button>
        </div>
      </div>

    </div>
  );
};
