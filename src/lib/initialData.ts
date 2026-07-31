import { Fidele, Offrande, Groupe, SainteCene } from '../types';

export const DEFAULT_FIDELES: Fidele[] = [
  { id: 1, nom: "Dupont", prenom: "Jean", dateNaissance: "1980-05-15", telephone: "+237612345678", quartier: "Bastos", matricule: "FID24010001", sexe: "M", qualite: "pasteur" },
  { id: 2, nom: "Martin", prenom: "Marie", dateNaissance: "1985-08-22", telephone: "+237698765432", quartier: "Oman", matricule: "FID24010002", sexe: "F", qualite: "conseiller" },
  { id: 3, nom: "Petit", prenom: "Pierre", dateNaissance: "2012-03-10", telephone: "+237655443322", quartier: "Biyem-Assi", matricule: "FID24010003", sexe: "M", qualite: "enfant" },
  { id: 4, nom: "Nganga", prenom: "Joseph", dateNaissance: "1972-11-04", telephone: "+237677112233", quartier: "Nlongkak", matricule: "FID24010004", sexe: "M", qualite: "ancien" },
  { id: 5, nom: "Etoa", prenom: "Chantal", dateNaissance: "1992-04-18", telephone: "+237699887766", quartier: "Mvan", matricule: "FID24010005", sexe: "F", qualite: "fidele" }
];

export const DEFAULT_OFFRANDES: Offrande[] = [
  { id: 1, type: "travaux", montant: 50000, fideleId: 1, date: "2026-06-15", note: "Soutien rénovation toit" },
  { id: 2, type: "recoltes", montant: 25000, fideleId: 2, date: "2026-06-20", note: "Moisson annuelle" },
  { id: 3, type: "saintecene", montant: 15000, fideleId: 1, date: "2026-07-02", note: "Culte Sainte Cène" },
  { id: 4, type: "dime", montant: 40000, fideleId: 4, date: "2026-07-10", note: "Dîme mensuelle" },
  { id: 5, type: "don", montant: 10000, fideleId: 5, date: "2026-07-18", note: "Don d'action de grâce" }
];

export const DEFAULT_GROUPES: Groupe[] = [
  { id: 1, nom: "Groupe de jeunesse", description: "Pour les jeunes de la paroisse", horaire: "Samedi 16h00", membres: [3, 5] },
  { id: 2, nom: "Cœur d'amour", description: "Groupe d'entraide et de solidarité", horaire: "Mardi 17h30", membres: [2, 5] },
  { id: 3, nom: "Chorale HOSANA", description: "Chants religieux pour le culte principal", horaire: "Jeudi & Samedi 18h", membres: [1, 2, 4] },
  { id: 4, nom: "Jérusalem", description: "Étude biblique et approfondissement de la foi", horaire: "Mercredi 18h", membres: [1, 4] },
  { id: 5, nom: "Femme No2", description: "Groupe des femmes chrétiennes actives", horaire: "Dimanche après culte", membres: [2, 5] },
  { id: 6, nom: "Mouvement UFC", description: "Union des fidèles pour la charité", horaire: "1er Samedi du mois", membres: [4] },
  { id: 7, nom: "Mouvement UCJG", description: "Union chrétienne des jeunes gens", horaire: "Vendredi 17h", membres: [3] },
  { id: 8, nom: "Culte d'enfant", description: "Enseignements et activités pour enfants", horaire: "Dimanche 08h30", membres: [3] }
];

export const DEFAULT_SAINTE_CENE: SainteCene[] = [
  { id: 1, date: "2026-07-05", celebrant: "Rév. Jean Dupont", participants: ["1", "2", "4", "5"] }
];

export function calculateAge(dateString: string): number | null {
  if (!dateString) return null;
  const birth = new Date(dateString);
  if (isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 0 ? age : null;
}

export function generateMatricule(existingFidelesCount: number): string {
  const date = new Date();
  const year = date.getFullYear().toString().substring(2);
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const count = (existingFidelesCount + 1).toString().padStart(4, "0");
  return `FID${year}${month}${count}`;
}

export function downloadCSV(content: string, filename: string) {
  const blob = new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
