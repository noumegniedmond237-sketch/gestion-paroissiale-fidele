import React, { useEffect, useRef, useState } from 'react';
import {
  Settings,
  Download,
  Upload,
  RotateCcw,
  AlertTriangle,
  Building2,
  KeyRound
} from 'lucide-react';
import { Fidele, Offrande, Groupe, SainteCene, Parametres, AppData, AppCounters } from '../types';
import { validateAppData, buildBackupPayload } from '../lib/schemas';
import { downloadTextFile } from '../lib/format';
import { todayLocalISO } from '../lib/dates';
import { changePassword, isDefaultPassword } from '../lib/auth';

interface SettingsViewProps {
  fideles: Fidele[];
  offrandes: Offrande[];
  groupes: Groupe[];
  sainteCene: SainteCene[];
  parametres: Parametres;
  counters: AppCounters;
  onRestoreData: (data: AppData) => void;
  onResetToDefaults: () => void;
  onSaveParametres: (params: Parametres) => void;
  triggerNotification: (message: string, type?: 'success' | 'danger' | 'warning' | 'info') => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  fideles,
  offrandes,
  groupes,
  sainteCene,
  parametres,
  counters,
  onRestoreData,
  onResetToDefaults,
  onSaveParametres,
  triggerNotification,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Identité paroissiale
  const [paroisseNom, setParoisseNom] = useState(parametres.paroisseNom);
  useEffect(() => setParoisseNom(parametres.paroisseNom), [parametres.paroisseNom]);

  // Sécurité
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [isChangingPwd, setIsChangingPwd] = useState(false);
  const [stillDefaultPwd, setStillDefaultPwd] = useState(false);
  useEffect(() => {
    isDefaultPassword().then(setStillDefaultPwd).catch(() => setStillDefaultPwd(false));
  }, []);

  // Backup Download JSON
  const handleExportJSON = () => {
    const fullBackup = buildBackupPayload({ fideles, offrandes, groupes, sainteCene, parametres, counters });
    downloadTextFile(
      JSON.stringify(fullBackup, null, 2),
      `sauvegarde_fidelite_paroissiale_${todayLocalISO()}.json`,
      'application/json'
    );
    triggerNotification('Sauvegarde JSON de la base de données téléchargée avec succès !', 'success');
  };

  // Import JSON Backup — validation Zod complète + confirmation AVANT écrasement
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const raw = event.target?.result;
        if (typeof raw !== 'string') {
          triggerNotification('Impossible de lire le fichier sélectionné.', 'danger');
          return;
        }

        const validation = validateAppData(JSON.parse(raw));

        if (!validation.ok) {
          triggerNotification(`Fichier de sauvegarde invalide : ${validation.errors[0]}`, 'danger');
          console.error('[Import JSON] Erreurs:', validation.errors);
          return;
        }

        const data = validation.data;
        const recap = `${data.fideles.length} fidèle(s), ${data.offrandes.length} offrande(s), ${data.groupes.length} groupe(s), ${data.sainteCene.length} célébration(s)`;
        if (!window.confirm(`Cette sauvegarde contient ${recap}.\n\nElle va REMPLACER TOUTES les données actuelles. Continuer ?`)) {
          return;
        }

