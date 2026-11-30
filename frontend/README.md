# FitCoach — Frontend

Application web de FitCoach : React 19, TypeScript strict, Vite, Tailwind CSS v4
et shadcn/ui. Elle consomme l'API Spring Boot du dossier parent.

## Demarrer

Prerequis : Node.js 22 ou plus.

```bash
npm install
npm run dev:mock   # API simulee par MSW, aucun backend necessaire
npm run dev        # API reelle : lancer d'abord le backend (./gradlew bootRun)
```

http://localhost:5173. En mode mock, la page de connexion propose trois comptes
de demo (athlete, coach, admin, mot de passe `Password1`).

| Script                     | Role                                                          |
| -------------------------- | ------------------------------------------------------------- |
| `npm run dev` / `dev:mock` | serveur de dev, backend reel / simule                         |
| `npm run build`            | build de production dans `dist/`                              |
| `npm run lint`             | oxlint (regles ESLint, en beaucoup plus rapide)               |
| `npm run format`           | Prettier, tri des classes Tailwind inclus                     |
| `npm run typecheck`        | regenere les routes puis `tsc`                                |
| `npm test` / `test:watch`  | Vitest + Testing Library                                      |
| `npm run gen:api`          | regenere les types depuis `http://localhost:8080/v3/api-docs` |

La CI (`.github/workflows/frontend.yml`) lance lint, format, typecheck, tests et
build sur toute PR qui touche `frontend/`.

## Stack

| Besoin          | Outil                                                        |
| --------------- | ------------------------------------------------------------ |
| Routage         | TanStack Router, routes par fichiers et typees               |
| Donnees serveur | TanStack Query (cache, chargement, erreurs, invalidation)    |
| Formulaires     | react-hook-form + zod                                        |
| Etat client     | zustand (session, theme, etat du layout)                     |
| UI              | Tailwind v4, shadcn/ui (Radix), lucide-react, sonner, motion |
| Contrat API     | openapi-typescript + openapi-fetch                           |
| Mocks           | MSW, partage entre le navigateur et les tests                |

## Organisation

Le front est decoupe **par fonctionnalite**, avec les memes modules que le
backend (`com.fitcoach.*`). Chacun travaille dans son dossier `src/features/<module>`.

```
src/
├── app/              providers, routeur, layouts (AppShell, AuthLayout)
├── routes/           fichiers de routes : fins, ils branchent une page de feature
├── features/
│   ├── navigation.ts registre unique du menu (sidebar, mobile, recherche Ctrl+K)
│   ├── identity/     connexion, inscription, profil
│   ├── training/     FEATURE DE REFERENCE, a copier (voir note ci-dessous)
│   ├── dashboard/    tableau de bord (agrege stats et training)
│   └── program/ planning/ stats/ coaching/ booking/ messaging/ matching/
│       ai/ gamification/ nutrition/ catalog/ admin/
├── components/
│   ├── ui/           composants shadcn (generes, modifiables)
│   └── *.tsx         composants transverses : PageHeader, EmptyState, StatCard,
│                     DataTable, ErrorState, ModulePlaceholder...
├── lib/
│   ├── api/          client HTTP, erreurs, schema.d.ts (genere)
│   ├── auth/         session, roles, guards de routes
│   └── ...           query-client, theme, format, utils
├── mocks/            handlers MSW par feature + base en memoire (db.ts)
├── styles/           globals.css : tokens du theme clair / sombre
└── test/             setup Vitest et helpers de rendu
```

Structure d'une feature :

```
features/training/
├── api/training-api.ts        appels HTTP + contrat attendu du backend
├── hooks/use-sessions.ts      cles de cache, queries et mutations
├── components/                composants propres a la feature
├── pages/training-page.tsx    page (+ son test .test.tsx)
├── schemas.ts                 types et schemas zod
└── index.ts                   API publique de la feature
```

