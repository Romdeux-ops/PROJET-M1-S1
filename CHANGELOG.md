# Changelog

Toutes les evolutions notables de FitCoach. Format inspire de
[Keep a Changelog](https://keepachangelog.com/fr/1.1.0/), versionnement semantique.

## [Non publie]

### Ajouts
- **Deploiement** : `Dockerfile` (image unique API + application), profil `prod`, `docker-compose.prod.yml`,
  `render.yaml` et guide `doc/deploiement.md`. L'application est servie par Spring (une seule adresse, pas de CORS) ;
  en-tetes de securite dont une politique de contenu (CSP), Swagger ferme et aucun compte de demo en production.
- Plus de mot de passe aleatoire ecrit dans le journal au demarrage ; manifeste servi en `application/manifest+json`.
- **Tests des modules de Mathieu** (qui n'en avaient aucun) : 14 pour la nutrition (catalogue, repas, objectifs,
  recettes, isolation entre comptes, validations) et 10 pour le sommeil et la recuperation (nuits, reglages,
  questionnaire, seances annotees, scores).

### Corrections
- Nutrition : **modifier une recette echouait toujours** (409) : la base inserait les nouveaux ingredients avant de
  supprimer les anciens et refusait deux ingredients a la meme position. Suppressions envoyees avant les insertions.
- Securite : une adresse d'API encodee (`/%61pi/...`) ne contourne plus l'authentification.
- Recuperation : une saisie de plus de 7 jours est recalculee en arriere-plan au lieu de bloquer la requete.
- Mode hors ligne : le cache ne sert que si le reseau echoue, plus quand il est simplement lent.
- Windows : `frontend/index.html` reste en LF, l'empreinte du script autorise par la CSP ne change plus.

## [0.1.3] - 2026-11-30

Version de test pour la relecture de l'equipe (branche `release/v0.1.3`, sans tag). Le schema va de
`V1` a `V21`.

### Ajouts
- **FitMatch** (`matching`, V19, Romain) : rencontres sportives entre athletes et coachs.
- **Defis** (`gamification`, V20) : defis de la semaine et du mois, progression derivee des seances.
- **Sommeil et recuperation** (`recovery`, V21, Mathieu) : journal du sommeil, questionnaire quotidien,
  scores de recuperation et de preparation a l'entrainement.
- **Comparaison des athletes** d'un coach (`coaching`) : seances, volume, assiduite, serie en cours.
- **Exports** du carnet d'entrainement (CSV, PDF) et d'un programme (PDF).
- **Mode hors ligne** et installation de l'application (PWA), avec invitation a la 3e visite.
- **Accessibilite** : audit WCAG AA (contrastes, noms accessibles, lien d'evitement) et tests automatiques.

### Corrections (revue de la v0.1.3)
- Recovery : fenetre d'historique de 90 jours ; une nuit datee de 1950 declenchait le recalcul d'environ
  27 000 jours pendant la requete.
- Export du carnet : toutes les seances sont exportees (il s'arretait a 100) ; colonne manquante dans le CSV
  pour les seances sans serie ; dates a l'heure locale.
- Mobile : plus de debordement horizontal de 320 a 375 px (barre du haut, grilles, titres longs).
- Tests : plus d'echecs aleatoires (course de 80 ms rendue deterministe, delais d'attente adaptes).
- Dependances livrees : 0 vulnerabilite (outils de developpement sortis des dependances de production).
- Recovery : les scores suivent maintenant les modifications du carnet et du poids (recalcul en arriere-plan,
  regroupe par utilisateur) au lieu d'attendre un clic sur « Actualiser ».
- Page Recuperation entierement en francais (reserve d'energie, score de sommeil, preparation a l'entrainement).
- FitMatch : la fleche haut n'envoie plus de super like par erreur (bouton et glisser vers le haut conserves).
- FitMatch reserve aux **18 ans et plus** (etait 16) : inscription refusee en dessous ; un compte dont l'age passe
  sous 18 ans disparait du fil et des matchs, et ne peut plus utiliser la messagerie d'un match.
- PDF du carnet : les notes en bas de page ne sont plus coupees (saut de page).

## [0.1.2] - 2026-11-25

Version « tout-en-un » (Rendu 3) : la v0.1.0 plus les corrections, le nouveau design,
le profil public par QR code et la nutrition. Le schema va de `V1` a `V18`.

### Ajouts
- **Profil public d'un coach et QR code** (`coaching`, V16) : page `/coach/<id>` lisible sans
  compte (desactivee par defaut, e-mail jamais expose), QR code telechargeable en PNG, et
  **demande de suivi** d'un athlete que le coach accepte ou refuse (notifications des deux
  cotes). Seule l'acceptation ouvre des droits.
- **Nutrition** (`nutrition`, V17 et V18, par Mathieu) : catalogue d'aliments, objectifs
  nutritionnels journaliers, recettes et creation de repas. Migrations renumerotees pour
  s'inserer apres V16.
- **Nouveau design « Aurora »** : palettes accessibles (contraste AA mesure par un test),
  animations respectant `prefers-reduced-motion`, nouvelle page d'accueil et pages
  d'authentification, Planning et Messagerie restructures, devtools masques.

### Corrections
- Securite et erreurs (reponses d'erreur uniformes, secret JWT controle, temps de connexion constant).
- Acces aux programmes, preferences de notifications, generateur de programmes.
- Validation des donnees : e-mails en minuscules (V15), dates, longueurs.

## [0.1.0] - 2026-11-17

Premiere version livrable (Rendu 2). Le schema de base de donnees va de `V1` a
`V14` (Flyway).

### Identite et profil (`identity`)
- Inscription et connexion par JWT sans etat, roles `ATHLETE`, `COACH`, `ADMIN`.
- Profil, avatar, preferences (unites,
  langue, objectif, niveau) et suivi du poids corporel. Stockage toujours metrique.

### Catalogue (`catalog`)
- 18 exercices de depart, groupes musculaires, tags, difficultes, alternatives ;
  recherche filtree et paginee.
- Creation, modification et suppression reservees au createur de l'exercice ou a
  un administrateur.

### Programmes (`program`)
- Programmes en jours et prescriptions, reordonnancement atomique, duplication,
  partage par lien public, notation de 1 a 5.
- Visibilites `PUBLIC`, `PRIVATE` et **`CLIENTS`** (« Mes athletes », reservee aux
  coachs) : visible des seuls athletes en relation active ; onglet « Programmes de
  mon coach », duplication et notation par ces athletes.

### Carnet d'entrainement (`training`)
- Seances realisees, series (charge, repetitions, RPE), volume total.
- Records personnels (charge max, 1RM estime par la formule d'Epley) detectes a la
  saisie et recalcules a la suppression d'une serie.

### Planning (`planning`)
- Calendrier, seance du jour, reprogrammation, abandon, completion.
- **Validation hierarchique** : une seance terminee par un athlete suivi passe en
  attente de validation par son coach ; sans coach, elle est validee directement.
  Machine a etats protegee cote serveur.

### Statistiques (`stats`)
- Vue d'ensemble, progression par exercice, volume hebdomadaire (agregation SQL),
  streak, assiduite, repartition musculaire, score de progression ; calculs dans le
  fuseau metier (`APP_TIME_ZONE`).

### Coaching (`coaching`)
- Cycle d'invitation complet : invitation, acceptation, refus, annulation, fin de
  suivi (statuts `PENDING`, `ACTIVE`, `DECLINED`, `ENDED`). Tant que la relation
  n'est pas active, le coach n'a acces a rien.
- Notes privees du coach sur un athlete (jamais visibles par l'athlete).
- Suivi d'un athlete : seances recentes, streak, validations en attente, seances a
  venir.
- Publications privees d'un coach, images servies par un point d'acces
  authentifie (le coach et ses clients actifs).

### Reservation (`booking`)
- Disponibilites de 15 min a 4 h sans chevauchement (contrainte d'exclusion
  PostgreSQL), reservation par un athlete client actif, annulation jusqu'a 24 h
  avant.

### Messagerie (`messaging`)
- Conversation unique par paire coach/athlete, historique pagine par curseur,
  accuses de lecture ; envoi conditionne a une relation active.

### Gamification (`gamification`)
- 8 badges (premiere seance, 10 et 50 seances, premier programme, series de 7 et
  30 jours, premier record, 10 records), points d'experience derives de l'activite,
  niveaux, classement (top 20 et rang de l'utilisateur).

### Notifications (`notification`)
- Cloche avec compteur de non-lus et panneau (lire, tout marquer comme lu).
- Rappels automatiques (job planifie) des seances planifiees et des rendez-vous du
  jour et du lendemain, sans doublon.
- Notifications d'evenements : seance a valider / validee, nouvelle reservation,
  annulation.

### Generation de programmes (`ai`)
- `POST /api/ai/program-generation` : brouillon de programme construit a partir du
  vrai catalogue (jours selon les seances par semaine, niveau, materiel, objectif),
  sans ecriture en base ; « Regenerer » donne une variante.
- Generateur **a base de regles** par defaut (aucune cle requise) ; appel a l'API
  Claude optionnel via `ANTHROPIC_API_KEY` (`FITCOACH_AI_STRATEGY` = `auto`,
  `rules`, `claude`), sortie validee contre le catalogue.

### Integration continue et qualite
- Workflows GitHub Actions `backend.yml` (PostgreSQL 16, `./gradlew build`, JaCoCo)
  et `frontend.yml` (lint, format, typecheck, tests avec couverture, build).
- Couverture mesuree : backend 81,0 % des lignes (146 tests, 31 classes), frontend
  53,8 % des lignes (70 tests, 11 fichiers).
- Test d'architecture ArchUnit : `common` sans dependance metier, modules relies par
  leur seul package `api`.

### Securite et architecture
- Erreurs au format ProblemDetail (RFC 9457) avec exceptions de base communes ;
  controle des roles par `@PreAuthorize` avec un vrai **403** (et non 401) en HTTP.
- Secret JWT sans valeur par defaut hors profils `dev` et `test`.
- Images de publications non publiques ; `imageUrl` restreint ; verification du
  contenu reel des fichiers envoyes.
- Corrections : collisions de position, perte des records personnels, transitions
  du planning, requetes N+1, pagination des listes, migrations consolidees.

### Outillage
- Client API type genere depuis l'OpenAPI du backend (`npm run gen:api`), API
  simulee MSW pour developper sans backend, comptes de demonstration en profil
  `dev`.

### Connu / non inclus
- **Nutrition** (phase 13, Mathieu) : en cours de developpement, absente de cette version et prevue dans la suivante.
- **Back-office d'administration** et deploiement (phase 14) : non realises.
- **Defis** de la gamification : non implementes (badges, XP et classement le sont).
- Badges **dynamiques** de couverture et de qualite de code : demandent un compte
  Codecov / SonarCloud et un jeton du proprietaire du depot ; les chiffres sont
  donnes en clair dans le README.
- Fichier **`LICENSE`** absent : le choix de la licence revient au proprietaire du
  depot, aucun badge de licence n'est affiche.
- Le chemin **Claude** de la generation n'a pas ete execute contre la vraie API
  (aucun appel reel dans les tests) ; seul le generateur a regles est verifie de
  bout en bout.
- Les workflows GitHub Actions tournent a l'ouverture d'une Pull Request ; sur la
  Pull Request #15 de la release, backend et frontend sont verts.
