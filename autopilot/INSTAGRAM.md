# Recette 4 des Reels d'essai (depuis le 11.12.2026) — prime sur tout ce qui suit dans ce fichier (recettes 1, 2 et 3)

**Note pour la tâche programmée de 10 h 19** : là où son texte dit encore « Recette 2 » (points 1, 3 et 4), il faut lire
« la Recette 4 ci-dessous » : décision de Marcio du 11.12.2026 (« ta stratégie ne fonctionne pas, change »). Le texte de la
tâche n'a pas pu être modifié pendant la session du 11.12 (il faut l'accord de Marcio dans un nouveau message).

**Publier un Reel d'essai (depuis le 29.12.2026)** : l'outil `vidiq_instagram_publish_reel` n'existe plus. Procédure qui
marche : `vidiq_video_upload` (url = video_url) → `vidiq_social_post_draft_create` (media = [{type: video, id: uploadId}],
text = la légende telle quelle, destination INSTAGRAM 28790973810544181 avec `trialParams: {graduationStrategy: "SS_PERFORMANCE"}`
et `isAiGenerated` de l'entrée) → `vidiq_social_post_publish` (postId, revision) → `vidiq_social_post_status` jusqu'à
`completed` (postUrl = permalink). L'avis « pacing too_close » n'est qu'un conseil. Accord de publication sans demander :
Marcio, 21.11.2026 (« Oui, publie tout seul »).

**Vidéos plus courtes (31.12.2026)** — Marcio : « Tes Reels d'essai ne marchent pas très bien ». Relevé vidIQ du 31.12
(à vie) : les Reels de la recette 4 durent 63 s mais sont regardés en moyenne 9 à 23 s (Swatch 23,4 s sur 63 ; On 22,0 ;
Pixel 22,5 ; Birkenstock 8,7), donc 14 à 37 % de la vidéo. Médiane des 8 Reels de la recette 4 : environ 512 vues
(LEGO Titanic 1 523, Swatch 1 223, Garmin 1 031, iPad 581, On 443, Pixel 335, Nespresso 308, Birkenstock 108). Changement,
qui remplace le point 3 de la recette ci-dessous : **30 à 40 s**, **8 à 9 phrases, 90 à 110 mots** (`TGT=38`, tempo 1,1 au
plus) ; garder le duel s01, « Qui paie le moins ? J'ai fait le calcul. » en s02, les deux prix, le résultat, le piège de la
douane s'il existe, la fin « Envoie-la… » et la boucle ; retirer la phrase du cours BNS (écrire le cours à l'écran pendant
le calcul), la phrase « Mes sources » (les sources restent dans la légende et en petit à l'écran) et les phrases d'ambiance.
Le 31.12, day148 et day149 (voix déjà faites) ont été raccourcies à 48–49 s en retirant des phrases ; les suivantes sont
à écrire directement courtes. **Jugement le lundi 11.01.2027** : on compare la médiane des vues et la part regardée des
Reels courts à celles des Reels de 63 s.

**Pourquoi** (11.12.2026, Marcio : « Ta stratégie pour les Reels ne fonctionne pas, essaie de changer… aide-toi de tes
agents, va regarder sur le web s'il y a des skills… fais vraiment un effort de réflexion pour réussir »).

**Ce que disent nos chiffres** (vidIQ, Reels d'essai seulement, à vie, relevé du 11.12 ; comparer un essai à un essai,
jamais à un Reel normal) :
- Recette 1 (fond sombre, voix, question + chiffre dès la 1re seconde, environ 60 s), 21.11 → 03.12 : médiane 324 vues,
  40 % de passages, 8 Reels sur 29 au-dessus de 1 000 vues.
  **Famille « Suisse ou France » : 5 sur 6 au-dessus de 1 000 vues** (couteau suisse 1 390 vues et 21 % de passages,
  le meilleur jamais mesuré ; BILLY 1 246 ; AirPods 1 154 ; Thermomix 1 145 ; les deux échecs : KALLAX 417, 2e IKEA de
  la semaine, et Spotify 155, un abonnement et pas un objet).
- Recette 2 (illustrations 3D claires) : médiane 148 vues, 58 % de passages.
- Recette 3 (vraies vidéos de Marcio déjà publiées, remontées) : médiane 110 vues, 57 % de passages. **Explication
  officielle** : le Centre d'aide Instagram dit qu'un Reel d'essai « may get limited reach if Instagram detects that
  you've previously shared the same content » (https://help.instagram.com/1013292530224018) ; Adam Mosseri a annoncé en
  octobre 2026 qu'Instagram sévit contre les essais répétés du même contenu. **Ne plus jamais republier une vidéo déjà
  publiée, même celle de Marcio.**
- Le thème est validé ailleurs (vidIQ, recherche d'exceptions du 11.12, comptes romands et français) : comparaisons
  France/Suisse en écran partagé avec drapeaux et chiffres qui s'additionnent (« Le même métier » 1,1 M de vues, 541 fois la
  médiane du compte ; infirmier France/Suisse 179 000 ; classement des stations de ski France/Suisse 1,7 M ; prix de
  l'iPhone Dubaï/France 564 000 sur TikTok).
- Ce qu'Instagram regarde pour les non-abonnés (fiche Meta « Reels chaining », mise à jour 11.11.2025, et Mosseri) :
  le temps regardé, les **envois** (plus importants pour les non-abonnés), les j'aime, et la part de gens qui passent
  avant 2–3 s. Règle du 02.12.2026 : un contenu IA réaliste non déclaré (y compris une voix réaliste) n'est plus
  recommandé, et le compte entier peut l'être s'il recommence → `isAiGenerated` true pour toute voix de synthèse.

**Plus humain, moins « IA »** (11.12.2026, Marcio : « Je veux que le contenu soit plus humanoïde pour ne pas ressembler
à tous les autres contenus faits par d'autres intelligences artificielles ») :
- **Style « Le tableau de Marcio »** : tout est écrit et dessiné à la craie sur une ardoise, comme si quelqu'un faisait
  le calcul devant toi (`render/ardoise.js`, objet `ARD` : craie granuleuse, écriture qui se trace avec le bâton de craie,
  cercles et flèches à main levée, drapeaux et objets dessinés, signature « je mesure tout » avec un petit mètre).
  Polices manuscrites libres Caveat et Kalam (OFL, `assets/fonts/`). Plus d'emoji 3D, plus de fond « tableau de bord »,
  plus d'illustrations IA. Bruits de craie générés (`tools/sfx_craie.py`, `tools/make_cues_craie.py`).
- **Voix** : Chatterbox avec une **vraie voix humaine de référence** (voix d'homme française « fabieng », donnée par
  Kyutai sous licence CC0 : https://huggingface.co/kyutai/tts-voices, dossier `unmute-prod-website/` ; fichier
  `bridge/out/ref_fabieng.wav`), `exaggeration` 0,65, `cfg` 0,4. Toujours « Voix de synthèse » et `isAiGenerated` true.
- **Texte parlé, pas lu** : phrases courtes, « je » et « toi », réactions naturelles (« J'ai fait le calcul. »,
  « Attends. », « Bon. », « Là, ton voisin gagne. »), mots romands (septante, nonante), jamais d'anecdote inventée.
  Fin signature : « Moi, je mesure tout. Toi, envoie-la à celui qui … ». Éviter les tics d'IA : « Le saviez-vous ? »,
  « Voici pourquoi », « Dans cette vidéo », « incroyable », listes génériques.

**La recette** :
1. **Sujet : toujours « Suisse ou France : qui paie le moins ? »** sur un objet très connu, même numéro d'article,
   prix des boutiques officielles de la marque, TVA comprise, cours du jour de la BNS. Jusqu'au 24.12 : des cadeaux de
   Noël. Priorité aux surprises : un produit suisse moins cher en France (comme le couteau suisse), ou la Suisse moins
   chère qu'on croit (comme l'iPhone 17), ou un piège (la TVA suisse à la douane au-dessus de 150 francs, OFDF).
   Jamais un abonnement ou un service ; jamais la même marque deux fois en 7 jours ; jamais une marque qui a offert un
   produit à Marcio (`r_queue.json`). Idées à vérifier (boutiques officielles CH et FR) : Nespresso (machine ou capsules),
   Lindt, Swatch, Dyson, Apple Watch, iPad, MacBook Air, Samsung Galaxy, Sonos, Bose, GoPro, Philips Hue, KitchenAid,
   De'Longhi, autres LEGO, IKEA (pas avant le 18.12), Garmin. Si aucun prix officiel n'est lisible des deux côtés :
   « le chiffre de la boîte » sur un produit très connu (931 Go sous Windows, SSD 7 000 Mo/s, HDR 1000 : environ 1 150
   à 1 190 vues), jamais un sujet IA « dedans » ou « quelqu'un chez toi » de la recette 2.
   Une fois par semaine au plus, essai « le même panier » (3 à 5 objets du même rayon, total Suisse contre France), sur
   le modèle « Le même métier ».
   **Douane (règle OFDF, corrigée le 15.12.2026)** : le seuil de 150 francs et la TVA suisse de 8,1 % se calculent sur le
   prix **sans la TVA française** (÷ 1,20) si elle figure sur la facture, jamais sur le prix TTC. Ne pas copier le calcul
   de day131, day134 ou day135. Modèle juste : `days/day138/facts.md`.
2. **Les 2 premières secondes (3 couches)** : image = ardoise partagée en deux, drapeau suisse / drapeau français,
   l'objet dessiné en grand des deux côtés, « ? CHF » et « ? € » qui battent ; titre en haut ≤ 6 mots (« Ton iPad en
   France ? ») ; voix dès 0,12 s avec **le duel** (prouvé : 7 sur 7 des meilleurs Reels, `learnings.md`) : « Toi, tu
   l'achètes en Suisse. Ton pote / ton voisin, en France. », puis « Même …, même … Qui paie le moins ? J'ai fait le
   calcul. » en s02. **Un premier changement à l'image avant 1,5 s** (« Qui paie le moins ? » s'écrit à la craie).
   La réponse jamais avant le dernier tiers. (« Quelqu'un chez toi… » : 118 à 151 vues en recette 2, à éviter.)
3. **50 à 60 s**, 13 segments, 140 à 170 mots, `TGT=58` (tempo 1,1 au plus ; sinon raccourcir le texte). Un plan par
   phrase, chiffres écrits par le moteur, calcul ligne à ligne, tampon vert (moins cher) ou rouge (plus cher).
4. **Fin** : la voix dit « Envoie-la à celui qui … » (personne précise, liée au sujet), carte « ENVOIE-LA », puis
   **retour à l'image 0** pendant 0,6 s pour que la vidéo boucle. Plus de carte « Abonne-toi » (les Reels « envoi »
   faisaient 1 007 vues de médiane contre 218 pour « abonnement », bilan du 30.11).
5. **Légende** : ligne 1 = la question avec les mots-clés (objet + Suisse + France) ; un paragraphe de faits avec
   leurs sources et la date ; « Voix de synthèse. » ; « Envoie-la à celui qui … » ; 4 à 5 hashtags.
6. Modèles : `days/day130` (iPad Air, la Suisse gagne) et `days/day131` (LEGO Titanic, la France gagne mais la
   douane reprend une partie). Faits dans `days/dayNN/facts.md`, voix Chatterbox avec `ref_fabieng.wav` (ci-dessus),
   Whisper, contrôle par un agent neuf, Cloudinary. Un sujet déjà fait (liste : iPhone 17, Switch 2, Netflix, AirPods
   Pro 3, Spotify, Thermomix, BILLY, KALLAX, couteau suisse, kWh de la machine à laver) ne revient pas, même mis à jour.
7. Skills installés dans `autopilot/skills/` (MIT) : lire `viral-hooks` avant d'écrire s01–s03 et
   `viral-captions-and-ctas` avant la légende ; nos chiffres priment sur leurs conseils.
8. **Jugement le lundi 21.12** (quand 6 à 10 Reels de la recette 4 auront 3 jours) : on garde si la médiane dépasse
   800 vues ou si 2 Reels sur 6 dépassent 1 000 vues ; on regarde aussi la part de passages (objectif < 35 %) et les
   envois. Sinon : la moitié des Reels en « le chiffre de la boîte » et un nouveau test d'accroche.
9. r126 et r127 (reprises de vraies vidéos) passent « en pause » ; la recette 3 est arrêtée.

# Recette 3 des Reels d'essai (du 08.12 au 11.12.2026, arrêtée : reprises = portée limitée par Instagram)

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