**Regle d'import** : une feature n'importe une autre feature que via son
`index.ts` (`@/features/training`), jamais un fichier interne.

> **Note** : `training` a d'abord ete maquette avec un type de seance
> (`STRENGTH`/`CARDIO`/`HIIT`/`MOBILITY`), un `perceivedEffort` et un
> `exerciseCount`. Ces champs ont ete retires lors du branchement sur le vrai
> backend (phase 5) au profit du contrat reel : une seance a des `sets`
> individuels (exercice, charge, repetitions, RPE) et un `totalVolume` calcule,
> sans notion de type global.

## QR code du profil coach en dev

Le QR code encode `window.location.origin`. En dev c'est `localhost`, que le téléphone qui scanne ne peut
pas ouvrir. Pour un QR scannable, ouvrir l'application via l'IP du poste : lancer `npm run dev -- --host`,
renseigner `VITE_PUBLIC_URL=http://<ip>:5173` dans `.env.local`, et ajouter cette adresse à
`CORS_ALLOWED_ORIGINS` côté backend. En production, laisser `VITE_PUBLIC_URL` vide : l'adresse du site est
utilisée.

## Mode hors ligne et installation (PWA)

L'application est installable (manifeste, icônes) et consultable sans réseau. Le service worker
(`vite-plugin-pwa`, configuré dans `vite.config.ts`) n'existe **que dans le build de production** :

```bash
npm run build && npm run preview   # http://localhost:5173 (même port que `dev`, requis par le CORS du backend)
```

Puis, dans Chrome : DevTools → Application → Service Workers → cocher **Offline**, ou couper le Wi-Fi.
Le bouton « Installer » apparaît dans la barre d'adresse.

- **Coque de l'application** : précachée, elle s'ouvre sans réseau.
- **Données** : seules les lectures de consultation sont gardées (`training`, `planning`, `programs`,
  `gamification`, `stats`, `catalog`, `nutrition`, profil), 7 jours, stratégie _réseau d'abord_. Jamais la
  messagerie, les notifications, les notes du coach ni l'authentification.
- **Confidentialité** : le cache est indexé par adresse, pas par utilisateur ; il est donc **vidé à la
  déconnexion et au changement de compte** (`src/lib/offline.ts`).
- **Écritures** : impossibles hors connexion. Elles échouent tout de suite avec un message clair plutôt que
  de partir seules au retour du réseau.
- **Mises à jour** : une nouvelle version est proposée dans un message, jamais appliquée d'office.
- **Installation** : un bandeau propose d'installer l'application à partir de la 3e visite (une visite = une
  session de navigation), « Plus tard » le masque 30 jours, et l'entrée « Installer l'application » reste dans
  le menu utilisateur. Sur Safari iOS, qui n'a pas d'événement d'installation, le bandeau explique le geste
  (Partager, puis « Sur l'écran d'accueil »). Rien n'est affiché si l'application est déjà installée.

## Exports PDF et CSV

Le carnet d'entraînement (CSV, PDF) et chaque programme (PDF) s'exportent depuis le navigateur : rien n'est
envoyé au serveur. La bibliothèque PDF (`jspdf`) est chargée à la demande, elle n'alourdit pas le premier
affichage. Les polices PDF standard ne dessinent que le latin : `src/lib/pdf.ts` (`pdfSafe`) remplace ou retire
les symboles qu'elles ne connaissent pas (étoile, flèche, emoji), faute de quoi **toute** la chaîne s'affiche en
signes espacés. À appliquer à tout texte saisi par l'utilisateur avant de le passer à jsPDF.

## Accessibilité

Trois garde-fous automatiques, du plus rapide au plus complet :

- **Contrastes** : `src/styles/palette-contrast.test.ts` (boutons et dégradés des 4 palettes) et
  `semantic-contrast.test.ts` (texte grisé, succès, erreur, avertissement, accent ; clair et sombre ; y compris
  sur les pastilles teintées à 15 %). Un jeton qui passe sous 4,5:1 fait échouer les tests.