        onRestoreData(data);
        if (validation.warnings.length > 0) {
          console.warn('[Import JSON] Avertissements:', validation.warnings);
          triggerNotification(`Restauration effectuée (${recap}) — ${validation.warnings.length} avertissement(s), voir console.`, 'warning');
        } else {
          triggerNotification(`Restauration de la base de données effectuée (${recap}).`, 'success');
        }
      } catch {
        triggerNotification('Erreur lors de la lecture du fichier JSON (syntaxe invalide).', 'danger');
      }
    };
    reader.readAsText(file);

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Enregistrer l'identité de la paroisse
  const handleSaveParoisse = (e: React.FormEvent) => {
    e.preventDefault();
    const nom = paroisseNom.trim();
    if (nom.length < 3) {
      triggerNotification('Le nom de la paroisse doit contenir au moins 3 caractères.', 'warning');
      return;
    }
    onSaveParametres({ ...parametres, paroisseNom: nom });
  };

  // Changer le mot de passe
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd !== confirmPwd) {
      triggerNotification('La confirmation ne correspond pas au nouveau mot de passe.', 'warning');
      return;
    }
    setIsChangingPwd(true);
    const result = await changePassword(currentPwd, newPwd);
    setIsChangingPwd(false);
    triggerNotification(result.message, result.ok ? 'success' : 'danger');
    if (result.ok) {
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      setStillDefaultPwd(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">

      {/* Header */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h3 className="font-extrabold text-slate-800 text-lg flex items-center gap-2">
          <Settings className="h-5 w-5 text-[#3b6e36]" />
          Sauvegarde, Paramètres &amp; Sécurité
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          Gérez l'identité de la paroisse, l'archivage, la restauration et l'accès à l'application.
        </p>
      </div>

      {/* Identité de la paroisse */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 bg-emerald-50 text-[#3b6e36] rounded-xl shrink-0 mt-0.5">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h4 className="font-extrabold text-slate-800 text-base">Identité de la Paroisse</h4>
            <p className="text-xs text-slate-500 mt-1">
              Ce nom apparaît dans l'en-tête des rapports officiels imprimés et exportés en PDF.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveParoisse} className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-slate-100">
          <input
            type="text"
            value={paroisseNom}
            onChange={(e) => setParoisseNom(e.target.value)}
            placeholder="Ex: Paroisse Fidélité de Yaoundé-Bastos"
            aria-label="Nom de la paroisse"
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl font-bold text-white bg-[#3b6e36] hover:bg-[#2d5a27] text-xs transition-all shrink-0"
          >
            Enregistrer
          </button>
        </form>
      </div>

      {/* Sécurité du compte */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 bg-sky-50 text-sky-600 rounded-xl shrink-0 mt-0.5">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h4 className="font-extrabold text-slate-800 text-base">Sécurité du Compte Administrateur</h4>
            <p className="text-xs text-slate-500 mt-1">
              Le mot de passe est stocké haché (SHA-256 salé) localement. Après 5 échecs, la connexion est verrouillée 5 minutes.
            </p>
          </div>
        </div>

        {stillDefaultPwd && (
          <p className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            ⚠️ Vous utilisez encore le mot de passe initial par défaut : changez-le dès maintenant.
          </p>
        )}

        <form onSubmit={handleChangePassword} className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
          <input
            type="password"
            value={currentPwd}
            onChange={(e) => setCurrentPwd(e.target.value)}
            placeholder="Mot de passe actuel"
            autoComplete="current-password"
            aria-label="Mot de passe actuel"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
            required
          />
          <input
            type="password"
            value={newPwd}
            onChange={(e) => setNewPwd(e.target.value)}
            placeholder="Nouveau mot de passe (4+ car.)"
            autoComplete="new-password"
            aria-label="Nouveau mot de passe"
            minLength={4}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
            required
          />
          <input
            type="password"
            value={confirmPwd}
            onChange={(e) => setConfirmPwd(e.target.value)}
            placeholder="Confirmer le nouveau"
            autoComplete="new-password"
            aria-label="Confirmer le nouveau mot de passe"
            minLength={4}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#3b6e36]"
            required
          />
          <div className="sm:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={isChangingPwd}
              className="px-5 py-2.5 rounded-xl font-bold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-xs transition-all"
            >
              {isChangingPwd ? 'Mise à jour…' : 'Changer le mot de passe'}
            </button>
          </div>
        </form>
      </div>

      {/* Grid Export/Import */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* Export Card */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 text-[#3b6e36] flex items-center justify-center font-bold">
              <Download className="h-5 w-5" />
            </div>
            <h4 className="font-extrabold text-slate-800 text-base">Exporter une Sauvegarde (JSON)</h4>
            <p className="text-xs text-slate-500">
              Téléchargez une copie de sécurité complète contenant l'intégralité des fidèles ({fideles.length}), offrandes ({offrandes.length}), groupes ({groupes.length}) et cérémonies ({sainteCene.length}).
            </p>
          </div>

          <button
            onClick={handleExportJSON}
            className="w-full py-3 rounded-xl font-bold text-white bg-[#3b6e36] hover:bg-[#2d5a27] text-xs transition-all shadow-sm flex items-center justify-center gap-2"
          >
            <Download className="h-4 w-4" />
            Télécharger la Sauvegarde JSON
          </button>
        </div>

        {/* Import Card */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="h-10 w-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
              <Upload className="h-5 w-5" />
            </div>
            <h4 className="font-extrabold text-slate-800 text-base">Restaurer depuis un Fichier</h4>
            <p className="text-xs text-slate-500">
              Importez un fichier JSON préalablement sauvegardé. Le fichier est <strong>validé</strong> avant application, et votre accord est demandé avant tout remplacement.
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
              className="w-full py-3 rounded-xl font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 text-xs transition-all border border-slate-200 flex items-center justify-center gap-2"
            >
              <Upload className="h-4 w-4 text-sky-600" />
              Sélectionner le Fichier JSON
            </button>
          </div>
        </div>

      </div>

      {/* Reset Section */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-rose-200 space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl shrink-0 mt-0.5">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h4 className="font-extrabold text-slate-800 text-base">Réinitialiser les Données aux Valeurs de Démonstration</h4>
            <p className="text-xs text-slate-500 mt-1">
              Cette action supprimera toutes vos modifications récentes et réinitialisera l'application aux données initiales de test de la paroisse.
            </p>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex justify-end">
          <button
            onClick={() => {
              if (window.confirm("Êtes-vous sûr de vouloir réinitialiser la base de données aux valeurs de démonstration ?")) {
                onResetToDefaults();
              }
            }}
            className="px-5 py-2.5 rounded-xl font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 text-xs transition-colors flex items-center gap-2"
          >
            <RotateCcw className="h-4 w-4" />
            Réinitialiser les données
          </button>
        </div>
      </div>

    </div>
  );
};
