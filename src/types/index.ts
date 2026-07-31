export interface Fidele {
  id: number;
  matricule: string;
  nom: string;
  prenom: string;
  dateNaissance: string;
  telephone: string;
  quartier: string;
  sexe: 'M' | 'F';
  qualite: string; // 'pasteur' | 'conseiller' | 'ancien' | 'fidele' | 'enfant'
}

export interface Offrande {
  id: number;
  type: string; // 'travaux' | 'recoltes' | 'saintecene' | 'dime' | 'don'
  montant: number;
  fideleId: number;
  date: string;
  note?: string;
}

export interface Groupe {
  id: number;
  nom: string;
  description: string;
  horaire?: string;
  membres: number[]; // array of Fidele IDs
}

export interface SainteCene {
  id: number;
  date: string;
  celebrant?: string;
  participants: string[]; // array of fidele IDs as strings
}

export interface AppNotification {
  message: string;
  type: 'success' | 'danger' | 'warning' | 'info';
}
