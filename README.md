<div align="center">

![Logo Fidélité](public/assets/parish-logo.jpg)

# ⛪ Fidélité
### Application de Gestion Paroissiale

**Gérez votre paroisse avec professionnalisme — fidèles, offrandes, Sainte Cène, groupes et rapports officiels, entièrement hors-ligne.**

[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-38BDF8?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Zod](https://img.shields.io/badge/Zod-validé-3068B7?logoColor=white)](https://zod.dev/)
[![Tests](https://img.shields.io/badge/Vitest-40%20tests-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)
[![Aucune dépendance serveur](https://img.shields.io/badge/100%25-hors--ligne-green)](#-architecture--persistance)

</div>

---

## 📖 Présentation

**Fidélité** est une application web moderne destinée aux responsables de paroisse (secrétaires, trésoriers, pasteurs) pour centraliser et fiabiliser la gestion administrative et pastorale d'une communauté. Conçue pour un poste de bureau local — **aucune connexion Internet ni serveur requis** — elle garantit néanmoins l'**intégrité des registres historiques** grâce à un modèle de données à snapshots.

> [!IMPORTANT]
> Les données vivent uniquement dans le `localStorage` du poste. Exportez régulièrement une **sauvegarde JSON** (onglet *Sauvegarde & Données*) pour l'archivage externe.

## ✨ Fonctionnalités clés

| Module | Contenu |
|---|---|
| 👥 **Fidèles** | Registre complet, recherche multi-critères, tri, pagination, **auto-qualification** (mineur → enfant), détection de doublons, fiche détaillée (groupes + historique de versements) |
| 🏛️ **Groupes & Mouvements** | Création doublon-surveillée, gestion des membres (recherche-guidée), horaires, compteurs temps réel |
| 💰 **Offrandes & Dîmes** | 5 natures paramétrables, saisie FR tolérante (`12,5`), blocage des dates futures, anti double-clic, **tableau triable + paginé + filtre par période**, export CSV |
| ⛪ **Sainte Cène** | Registre à **unicité de date**, célébrant requis, cochage par groupe/filtre, **snapshots d'identité** (l'historique survit à la suppression d'un fidèle) |
| 📊 **Rapports pro** | Bilan financier par **période** (exercice/plage), démographie réconciliable, **suivi pastoral des communions** (absents prolongés paramétrables), listes bornées, **export PDF + impression**, en-tête paroissial configurable |
| 🔐 **Sécurité** | Mot de passe **SHA-256 salé** changeable, verrouillage 5 min / 5 échecs |
| 💾 **Données** | localStorage **atomique versionné + migration vN→courante**, export/import JSON **validé par Zod**, clé de secours sur corruption |

## 🖼️ Aperçu

> 💡 _Ajoutez une capture du tableau de bord dans `docs/screenshots/dashboard.png` pour illustrer (l'application est entièrement fonctionnelle hors-ligne)._

L'interface, entièrement en **français**, est animée (framer-motion), responsive, et accessible (labels liés, vraies cases à cocher, `aria-sort`, `aria-live`).

## 🏗️ Architecture & Persistance

```
Next.js 14 (App Router)
└─ page.tsx                    ← orchestrateur : état + persistance auto + handlers CRUD
   ├─ components/              ← 7 vues / Sidebar / Toast / Recherche globale / Modales
   │  ├─ DashboardView · FidelesView · GroupesView · OffrandesView
   │  ├─ SainteCeneView · ReportsView · SettingsView
   │  └─ PaginationBar · SortableTh · ErrorBoundary
   ├─ hooks/                   ← usePagination
   ├─ lib/                     ← logique métier PURE, testable
   │  ├─ storage.ts    ← couche localStorage : atomique, versionnée, migrative, secours corruption
   │  ├─ schemas.ts    ← validation Zod + migration v2→v3→v4 (snapshots, compteurs, normalisation)
   │  ├─ auth.ts       ← SHA-256 salé + verrouillage anti-force brute
   │  ├─ stats.ts      ← démographie exclusive, % ajustés, présences, absents
   │  ├─ dates.ts      ← todo LOCALE (jamais UTC) : parsing, formatage, tri, périodes
   │  ├─ format.ts     ← Intl.NumberFormat fr-FR, CSV échappé + anti-injection
   │  └─ constants.ts  ← source unique libellés/couleurs (types d'offrandes, qualités)
   └─ types/index.ts   ← modèle v3/4 typé strict (unions, snapshots, compteurs)
tests/                         ← 40 tests Vitest (dates, formats, stats, schémas, migration)
public/assets/                 ← logo & fond locaux (aucune dépendance externe)
```

### Principes fondateurs

- **Persistance automatique** : toute mutation d'état est écrite en localStorage debouncée depuis un effet unique — jamais de `save()` à oublier handler par handler.
- **Intégrité référentielle** : les registres (offrandes, Sainte Cène) stockent le **nom du donateur** et des **snapshots `{ id, nom, prenom, matricule }`** au moment de l'enregistrement. Supprimer un fidèle ne corrompt plus jamais les archives (plus de `FID #7` ni d'« Anonyme » parasite).
- **IDs & matricules uniques** : allocation via **compteurs strictement monotones persistés** — un identifiant n'est jamais réutilisé, même après suppression ; le matricule dérivé (`FID`+`aamm`+`id`) ne peut plus entrer en collision.
- **Validation de bout en bout** : toute donnée entrant (localStorage ou import JSON) traverse le validateur Zod ; l'import écrase seulement après accord explicite et rapport d'erreurs.
- **Zéro erreur avalée** : ErrorBoundary React + page d'erreur globale + toasts explicites ; le script qui masquait les erreurs a été supprimé.
- **Dates en heure locale** : toutes les dates métier sont des ISO `YYYY-MM-DD` locales (`parseLocalDate`) — fini les décalages d'un jour liés au fuseau.

## 🚀 Démarrage rapide

```bash
# 1. Installer
npm install        # (ou: bun install)

# 2. Lancer en développement
npm run dev        # → http://localhost:3000

# Identifiants initiaux : admin / admin
# ⚠️ Changez-les immédiatement : Sauvegarde & Données → Sécurité du Compte
```

### Commandes

| Commande | Effet |
|---|---|
| `npm run dev` | Serveur de développement (`:3000`) |
| `npm run build` | Build de production optimisé |
| `npm start` | Serveur de production |
| `npm run lint` | Analyse statique (ESLint) |
| `npm test` | Suite de tests (Vitest — 40 tests) |
| `npm run test:watch` | Tests en mode watch |

## 🔒 Sécurité (limites assumées)

| Aspect | Réalité | Conseil |
|---|---|---|
| Mot de passe | Stocké **haché SHA-256 salé** dans le navigateur, verrouillage 5 échecs / 5 min, changeable | Protège d'un utilisateur occasionnel, pas d'un technicien rôdé — changez-le dès l'installation |
| Données | En **clair local** sur le poste (noms, contacts, montants) | Poste de confiance dédié ; exportez et conservez les sauvegardes JSON hors-ligne |
| Session | Flag `localStorage` simple | Sans serveur, pas de sessions HTTP sécurisées |

> [!CAUTION]
> Cette application est conçue pour un **poste paroissial local de confiance**. Pour un usage **multi-poste, multi-utilisateurs ou distant**, une vraie authentification serveur (Next.js + base de données) est requise — voir *Roadmap*.

## 🧪 Qualité

- **Couverture** : dates (fuseaux/périodes/tri), formats montants FR, CSV, CSV-injection, démographie exclusive, pourcentages ajustés (somme 100,0), snapshots, **migration v2→v4**, unicité des compteurs.
- **Conformité front** : `tsc --strict` propre, `next lint` 0 erreur/avertissement, `next build` réussi.
- **Recette fonctionnelle** validée dans le navigateur : login, CRUD complet, blocages métier, archive-survie, rapports, export PDF, cycle « suppression → re-création » du matricule.

## 📦 Déploiement

L'application est 100 % client-side (données en navigateur) — un simple hébergement statique suffit :

```bash
npm run build && npm start          # auto-hébergement Node
# ou déployez .next/ sur Vercel / Netlify / tout hébergeur Node-compatible
```

Vérifiable après build : `gui-test-screenshots/test_rapport.pdf` (génération PDF de référence).

## 🗺️ Roadmap (pistes d'évolution)

- [ ] Backend réel (**Prisma + SQLite/PostgreSQL**) + **NextAuth** → multi-poste, rôles (secrétaire/trésorier/pasteur), audit trail
- [ ] Multi-églises / multi-paroisses
- [ ] Mode sombre
- [ ] Notifications locales (anniversaires, absents prolongés)
- [ ] PWA (icônes installables, notifications)

## 📄 Licence & Crédits

Projet interne — usage libre au sein de la communauté paroissiale.
Conçu avec [Next.js](https://nextjs.org/), [Tailwind CSS](https://tailwindcss.com/), [Recharts](https://recharts.org/), [jsPDF](https://github.com/parallax/jsPDF), [Zod](https://zod.dev/) et [Vitest](https://vitest.dev/).

---

<div align="center">
<strong>✝️ Fidélité — Simplifier la gestion, servir la communauté.</strong>
</div>
