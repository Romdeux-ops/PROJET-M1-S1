# FitCoach — Dossier de lancement

**Projet M1 S1 — Rendu 3 : v0.1.3 de l'application, déployée** · Plateforme fitness pour athlètes et coachs
Romain (`Romdeux-ops`), Youcef (`Krat0s-web`) et Mathieu (`Mathieuleboss`)
Release : <https://github.com/Romdeux-ops/PROJET-M1-S1/releases/tag/v0.1.3>
Application en ligne : <https://fitcoach-wgig.onrender.com>

| Version | Date | Objet |
| --- | --- | --- |
| 1.0 | novembre 2026 | Rendu 1 : dossier de lancement |
| 1.1 | 2026-11-17 | Rendu 2 : v0.1.0 de l'application, intégration continue, évolution du dossier |
| 1.2 | 2026-11-25 | Rendu 3 : v0.1.2, version complète (nutrition, profil public par QR code, nouveau design, corrections) |
| 1.3 | 2026-11-30 | Rendu 3 : v0.1.3, **version déployée** (FitMatch, sommeil et récupération, défis, exports, hors ligne, accessibilité, déploiement) |

Ce dossier est versionné avec le code dans [`/doc`](.) : `dossier-lancement.md` est la source
lisible, `dossier-lancement.pdf` en est la version compilée (voir `doc/README.md` pour la
régénérer). Il évolue à chaque livraison.

## 1. Équipe et comptes développeurs

Nous sommes trois. Chacun porte une **feature majeure** dans son propre module (backend
`com.fitcoach.<module>`, frontend `frontend/src/features/<module>`), ce qui limite les
conflits de fusion.

| Membre | Compte GitHub | Feature majeure | État dans la v0.1.3 |
| --- | --- | --- | --- |
| Romain | `Romdeux-ops` (propriétaire du dépôt) | Messagerie coach ↔ athlète, socle commun (architecture, Spring, Flyway, outillage et authentification côté frontend), **réservation de créneaux** (phase 9), **FitMatch** (rencontres sportives, 18 ans et plus) et **mise en ligne** | **Livrée** : conversation unique par paire, historique paginé par curseur, accusés de lecture, envoi conditionné à une relation active ou à un match FitMatch ; relecture de la version et déploiement sur Render |
| Youcef | `Krat0s-web` | Portail de coaching | **Livré** : authentification JWT côté backend, passage de FitMatch aux 18 ans et plus, notifications et rappels de réservation, invitations coach → athlète (acceptation, refus, annulation, fin de suivi), notes privées, suivi d'un athlète, publications à images protégées, validation hiérarchique des séances, programmes visibles par les athlètes du coach avec notation, **profil public par QR code et demandes de suivi** (v0.1.2), **défis**, **comparaison des athlètes d'un coach**, **exports PDF/CSV**, **mode hors ligne**, **accessibilité** et **configuration de déploiement** (v0.1.3) |
| Mathieu | `Mathieuleboss` | Nutrition (plans alimentaires, journal des repas, besoins caloriques, recettes) et **sommeil / récupération** | **Intégrées dans la v0.1.3** : le code est celui de ses branches `feature/nutrition` et `feature/recovery` (commits de `Mathieuleboss`). Ses modules n'avaient aucun test : l'équipe en a ajouté 24 (nutrition et sommeil), qui ont révélé et fait corriger un défaut (modifier une recette échouait) ; l'équipe a aussi renuméroté ses migrations (V17, V18, V21) |

Ce dossier présente l'état réel de la v0.1.3, qui réunit les trois features majeures et qui est **en ligne**.
Une fonctionnalité supplémentaire (génération de programmes, gamification, notifications) a
été développée par l'équipe en plus des fonctionnalités majeures individuelles.

## 2. Dépôt et organisation du travail

- Dépôt principal (backend, frontend, documentation) :
  <https://github.com/Romdeux-ops/PROJET-M1-S1>
- **Release GitHub de la v0.1.3** (tag `v0.1.3`, commit `8817b13` : le code de la v0.1.3, `main` pouvant avancer ensuite) :
  <https://github.com/Romdeux-ops/PROJET-M1-S1/releases/tag/v0.1.3>
