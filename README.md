# Sofubo

Un « BeReal » à sens unique pour les grands-parents : une photo envoyée depuis un
téléphone Android s'affiche en permanence, avec sa légende, sa date et son heure, sur une
vieille tablette sous WallPanel.

- `/` : la page de la tablette. HTML minimal, sans JavaScript, rechargée toutes les 5 minutes.
- `mobile/` : l'app Android qui envoie les photos (prendre, choisir, ou Partager → Sofubo).
- `/admin` : la même chose depuis un navigateur, en secours, et la suppression des photos.
- `/api/photo`, `/api/photos` : lecture de la dernière photo et de l'état de la tablette, et
  envoi, pour l'app.

Stack : AdonisJS 6, vues Edge, sharp ; Nuxt 4, kaji-ui et Capacitor 7 pour l'app. Pas de base
de données : les photos sont stockées sur disque, redimensionnées à 1280 px et débarrassées de
leurs métadonnées.

## Ce qu'affiche la tablette

- La dernière photo, presque tout le temps.
- Un **souvenir** : une ancienne photo, chacune à son tour, pendant les 5 premières minutes de
  chaque demi-heure. Une nouvelle photo reste seule pendant ses 2 premières heures, et passe
  toujours avant un souvenir, même si la tablette était éteinte à son arrivée.
- La **légende**, facultative (100 caractères), en grand sous la photo.

Chaque chargement de `/` compte comme un signe de vie de la tablette, **aussi depuis un autre
navigateur**. L'app en déduit si la dernière photo est affichée, et signale une tablette absente
depuis plus de 12 minutes.

Dans le dossier photos : `<date>.jpg`, sa légende `<date>.txt` s'il y en a une, et `tablet-seen`,
la dernière visite de la tablette. Pour retirer une photo, la supprimer depuis `/admin`.

## Accès

**Il n'y a ni mot de passe ni token : être sur le réseau local ou le VPN suffit pour voir et
envoyer des photos. Ne jamais exposer ce service sur Internet.**

L'app ne répond qu'à une adresse IP, à `localhost` ou à un nom en `.home.arpa`, et refuse les
envois déclenchés par un autre site web. Tout passe en HTTP simple.

## Développement

```bash
pnpm install
cp .env.example .env
node ace generate:key         # APP_KEY
pnpm dev                      # http://localhost:3333
pnpm test                     # tests Japa (unit + functional)
pnpm lint && pnpm typecheck
```

L'app, dans `mobile/` (projet pnpm séparé, Node 24). kaji-ui et kaji-app-update sont privés :
il faut un accès GitHub à ces dépôts, ou `KAJI_UI_PATH` vers une copie locale de kaji-ui.

```bash
cd mobile
GIGET_AUTH="$(gh auth token)" pnpm install
NUXT_PUBLIC_API_BASE=http://localhost:3333 pnpm dev      # http://localhost:3000
pnpm test && pnpm lint && pnpm typecheck
```

## Déploiement du serveur (Koya + PM2)

Build : `pnpm install && pnpm build`, puis `pm2 start ecosystem.config.cjs --only sofubo-backend`
lancé depuis la racine du repo (le dossier photos est résolu depuis le répertoire courant).

| Variable                 | Valeur                                                                                                                               |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `NODE_ENV`               | `production`                                                                                                                         |
| `HOST`, `PORT`           | adresse d'écoute (`0.0.0.0` pour le LAN et le VPN)                                                                                   |
| `APP_KEY`                | `node ace generate:key --show`                                                                                                       |
| `LOG_LEVEL`              | `info`                                                                                                                               |
| `PHOTOS_DIR`             | optionnel, `storage/photos` par défaut                                                                                               |
| `PUSH_URL`, `PUSH_TOKEN` | relais de notifications de Koya (`http://<koya>/api/v1/push/sofubo`) et jeton de l'expéditeur `sofubo` ; vides, aucun rappel ne part |

**nginx** (seulement si un nom de domaine local est utilisé) : ajouter
`client_max_body_size 25m;` sur la route, sinon les photos de téléphone sont refusées, et
transmettre l'hôte demandé (`proxy_set_header Host $host;`), sinon `/admin` refuse les envois.

Logs : JSON sur stdout (`app: "sofubo"`, `service: "backend"`), selon la convention du homelab.

**À sauvegarder** : `storage/photos/` (ou `PHOTOS_DIR`). Le dossier est hors git et
ni le déploiement ni le build n'y touchent.

## Rappel quotidien

À 18 h (heure de Paris), si aucune photo n'est partie depuis minuit, le téléphone reçoit « No photo
sent today » par le relais de notifications de Koya (Firebase). Un redémarrage du serveur ne le fait
ni sauter ni doubler : le jour du dernier rappel est noté dans `reminder-sent`, dans le dossier
photos. Si Koya ne répond pas, le serveur réessaie 10 minutes plus tard. Les réglages de l'app disent
ce qui manque et envoient une notification de test.

Mise en place : dans Koya, Déploiements › Notifications push, créer l'expéditeur `sofubo`, puis
renseigner `PUSH_URL` et `PUSH_TOKEN` et redéployer.

## Publication de l'app Android

Étapes Koya, avec `workingDir: mobile` :

```bash
pnpm install --frozen-lockfile
NUXT_PUBLIC_API_BASE=http://<serveur>:<port> \
NUXT_PUBLIC_UPDATE_MANIFEST_URL=http://<koya>/api/v1/downloads/apk/sofubo/latest \
PUSH_RELAY_URL=http://<koya>/api/v1 \
GOOGLE_SERVICES_JSON='<google-services.json de Firebase, projet kaji-apps>' \
  pnpm release:android
```

`GOOGLE_SERVICES_JSON` est écrit dans `android/app/google-services.json` au build et n'entre jamais
dans le repo, qui est public. L'APK ne change que si sa partie native change : après un changement de
`PUSH_RELAY_URL` ou de `GOOGLE_SERVICES_JSON`, publier avec `FORCE_APK=1` pour qu'il soit reconstruit
et proposé aux téléphones. Le module privé kaji-mobile (notifications) doit être lisible par la
machine qui construit, comme kaji-app-update.

Il faut aussi `JAVA_HOME` (JDK 21), `ANDROID_HOME` et `KAJI_UI_PATH`. Les deux adresses sont
inscrites dans l'app au build. L'APK et l'interface vont dans `KOYA_APK_DIR` et apparaissent
sur la page Artefacts de Koya. Un APK n'est construit que si la partie native a changé ;
sinon seule l'interface est publiée, et les téléphones la prennent sans rien installer.

**Clé de signature** : à créer une fois, sous le compte qui construit, avant la première
publication. `kaji-app-update keystore --name sofubo` l'écrit dans `~/.kaji-signing/sofubo/`.
**À sauvegarder hors de la machine** : sans elle, plus aucune mise à jour ne s'installe par-dessus
l'app existante.

Les photos HEIC ne sont pas prises en charge : régler l'appareil photo du téléphone sur JPEG.

## Tablette (WallPanel)

- **Dashboard URL** : `http://<serveur>:<port>/`.
- **Prevent Screen Sleep** activé. Lancement au démarrage conseillé.
- La page se recharge seule, et WallPanel réessaie après une coupure réseau : rien d'autre à régler.
- Hors du réseau local, la tablette doit être connectée au VPN en permanence.
