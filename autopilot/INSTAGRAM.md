# Recette 3 des Reels d'essai (depuis le 08.12.2026) — prime sur tout ce qui suit dans ce fichier

**Pourquoi** (08.12.2026, Marcio : « Tes reels d'essai ne marchent pas, change de stratégie pour les reels d'essai »).
Chiffres vidIQ du 08.12 (Reels publiés du 08.11 au 08.12, à vie) :
- **Les vraies vidéos de Marcio (ses mains, de vrais produits, Reels normaux)** : JLab 18 659 vues (9,4 % de passages),
  platine vinyle 11 283 (13,8 %), tournevis 10 296 (16,8 %), Connect with Plants 8 053 (23,6 %).
- **Meilleurs Reels d'essai IA** (recette 1, fond sombre, « chiffre de la boîte » et « Suisse contre France ») :
  1 145 à 1 498 vues, 21 à 38 % de passages. Médiane de toute la recette 1 : environ 270.
- **Recette 2** (illustrations 3D, « dedans » et « Quelqu'un chez toi… ») : 94 à 267 vues, 48 à 68 % de passages.
Donc la vraie vidéo de Marcio fait 10 à 100 fois mieux que tout ce que l'IA a produit. Changement :

1. **Format R d'abord : les vraies vidéos de Marcio, remontées en Reel d'essai.** Source : `r_queue.json`
   (« à faire », vues Instagram décroissantes, en français ; jamais celles publiées sur Instagram depuis moins de
   60 jours). On garde seulement **ses plans à lui** (ses mains, le produit, la mesure) : on coupe les rendus 3D,
   les publicités et les cartes de fin de la marque (**jamais la vidéo d'un autre**). 20 à 30 s, l'action la plus
   visuelle en premier (pas le carton lent du déballage) ; accroche écrite en gros pendant 2 à 3 s avec un fait
   tiré de la vidéo ou de la légende d'origine ; outil `tools/ig_cut.py` (§ 12 du RUNBOOK). Son : sa voix si elle
   existe ; sinon `--mute --music` (musique libre `audio/synth.py bed`, jamais la musique Instagram d'origine).
   Fichier source : `bridge/out/ig_<shortcode>.mp4` ; s'il manque, l'importer avec `vidiq_video_upload`
   (lien du Reel) ou par Windsor (§ 12), puis `bridge/urls.txt`.
2. **Légende** : ligne 1 = l'accroche ; 1 à 2 phrases vraies sur le produit (tirées de la légende d'origine) ;
   **si la légende d'origine dit « Publicité », « produit offert » ou tague la marque en collaboration :
   « Publicité · produit offert par @marque » en ligne 2** ; « Envoie-la à celui qui… » ; 5 hashtags
   (produit, catégorie, #testproduit, #suisseromande, #jemesuretout). `isAiGenerated` : false (aucune voix ni
   image IA ; true seulement si on ajoute une voix ou une image IA).
3. **Rythme** : 2 Reels d'essai par jour, comme avant. Tant qu'il reste des sources R : **les deux du jour en
   format R**. La réserve n'est plus faite avec la recette 2 (arrêtée) ; s'il n'y a plus de source R, on refait
   la recette 1 (fond sombre, « Suisse contre France » ou « chiffre de la boîte » d'un produit très connu), la seule
   recette IA qui a atteint 1 000 à 1 500 vues.
4. **Recette 2 arrêtée** : 118 (bouilloire) et 119 (bougies du sapin), déjà faits, passent en « en pause » dans
   `reels_queue.json` (pas publiés, pas effacés).
5. **Jugement** le lundi 14.12 : on garde le format R si sa médiane dépasse 1 000 vues ou si la part de passages
   passe sous 30 %. Sinon, on mélange : un format R + un Reel de la recette 1 par jour.

# Révision du 07.12.2026 (point 9 de la Recette 2) — prime sur la Recette 2 là où elles diffèrent
Jugement du lundi 07.12 (chiffres dans `learnings.md`) : recette 2 = médiane 137 vues, 59,6 % de passages, 15 % regardé,
contre recette 1 = 271 vues, 41,1 %, 17,7 % sur la même semaine. Échec. On garde les deux types de sujets (A « dedans »,
B « Quelqu'un chez toi… »), les faits vérifiés, la voix, la fin en boucle et la légende « Envoie-la à celui qui… », mais :
1. **Image 0 à 2 s = fond sombre de la recette 1** (`CHR` fond tableau de bord), **la question A ou B en très gros**,
   un chiffre ou l'objet dessiné par le moteur si possible ; les illustrations 3D Z-Image n'arrivent qu'après 2 s.
2. **Accroche = question A ou B**, la réponse jamais dans la 1re ligne de la légende ni avant les 3 dernières phrases
   (A : « Sur 5 ou sur 3 : lequel chauffe plus vite ? » ; B : « Quelqu'un chez toi… ? Danger ou pas ? »).
3. Durée 40 à 50 s.
4. Si le prochain jugement échoue encore : le sujet B devient « Suisse contre France sur un produit très connu »
   (couteau suisse 1 390 vues et 21 % de passages, BILLY 1 246, Thermomix 1 144 : le seul format qui marche).
Entrées concernées : à partir de 118. 116 et 117 (déjà en file) partent comme prévu.

# Recette 2 des Reels d'essai (depuis le 01.12.2026) — prime sur la « Recette des vidéos » plus bas

**Pourquoi** (01.12.2026, Marcio : « Ça marche ta stratégie ? Il n'a pas d'abonnés, repense ton contenu », puis « je veux
des Reels d'essai, utilise tes meilleurs agents, skills et connecteurs, publie tous les jours des Reels d'essai de qualité »).
Chiffres du 01.12 (vidIQ, Reels des 30 derniers jours) : 26 Reels d'essai de l'autopilote, **médiane 367 vues, 20 % de la
vidéo regardée, 40 % de passages**, presque 0 commentaire. Les vrais Reels de Marcio publiés normalement : 8 014 à 13 074 vues.
Compte : +573 abonnés, −316 en 30 jours. Les meilleurs Reels sans visage en français du mois (vidIQ, recherche d'exceptions) :
@strata_878 « Appareils en veille : le chargeur, c'est 18 centimes » (1,7 M, simulation 3D claire, accroche « QUELQU'UN CHEZ
TOI DÉBRANCHE LES CHARGEURS ? », « À envoyer à celui qui… », en boucle) ; @askleonm « ton cuiseur à riz ne compte pas les
minutes » (153 000, vue en coupe du mécanisme) ; @pr_decrypte « 5 choses à ne jamais mettre au lave-vaisselle » (137 000 avec
1 400 abonnés, liste animée). Ils ont en commun : de vraies images claires et colorées (pas notre fond sombre de tableau de
bord), une seule idée, une accroche qui vise quelqu'un de la maison ou une habitude, et un sujet qu'on envoie à quelqu'un.

1. **Deux types de sujets, un de chaque par jour** (toujours un objet de la maison que tout le monde a ; aucun sujet d'eau) :
   - **A « Ce qui se passe dedans »** : le mécanisme caché d'un objet (cuiseur à riz, grille-pain, frigo, micro-ondes,
     disjoncteur, thermostat, multiprise, aspirateur, four, lave-linge à l'essorage, chargeur…). Phrase 1 = ce que tout le
     monde croit, contredit (« Ton grille-pain ne compte pas les secondes. »).
   - **B « Quelqu'un chez toi… »** : une habitude ou un mythe de la maison, vérifié (« Quelqu'un chez toi laisse le chargeur
     dans la prise ? »), ou une liste « 4 choses à ne jamais brancher sur une multiprise ». Le sujet doit donner envie de
     l'envoyer à la personne visée.
   Plus de « Suisse contre France », de « combien en francs par an » ni de chiffre de fiche technique comme sujet principal
   (un chiffre peut servir de preuve, pas de sujet).
2. **Durée : 30 à 45 s** (90 à 125 mots, 8 à 11 phrases). Une seule idée.
3. **Images : illustrations 3D claires, une par idée** (6 à 10 par vidéo), faites avec **Z-Image-Turbo sur Hugging Face
   Spaces** (outil `mcp__Hugging_Face_Spaces__gr1_z_image_turbo_generate`, gratuit, quelques secondes, essai réussi le
   01.12 : cuiseur à riz en cuisine). Résolution « 864x1536 ( 9:16 ) », 8 étapes. Prompt en anglais : « Stylized 3D animated
   film look, Pixar-like render, soft warm light, … vertical composition, empty space at top and bottom, no text, no letters,
   no logo ». Vues en coupe pour le type A. L'image arrive dans le dossier des résultats d'outil (`.webp`) : la convertir en
   PNG et la ranger avec `tools/ai_asset.py <image> <nom>` (assets/ai, noter le prompt et la graine dans SOURCES.md), puis
   `CHR.loadArt` / `CHR.backdrop` dans la scène (modèle `days/_ai_demo/scene.js`) : zoom lent, glissement, flèches, cercles,
   chiffres écrits par le moteur. **Jamais de texte, de chiffre, de logo ni de vraie marque dans une image IA.** Si l'outil
   est indisponible : Cloudinary `generate-image` (quota) puis le pont GitHub (lent), comme § 11.6 du RUNBOOK.
   **Quotas mesurés le 01.12** : Hugging Face ZeroGPU gratuit = environ 7 images par jour, puis « quota exceeded » ;
   Cloudinary Nano Banana 2 = 9 crédits par image 9:16 (50 par mois), récupérée par le pont (`bridge/urls.txt`). Donc
   4 à 5 images par vidéo, réutilisées avec des zooms et des cadrages différents. Rejeter toute image avec fumée,
   flammes ou lueur rouge si la source ne parle que de chaleur (contrôle du 01.12).
   **Fichier** : les images détaillées donnent des MP4 de plus de 100 Mo (refusés par GitHub) : réencoder
   `ffmpeg -c:v libx264 -preset slow -crf 21 -maxrate 9M -bufsize 18M -c:a copy -movflags +faststart` avant le commit.
   `finish.sh` accepte `GAP=0.05` et `TGT=45`. Modèles de scène : `days/day108` (type A) et `days/day109` (type B).
4. **Accroche (0–1 s)** : l'image de l'objet en plein écran + une phrase choc de 8 mots au plus en très gros, voix dès 0,1 s.
   Pas de duel « toi / ton collègue » obligatoire. Une promesse avant 5 s (« Regarde ce qui se passe vraiment dedans. »).
5. **Voix** : Chatterbox (§ 11.7) avec `exaggeration` 0,7 (plus vivante), montage `--gap 0.05` ; Whisper obligatoire.
6. **Fin en boucle** : la dernière phrase renvoie à la première image, puis « Abonne-toi pour d'autres secrets de ta maison. »
   (2 s au plus, sans @, sans « demain »).
7. **Légende** : ligne 1 = l'accroche (sans la réponse) ; 1 paragraphe de faits avec leurs sources ; « Voix de synthèse. »
   (et « Images générées par IA. ») ; « Envoie-la à celui qui… » ; 5 hashtags (sujet, catégorie, #astucemaison,
   #suisseromande, #jemesuretout).
8. **Faits** : toujours vérifiés sur une source officielle (fabricant, Confédération, norme) dans `days/dayNN/facts.md`.
9. **Jugement** après les 6 premiers Reels de la recette 2 (à noter dans learnings.md, le lundi) : on garde si la médiane
   dépasse 700 vues ou si la part de passages passe sous 32 % ; sinon on change encore (format, durée, type de sujet).
   Les entrées déjà en file (104 à 107, recette 1) partent comme prévu.

# Instagram seulement : 2 Reels d'essai par jour (depuis le 21.11.2026)

**Décision de Marcio (21.11.2026, 8 h 30)** : « je veux tout annuler et avoir juste Instagram, je veux me consacrer
qu'à Instagram avec les Reels d'essai ; tu peux créer du contenu pour ça, mais tout le reste tu annules et tu effaces ».

Ce fichier prime sur tout le reste du dépôt (RUNBOOK, strategy.json, anciennes consignes) en cas de désaccord.

## Ce qui est arrêté
- **TikTok : plus rien.** Plus de vidéos, plus de carrousels, plus de programmation Buffer. Toutes les publications
  TikTok programmées de l'autopilote (et les 3 vidéos Fletch) ont été supprimées de Buffer le 21.11.
- **Stories Instagram de l'autopilote : arrêtées.** (Les 5 Stories Fletch du 21 au 24.11 et les 2 rappels du concours
  des 3 et 6.12 restent dans Buffer : Marcio a choisi de les garder. On n'y touche pas.)
- Toutes les tâches programmées ont été supprimées, sauf « Tirage concours GoXtreme » (7.12, gardée par Marcio).
  La tâche de 7 h 13 « Autopilot : programmation Buffer » est seulement désactivée (elle ne pouvait pas être effacée
  depuis sa propre session).
- `plan.json`, `strategy.json` et la page de suivi ne sont plus tenus à jour.

## Ce qui continue : une seule tâche, « Instagram : 2 Reels d'essai par jour »
Chaque jour, une seule tâche programmée :
1. **Publie 2 Reels d'essai** (jamais plus de 2 neufs par jour ; jamais un Reel normal) : les 2 plus anciennes
   entrées « en attente » de `reels_queue.json` (ordre du champ `prevu`), avec vidIQ, compte 28790973810544181,
   `trialParams: {graduationStrategy: "SS_PERFORMANCE"}`, `isAiGenerated` de l'entrée (procédure : RUNBOOK, bloc du
   03.11, point 2). Avant chaque publication : `git pull --rebase` et relire la file (jamais deux fois la même entrée).
   On ne compte que les Reels de l'autopilote publiés le jour même (champ `publie_le`).
2. **Garde une réserve** : s'il reste moins de 6 entrées « en attente » après la publication, produit 2 nouvelles
   vidéos et les ajoute à la file (le jour libre suivant, `prevu` à 11:00 et à 19:00).
3. **Le lundi** : regarde les chiffres des Reels d'essai de la semaine (vidiq_instagram_owner_insights, mode reels)
   et note dans `learnings.md` ce qui marche et ce qui ne marche pas ; les sujets suivants en tiennent compte.

## Recette des vidéos (Instagram)
- Bloc « Changements du 20.11.2026 (Instagram seulement) » du RUNBOOK : format V seulement (voix + écran animé),
  59 à 65 s ; accroche en duel « Toi… Ton collègue… » sur s01 à s03 avec un nombre ou un produit nommé dès s01 ;
  rotation des 4 familles (Suisse contre France, téléphone/batterie, électricité d'un appareil, télé/écran) ; aucun
  sujet d'eau ; tenir jusqu'à la fin (s02 annonce la fin, le chiffre final jamais avant).
- Sujets : d'abord la liste du 20.11 dans `learnings.md`, puis les idées de `plan.json` pas encore faites. Jamais un
  sujet déjà fait (voir `plan.json` et `reels_queue.json`), jamais un produit reçu d'une marque.
- Faits (§ 4), script (§ 5), voix Chatterbox par le pont GitHub (§ 11.7), montage (§ 6, modèles `days/day55` et
  `days/day59`), contrôle par un agent neuf et Whisper (§ 7, § 11.5).
- **Fin propre à Instagram** : dernier segment « Abonne-toi : chaque jour, un chiffre vérifié sur les objets de ta
  maison. », sans @marcio.mota8, sans « ce soir » ni « demain », sans carte TikTok. Si une vidéo garde quand même une
  fin TikTok, la couper avec `tools/reel_cut.sh NN` et vérifier l'image de contrôle.
- Cloudinary : public_id `tiktok-autopilot/reels/dayNN_reel` (depuis raw.githubusercontent, comme § 8).
- Légende Instagram (§ 8.5b) : ligne 1 < 125 caractères, mot-clé dans les 55 premiers ; 1 ou 2 paragraphes avec
  seulement les faits vérifiés et leurs sources ; « Voix de synthèse. » ; un seul appel à l'action ; exactement
  5 hashtags (sujet, catégorie, audience, #suisseromande, #jemesuretout). **Appel à l'action (décision du bilan du
  30.11) : toujours « Envoie-la à … » (`cta: "envoi"`)**, pour toutes les nouvelles légendes. Raison : semaine du 23
  au 29.11, « envoi » médiane 1 007 vues (n = 8) et 6 partages contre « abonnement » 218 vues (n = 6) et 1 partage ;
  les abonnés gagnés par Reel ne sont pas fournis par Instagram (voir `learnings.md`, 30.11). La fin de la vidéo
  (« Abonne-toi : … ») ne change pas.
- **Accroche (bilan du 30.11)** : une vraie question A ou B (« X ou Y : lequel… ? », « qui paie le moins ? »), la
  réponse jamais dans la 1re ligne de la légende ni dans s01–s03.
- Numéros : à partir de 94 (le prochain numéro libre de `days/`).

## Messages à Marcio
Seulement : une publication en erreur ; vidIQ déconnecté ; un Reel d'essai qui dépasse 1 500 comptes touchés (lui
seul peut le partager à ses abonnés : « Afficher les insights d'essai », puis « Partager avec tout le monde ») ;
le résumé du lundi en deux phrases. Toujours en français simple, sans jargon.
