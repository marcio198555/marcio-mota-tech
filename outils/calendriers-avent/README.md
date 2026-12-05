# Calendriers de l'Avent : participation quotidienne

Outil qui participe chaque jour aux calendriers de l'Avent suisses en ligne
(listes radin.ch, concours.ch et alle-schweizer-wettbewerbe.ch : 316 calendriers recensés).

Les données personnelles ne sont **jamais** dans ce dépôt (il est public). La session du jour crée `me.json`
à partir des instructions privées de la tâche planifiée (voir `me.example.json` pour le format).

## Déroulé d'une journée

1. Playwright et Chromium sont préinstallés dans les sessions cloud (`require('playwright')` marche depuis n'importe quel dossier).
2. Créer `me.json` (format : `me.example.json`).
3. Essai à blanc : `node daily.js cfg-daily.json --dry --conc=5`
   (options : `--only=nom1,nom2` pour se limiter à certains calendriers, `--src=asw` pour une source)
   - `dry-ok` : prêt à envoyer.
   - `needs-answer` : question du jour. Lire la question (champ `text` dans `results-AAAA-MM-JJ.json`, ou `node explore.js <nom> <url> <jour>`),
     puis écrire la réponse dans `answers-AAAA-MM-JJ.json` :
     `{ "Nom": { "radio": "regex de la bonne réponse" } }`, `{ "Nom": { "radios": { "regex du groupe": "regex de la réponse" } } }` (plusieurs questions) ou `{ "Nom": { "answers": [{ "label": "regex du libellé", "value": "réponse" }] } }`.
   - `captcha` : ne pas soumettre (captcha visible). `rules-exclude-automation` : le règlement exclut la participation automatisée, ne pas participer.
   - `consent-required` : la participation exige une case publicité / newsletter obligatoire → on ne participe pas.
4. Envoi réel : `node daily.js cfg-daily.json --conc=4`
   - Un calendrier déjà tenté pour de vrai le même jour est **sauté** : jamais deux participations
     le même jour sur le même site. `--retry=nom1,nom2` force une nouvelle tentative (seulement si
     rien n'a été envoyé, par exemple un formulaire qui n'a pas chargé).
5. Vérifier les `submitted-unconfirmed` sur les captures `shots/AAAA-MM-JJ/<nom>-after.png`.
6. Faire le rapport du jour (nombre de participations confirmées, liste de ce qui reste à faire à la main).

## Pourquoi un calendrier ne donne rien

Avant de s'acharner sur un site, regarder la capture `shots/AAAA-MM-JJ/<nom>-noform.png` : la cause est
presque toujours visible. Les cas déjà rencontrés, et ce qu'on en fait :

| Ce qu'on voit | Quoi faire |
|---|---|
| La case s'allume mais ne s'ouvre pas | clic forcé sur la case et son parent (déjà dans `daily.js`) |
| Le formulaire arrive quelques secondes après | on le cherche quatre fois de plus (déjà dans `daily.js`) |
| « Cette porte s'ouvre dans N jours » | calendrier compte à rebours : la case du jour ≠ la date → `disabled` |
| « Zum Spiel », roue de la fortune, jeu de piste | jeu d'adresse → `disabled` |
| « Login / Registrierung », « Connexion requise » | compte obligatoire → `disabled` |
| Rabais, recette, article derrière la case | pas de concours → `disabled` |
| Question à choix multiple puis rien | répondre via `radio` dans le fichier de réponses du jour |

## Règles

- Cases newsletter **et publicité / marketing** jamais cochées ; cases règlement, protection des données,
  majorité et domicile en Suisse cochées. Si une case publicitaire est obligatoire, la participation est
  abandonnée (statut `consent-required`), jamais cochée.
  La détection (`isMarketing` dans `daily.js`) distingue trois choses : les mots sûrs (newsletter, Werbung,
  offres, partenaires…), les mots ambigus (« être contacté par e-mail ») qui ne comptent que si la case ne
  parle pas du gagnant, et les phrases négatives (« les données ne sont *pas* transmises à des tiers »),
  qui ne sont pas un consentement. Attention : `Wettbewerb` contient « werb » — d'où le `(?<!be)werb`.
- Captcha visible (reCAPTCHA case à cocher, hCaptcha, Cloudflare) : on s'arrête, pas de contournement.
- Pages anti-robot (403/429, DataDome, Cloudflare) : on ne contourne pas (`disabled` dans `cfg-daily.json`).
- Règlement qui exclut les participations automatisées : on ne participe pas (vérification automatique, mise en cache dans `rules-cache.json`).
- Instagram / Facebook / applis : pas automatisables (comptes personnels, règles des plateformes).

## Fichiers

- `daily.js` : moteur générique (ouvre, accepte les cookies, vérifie le règlement, clique la case du jour, remplit, envoie, confirme).
- `cfg-daily.json` : calendriers quotidiens (`disabled` + `why` pour ceux écartés ; options par site : `frame`, `pre`, `post`, `door`, `radio`, `answers`, `fields`).
- `explore.js` : ouvre une case et affiche texte, champs et boutons (pour régler un site).
- `scan.js` : classement rapide d'une liste de calendriers.
- `calendriers-avent-radin-ch.md`, `calendriers-avent-concours-ch.md` : listes sources.