- **Application déployée** (code de la v0.1.3) : <https://fitcoach-wgig.onrender.com>
- Version figée par le tag **`v0.1.3`** : `git checkout v0.1.3` donne exactement la version
  livrée et déployée. Les versions précédentes restent disponibles :
  [v0.1.2](https://github.com/Romdeux-ops/PROJET-M1-S1/releases/tag/v0.1.2) et
  [v0.1.0](https://github.com/Romdeux-ops/PROJET-M1-S1/releases/tag/v0.1.0).
- Monorepo : backend Spring Boot à la racine, frontend React dans `frontend/`.

**Règles d'équipe.** En règle générale, aucun commit direct sur `main` : chaque fonctionnalité a sa branche
(`feature/...`, `fix/...`, `doc/...`) et passe par une Pull Request relue par un autre
membre. Une migration de base de données n'est jamais modifiée après sa fusion. Rien ne
se fusionne sans tests verts (`./gradlew test` et CI frontend).

**Pull Requests.** La **PR #21** (« release v0.1.3 : toutes les fonctionnalités + déploiement ») a été
relue par Romain, corrigée (commit `e0c54a0`) puis **fusionnée dans `main`** : elle réunit le contenu des
PR #7 à #20 (dossier, gamification, rappels, invitations, programmes, génération de programmes,
intégration continue, corrections, design, FitMatch). Les PR #7, #8, #10, #11, #12, #14 et #15 ont été
marquées fusionnées avec la PR #21 ; les PR #9, #13, #16, #17, #18, #19 et #20 restent ouvertes à la date du
dossier et sont à fermer, leur contenu étant déjà dans `main`. Les migrations ont été renumérotées pour s'enchaîner
(V15 validation, V16 profil public, V17-V18 nutrition, V19 FitMatch, V20 défis, V21 récupération).

## 3. Le projet et son caractère innovant

**FitCoach** réunit au même endroit le carnet d'entraînement d'un sportif et sa relation
avec son coach. L'athlète construit ou suit des programmes, enregistre ses séances série par
série, planifie sa semaine et suit sa progression. Le coach suit ses athlètes, valide leurs
séances, publie du contenu, ouvre des créneaux de rendez-vous et leur écrit par messagerie.
Les applications grand public séparent ces usages ; chez FitCoach, **une seule règle les
relie** :

> **Un coach n'accède qu'aux données des athlètes avec lesquels il a une relation active.**
> Cette relation décide de qui voit les posts, valide une séance, réserve un créneau, ouvre
> une conversation ou reçoit un programme.

Ce qui éloigne FitCoach d'un simple CRUD :

- **Validation hiérarchique des séances** : une séance terminée par un athlète suivi passe en
  attente de validation par son coach (machine à états PLANNED → PENDING_VALIDATION →
  DONE/SKIPPED protégée côté serveur) ; un athlète autonome la valide lui-même.
- **Records personnels automatiques** : charge maximale et 1RM estimé (formule d'Epley)
  détectés à chaque série et recalculés à la suppression.
- **Relation coach/athlète à cycle de vie complet** : invitation, acceptation, refus, fin de
  suivi ; tant qu'elle n'est pas active, aucun accès n'est accordé.
- **Programmes partagés à la carte** : privés, publics, partagés par lien, ou visibles des
  seuls athlètes du coach (« Mes athlètes »), avec notation de 1 à 5.
- **Gamification dérivée des faits** : l'expérience et les badges sont calculés à partir de
  l'activité réelle, jamais stockés séparément, donc impossibles à désynchroniser.
- **Génération de programmes** à partir du vrai catalogue : un générateur à base de règles
  fonctionne sans aucune clé ; l'API Claude se branche en option, avec une sortie validée
  contre le catalogue.
- **Contrat d'API typé de bout en bout** : springdoc publie l'OpenAPI, `openapi-typescript`
  en tire les types du frontend ; si front et back divergent, la compilation échoue.
- **Frontières d'architecture vérifiées par des tests** (ArchUnit) et **intégrité portée par
  PostgreSQL** (contraintes d'exclusion `gist` contre le chevauchement des créneaux,
  `citext`, unicité de la paire coach/athlète sous accès concurrent).

## 4. Scénarios d'usage

Trois rôles : ATHLETE, COACH, ADMIN.

1. **L'athlète autonome (livré)** — Lina s'inscrit, règle son profil et ses unités, parcourt
   le catalogue (18 exercices filtrables), génère puis enregistre un programme, planifie sa
   semaine, saisit ses séries (charge, répétitions, RPE), voit ses records et gagne ses
   premiers badges. Elle suit volume, streak, assiduité, 1RM et répartition musculaire.
2. **Le coach et ses clients (livré)** — Karim invite ses athlètes par e-mail ; une fois
   l'invitation acceptée, il publie des posts privés, crée un programme visible par ses
   seuls athlètes, consulte leur suivi, écrit des notes que l'athlète ne voit jamais et
   valide leurs séances depuis « Séances à valider ».
3. **La réservation (livré)** — Karim ouvre des disponibilités (15 min à 4 h, sans
   chevauchement) ; Lina réserve et peut annuler jusqu'à 24 h avant. Karim est notifié de la
   réservation ou de l'annulation, et chacun reçoit un rappel la veille.
4. **La messagerie (livré)** — Lina et Karim échangent dans une conversation unique avec
   accusés de lecture, tant que leur relation est active.
5. **Les rappels et notifications (livré)** — une cloche signale les séances prévues
   aujourd'hui ou demain, les séances à valider ou validées et les réservations.
6. **La progression gamifiée (livré)** — badges (première séance, 10 et 50 séances, premier
   programme, séries de 7 et 30 jours, premier record, 10 records), niveaux et classement, et
   **défis** de la semaine et du mois dont la progression se déduit des séances.
7. **La nutrition (livré)** — objectifs caloriques et de macronutriments, journal des repas par
   quantité, recettes avec valeurs par portion ; données privées à chaque compte.
8. **Le sommeil et la récupération (livré)** — Lina note sa nuit et son ressenti du jour ; l'application
   calcule un score de sommeil, une réserve d'énergie et une préparation à l'entraînement (estimations,
   non médicales), recalculées quand ses séances ou son poids changent. Aucune de ces données de santé
   n'est visible d'un autre compte, coach compris.
9. **FitMatch (livré)** — un athlète ou un coach majeur crée son profil, découvre des profils triés par
   compatibilité sportive (sports, objectif, niveau, créneaux, lieu, budget), et un like réciproque ouvre
   la messagerie, sans créer de relation de coaching. **Réservé aux 18 ans et plus.**
10. **La comparaison des athlètes (livré)** — Karim compare ses athlètes actifs (séances, volume, assiduité,
    série) sur 2 à 12 semaines ; la vue est privée au coach.
11. **Les exports (livré)** — le carnet d'entraînement en CSV ou PDF, un programme en PDF.
12. **Hors ligne et installation (livré)** — l'application s'installe et reste consultable sans réseau
    (données de consultation seulement, vidées à la déconnexion).
13. **L'administrateur (prévu)** — back-office pour superviser les comptes et modérer les
    contenus publics.

## 5. Contenu du projet, phase par phase

Le projet suit un plan incrémental en quatorze phases, chacune livrée par sa branche, sa
Pull Request, sa migration Flyway et ses tests.

| Phase | Contenu | État dans la v0.1.3 |
| --- | --- | --- |
| 1 | Socle technique : Gradle, Docker Compose, base de données, migration initiale | Livrée |
| 2 | Authentification JWT, rôles, profil, préférences, poids corporel | Livrée |
| 3 | Catalogue d'exercices : muscles, tags, difficultés, alternatives, recherche | Livrée |
| 4 | Programmes : jours, prescriptions, duplication, partage, notation, visibilité « Mes athlètes » | Livrée |
| 5 | Carnet d'entraînement : séances, séries, volume, records personnels | Livrée |
| 6 | Planning : calendrier, séance du jour, reprogrammation, validation par le coach | Livrée |
| 7 | Statistiques : progression, volume, streak, assiduité, répartition musculaire | Livrée |
| 8 | Portail de coaching : invitations, notes privées, suivi, publications | Livrée |
| 9 | Réservation de créneaux : disponibilités, réservation, annulation | Livrée |
| 10 | Messagerie coach ↔ athlète | Livrée |
| 11 | Gamification : badges, expérience, niveaux, classement, défis | Livrée (défis ajoutés en v0.1.3) |
| 12 | Génération de programmes (règles, Claude en option) | Livrée |
| 13 | Nutrition (bonus) et sommeil / récupération | Livrées (Mathieu), avec tests |
| 14 | Back-office, CI, déploiement | CI et **déploiement livrés** (v0.1.3) ; back-office non réalisé |

Hors plan numéroté : notifications et rappels (migration V12), programmes visibles par les
athlètes du coach (V14), profil public par QR code (V16), FitMatch (V19). Le détail est dans `CHANGELOG.md`.

### 5.1 Ajouts de la v0.1.2

La v0.1.2 réunit la v0.1.0, les corrections issues de la relecture d'un coéquipier, le nouveau
design et deux modules. Le schéma de base de données va de `V1` à `V18`.

| Ajout | Contenu | Branche d'origine |
| --- | --- | --- |
| Profil public et QR code (Youcef) | Page `/coach/<id>` lisible sans compte, désactivée par défaut, e-mail jamais exposé ; QR code téléchargeable en PNG avec zone de silence ; demande de suivi d'un athlète que le coach accepte ou refuse (seule l'acceptation ouvre des droits) ; notifications des deux côtés (V16) | `feature/profil-qr` |
| Nutrition (Mathieu) | Catalogue d'aliments, objectifs nutritionnels journaliers, recettes, création de repas (V17, V18) | `feature/nutrition` |
| Design « Aurora » | Palettes au contraste AA vérifié par un test, animations qui respectent `prefers-reduced-motion`, page d'accueil et pages d'authentification, Planning et Messagerie restructurés | `feature/dynamisme-pages` (pile de design) |
| Corrections | Réponses d'erreur de sécurité uniformes, accès aux programmes, préférences de notifications, validation des données et e-mails en minuscules (V15) | `fix/securite-erreurs`, `fix/acces-notifs-ia`, `fix/validation-donnees` |

**Vérifications de la v0.1.2** (2026-11-25) : 213 tests backend et 172 tests frontend verts,
lint, typecheck, Prettier et build frontend propres. La couverture chiffrée plus haut reste
celle mesurée sur la v0.1.0.

**Revue du profil public par un coéquipier** : sa relecture a mené à quatre corrections (marge
du QR exporté, redirection conservée à l'inscription, restauration de l'ancien statut quand une
demande est retirée, adresse publique configurable pour scanner depuis un téléphone).

### 5.2 Ajouts de la v0.1.3

La v0.1.3 réunit la v0.1.2, FitMatch, le sommeil, six fonctionnalités de confort, l'accessibilité et le
déploiement, puis les corrections de deux relectures. Le schéma de base de données va de `V1` à `V21`.

| Ajout | Contenu |
| --- | --- |
| FitMatch (Romain, V19) | Profil en trois étapes, fil de cartes à swiper, score de compatibilité sur 100 avec les raisons affichées, match réciproque qui ouvre la messagerie ; seul le prénom est exposé ; **18 ans et plus** : un compte qui passe sous 18 ans disparaît du fil et perd l'accès à ses conversations |
| Sommeil et récupération (Mathieu, V21) | Journal du sommeil (une nuit par jour), objectif de sommeil, questionnaire quotidien, séances annotées (RPE), scores de sommeil, de réserve d'énergie et de préparation ; fenêtre d'historique de 90 jours ; recalcul en arrière-plan quand le carnet ou le poids change |
| Défis (V20) | Six défis (séances, jours actifs, séries, volume) sur la semaine ou le mois ; la réussite d'une période reste acquise si une séance est supprimée ensuite |
| Comparaison des athlètes | Classement privé au coach par séances, volume, assiduité ou série ; tendance du volume sur la période précédente |
| Exports | Carnet en CSV (format français, cellules protégées contre l'injection de formules) et en PDF ; programme en PDF ; générés dans le navigateur, bibliothèque chargée à la demande |
| Hors ligne et installation | Application installable ; coque précachée ; seules les lectures de consultation sont gardées ; cache vidé à la déconnexion ; écritures refusées proprement hors connexion |
| Accessibilité | Audit WCAG AA avec axe-core dans un vrai navigateur (clair, sombre, quatre palettes) : contrastes, noms accessibles, lien « Aller au contenu » ; tests automatiques qui échouent si un défaut revient |
| Déploiement | Image Docker unique (API + application React servie par Spring), profil de production, `render.yaml`, guide `doc/deploiement.md` |

**Vérifications de la v0.1.3** (2026-11-30) : **303 tests backend** (migrations V1 à V21 sur base neuve) et
**286 tests frontend** verts ; lint, typecheck, Prettier et build propres ; `npm audit` des dépendances de
production à 0 ; audit d'accessibilité sans défaut ; parcours de 66 pages avec trois rôles sans erreur
JavaScript ni erreur serveur ; image de production construite et lancée sur une base vide (démarrage,
inscription, rechargement sur les routes, service worker, hors ligne, 0 violation de la politique de contenu,
Swagger fermé, aucun compte de démonstration).

**Deux relectures.** Romain a relu la version : un premier rapport (récupération sans borne de dates, export
limité à 100 séances, colonne manquante du CSV, débordement mobile, tests instables, dépendances) puis la
relecture de la PR #21 (sécurité des adresses encodées, récupération, hors ligne, Windows). Tout a été
corrigé avant la fusion. En testant les modules de Mathieu, l'équipe a aussi trouvé et corrigé un défaut
(modifier une recette échouait) ; un test qui échoue sans le correctif le verrouille.

## 6. Architecture et frameworks

```
Navigateur ──▶ React SPA (Vite, :5173) ──HTTP/JSON, JWT Bearer──▶ API Spring Boot (:8080)
               │ MSW : API simulée (dev)                           │ Spring Security (filtre JWT)
               │ npm run gen:api ◀── springdoc /v3/api-docs        │ Modules com.fitcoach.*
                                                                   │ JPA/Hibernate (validate) + Flyway
                                                                   ▼
                                                            PostgreSQL 16 (Docker)
```

**En production**, une seule image Docker contient l'API **et** l'application : Spring sert les fichiers
du frontend (`SpaResourceConfig`), donc une seule adresse et aucun CORS. Hébergement : Render (service web +
base PostgreSQL), décrit par `render.yaml` ; guide pas à pas dans `doc/deploiement.md`.

| Couche | Technologies |
| --- | --- |
| Frontend | TypeScript strict, Vite, React 19 ; TanStack Router et Query ; react-hook-form + zod ; zustand ; Tailwind v4 + shadcn/ui (Radix) ; client typé `openapi-typescript` / `openapi-fetch` ; MSW ; Vitest + Testing Library ; oxlint, Prettier |
| API / Backend | Java 21, Spring Boot 4.1 (Web MVC, Validation, Data JPA, Actuator) ; Spring Security + JWT (jjwt) ; contrôle d'accès par rôle (`@PreAuthorize`) et par relation coach/athlète ; erreurs ProblemDetail (RFC 9457) à codes stables ; springdoc-openapi (Swagger UI) ; tâches planifiées (rappels) |
| Base de données | PostgreSQL 16 + pgAdmin via Docker Compose ; Flyway seule source de vérité du schéma (`ddl-auto=validate`), migrations V1 à V21 ; base `fitcoach_test` séparée pour les tests, PostgreSQL aussi (en version 18 en production) |
| Qualité / CI | JUnit 5 et Spring (tests d'intégration sur PostgreSQL réel), ArchUnit, JaCoCo ; Vitest, Testing Library, oxlint ; GitHub Actions |

**Organisation du code.** Le backend est un monolithe modulaire découpé par fonctionnalité :
`common` (configuration, sécurité, erreurs), `identity`, `catalog`, `program`, `training`,
`planning`, `stats`, `coaching`, `booking`, `messaging`, `gamification`, `notification`,
`ai`, `matching`, `nutrition`, `recovery`, et le module réservé `admin`. Chaque module se découpe en `web`,
`service`, `repository` et `domain`, avec ses `dto`, ses `exception` et, quand d'autres
modules en ont besoin, une façade `api`. Un module n'utilise un autre module que par cette
façade, et `common` ne dépend d'aucun module métier : deux règles vérifiées à chaque build
par `ArchitectureTest`. Le frontend reprend le même découpage. Les unités sont métriques
en base (kilogrammes, centimètres) et l'API renvoie des codes stables (`WEIGHT_LOSS`,
`BEGINNER`…) que le frontend traduit.

**Sécurité.** Authentification JWT sans état ; secret JWT sans valeur par défaut hors profils
`dev` et `test` ; rôles contrôlés par `@PreAuthorize` avec un vrai statut **403** en HTTP
(un test de bout en bout le vérifie) ; les ressources d'autrui répondent 404 plutôt que 403
pour ne pas révéler leur existence ; images de publications servies par un point d'accès
authentifié réservé au coach et à ses clients actifs ; contenu réel des fichiers envoyés
vérifié ; erreurs d'intégrité journalisées sans détail exposé au client.

**Sécurité de la mise en ligne.** HTTPS et HSTS imposés par l'hébergeur ; politique de contenu (`Content-Security-Policy`)
sans `unsafe-inline` pour les scripts (le seul script en ligne est autorisé par son empreinte, vérifiée par un
test) ; pas d'inclusion dans un cadre externe ; Swagger et configuration du serveur fermés ; aucun compte de
démonstration ni secret dans le dépôt (la clé JWT est générée par l'hébergeur) ; image exécutée sans droits
d'administration. Données de santé (sommeil, ressenti) privées à chaque compte, y compris vis-à-vis du coach ;
FitMatch réservé aux adultes.

## 7. Intégration continue et qualité

**Workflows GitHub Actions** (`.github/workflows/`) :

| Workflow | Déclencheur | Contenu |
| --- | --- | --- |
| `backend.yml` | modifications de `src/**`, `build.gradle`, `gradle/**` | Java 21, PostgreSQL 16 en service, `./gradlew build` (tests + JaCoCo), rapport de couverture en artefact |
| `frontend.yml` | modifications de `frontend/**` | lint, format, typecheck, tests avec couverture, build, rapport en artefact |
| `docker.yml` | modifications du `Dockerfile`, du backend ou du frontend | construction de l'image de production (rien n'est publié) |

Ils s'exécutent à chaque Pull Request concernée. Sur la Pull Request brouillon #15, les
deux workflows (backend et frontend) sont **passés au vert** sur le commit `407cd7c`, celui
que désigne le tag `v0.1.0`.

**Tests et couverture.** Mesures de la v0.1.0 (2026-11-17), conservées pour comparaison ; la v0.1.3 compte **303 tests backend** et **286 tests frontend** (couverture backend de la v0.1.3, mesurée sur le code de `main` : **84,8 %** des lignes, soit 5 539 sur 6 534, et 65 % des branches, au-dessus des 81 % de la v0.1.0 ; couverture frontend non remesurée) :

| Périmètre | Tests | Couverture (lignes) |
| --- | --- | --- |
| Backend | 146 tests dans 31 classes, 0 échec | 81,0 % (2 488 lignes sur 3 071) |
| Frontend | 70 tests dans 11 fichiers, 0 échec | 53,8 % (883 lignes sur 1 640) |

Les tests backend couvrent l'authentification, les autorisations et le 403 réel, la machine
à états du planning, les records personnels, les statistiques et leurs fuseaux, les
invitations (y compris les relations en attente ou refusées), les programmes visibles par
les athlètes et leur notation, la réservation, la messagerie, la gamification, les
notifications, la génération de programmes et les règles d'architecture. Les couvertures
sont données en clair : un badge dynamique (Codecov, SonarCloud) demande un compte et un
jeton que seul le propriétaire du dépôt peut créer.

## 8. Protocole d'usage de l'IA

Les assistants d'IA générative servent à avancer plus vite ; **les décisions et la validation
restent humaines**.

- **Outils** : Claude Code (Anthropic) en ligne de commande et Cursor en éditeur. Chaque
  intervention est tracée dans l'historique git (trailer `Co-Authored-By`).
- **Usages autorisés** : implémentation à partir d'une conception décidée par l'équipe ;
  revue croisée (un assistant différent de celui qui a généré le code le relit : bugs,
  sécurité, cas limites ; une telle revue a produit un plan de remédiation complet appliqué
  avant cette version) ; écriture de tests ; documentation relue par un membre.
- **Ce qui reste humain** : l'architecture (modules, frontières ArchUnit, modèle de
  données), le choix des cas de test, les règles d'autorisation, le contrat d'API et le
  choix des fonctionnalités.
- **Règles de livraison** : personne ne fusionne du code qu'il ne sait pas expliquer ; rien
  ne se livre sans tests verts ; tout passe par branche et Pull Request qui indique les
  parties générées par IA ; aucun secret n'est transmis à un assistant.
- **IA dans le produit** : la génération de programmes utilise par défaut un générateur
  **à base de règles**, déterministe et sans appel réseau ; l'**API Claude** (Anthropic) est
  branchée en option par `ANTHROPIC_API_KEY` (stratégie `auto`, `rules` ou `claude`). Dans
  tous les cas, la sortie est un brouillon validé contre le catalogue réel (les exercices
  inconnus sont écartés, séries et répétitions bornées) et **n'écrit jamais en base** :
  l'utilisateur l'enregistre explicitement par les routes habituelles des programmes.

## 9. Utiliser, installer et tester la v0.1.3

**En ligne** : <https://fitcoach-wgig.onrender.com> (créer un compte). Sur l'offre gratuite, le service
s'endort après environ 15 minutes : la première visite suivante prend plus d'une minute, parfois plusieurs.

**En local.** Prérequis : JDK 21, Docker Desktop lancé, Node.js 22 ou plus, Git. Le pas à pas complet, le
parcours de test et le dépannage sont dans la section « Tester la v0.1.3 » du `README.md`.

```
git clone https://github.com/Romdeux-ops/PROJET-M1-S1.git && cd PROJET-M1-S1
git checkout v0.1.3
cp .env.example .env && docker compose up -d
./gradlew bootRun                  # terminal 1
cd frontend && npm install && npm run build && npm run preview   # terminal 2 : http://localhost:5173
```

Sur une base vide en profil `dev`, deux comptes de démonstration sont créés
(`coach@fitcoach.dev` et `athlete@fitcoach.dev`, mot de passe `Password1`), déjà reliés,
avec un programme visible par les athlètes et une séance prévue aujourd'hui. Le mode hors ligne et
l'installation n'existent que dans la version de production (`build` + `preview`), pas avec `npm run dev`.
`npm run dev:mock` lance le frontend seul, avec une API simulée.

**Version de production en local** (même image que celle déployée) : `docker compose --env-file .env.production
-f docker-compose.prod.yml up --build`, puis <http://localhost:8080> (voir `doc/deploiement.md`).

## 10. Limites connues et feuille de route

- **Offre gratuite de l'hébergeur** : le service s'endort après ~15 minutes (réveil : plus d'une minute, parfois plusieurs) ; les **photos de profil et images
  de publications envoyées ne survivent pas à un redémarrage** (pas de disque persistant) ; la base gratuite
  expire au bout de 30 jours (sauvegarde à prévoir) ; 512 Mo de mémoire, suffisant pour une démonstration.
- **Scores de récupération** : estimations issues de modèles expérimentaux à partir de données déclaratives, sans
  valeur médicale ; un jour recalculé coûte de l'ordre de 0,3 s, d'où la fenêtre d'historique de 90 jours.
- **FitMatch** : l'âge repose sur la date de naissance déclarée (aucune vérification d'identité) ; les comptes
  de 16-17 ans existants ne sont pas supprimés mais deviennent invisibles et bloqués.
- **Couverture de tests** : 84,8 % des lignes côté backend ; le point faible est le calcul des scores de
  récupération (`recovery/service/scoring`, 35,6 %). La nutrition et le sommeil ont des tests d'API (isolation,
  validations) mais peu de tests unitaires de leurs calculs.
- **Back-office d'administration** : non réalisé.
- **Pull Requests** : les #9, #13, #16, #17, #18, #19 et #20 restent ouvertes, leur contenu est dans `main` (à fermer).
- **Bases de développement** ayant appliqué l'ancienne `V19__recovery.sql` : à recréer sur une base neuve
  (sans effet sur une base de production neuve).
- **Badges dynamiques** de couverture et de qualité de code : à brancher par le
  propriétaire du dépôt (compte Codecov ou SonarCloud et jeton).
- **Fichier `LICENSE`** absent : la licence est à choisir par le propriétaire du dépôt ;
  aucun badge de licence n'est affiché en attendant.
- **API Claude** : le chemin Claude de la génération n'a pas été exécuté contre la vraie
  API (aucun appel réel dans les tests) ; seul le générateur à règles est vérifié de bout
  en bout. Les contraintes libres saisies par l'utilisateur ne sont pas interprétées par
  les règles.
- **Pistes** pour la suite : stockage d'objets pour les photos (survivre aux redémarrages), notifications
  des défis réussis, défis proposés par un coach à ses athlètes, comparaison côté athlète avec consentement,
  validation optionnelle des réservations par le coach, back-office.
