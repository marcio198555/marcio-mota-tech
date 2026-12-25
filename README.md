# Fletch — jeu de flèches (Android)

Jeu de réflexion : chaque flèche doit sortir du plateau, à condition que rien
ne lui barre la route. Niveaux générés automatiquement et toujours résolubles,
défi du jour, thème clair ou sombre, 20 langues.

Revenus : publicités Google AdMob (une pause pub entre deux niveaux, au plus
un niveau sur deux, et des vidéos que le joueur choisit de regarder pour
obtenir des indices ou recharger ses cœurs). L'appli utilise le SDK
« Google Mobile Ads Next-Gen », celui que Google recommande depuis juillet 2026.

Tous droits réservés — © Marcio Mota.

## Ce que contient cette branche

| Dossier | Rôle |
|---|---|
| `game/` | Le jeu lui-même : une page web (TypeScript + Canvas) assemblée en **un seul fichier** `dist/index.html`. |
| `android/` | L'application Android : une coquille Java qui affiche cette page en plein écran et lui apporte les publicités, les vibrations, la touche Retour et la sauvegarde. |
| `ci/` + `.github/workflows/fletch-android.yml` | La fabrication automatique de l'application à chaque modification. |
| `site/` | Les sources du site <https://marcio198555.github.io> : page d'accueil en 20 langues, page du jeu dans le navigateur. |
| `tools/` | Tests de bout en bout (un navigateur joue au jeu), captures d'écran, génération de l'icône et du site. |
| `tools/toys/` | Les jouets en 3D : sculpture (`t_*.py`), cuisson de la lumière et export vers `game/assets/toys/` (`npm ci`, puis `python3 tools/toys/export.py [nom]` et `python3 tools/toys/fit.py`). Page d'essai : `index.html?toys`. |
| `store/` | Fiche Google Play : textes en 6 langues (`listing.json`), icône, bannière, captures d'écran (`python3 tools/store.py`). |
| `docs/` | Politique de confidentialité (français et anglais). |

## Fabriquer l'application

À chaque envoi sur la branche `fletch`, GitHub Actions :

1. vérifie le générateur de niveaux (400 niveaux + 365 défis du jour, tous résolubles) ;
2. assemble le jeu et le place dans l'application ;
3. compile l'application (version de test + version Play Store) ;
4. lance la version de test sur un émulateur Android : le jeu joue tout seul, les publicités de test s'affichent, des captures d'écran sont prises ;
5. dépose le tout sur la branche **`fletch-builds`** (un seul commit, remplacé à chaque fois) :
   `fletch-test.apk`, `fletch-release-unsigned.apk`, `fletch-release-unsigned.aab`, `STATUS.txt`, journaux, captures.

En local :

```bash
cd game && npm ci && npm test && npm run build
cp dist/index.html ../android/app/src/main/assets/index.html
cd ../android && ./gradlew assembleDebug        # demande le SDK Android
```

## Liens de jeu et version navigateur (2.1)

Chaque partage se termine par un lien, par exemple `https://marcio198555.github.io/play/?c=L37-3-83`
(niveau 37, 3 étoiles, 83 secondes ; `D352-…` pour un défi du jour, `P12-…` pour une image cachée).

- **Appli installée** : Android ouvre le plateau directement dans l'appli (App Links : `intent-filter` du
  manifeste + `.well-known/assetlinks.json` du site, qui contient l'empreinte de la clé de signature de Google Play).
- **Sans l'appli, ou sur iPhone** : le même plateau s'ouvre dans le navigateur, sans publicité ni installation.
  Sur Android, une carte propose l'appli après la victoire ; elle reprend au niveau déjà atteint (Install Referrer).

La version navigateur est le même code, assemblé avec `npm run build:site` (`__SITE__`, module `game/src/web.ts`).

## Le site

```bash
cd game && npm ci && cd ..
python3 tools/site.py          # assemble tout dans site-dist/ (y compris le jeu, sous play/)
```