- **Structure** : `src/test/a11y.test.tsx` passe axe-core (WCAG A et AA) sur les principales pages rendues avec
  leurs données de démonstration : bouton ou liste déroulante sans nom, champ sans étiquette, ARIA invalide.
  jsdom ne calcule pas les couleurs, le contraste y est donc exclu.
- **Audit complet dans un vrai navigateur** : injecter `node_modules/axe-core/axe.min.js` dans chaque page
  (clair et sombre, 4 palettes) mesure aussi le contraste réel. À relancer après un changement de thème.

Règles à retenir : ne jamais atténuer un texte avec `opacity-*` (elle fait tomber le contraste ; utiliser un fond
ou une couleur de jeton) ; le jaune `--warning` sert aux remplissages, son texte utilise `text-warning-text` ;
toute liste déroulante hors formulaire a un `aria-label`. Un lien « Aller au contenu » (premier Tab) mène à la
zone principale.

## Ajouter une fonctionnalite en 5 etapes

Exemple : la liste des programmes dans `features/program`.

1. **Contrat et types**, dans `schemas.ts` : l'interface renvoyee par l'API et
   le schema zod des formulaires.
2. **Appels API**, dans `api/program-api.ts`, avec le client type `api` (voir
   « Brancher le vrai backend ») et le contrat en commentaire :

   ```ts
   export const programApi = {
     list: () => unwrap(api.GET('/api/programs')) as Promise<Program[]>,
   }
   ```

   Si l'endpoint n'existe pas encore cote backend, le declarer d'abord dans le
   controleur Spring (meme vide) puis `npm run gen:api` : le contrat reste la
   source de verite partagee.

3. **Hooks**, dans `hooks/use-programs.ts` : une fabrique de cles
   (`programKeys`), `useQuery` pour lire, `useMutation` pour ecrire, et
   `meta.successMessage` pour le toast de succes. Les erreurs sont affichees
   automatiquement (voir `lib/query-client.ts`).
4. **Mock**, dans `src/mocks/handlers/program.ts`, a ajouter dans
   `handlers/index.ts`. La feature marche alors en `dev:mock` et en test avant
   que le backend existe.
5. **Page**, en remplacant le `ModulePlaceholder` de `pages/program-page.tsx`,
   puis en ajoutant un test `program-page.test.tsx` (modele : `training-page.test.tsx`).

La route (`src/routes/_app/program.tsx`) et l'entree de menu (`features/navigation.ts`)
existent deja pour les modules du backend. Pour une **nouvelle page** : creer
le fichier dans `src/routes/_app/`, l'arbre de routes est regenere
automatiquement par `npm run dev`. Pour une **page reservee** :
`beforeLoad: requireRole('COACH')` et `roles: ['COACH']` dans la navigation.

## Brancher le vrai backend

Quand un endpoint est livre cote Spring :

1. backend lance, `npm run gen:api` met a jour `src/lib/api/schema.d.ts` ;
2. `npm run typecheck` signale chaque appel `api.*` devenu incompatible (URL,
   parametres, corps) ;
3. aligner le handler MSW : il sert toujours aux tests et au mode demo.

Deux exceptions au client `api`, toutes deux dans `lib/api/client.ts` :
`postMultipart` pour les uploads (openapi-fetch serialise en JSON) et
`fetchBlob` pour les binaires proteges. Une image privee s'affiche avec
`<AuthorizedImage>` : un `<img src>` n'envoie pas le JWT.

L'authentification est centralisee : le JWT est ajoute a chaque requete, et un
401 deconnecte l'utilisateur et le renvoie vers `/login`.

Contrats consommes par le front a ce jour :

