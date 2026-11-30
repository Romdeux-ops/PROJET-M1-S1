# Déployer FitCoach

FitCoach se déploie comme **un seul service** : une image Docker qui contient l'API (Spring Boot) **et**
l'application (React, servie par Spring). Il n'y a donc qu'une adresse, pas de CORS à régler, et un seul
service plus une base PostgreSQL.

```
navigateur ──HTTPS──▶ [ service FitCoach : API + application ] ──▶ [ PostgreSQL ]
                                    │
                                    └── /data/uploads  (avatars, images de publications)
```

## 1. Essayer en local avant de déployer

```bash
cp .env.production.example .env.production      # remplir JWT_SECRET et DB_PASSWORD
docker compose --env-file .env.production -f docker-compose.prod.yml up --build
# → http://localhost:8080
```

C'est exactement ce que fera l'hébergeur : même image, même profil (`prod`).
Le profil `prod` **ne crée pas** les comptes de démonstration et **n'expose pas** Swagger.

## 2. Variables d'environnement

| Variable | Obligatoire | Rôle |
| --- | --- | --- |
| `JWT_SECRET` | **oui** | Clé de signature des connexions. 32 caractères minimum, aléatoire (`openssl rand -base64 48`). Le démarrage est refusé si elle est faible ou si c'est la valeur de développement. |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | **oui** (ou `DB_URL`) | Connexion PostgreSQL. `DB_URL=jdbc:postgresql://hote:5432/base` remplace les trois premières. |
| `SPRING_PROFILES_ACTIVE` | oui (`prod`, déjà dans l'image) | Active le profil de production. |
| `PORT` | non | Port d'écoute, imposé par la plupart des hébergeurs. Défaut 8080. |
| `UPLOADS_DIR` | non (`/data/uploads` dans l'image) | Dossier des fichiers envoyés. À placer sur un volume persistant. |
| `FITCOACH_AI_STRATEGY` | non | `rules` (sans clé) ou `auto` (Claude si `ANTHROPIC_API_KEY` est renseignée). |
| `ANTHROPIC_API_KEY` | non | Clé de l'API Claude pour le Coach IA. À saisir chez l'hébergeur, jamais dans le dépôt. |
| `JWT_EXPIRATION_MINUTES` | non | Durée d'une connexion (60 par défaut). |
| `CORS_ALLOWED_ORIGINS` | non | Inutile tant que l'application et l'API partagent la même adresse. |

> **Secrets** : `JWT_SECRET`, `DB_PASSWORD` et `ANTHROPIC_API_KEY` se saisissent uniquement dans l'interface de
> l'hébergeur. Ne jamais les écrire dans un fichier versionné ni dans une conversation.

## 3. Déployer sur Render (le plus simple)

Render sait lire `render.yaml` (« Blueprint ») : il crée le service web **et** la base PostgreSQL, relie
les deux et génère `JWT_SECRET`.

1. Créer un compte sur <https://render.com> (gratuit) et le relier à GitHub.
2. **New → Blueprint**, choisir le dépôt, puis la branche à déployer (idéalement `main`, après fusion).
3. Render lit `render.yaml` et propose de créer `fitcoach` (service web) et `fitcoach-db` (base). Valider.
4. Attendre la fin de la première construction (5 à 10 minutes). L'adresse est de la forme
   `https://fitcoach-xxxx.onrender.com`.
5. Ouvrir l'adresse, créer un compte, vérifier la liste de contrôle ci-dessous.

Les migrations de base de données s'appliquent seules au premier démarrage (V1 à V21).

### Limites de l'offre gratuite de Render

- **Le service s'endort** après ~15 minutes sans visite : la première requête suivante prend 30 à 60 secondes.
  À éviter le jour d'une démonstration : ouvrir le site une minute avant, ou prendre une offre payante.
- **Pas de disque persistant** : les avatars et les images de publications envoyés sont **perdus à chaque
  redéploiement ou redémarrage**. Le reste des données (PostgreSQL) est conservé. Pour les garder : offre payante +
  disque monté sur `/data/uploads`, ou un stockage d'objets (évolution à prévoir).
- **La base gratuite expire** au bout de 30 jours (Render la supprime sauf passage à une offre payante) :
  exporter les données avant (voir « Sauvegarde »).
- **512 Mo de mémoire** : suffisant pour une démonstration, pas pour une vraie charge.

## 4. Autres hébergeurs

L'image est standard : tout hébergeur de conteneurs convient (Railway, Fly.io, un VPS avec `docker compose`).
Il faut lui fournir : l'image (`Dockerfile` à la racine), une base PostgreSQL 16, les variables ci-dessus, un volume
sur `/data/uploads`, et le **HTTPS** (indispensable : le mode hors ligne, l'installation de l'application et le QR
code sur téléphone ne fonctionnent pas sans).

Sur un VPS : `docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build`, derrière un
reverse proxy HTTPS (Caddy ou Nginx avec Let's Encrypt) qui relaie vers le port 8080.

## 5. Liste de contrôle après le déploiement

- [ ] `https://<adresse>/actuator/health` répond `{"status":"UP"}`.
- [ ] La page d'accueil s'affiche, et un rechargement sur `/dashboard` ne donne pas d'erreur (routes de l'application).
- [ ] Inscription et connexion fonctionnent ; **aucun compte de démonstration** n'existe (`coach@fitcoach.dev` est refusé).
- [ ] `https://<adresse>/swagger-ui.html` et `/v3/api-docs` ne répondent pas (404).
- [ ] Le cadenas HTTPS est présent ; dans les outils du navigateur, aucune erreur rouge dans la console.
- [ ] Une photo de profil s'envoie (en gardant en tête la limite du disque).
- [ ] Le mode hors ligne : visiter 2 pages, passer en « Offline », recharger.
- [ ] Le QR code d'un coach (profil public) s'ouvre depuis un téléphone.

## 6. Mise à jour, retour arrière, sauvegarde

- **Mettre à jour** : pousser sur la branche suivie (déploiement automatique) ou relancer « Manual Deploy ».
  Les nouvelles migrations s'appliquent au démarrage. **Une migration déjà appliquée ne se modifie jamais.**
- **Revenir en arrière** : redéployer le commit précédent. Attention : une migration appliquée n'est pas annulée,
  l'ancienne version doit donc rester compatible avec le schéma (ajouts de colonnes, pas de suppressions).
- **Sauvegarde** : `pg_dump` depuis l'adresse externe de la base (donnée par l'hébergeur) :
  `pg_dump "<adresse-externe>" > sauvegarde.sql`. À faire avant chaque mise à jour importante.

## 7. Dépannage

| Symptôme | Cause probable |
| --- | --- |
| Le service redémarre en boucle, journal : `JWT_SECRET` | Variable absente, trop courte, ou valeur de développement. |
| `Connection refused` / `password authentication failed` | `DB_HOST`, `DB_USER` ou `DB_PASSWORD` incorrects ; base pas encore prête. |
| `Detected applied migration not resolved locally: 19` | Une base de développement a appliqué l'ancienne `V19__recovery.sql` de la branche `feature/recovery`. Repartir d'une base neuve, ou `flyway repair`. Ne concerne pas une base de production neuve. |
| Page blanche après une mise à jour | Ancien service worker en cache : recharger en forçant (Ctrl+Maj+R) ; `sw.js` et `index.html` sont pourtant servis sans cache. |
| `403` à la connexion depuis une autre adresse | `CORS_ALLOWED_ORIGINS` ne contient pas cette adresse (seulement utile si l'application est servie à part). |

## 8. Ce qui est protégé

- HTTPS imposé par l'hébergeur ; en-têtes de sécurité (politique de contenu `Content-Security-Policy`, pas de
  cadre extérieur, `nosniff`) sur toutes les pages.
- API protégée par jeton ; Swagger fermé ; messages d'erreur sans détail technique.
- Image exécutée par un utilisateur sans droits d'administration.
- Aucun secret dans le dépôt : tout passe par les variables d'environnement.
