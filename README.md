# 🎓 EduSchool — Espace Numérique de Travail

[![CI](https://github.com/Wolfiii-YTB/EduSchool/actions/workflows/ci.yml/badge.svg)](https://github.com/Wolfiii-YTB/EduSchool/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Une plateforme **full-stack** qui réunit un **ENT scolaire complet** (inspiré de Pronote et EcoleDirecte) et un **espace de travail entreprise** dans une seule application sécurisée.

> Remplacez `Wolfiii-YTB` dans le badge CI par votre identifiant GitHub.

### 🌐 Site public

- `/accueil` : page d’accueil pour les nouveaux visiteurs, avec **vidéo de présentation intégrée** (lecture directe sur le site), fonctionnalités, espaces établissement/entreprise et appel à l’action
- `/tarifs` : formules Découverte / Établissement / Entreprise, bascule mensuel-annuel, FAQ et contact
- `/inscription` : création d’une **vraie session** (compte personnel + premier espace école ou entreprise)
- Un visiteur non connecté arrive sur `/accueil` ; le bouton **Se connecter** mène à la page de connexion avec les comptes de démonstration

---

## ✨ Ce que contient l'application

### 🏫 Espace scolaire — tous les comptes

| Compte | Rôle dans l'établissement | Actions principales |
|---|---|---|
| **Proviseur** (`principal`) | Direction | Pilotage global, sanctions, bulletins, surveillances, paramètres |
| **Proviseur adjoint / Censeur** (`vice_principal`) | Direction adjointe | Discipline, emploi du temps, classes, surveillances |
| **Professeur principal** (`head_teacher`) | Suivi de classe | Vie de la classe, suivi des élèves, notes, carnet, réunions parents |
| **Enseignant** (`teacher`) | Pédagogie | Notes, devoirs, cahier de texte, appels, QCM, sondages |
| **Surveillant / CPE** (`supervisor`) | Vie scolaire | Appels, absences, retards, sanctions, surveillances |
| **Secrétaire scolaire** (`secretary`) | Administration | Comptes, inscriptions, annonces, agenda, carnet |
| **Conseiller d'orientation** (`counselor`) | Accompagnement | Entretiens d'orientation, recommandations, suivi |
| **Infirmière** (`nurse`) | Santé | Dossiers médicaux, soins, rendez-vous infirmerie |
| **Bibliothécaire** (`librarian`) | Ressources | Catalogue, emprunts, retours, manuels |
| **Comptable / gestionnaire** (`accountant`) | Finances | Frais de scolarité, échéances, règlements |
| **Administrateur informatique** (`it_admin`) | Technique | Parc de matériel, tickets d'assistance, comptes |
| **Administrateur** (`admin`) | Direction | Configuration complète de l'établissement |
| **Élève** (`student`) | Apprenant | Notes, devoirs, QCM, emploi du temps, absences, documents, cloud |
| **Parent** (`parent`) | Famille | Suivi de son enfant, bulletins, carnet, messages, frais |
| **Super administrateur** | Multi-espaces | Bascule établissement ↔ entreprise |

### 📚 Modules scolaires

- **Vue d'ensemble** : fil d'actualité (évaluations, absences, retards, sanctions, devoirs, annonces), stats par rôle, emploi du temps **Aujourd'hui / Demain**, agenda, actions rapides
- **Notes & bulletins** : évaluations, moyennes par matière, coefficients, bulletins imprimables/PDF, génération par trimestre
- **Devoirs & cahier de texte** : publication, rendus élèves, échéances, journal de classe
- **Vie scolaire** : appels (présent/absent/retard/justifié), absences, retards, sanctions, **récompenses**, **surveillances**
- **Vie de la classe** : effectif, moyennes, absences, notices de suivi, **carnet de correspondance**, **réunions parents**
- **Santé & orientation** : dossiers médicaux, soins, rendez-vous infirmerie, entretiens d'orientation et recommandations
- **Manuels & ressources** : catalogue pédagogique par matière/classe
- **QCM & sondages** : création de QCM avec correction automatique, formulaires et réponses
- **Bibliothèque** : livres, exemplaires, emprunts, retours, échéances
- **Frais & scolarité** : frais par élève, montants, échéances, règlements
- **Parc informatique & assistance** : équipements, affectations, tickets de support
- **Espaces de travail & applis** : clubs, projets, horaires, membres, catalogue d'applications
- **Messagerie, documents, cloud, annuaire, annonces, agenda, personnalisation, profil**

### 🏢 Espace entreprise

Projets, tâches, congés, feuilles de temps, équipes, annuaire, messagerie, documents, administration — avec responsable et employé.

### 👤 Mon compte personnel & permissions

Chaque personne possède **une seule identité** (email + mot de passe) qui peut appartenir à **plusieurs espaces** : une école, une entreprise, ou les deux.

- **`/choisir-espace`** : après connexion, si vous avez plusieurs espaces, une page vous demande **où vous connecter précisément** (école ou entreprise), avec le rôle associé à chacun.
- **`/mon-compte`** : votre page perso pour :
  - voir tous vos espaces et votre rôle dans chacun,
  - **créer une école ou une entreprise** en un clic (vous en devenez propriétaire),
  - **inviter des personnes** par email et leur **donner un rôle / des permissions** (proviseur, enseignant, CPE, secrétaire, élève, parent, responsable, collaborateur…),
  - modifier ou retirer les permissions, suspendre un membre,
  - supprimer un espace dont vous êtes propriétaire.
- Bascule rapide entre vos espaces depuis la barre latérale.
- Un compte de démo **« École + Entreprise »** (`camille.dual@eduschool.fr`) illustre le cas d’une personne à la fois dans une école et une entreprise.

---

## 🚀 Démarrage

```bash
npm run install:all   # racine + serveur + client
npm run dev           # API :5000 / interface :5173
```

Ouvrez **http://localhost:5173**. La base SQLite est créée et remplie automatiquement au premier lancement.

```bash
npm run seed          # réinitialiser les données de démonstration
npm run build         # build de production (client/dist)
npm --prefix server run smoke   # test des endpoints en écriture
```

## 🔑 Comptes de démonstration

Mot de passe commun : **`password123`** — des raccourcis sont présents sur la page de connexion.

| Compte | E-mail |
|---|---|
| Proviseur | `martine.dufour@lycee.fr` |
| Censeur | `bernard.lemaire@lycee.fr` |
| Professeur principal | `isabelle.colombo@lycee.fr` |
| Enseignant | `marc.dubois@lycee.fr` |
| Surveillant / CPE | `patrick.nogaro@lycee.fr` |
| Secrétaire | `sylvie.bruel@lycee.fr` |
| Conseiller d'orientation | `helene.vasnier@lycee.fr` |
| Infirmière | `chantal.roy@lycee.fr` |
| Bibliothécaire | `josiane.perrot@lycee.fr` |
| Comptable | `michel.daval@lycee.fr` |
| Informatique | `frederic.siau@lycee.fr` |
| Administration | `claire.moreau@lycee.fr` |
| Élève | `lea.martin@lycee.fr` |
| Parent | `pascale.martin@lycee.fr` |
| Super admin (2 espaces) | `super.admin@lycee.fr` |
| Responsable entreprise | `alexandre.lefevre@novatech.fr` |
| Employé | `camille.renard@novatech.fr` |
| École **et** entreprise (2 espaces) | `camille.dual@eduschool.fr` |

---

## 🧱 Stack & structure

- **Backend** : Node.js, Express, SQLite (`better-sqlite3`), JWT, bcrypt
- **Frontend** : React 18, TypeScript, Vite, Tailwind CSS, Recharts, lucide-react
- **Sécurité** : rôles, périmètres de données (élève/parent/personnel), gardes de routes

```
server/src/
  app.js          point d’entrée Express + auto-seed
  db.js           schéma SQLite (30+ tables)
  seed.js         données de démonstration
  auth.js         JWT, bcrypt, groupes de rôles
  smoke.js        test des endpoints en écriture
  routes/
    auth.js       connexion, profil, bascule d’espace
    api.js        modules scolaires / entreprise / administration
    school.js     suivi, santé, orientation, QCM, bibliothèque, frais, matériel…
client/src/
  components/     Layout (navigation par rôle), UI réutilisable
  context/        AuthContext
  pages/          Dashboard, Grades, Homework, Timetable, Attendance, SchoolLife,
                  Tracking, Learning, Services, Bulletins, Messages, Documents,
                  Directory, Enterprise, Admin, Personalization, Profile, Login
.github/workflows/ci.yml   installation, seed, smoke test, build
```

Les données sont stockées dans `server/data/eduschool.db` (ignoré par Git).

## 🌍 Déploiement

### GitHub Pages (front-end)

Le workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml) construit le client et le publie sur GitHub Pages.

1. Poussez sur `main`.
2. Dans **Settings → Pages**, choisissez **Source : GitHub Actions**.
3. Le site est publié sur `https://<utilisateur>.github.io/EduSchool/` (le build utilise `VITE_BASE=/EduSchool/`).

> ⚠️ **GitHub Pages ne peut héberger que le front-end statique.** Tant que la source Pages reste sur « Deploy from a branch », GitHub affiche le `README.md` à la place du site. L'API Node/Express + SQLite doit être hébergée séparément.

### Héberger l'API gratuitement (Render)

Le fichier [`render.yaml`](render.yaml) est prêt à l'emploi :

1. Créez un compte sur [render.com](https://render.com) (gratuit) puis **New + → Blueprint**.
2. Sélectionnez votre dépôt GitHub : Render lit `render.yaml` et crée le service `eduschool-api` (plan gratuit, dossier `server`, health check `/api/health`).
3. Une fois déployé, copiez l'URL de l'API affichée, par exemple `https://eduschool-api.onrender.com`.
4. Dans GitHub : **Settings → Secrets and variables → Actions → Variables → New repository variable**
   - **Name** : `VITE_API_URL`
   - **Value** : `https://eduschool-api.onrender.com`
5. Dans **Settings → Pages**, mettez **Source : GitHub Actions**, puis poussez sur `main`.

Le site `https://<utilisateur>.github.io/EduSchool/` utilisera alors votre API.

> ℹ️ Sur le plan gratuit Render, le service s'endort après quelques minutes d'inactivité : la première requête peut prendre ~30 secondes. Le système de fichiers est éphémère : la base SQLite est recréée et re-remplie automatiquement avec les données de démonstration à chaque redémarrage — suffisant pour une démo. Pour une vraie persistance, utilisez un disque Render (payant) ou un VPS gratuit (Oracle Cloud Free Tier), ou un service de base gérée.

### Développement local

Le mode local utilise le proxy Vite (`/api` → `http://localhost:5000`) et n’a besoin d’aucune variable.

## 🤝 Contribuer

Les issues et pull requests sont bienvenues : utilisez les modèles `.github/ISSUE_TEMPLATE`.
Tests locaux avant PR : `npm --prefix server run smoke` et `npm run build`.

## 📄 Licence

[MIT](LICENSE) © 2026 EduSchool.