| Methode | URL                                                          | Reponse                                                                                                                                                |
| ------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| POST    | `/api/auth/login`                                            | `{ accessToken, user }`                                                                                                                                |
| POST    | `/api/auth/register`                                         | `{ accessToken, user }`                                                                                                                                |
| GET     | `/api/users/me`                                              | `user` (`id, email, firstName, lastName, roles[], avatarUrl`)                                                                                          |
| GET     | `/api/users/me/profile`                                      | `ProfileResponse`                                                                                                                                      |
| PATCH   | `/api/users/me/profile`                                      | `ProfileResponse`                                                                                                                                      |
| POST    | `/api/users/me/profile/avatar`                               | `{ avatarUrl }`                                                                                                                                        |
| GET     | `/api/catalog/muscle-groups`                                 | `MuscleGroup[]`                                                                                                                                        |
| GET     | `/api/catalog/tags`                                          | `Tag[]`                                                                                                                                                |
| GET     | `/api/catalog/exercises`                                     | `Exercise[]` (filtres en query string)                                                                                                                 |
| GET     | `/api/catalog/exercises/{id}`                                | `Exercise`                                                                                                                                             |
| POST    | `/api/catalog/exercises`                                     | `Exercise` (201, role COACH/ADMIN)                                                                                                                     |
| PUT     | `/api/catalog/exercises/{id}`                                | `Exercise` (role COACH/ADMIN)                                                                                                                          |
| DELETE  | `/api/catalog/exercises/{id}`                                | 204 (role COACH/ADMIN)                                                                                                                                 |
| GET     | `/api/programs`                                              | `Program[]` (filtres en query string)                                                                                                                  |
| GET     | `/api/programs/from-my-coaches`                              | `Program[]` (programmes `CLIENTS` des coachs actifs ; filtres `category`, `level`, pagination `page`/`size`)                                           |
| GET     | `/api/programs/{id}`                                         | `Program` (404 si `PRIVATE` d'autrui, ou `CLIENTS` sans relation active)                                                                               |
| GET     | `/api/programs/shared/{token}`                               | `Program` (public, sans auth)                                                                                                                          |
| POST    | `/api/programs`                                              | `Program` (201 ; visibilite `CLIENTS` reservee aux coachs, sinon 403)                                                                                  |
| PUT     | `/api/programs/{id}`                                         | `Program` (proprietaire ; `CLIENTS` reservee aux coachs)                                                                                               |
| DELETE  | `/api/programs/{id}`                                         | 204 (proprietaire)                                                                                                                                     |
| POST    | `/api/programs/{id}/duplicate`                               | `Program` (201)                                                                                                                                        |
| POST    | `/api/programs/{id}/days`                                    | `Program` (proprietaire)                                                                                                                               |
| DELETE  | `/api/programs/{id}/days/{dayId}`                            | `Program` (proprietaire)                                                                                                                               |
| PATCH   | `/api/programs/{id}/days/positions`                          | `Program` (corps `{ orderedIds }` : tous les jours, une fois)                                                                                          |
| POST    | `/api/programs/{id}/days/{dayId}/exercises`                  | `Program` (proprietaire)                                                                                                                               |
| DELETE  | `/api/programs/{id}/days/{dayId}/exercises/{eid}`            | `Program` (proprietaire)                                                                                                                               |
| POST    | `/api/programs/{id}/ratings`                                 | `Program` (non-proprietaire ; `PUBLIC`, ou `CLIENTS` avec relation active, sinon 404 ; `PRIVATE` : 400)                                                |
| GET     | `/api/training/sessions`                                     | `TrainingSession[]`                                                                                                                                    |
| GET     | `/api/training/sessions/{id}`                                | `TrainingSession`                                                                                                                                      |
| POST    | `/api/training/sessions`                                     | `TrainingSession` (201)                                                                                                                                |
| DELETE  | `/api/training/sessions/{id}`                                | 204                                                                                                                                                    |
| POST    | `/api/training/sessions/{id}/sets`                           | `TrainingSession`                                                                                                                                      |
| DELETE  | `/api/training/sessions/{id}/sets/{setId}`                   | `TrainingSession`                                                                                                                                      |
| GET     | `/api/training/personal-records`                             | `PersonalRecord[]`                                                                                                                                     |
| GET     | `/api/planning/scheduled?from=&to=`                          | `ScheduledSession[]`                                                                                                                                   |
| GET     | `/api/planning/scheduled/today`                              | `ScheduledSession[]`                                                                                                                                   |
| POST    | `/api/planning/scheduled`                                    | `ScheduledSession` (201)                                                                                                                               |
| PATCH   | `/api/planning/scheduled/{id}/reschedule`                    | `ScheduledSession`                                                                                                                                     |
| PATCH   | `/api/planning/scheduled/{id}/skip`                          | `ScheduledSession`                                                                                                                                     |
| PATCH   | `/api/planning/scheduled/{id}/complete`                      | `ScheduledSession` (verifie le proprietaire du `workoutSessionId`)                                                                                     |
| PATCH   | `/api/planning/scheduled/{id}/validate`                      | `ScheduledSession` (coach actif de l'athlete)                                                                                                          |
| GET     | `/api/planning/pending-validations`                          | `ScheduledSession[]` (coach)                                                                                                                           |
| DELETE  | `/api/planning/scheduled/{id}`                               | 204                                                                                                                                                    |
| GET     | `/api/stats/overview`                                        | `StatsOverview`                                                                                                                                        |
| GET     | `/api/stats/exercises/{exerciseId}/progression`              | `ExerciseProgressionPoint[]`                                                                                                                           |
| GET     | `/api/stats/volume/weekly?weeks=`                            | `WeeklyVolumePoint[]`                                                                                                                                  |
| GET     | `/api/stats/streak`                                          | `{ currentStreakDays }`                                                                                                                                |
| GET     | `/api/stats/adherence/weekly?weeks=`                         | `WeeklyAdherencePoint[]`                                                                                                                               |
| GET     | `/api/stats/muscle-distribution?days=`                       | `MuscleVolumeShare[]`                                                                                                                                  |
| GET     | `/api/stats/progression-score`                               | `ProgressionScore`                                                                                                                                     |
| POST    | `/api/coaching/athletes`                                     | `Invitation` (201, role COACH, reste PENDING jusqu'a l'acceptation)                                                                                    |
| GET     | `/api/coaching/athletes`                                     | `SessionUser[]` (relations ACTIVE, role COACH)                                                                                                         |
| DELETE  | `/api/coaching/athletes/{athleteId}`                         | 204 (le coach met fin a une relation active)                                                                                                           |
| GET     | `/api/coaching/coaches`                                      | `SessionUser[]` (relations ACTIVE, role ATHLETE)                                                                                                       |
| DELETE  | `/api/coaching/coaches/{coachId}`                            | 204 (l'athlete met fin a une relation active)                                                                                                          |
| GET     | `/api/coaching/comparison?weeks=4`                           | `AthleteComparison` (athlètes actifs du coach, 1 à 12 semaines, rôle COACH)                                                                            |
| GET     | `/api/coaching/invitations/sent`                             | `Invitation[]` (en attente, role COACH)                                                                                                                |
| DELETE  | `/api/coaching/invitations/sent/{athleteId}`                 | 204 (le coach annule une invitation en attente)                                                                                                        |
| GET     | `/api/coaching/invitations/received`                         | `Invitation[]` (en attente, role ATHLETE)                                                                                                              |
| POST    | `/api/coaching/invitations/received/{coachId}/accept`        | 204 (relation ACTIVE)                                                                                                                                  |
| POST    | `/api/coaching/invitations/received/{coachId}/decline`       | 204 (relation DECLINED)                                                                                                                                |
| GET     | `/api/coaching/public-profile`                               | `PublicProfileSettings` (role COACH)                                                                                                                   |
| PUT     | `/api/coaching/public-profile`                               | `PublicProfileSettings` (publie ou masque le profil, role COACH)                                                                                       |
| GET     | `/api/coaching/public/coaches/{coachId}`                     | `PublicCoachProfile` (**public**, sans compte ; 404 tant que le coach n'a pas publie ; jamais l'e-mail)                                                |
| POST    | `/api/coaching/public/coaches/{coachId}/follow-requests`     | `Invitation` (201, role ATHLETE ; 409 si deja suivi, invite ou en attente)                                                                             |
| GET     | `/api/coaching/follow-requests/received`                     | `Invitation[]` (demandes recues, role COACH)                                                                                                           |
| POST    | `/api/coaching/follow-requests/received/{athleteId}/accept`  | 204 (relation ACTIVE)                                                                                                                                  |
| POST    | `/api/coaching/follow-requests/received/{athleteId}/decline` | 204 (relation DECLINED)                                                                                                                                |
| GET     | `/api/coaching/follow-requests/sent`                         | `Invitation[]` (demandes envoyees, role ATHLETE)                                                                                                       |
| DELETE  | `/api/coaching/follow-requests/sent/{coachId}`               | 204 (l'athlete retire sa demande)                                                                                                                      |
| GET     | `/api/coaching/athletes/{athleteId}/overview`                | `AthleteOverview` (coach de la relation active, sinon 404)                                                                                             |
| GET     | `/api/coaching/athletes/{athleteId}/notes`                   | `PageResponse<CoachNote>` (auteur uniquement, jamais l'athlete)                                                                                        |
| POST    | `/api/coaching/athletes/{athleteId}/notes`                   | `CoachNote` (201, relation active)                                                                                                                     |
| PUT     | `/api/coaching/athletes/{athleteId}/notes/{noteId}`          | `CoachNote` (auteur, relation active)                                                                                                                  |
| DELETE  | `/api/coaching/athletes/{athleteId}/notes/{noteId}`          | 204 (auteur)                                                                                                                                           |
| POST    | `/api/coaching/posts`                                        | `CoachPost` (201, role COACH)                                                                                                                          |
| POST    | `/api/coaching/posts/images`                                 | `{ imageUrl }` chemin relatif a passer a la creation (role COACH)                                                                                      |
| GET     | `/api/coaching/posts/images/{coachId}/{fichier}`             | image (le coach ou ses clients actifs, via `AuthorizedImage`)                                                                                          |
| GET     | `/api/coaching/posts/{coachId}`                              | `CoachPost[]` (le coach ou ses clients actifs)                                                                                                         |
| DELETE  | `/api/coaching/posts/{postId}`                               | 204 (auteur uniquement)                                                                                                                                |
| POST    | `/api/booking/slots`                                         | `Slot` (201, role COACH, 15 min a 4 h, sans chevauchement)                                                                                             |
| GET     | `/api/booking/slots?from=&to=`                               | `Slot[]` (creneaux du coach, libres ou reserves)                                                                                                       |
| GET     | `/api/booking/slots/available?from=&to=`                     | `Slot[]` (creneaux libres et a venir des coachs de l'athlete)                                                                                          |
| DELETE  | `/api/booking/slots/{slotId}`                                | 204 (coach, 409 si une reservation est confirmee)                                                                                                      |
| POST    | `/api/booking/bookings`                                      | `Booking` (201, athlete client actif, 409 si deja pris)                                                                                                |
| GET     | `/api/booking/bookings?from=&to=`                            | `Booking[]` (comme athlete ou comme coach, annulees comprises)                                                                                         |
| PATCH   | `/api/booking/bookings/{id}/cancel`                          | `Booking` (athlete ou coach, jusqu'a 24 h avant le debut)                                                                                              |
| GET     | `/api/messaging/conversations`                               | `Conversation[]` (les plus recemment actives d'abord)                                                                                                  |
| POST    | `/api/messaging/conversations`                               | `Conversation` (201 si creee, 200 si la paire existait)                                                                                                |
| GET     | `/api/messaging/conversations/{id}/messages`                 | `{ items, nextCursor }` (plus recent d'abord, `before` = curseur)                                                                                      |
| POST    | `/api/messaging/conversations/{id}/messages`                 | `Message` (201, relation coach / athlete active ou match FitMatch)                                                                                     |
| PATCH   | `/api/messaging/conversations/{id}/read`                     | 204 (messages recus uniquement)                                                                                                                        |
| GET     | `/api/gamification/me`                                       | `GamificationProfile` (XP, niveau, badges obtenus ou verrouilles)                                                                                      |
| GET     | `/api/gamification/badges`                                   | `Badge[]` (catalogue, `awardedAt` nul)                                                                                                                 |
| GET     | `/api/gamification/challenges`                               | `Challenge[]` (défis de la semaine et du mois en cours, avancement dérivé des séances)                                                                 |
| GET     | `/api/gamification/leaderboard`                              | `LeaderboardEntry[]` (top 20 + ligne de l'utilisateur, `you`)                                                                                          |
| POST    | `/api/ai/program-generation`                                 | `GeneratedProgram` (brouillon sans ecriture en base ; `source` RULES ou CLAUDE, `variant` fait tourner les regles ; 503 si `strategy=claude` sans cle) |
| GET     | `/api/matching/profile`                                      | `MyMatchProfile` (toujours 200, `profile` nul avant inscription)                                                                                       |
| PUT     | `/api/matching/profile`                                      | `MyMatchProfile` (complete date de naissance et taille du compte)                                                                                      |
| GET     | `/api/matching/feed?limit=`                                  | `Candidate[]` (camp oppose, par score ; 409 sans profil)                                                                                               |
| POST    | `/api/matching/swipes`                                       | `SwipeResult` (`newMatch` vrai pour le swipe qui cree le match)                                                                                        |
| GET     | `/api/matching/matches`                                      | `Match[]` (actifs, plus recents d'abord)                                                                                                               |
| DELETE  | `/api/matching/matches/{matchId}`                            | 204 (ferme l'envoi de messages, garde l'historique)                                                                                                    |

Les erreurs sont attendues au format `ProblemDetail` de Spring : `detail` est
affiche tel quel a l'utilisateur.

Toutes les features consomment le client type `api` (genere par
`npm run gen:api` depuis `/v3/api-docs`). Le schema OpenAPI de springdoc ne declare pas les
champs `required` : les reponses sont donc recastees vers le contrat strict de
chaque `schemas.ts` au niveau de la fonction d'appel API, pour eviter de
propager des `| undefined` partout dans les composants.

## Conventions

- **Fichiers** en `kebab-case.tsx`, **composants** en `PascalCase`, **hooks** en `useXxx`.
- **Couleurs** : uniquement les tokens du theme (`bg-primary`, `text-muted-foreground`,
  `bg-brand`...), jamais `bg-orange-500`. Le mode sombre fonctionne alors sans effort.
- **Composants UI** : ajouter un composant shadcn avec
  `npx shadcn@latest add <nom>`, puis remplacer dans le fichier genere
  `from "cn"` par `from "@/lib/utils"` si besoin.
- **Donnees serveur** toujours via TanStack Query, jamais de `fetch` dans un
  `useEffect`. **Etat client partage** via zustand, sinon `useState`.
- **Textes** en francais dans les composants. L'API renvoie des codes stables
  (`STRENGTH`, `BEGINNER`) que le front traduit (`SESSION_TYPE_LABELS`).
- Fichiers generes, a ne pas editer : `src/routeTree.gen.ts`,
  `src/lib/api/schema.d.ts`, `public/mockServiceWorker.js`.