Le contenu de `site-dist/` (fichiers cachés compris : `.nojekyll`, `.well-known/`) se copie tel quel à la racine du
dépôt `marcio198555.github.io`.

- Textes : `site/texts.json`, un bloc par langue. Il manque un texte : l'assemblage s'arrête et dit lequel.
- Nouvelle langue : un bloc dans `site/texts.json` et dans `site/captions.json`, une ligne dans `site/config.json`
  (`also` : autres codes de langue servis par cette page ; `dir: "rtl"` pour l'arabe ; l'ordre des lignes est celui du
  menu), puis ses images : `python3 tools/site_shots.py DOSSIER` (images de la fiche Google Play, une par langue et par
  numéro). Menu, liens entre langues, proposition de langue, page 404 et plan du site suivent tout seuls.
- Dans les titres de `site/texts.json`, `|` permet un retour à la ligne (japonais, chinois) et `~` est une espace qui
  garde deux mots ensemble. Une langue dont la police du site n'a pas toutes les lettres prend la police de l'appareil.
- Vidéo : `video` dans `site/config.json` (identifiant YouTube, `vertical`, image d'attente). Elle ne se charge qu'au clic.
- Clé de signature changée dans la Play Console : ajouter son empreinte SHA-256 à `fingerprints` dans `site/config.json`.
- Dessins de la page : `site/pictures.json`, puis `game/node_modules/.bin/tsx site/make-boards.ts` ;
  icônes, aperçu des liens et police : `python3 tools/site_art.py`.

## Signature

Les fichiers de publication sortent d'ici **non signés**. La clé d'envoi
(« upload key ») n'est jamais dans ce dépôt ni dans GitHub : la signature se
fait à part, puis le fichier `.aab` signé est envoyé dans la Google Play Console.

## Réglages

Tout est dans `android/app.properties` (rien de secret) :

- `admobAppId`, `interstitialId`, `rewardedId` : les identifiants AdMob.
  Ceux fournis sont les **identifiants de test de Google** (publicités factices,
  aucun revenu). À remplacer par ceux du compte AdMob avant la publication.
- `maxAdRating` : classification maximale des publicités (`G`, `PG`, `T`, `MA`).
- `privacyUrl` : adresse publique de la politique de confidentialité.

Numéro de version : `versionCode` et `versionName` dans `android/app/build.gradle`
(augmenter `versionCode` de 1 à chaque envoi sur Google Play).

## Règles du jeu, en bref

- Toucher une flèche : elle part si toutes les cases devant sa pointe sont libres jusqu'au bord.
- Flèche bloquée : un cœur en moins (3 par niveau). Étoiles : 3 moins le nombre d'erreurs, 1 au minimum.
- Garder le doigt sur une flèche montre son chemin et ce qui la bloque, sans rien perdre.
- Plus de cœurs : une vidéo les recharge tous, ou le niveau recommence tout de suite.
- Un indice gratuit par niveau, plus une réserve ; une vidéo en donne 2.
- Pause pub : jamais avant 3 niveaux gagnés, jamais pendant un niveau, au plus tous les 2 niveaux et à 70 secondes d'écart.

## Tests

```bash
cd game && npm test            # niveaux, règles, liens et textes partagés
cd game && npm run build && cd .. && python3 tools/site.py
python3 tools/e2e.py           # un navigateur joue avec de vrais touchers
python3 tools/e2e_journey.py   # carte des mondes, accueil, réglages, missions
python3 tools/e2e_play.py      # cadenas et clés, flèches mystère, bombes
python3 tools/e2e_next.py      # Éclair, zoom, musique, neige, paysage
python3 tools/e2e_progress.py  # série, défis entre amis, statistiques, sauvegarde
python3 tools/e2e_native.py    # ce que l'appli Android apporte au jeu
python3 tools/e2e_links.py     # liens de jeu, version navigateur, site
python3 tools/e2e_toys.py      # jouets en 3D : réveil après une image, album, secours sans WebGL 2
python3 tools/qa.py            # tous les écrans, toutes les langues
```
