# Enseignements — TikTok @marcio.mota8

Journal tenu par l'autopilote. Chaque vendredi : une section datée avec les chiffres de la semaine,
ce qui est **constaté** (données Metricool) et ce qui reste une **hypothèse à tester**. Objectif : abonnés et vues.

## 2026-10-25 — Point de départ (aucune donnée encore)
Compte TikTok neuf côté contenu faceless ; première vidéo publiée le 25.10 à 10 h.

Choix de départ (hypothèses, à confirmer ou corriger par les chiffres) :
- Format 31–40 s, accroche chiffrée lisible et dite dès la 1re seconde (mécaniques : le calcul qui choque,
  la fonction cachée, le mythe démonté). Source : synthèse Opus Clip 2026 et vidéos de référence R1–R8 du plan.
- Sous-titres incrustés calés sur la voix, 2 lignes max par carton (meilleure rétention attendue).
- Fin de vidéo : annonce du sujet du lendemain (« Abonne-toi : demain, … ») au lieu d'un « abonne-toi »
  générique, à partir de la vidéo du 26.10. But : donner une raison concrète de s'abonner.
- Miniature : image d'accroche (videoCoverMilliseconds ≈ 1200) — ignorée si le compte TikTok est personnel.
- Heure : 10 h (meilleur créneau Metricool) ; **test** : mercredi 28.10 à 18 h.
- Hashtags : 8 à 10, niche + génériques.

À mesurer au premier bilan (vendredi 30.10) :
1. Vues et temps moyen regardé par vidéo → quelles accroches retiennent le mieux.
2. Abonnés gagnés et visites du profil : la vidéo du 25.10 (fin générique) contre celles du 26 au 29
   (fin « demain »).
3. 18 h contre 10 h (une seule vidéo test : à confirmer la semaine suivante avant de conclure).

## 2026-10-27 — Passage à 2 vidéos par jour (demande de Marcio)
- Décision : 10 h et 18 h, 14 vidéos par semaine, toutes produites par l'autopilote. Les vidéos de 10 h annoncent
  celle du soir (« ce soir… »), celles de 18 h celle du lendemain matin (« demain… »).
- Des publications TikTok créées le 27.10 hors autopilote (17 h « mèche en coton », 19 h « joint de frigo », plus
  des brouillons) ont été remises en brouillon à la demande de Marcio : elles ne venaient pas de lui.
- À mesurer vendredi : 10 h contre 18 h (on a maintenant les deux créneaux chaque jour) et l'effet du doublement
  du rythme sur les vues moyennes par vidéo (hypothèse : légère baisse par vidéo, hausse du total).

## 2026-10-29 — Premier bilan (données Metricool du 29.10 à midi, vidéos de 1 à 4 jours)
| Vidéo | Heure | Durée | Vues | J'aime | Temps moyen regardé |
|---|---|---|---|---|---|
| Pente robot tondeuse | dim. 10 h | 37 s | 1 002 | 20 | 12 s |
| Batterie externe 20 000 mAh | mar. 10 h | 40 s | 780 | 27 | 8 s |
| Instruments cachés iPhone | lun. 10 h | 34 s | 269 | 4 | 6 s |
| Fermer ses applis | mar. 18 h | 36 s | 244 | 6 | 8 s |
| +10 dB | mer. 10 h | 42 s | 73 | 1 | 4 s |
(+ « 45 % n'est pas 45° », 15 s, publiée le 27.10 à 9 h hors autopilote : 253 vues, 5 s.) Fenêtre (mer. 18 h) et
mots de passe (jeu. 10 h) : pas encore de données. Abonnés : 63 → 71 en 4 jours. 95 à 100 % des vues viennent de « Pour toi ».

Constaté :
- La diffusion fonctionne (Pour toi), mais les gens partent vite : 4 à 12 s regardées sur 34 à 42 s, visionnage complet
  quasi nul, 0 partage, 0 commentaire.
- Les 2 meilleures vidéos sont « le piège du chiffre sur la fiche / la boîte » d'un produit qu'on achète
  (robot tondeuse, batterie externe). Les sujets abstraits (décibels, réglages iPhone) font 3 à 10 fois moins.
- Plus la vidéo est longue, plus elle a été quittée tôt (la plus longue, 42 s, a le pire temps moyen).
Hypothèses à tester (semaine du 30.10) :
- Vidéos de 18 à 25 s (6 à 7 segments, 50 à 65 mots), révélation chiffrée dans les 3 premières secondes.
- Fin raccourcie : une seule phrase « Abonne-toi : ce soir / demain, … » (≤ 3 s) ; plus de segment « envoie ça à… »
  (0 partage), l'appel au partage reste dans la description.
- Sujets : priorité aux pièges des fiches techniques et emballages avant le Black Friday (produits qu'on achète).
- 10 h contre 18 h : trop peu de données pour conclure, garder les deux créneaux.

## 2026-10-29 (après-midi) — Stratégie du mois (demande de Marcio) : `strategy.json`
Marcio : « trouve les solutions pour cartonner, fais ça pendant 1 mois, chaque semaine analyse les résultats et si
ça ne marche pas change de stratégie ». Recherche faite le 29.10 :
- Constaté ailleurs (sources) : TikTok donne plus de poids au fait de finir une vidéo et dit que le nombre d'abonnés
  n'est pas un facteur direct (TikTok Newsroom). Dans un index de 2,4 M de TikToks populaires, les vidéos sans visage
  et avec très peu de paroles ont les meilleures médianes de vues, et 16–30 s la meilleure médiane (Revid.ai, 2026 :
  corrélations, pas des causes). En français, des formats « texte seul en boucle, musique seule » font plus d'un
  million de vues sur de petits comptes (vidIQ, ex. « Traduction des annonces immobilières », 1,9 M vues).
- Hypothèse principale à tester en S1 : notre problème est la rétention (4–12 s regardées) ; une vidéo courte à lire,
  en boucle, sans voix de synthèse, peut retenir mieux.
Décisions :
- **S1 (30.10 → 5.11) = test A/B** : format V (voix, 18–25 s) contre format T (texte seul « écrit en gros → écrit en
  petit », 10–13 s, en boucle), 7 créneaux chacun, alternés entre 10 h et 18 h. Tous les sujets restent dans la
  famille gagnante « pièges des fiches techniques et des promos » avant le Black Friday.
- Appliqué partout dès S1 : description en question (recherche TikTok), « Enregistre-la avant d'acheter », question
  oui/non, 4 à 6 hashtags précis ; couverture lisible dans la grille.
- Règles de décision (R1–R7), objectifs par semaine et échelle des plans (A pièges d'achat → B zéro voix → C Suisse
  pratique → D avec la voix de Marcio) : voir `strategy.json` et RUNBOOK § 10.
- Vidéo 6 (bouilloire, ven. 10 h) : fin refaite (« ce soir… ») et vidéo 10 (pilote T, iPhone 17) produites le 29.10.
- Contrôle qualité du 29.10 : la voix Piper tom lit « iPhone » « i-fone » → écrire « aïe-fone » dans le texte dit,
  garder « iPhone » à l'écran (même chose pour tout nom de marque anglais). Une nouvelle prise de voix = un nouveau job
  (le pont saute les jobs déjà synthétisés). Format T : recopier les mots exacts du fabricant (« jusqu'à », « max »).

## 2026-10-30 (5 h 40) — Bilan de départ de la stratégie du mois (Metricool, données au 30.10 tôt le matin)
Pas encore de note VERT / ORANGE / ROUGE : S1 commence aujourd'hui, première note le vendredi 6.11.
| Vidéo (autopilote, format V) | Heure | Durée | Vues | J'aime | Comm. | Temps moyen | Rétention |
|---|---|---|---|---|---|---|---|
| Pente robot tondeuse (25.10) | 10 h | 37 s | 1 002 | 20 | 0 | 12 s | 32 % |
| Batterie externe (27.10) | 10 h | 40 s | 782 | 27 | 0 | 8 s | 20 % |
| Fenêtre oscillo-battant (28.10) | 18 h | 33 s | 277 | 8 | 1 | 9 s | 27 % |
| Instruments iPhone (26.10) | 10 h | 34 s | 269 | 4 | 0 | 6 s | 18 % |
| +10 dB (28.10) | 10 h | 42 s | 254 | 5 | 0 | 5 s | 12 % |
| Fermer ses applis (27.10) | 18 h | 36 s | 252 | 6 | 0 | 8 s | 22 % |
| Mot de passe (29.10, < 24 h) | 10 h | 36 s | 159 | 4 | 0 | 6 s | 17 % |
(« 45 % ≠ 45° » publiée hors autopilote le 27.10 : 253 vues, 5 s. USB-C du 29.10 18 h : pas encore dans les données.)
- Indicateurs (7 vidéos autopilote) : **médiane 269 vues** (moyenne 428), **rétention moyenne 21 %**, 0 partage,
  1 commentaire → **engagement 0,3 pour 1 000 vues**. Abonnés : 63 (24.10) → 72 (28.10), **+9**.
- Par heure : 10 h médiane 269 (5 vidéos), 18 h médiane 265 (2 vidéos) → pas de différence mesurable.
- Par format : tout est en V jusqu'ici ; le premier T (iPhone 17) sort ce soir à 18 h.
- 90 à 98 % des vues viennent de « Pour toi », 0 % de la recherche (les descriptions-questions commencent aujourd'hui).
Constaté :
- Les deux vidéos au-dessus de 700 vues sont des pièges de chiffre sur une fiche/boîte (tondeuse, batterie). La tondeuse
  fait 3,7 × la médiane (critère « pépite » R6 rempli, mais avant le début du test).
- La meilleure rétention (32 %) va avec la meilleure vidéo ; les plus longues (40–42 s) retiennent le moins.
Décisions (R7 : rien de nouveau en plus du test V/T déjà lancé) :
- S1 reste tel que planifié le 29.10 (test V contre T, sujets « pièges d'achat »). Les 6 vidéos de 10 h sont produites ce matin.
- Proposer à Marcio d'épingler la tondeuse et la batterie externe. Une « Partie 2 » de la tondeuse (autre chiffre trompeur
  de robot tondeuse) est mise en réserve pour S2 si S1 confirme la famille « pièges d'achat ».
- Hypothèse à vérifier le 6.11 : le format T (boucle, 10–13 s) dépasse 35 % de rétention.
Production du 30.10 (vidéos de 10 h, jours 11 à 21) — enseignements du contrôle qualité :
- OIP art. 16 a changé au 1.1.2025 : « moitié de la durée, 2 mois max. » seulement pour un prix pratiqué juste avant ;
  un prix pratiqué ≥ 30 jours consécutifs peut être affiché sans limite. Ne jamais dire « 2 mois max. » seul.
- Pas de durée maximale légale du programme éco des lave-vaisselle (règl. UE 2019/2022).
- AirPods : « 30 h » ne vaut que pour les AirPods 4 (les AirPods 5 annoncent 22 h avec réduction de bruit) : nommer le modèle.
- Éviter les généralisations (« le plus long consomme le moins ») : dire exactement ce que la source compare.
- Format T avec prix d'illustration : écrire XX / X plutôt que des prix inventés.
Production du 30.10 (vidéos de 18 h, jours 12 à 22) — enseignements du contrôle qualité :
- Ne jamais dire « ton téléphone ne charge pas à 65 W » : certains téléphones acceptent 65 W ou plus. Dire « pas forcément » ;
  la norme USB PD dit seulement que l'appareil prend ce qu'il demande. Apple ne publie pas de puissance max en watts pour l'iPhone 17.
- Garantie (CO 199/210) : le SECO dit « exclusion clairement dans le contrat (hors CG) », la FRC cite aussi les CG → dire « écrit
  clairement dans le contrat ». La révision du 1.1.2026 ne concerne que les défauts de construction.
- Format T : citer toute la note du fabricant quand elle a une condition (Motion Xcelerator : « PC gaming compatible requis ») ;
  préciser le pays de la fiche (fiche Samsung US) ; une note générale (OFEN) se dit « un appareil », pas « ce téléviseur ».
- Accroche « 120 Hz » abandonnée faute de source officielle : changer d'angle plutôt que forcer le chiffre du plan.
- Une annonce « 2 fois moins » doit dire par rapport à quoi (« que l'intensif »).

## 2026-11-01 — Stories Instagram (demande de Marcio)
- Marcio : « quand tu crées le contenu, en même temps mets-la en story aussi ». Décision : chaque vidéo de l'autopilote
  part aussi en Story Instagram sur @filipe_marcio1985, 5 min après la vidéo TikTok, avec un bandeau « PLUS DE VIDÉOS
  SUR TIKTOK · @marcio.mota8 » (tools/story.sh). But : amener ses abonnés Instagram vers le compte TikTok.
- Stories des jours 13 à 22 programmées le 01.11 (ids Metricool dans plan.json).
- Pour le bilan du 6.11 : les abonnés TikTok gagnés à partir du 01.11 peuvent venir des Stories ; regarder les visites
  du profil TikTok (TKEV09) avant et après le 01.11 et le noter comme hypothèse, pas comme résultat.

## 02.11.2026 — Vidéo 23 (premier format A) : leçons du contrôle qualité
- Le chiffre de la boîte doit être nettement plus grand que la valeur « suffisante » citée (8 000 Pa contre 10 000 Pa
  inversait le message) : vérifier que l'histoire tient avec les vrais ordres de grandeur avant d'écrire la voix.
- Une carte « TECHRADAR » au-dessus d'un graphique se lit comme un graphique publié : écrire « D'après … » et
  « Illustration, pas des mesures » en 40 px, et masquer « JE MESURE TOUT » sur cette carte.
- Accroche lisible dès l'image 0 : `captions(..., { fromZero: true })` et un personnage déjà méfiant à l'image 0.
- Image trop immobile (effet diaporama) : le personnage bouge (il roule, tremble, sursaute), lente avancée de caméra.
- Formulations prudentes (« ça ne suffit pas à dire », « regarde aussi ») : fidèles à la source, sans contestation possible.
- Fin sans promesse datée (« d'autres objets vont tout balancer ») tant que la vidéo suivante n'est pas au plan.
- Nouvelle prise de voix = nouveau job ET nouveau dossier studio ; voice_fx.py refuse maintenant de monter deux fois.
- Annonces dans les descriptions déjà programmées : les corriger si la vidéo annoncée change (vidéo 22 corrigée).

## 03.11.2026 — Changement de mot de passe Instagram : ce qui s'est passé
- Après le changement de mot de passe (02.11 au soir), Metricool a perdu Instagram (« Instagram was disconnected ») ;
  le 03.11, TikTok aussi (« Could not refresh TikTok Business accessToken ») : la vidéo TikTok de 10 h n'est pas partie.
- À la reconnexion d'Instagram, Metricool a mis **toutes** les publications Instagram à venir en brouillon (draft: true).
  Remise en programmation une par une (updateScheduledPost, draft: false) ; les ids changent, l'uuid reste.
- Contrôle à faire après toute reconnexion : getScheduledPosts sur 3 semaines, chercher draft: true et ERROR.
- Windsor.ai (statistiques) n'a pas été touché.

## 03.11.2026 (soir) — meilleurs outils gratuits (« sois 100 % autonome avec les meilleurs outils »)
- Images : Z-Image-Turbo (Apache 2.0) tourne dans le pont GitHub sur CPU, environ 12 à 13 min par image ; décor très réussi
  du premier coup, mais le personnage s'éloigne du sujet (un « bonhomme » assis sur un robot). GPT Image 2 (Cloudinary,
  gratuit mais 50 crédits par mois ; 3 crédits en 9:16, 6 en carré) suit mieux la consigne : à réserver aux personnages
  principaux, réutilisés ensuite. Détourage rembg BiRefNet : propre.
- Le moteur anime une image IA (rebond, respiration, clignements, bouche dessinée par-dessus) : rendu nettement plus
  « film d'animation » que les formes dessinées. Vidéo 23 refaite ainsi (mêmes faits, même voix) et remplacée dans Buffer.
- Hugging Face Spaces : indisponible par ce connecteur (gradio=none), même après le réglage de Marcio.
- Publication : Buffer pour TikTok et Stories (tâche quotidienne 7 h 13), Reels d'essai via vidIQ (file
  `reels_queue.json`), Metricool en brouillon pour éviter les doublons.
- Voix : Marcio a écouté les 3 essais et choisi la 3 (Chatterbox avec le timbre de la voix Piper), 03.11.2026 à 21 h 40.
  Elle devient la voix par défaut (RUNBOOK § 11.7) ; la vidéo 23 est refaite avec cette voix avant sa publication du 6.11.
  Piège évité : Chatterbox écrivait des WAV flottants, illisibles pour assemble_vo.py → WAV 16 bits.
- Vidéo 23 refaite avec la voix 3 (03.11 au soir) : même scène IA, mêmes faits ; 26 s → 32 s, car Chatterbox parle plus
  posément que Piper (≈ +20 % de durée, à prévoir dans les scripts). Transcription : seuls écarts = chiffres écrits en
  chiffres et « l'a vu » entendu « à la vue » (homophone) → contrôle réussi. Buffer TikTok et Story du 6.11 mis à jour.
- Pour refaire une vidéo avec une nouvelle voix du même texte : `tools/retime_cues.py` recale les bruitages mot par mot ;
  la scène suit déjà les mots (wordAt). Le pont pousse maintenant chaque voix, transcription et image dès qu'elle est
  prête (« bridge output (voix) », « (transcription) », « (image …) ») : plus besoin d'attendre la fin du passage.

## 04.11.2026 — Marcio : « je n'ai pas de vues sur TikTok, ta méthode ne marche pas très bien »
- Il a raison. Metricool (04.11, 8 h 30) : 14 des 16 vidéos de l'autopilote publiées du 25.10 au 2.11 sont restées
  entre 246 et 293 vues (médiane 269,5) : c'est le premier groupe de test de TikTok, les gens passent et la vidéo
  s'arrête là. Seules les 2 premières sont sorties (robot tondeuse 1 010, batterie externe 785) ; aucune depuis le
  28.10. 2 partages, 1 commentaire en tout. Abonnés 68 → 74 en 9 jours.
- Le test voix (V) contre texte seul (T) ne change rien : les deux restent vers 250–290 vues.
- Les vraies vidéos de Marcio publiées sur TikTok en juin-juillet (produit réel, 5–12 s) : 3 sur 8 au-dessus de
  780 vues (Dreame 922, Kärcher 803, barre de son 788). Petit échantillon, mais meilleur que l'autopilote (2 sur 16).
- Les données de rétention de Metricool (temps moyen, visionnage complet) ne remontent plus depuis le 30.10 (null).
- Décision (accord de Marcio : « Oui, toutes ») : 18 h = format R, ses vrais Reels Instagram raccourcis (RUNBOOK § 12) ;
  10 h = format A court, 15 s max, produits seulement. Vidéos 20 et 22 retirées de TikTok (brouillons Buffer).
- Pièges vus en préparant le format R : certains Reels de Marcio contiennent des images d'autres créateurs ou de la
  marque (Retevis : images de TOM HF ; Klarus : entrepôt et texte anglais de la marque) → exclus, jamais sur TikTok.
  Beaucoup ont une musique de fond continue (probablement de la bibliothèque Instagram) → couper le son et mettre
  une musique libre, sauf s'il y a une voix off.
- 04.11, recherche complète (rapport `autopilot/recherche/methode_tiktok_2026.md`, page https://claude.ai/artifact/UbK7UBJUjV1aiYBs9s927G) :
  250–300 vues = norme d'un petit compte (médianes 317–327) ; pire durée 5–10 s → 20–40 s ; accroche chiffre/duel
  dès l'image 1 ; légende « recherche » + question ; 3–5 hashtags précis ; produits reçus = « Publicité » + réglage
  de divulgation TikTok (Buffer ne le transmet pas : Marcio l'active après publication) ; étiquette IA obligatoire.
  Le rapport recommande de remplacer la vidéo créée de 10 h par une 2e vraie vidéo ; Marcio a choisi « 1 vraie +
  1 créée » : on garde, et on lui propose le changement au bilan du 20.11 si le créneau créé fait moins bien.

## 05.11.2026 — Marcio : « je n'ai pas de vues, tu ne peux pas revoir ta stratégie ? »
- Données (Buffer, mises à jour le 04.11 à 17 h 37 ; Metricool au 05.11 à 8 h 50), 20 vidéos de l'autopilote du 25.10
  au 4.11 : 16 entre 246 et 293 vues ; temps moyen regardé 3 à 11 s (vidéos T de 11 s : 3 à 5 s). Les champs Metricool
  de rétention et de sources de trafic (TKPO13–21) reviennent vides ; Buffer donne le temps moyen regardé.
- Constaté : les 2 seules vidéos sorties sont des **V longs « chiffre-piège de fiche technique »** : jour 1 « 45 % de
  pente ≠ 45° » (37 s, 13 phrases, 115 mots, 18 repères sonores, 1 013 vues, 12 s regardées) et jour 3 « 20 000 mAh ≠
  5 recharges » (40 s, 10 phrases, 107 mots, 21 repères, 785 vues, 27 j'aime). Même ouverture : le chiffre de la boîte en
  question adressé à la personne (« Ton robot tondeuse grimpe 45 % ? »), puis « non » tout de suite. Sur 3 V de 35–40 s
  de ce type, 2 sont sortis (le 3e : câbles USB-C, 293 vues mais 19 j'aime, le meilleur taux).
- Constaté : jamais au-dessus de 293 vues : T « écrit en petit » (5 vidéos), V de 21–23 s (4), loi suisse, conseils sans
  produit (aération, bouilloire, applis, décibels). Le passage aux vidéos courtes (décision du 29.10, 18–25 s ; puis
  15 s le 04.11) n'a rien amélioré.
- Format R : Roomba (produit reçu, présentation de marque) 79 vues après 16 h. Les Reels Instagram de Marcio sont surtout
  des présentations de produits reçus (titres, plans produit, lettres noires : ex. Meross) : sur TikTok, ils ressemblent
  à des pubs et demandent le réglage de divulgation que Buffer ne peut pas mettre.
- Hypothèses (à vérifier au bilan, pas des résultats) : la recette des jours 1 et 3 (produit courant + chiffre de la boîte
  + contre-pied immédiat + 35–40 s + image qui change toutes les 2 s) retient mieux ; les modèles presque identiques
  (série T) sont pénalisés (l'aide Buffer le dit) ; un tirage reste aléatoire avec 250 personnes testées par vidéo.
- Choix de Marcio (05.11, 9 h) : « 2 chiffres-pièges par jour » ; « Non, pas le temps » pour filmer des mesures ;
  « Oui, ajoute-la » pour l'image de fin TikTok des Stories. Appliqué : bloc du 05.11 du RUNBOOK (prime sur tout),
  plan.json (rythme, idées 40–54, anciennes idées sans produit écartées), strategy.json (formats, S2, journal),
  `tools/story_endcard.py` branché dans `story.sh` ; Stories du 5.11 (10 h 05, 18 h 05) et du 6.11 (10 h 05) refaites
  avec la fin et mises à jour dans Buffer ; consignes des tâches du vendredi réécrites.

## 05.11.2026 (fin de matinée) — Vidéo 55, premier essai de la recette « Vérité du quotidien »
- Marcio, 10 h 47 : « je veux que tu sois 100 % autonome » ; 10 h 48 : « et pendant un mois tu crées du contenu ».
  Appliqué : plus de validation avant publication (RUNBOOK, bloc du 05.11, point 6) ; période prolongée jusqu'au 5.12
  (S5 = 28.11 → 5.12, bilan final le 4.12) ; consignes des 3 tâches (vendredi 5 h 37 et 11 h 37, Buffer 7 h 13) réécrites.
- Longueur réelle de la voix Chatterbox : 182 mots, 15 phrases = 64,5 s avec `--gap 0.1` (≈ 2,8 mots par seconde, et
  non 2,3 comme estimé). Pour 50 à 70 s : 150 à 190 mots.
- Story Instagram : l'API (Buffer) refuse plus de 60 s. `story.sh` coupe maintenant à la fin de la dernière phrase
  finie avant 57,5 s quand la vidéo dépasse 58 s (vidéo 55 : 64,8 s → Story de 58,4 s).
- Contrôle des images (planche toutes les 3–5 s) : la fiche d'un câble débranché pendait jusque sur les sous-titres
  (hors du cadre des essais à blanc, qui n'avaient pas les vrais sous-titres) ; un libellé « 100 % » caché sous les
  compteurs ; un « ? » de bulle qui chevauchait l'encadré. Une valeur d'illustration (36 °C) remplacée par « > 35 °C »,
  et la courbe de la nuit marquée « schéma : exemple d'une nuit ». À refaire sur chaque vidéo : planche complète avec
  les vrais sous-titres avant de publier.
- Whisper (via le pont) : texte conforme, sauf « débanche » entendu au lieu de « débranche » (probabilité 0,9) dans
  l'accroche. Correction : 3 nouvelles prises de la phrase 2 seulement (jobs day55b/c/d, même texte, graines 11, 23,
  42), transcrites à leur tour : les 3 donnent « débranche » (probabilité 1,0) ; prise c gardée (même durée que
  l'originale), voix remontée dans /home/claude/studio/day55/tts_final (64,2 s). Coût : 2 passages du pont, environ 12 min.
- Contrôle qualité par un agent neuf (05.11, 11 h 30) : verdict « à corriger ». Quatre phrases allaient plus loin que
  les sources : « Apple et Samsung le font déjà, tout seul » (la protection Samsung est à activer ; la recharge optimisée
  de l'iPhone finit à 100 %) ; « garde 80 % » (Apple : « conçu pour garder … en conditions idéales ») ; « ce n'est pas
  la nuit, c'est la chaleur » (aucune source ne classe les causes) ; « 35 °C » sans « ambiante ». Corrigé avant la
  publication : phrases 5, 9, 10, 11 et 15 refaites, phrase 9 bis ajoutée (limite de charge à 80 % des modèles
  récents), phrase 13 retirée pour rester sous 70 s ; image (cartes iPhone activée d'office / Samsung à activer,
  interrupteur, limite de charge, « avec le réglage », « température ambiante », lune sans disque noir, collègue en
  homme, rien au-delà de x = 940) ; légendes alignées. Règle : écrire chaque affirmation à la force exacte de la
  source (« conçu pour », « peut », « à activer », « ambiante »), et le vérifier phrase par phrase avant la voix.
- Version finale du jour 55 : 68,1 s (voix 67,7 s, `assemble_vo.py --tempo 1.04` pour rester sous 70 s ; l'outil plantait
  avec un tempo > 1, tampon corrigé), Whisper conforme. Buffer mis à jour (TikTok 20 h 30, Story 56,4 s à 20 h 35) ;
  Reel d'essai publié directement avec vidIQ à 11 h 50 (https://www.instagram.com/reel/DfW2dtllVSe/), noté dans le
  journal Google Doc et dans reels_queue.json (statut « publié », la tâche de 7 h 13 ne le reprendra pas).

## 06.11.2026 — Bilan de S1 (30.10 → 5.11) : ROUGE
Sources : Metricool (vues, j'aime, abonnés, jusqu'au 4.11), Buffer (temps regardé, mis à jour le 5.11 à 15 h 38), Windsor (Instagram, 6.11).
| Indicateur (13 vidéos d'au moins 18 h) | Résultat | Objectif |
|---|---|---|
| Médiane des vues | 263 (240 à 285) | 400 |
| Rétention moyenne (12 vidéos) | 32 % ; 5,8 s regardées | 35 % |
| Abonnés gagnés | 0 (75 le 29.10, 75 le 4.11, dernier chiffre connu) | +30 |
| Partages + commentaires | 1 sur 3 401 vues (0,3 pour 1 000) | — |
Note R1 : min(263/400 ; 0/30) = 0 → **ROUGE**.
- Par format : V 263,5 vues (6 vidéos, 7,5 s regardées, 31 %) ; T 261 (6, 4,1 s, 35 % parce que la vidéo dure 12 s) ; R Roomba 240 (3,9 s). Pas de gagnant.
- Par heure : 10 h médiane 256 (7) ; 18 h médiane 267 (6). Écart trop faible pour conclure.
- Par sujet : aucun type de sujet ne sort ; ampoule, chargeur et lave-vaisselle ont 5 à 7 j'aime contre 1 à 3 pour la plupart des T et des sujets de loi.
- 3 meilleures : chargeur 65 W (V, 22,5 s, 285 vues, 6,9 s), iPhone 17 (T, 11,8 s, 284, 5,3 s), SSD (T, 11,8 s, 275, 4,1 s). 3 moins bonnes : Roomba (R, 17,8 s, 240, 3,9 s), AirPods (T, 11,8 s, 246, 3,2 s), promos Black Friday (T, 11,8 s, 249). L'écart de 45 vues entre les extrêmes ne distingue rien : toutes s'arrêtent au premier groupe test.
- Le temps regardé le plus long n'a pas donné plus de vues : garantie 11,2 s pour 263 vues.
- Vidéo 55 (5.11, 20 h 30) : 4 vues dans Metricool à 5 h 40 (moins de 10 h, chiffre sans doute en retard, Buffer pas encore à jour) : **rien à conclure**. Sleepal (5.11, 18 h) : 79 vues après moins de 12 h. Toutes deux comptent au bilan du 13.11.
- Instagram (Windsor, 15 Reels du 30.10 au 5.11, certains peuvent être des Reels de Marcio) : médiane 170 vues, portée médiane 145. **Reel d'essai de la vidéo 55 : 2 150 vues, portée 1 884, 5 enregistrements, 1 partage en moins de 24 h**, le meilleur des Reels d'essai ; devant le robot tondeuse (1 182, sa recette d'origine), la batterie recyclée (755) et la vidéo 22 (686). DfP8-gTAe2V affiche 11 523 vues pour 249 de portée : chiffre incohérent, écarté de la lecture. Stories : Windsor n'en a renvoyé aucune, **donnée manquante**. Abonnés Instagram : 34 573 ; 6 à 9 nouveaux par jour, stable sur 14 jours.
Constaté : la vidéo 55 est la seule de la semaine à décoller, sur un seul réseau, une seule fois. Hypothèse à vérifier le 13.11 : la nouvelle recette fait mieux aussi sur TikTok.
Décision : ROUGE = changer de stratégie (R4), ce qui a été fait le 05.11. Aucune décision sur la recette avant le 13.11 (une seule vidéo). Changements de plan seulement :
1. Partie 2 de la vidéo 55 (charge rapide) le 7.11, à cause de ses 2 150 vues Instagram (règle des 600 vues).
2. vidIQ (6.11) : « linge au salon » 2,2 M et 1,9 M (3D, conséquences invisibles, début novembre) ; duel en split « faut-il débrancher son chargeur » 1,3 M ; « Suisse vs France » salaire 968 000 ; achat ou location 1 M (compte de 3 900 abonnés). → Vidéo 37 repositionnée « linge au salon ou sèche-linge » avec notre angle en francs ; même mécanique, rien de copié.
3. V et A répartis à égalité entre 10 h et 18 h (2 A à chaque heure) pour une comparaison propre le 13.11.

Production du 06.11 (vidéos de 10 h, 7 au 12.11 : jours 60, 37, 32, 56, 71, 62) — enseignements :
- **Voix plus longue que prévu** : 180 mots avec beaucoup de nombres font 72 à 82 s (« virgule », « kilowattheures »), et non 65 s. Vidéo 71 : 183 mots = 82 s, une phrase retirée et tempo 1,11. Pour une vidéo chiffrée : 150 à 165 mots. `tools/finish.sh NN V|A` fait tout (voix → tempo si plus de 69 s → sous-titres de `days/dayNN/draft.json` → repères de `days/dayNN/make_cues.py` → rendu → mixage) ; `tools/merge_voice.py NN b c` fusionne les nouvelles prises dans le studio (`SRC=/home/claude/studio/dayNN/tts_final`). Sur 2 processeurs : 2 rendus à la fois au plus (5 min pour V seul).
- Whisper trouve de vrais défauts : mot répété en fin de phrase par Chatterbox (« en vrai ? En vrai », « en francs. En francs »), « bain » entendu « bas », « Suisse Énergie » entendu « Suisse énervie ». Corrigé par des prises avec une autre graine ou une phrase réécrite.
- `reel_cut.sh` coupait au mot « abonnement » (vidéo 71 coupée à 42,8 s) : il cherche maintenant « abonne-toi ». Regarder la longueur du Reel.
- Vidéos A (décor IA en mouvement) : 137 à 156 Mo à la sortie, au-delà des 100 Mo de Cloudinary : réencoder avec crf 24 (16 à 17 Mo).
- Contrôle qualité : ne jamais laisser défiler un compteur sur des valeurs inventées (22, 38, 39 CHF ; 9,4 W ; 0,61) : afficher « ?? » ou le passage direct. Une promesse (« dans trois ans, lequel… ? ») sans réponse dans les sources : changer la question.
- Tarif ElCom 27,7 ct : médiane, **hors TVA** (déduit : le communiqué ne le dit pas ; EKZ et calculsuisse.ch vont dans ce sens) : l'écrire à l'écran et dans les légendes.
- Images Cloudinary : 42 crédits utilisés sur 50 en novembre (GPT Image 2 en 9:16 : 3 crédits). Personnages frigo et micro-ondes faits avec Z-Image dans le pont.

Production du 06.11 (vidéos de 18 h, 7 au 12.11 : jours 27, 59, 70, 58, 57, 24) — enseignements :
- **Blancs de voix** : une prise Chatterbox (57 s07) contenait 6 s de souffle dans 10,5 s ; Whisper ne le signale pas, seule la mesure RMS du contrôle l'a trouvé. `tools/trim_sil.py <dossier>` raccourcit les blancs : le lancer sur `tts_final` avant `finish.sh` (`SRC=…`) ; il gagne 5 à 15 % de durée et évite la plupart des `--tempo`.
- **Mots** : `len(split)` compte aussi les « l' » et nombres en lettres longs : 170 à 185 mots = 75 s de voix brute. Prononciation Chatterbox : « aïe-fone », « té-vé-a » (sinon Whisper entend TFA), « Èl-Gé », « èl-cé-dé », « F D A ». Certaines prises ajoutent un mot en fin (« Oh, », « Pas, », « Sable, ») : refaire la prise avec une autre graine.
- **Force des affirmations** (contrôle) : FDA = « dans un plat épais » ; 5 % par degré de Que Choisir = réfrigérateur seulement, sur un combiné c'est un maximum (dit « jusqu'à ») ; Purdue ne mesure pas les yeux ; une revue qui lie litres et taux de gens qui rincent : dire les deux chiffres ; « sans taxe » faux si le prix contient autre chose (timbre, recyclage) : « sans TVA » ; un calcul de détaxe n'est qu'un minimum (« au mieux »).
- `render/kit.js` (objet KIT, chargé par render.js) : tampon, cartes, calcul, barres, thermomètre, pièces, horloge, drapeaux, duel, commentaire, personnages frigo et micro-ondes. Une scène fait 110 à 140 lignes. `tools/fake_tl.py NN sortie.json` : timeline d'essai pour regarder la scène avant la voix. `tools/make_cues_auto.py` : repères sonores. Rendu V : 5 min ; A : 7 min.
- Tailles : `tag` et `chip` jamais sous 36 px, c'est le défaut de KIT depuis ce jour.

## 07.11.2026 — Analyse tous les 2 jours n° 1 (13 h 17) : TikTok PAS ENCORE, Instagram PAS ENCORE (nouvelle recette au-dessus de 1 000)
Sources : Buffer `list_posts` avec chiffres (mis à jour le 7.11 à 4 h 40), Metricool (abonnés TikTok), Windsor (Instagram, 7.11). Fenêtre : vidéos de l'autopilote publiées du 5.11 au 7.11, jugées à 18 h d'âge au moins (avant le 6.11 à 19 h 20).
| TikTok (≥ 18 h) | Recette | Durée | Vues | Temps moyen regardé | J'aime | Partages | Comm. |
|---|---|---|---|---|---|---|---|
| 55 charge la nuit (5.11, 20 h 30) | nouvelle (V) | 68 s | **328** | **18,0 s** | 20 | 2 | 1 |
| 21 lave-vaisselle (5.11, 10 h) | ancienne (V) | 23 s | 268 | 6,7 s | 7 | 0 | 0 |
| Aeotec (6.11, 18 h, R) | réel | 20 s | 269 | 6,6 s | 1 | 0 | 0 |
| 23 robot aspirateur (6.11, 10 h) | ancienne (A) | 32 s | 259 | 8,9 s | 2 | 0 | 0 |
| Sleepal (5.11, 18 h, R) | réel | 17 s | 247 | 4,4 s | 3 | 0 | 0 |
Médiane de la fenêtre : 268 vues ; nouvelle recette seule : 328 (une seule vidéo jugée). 60 charge rapide (7.11, 10 h) : chiffres Buffer pas encore à jour (0), rien à conclure. Abonnés TikTok : 76 (6.11), +1 sur la semaine. Une publication « #milestone » du 6.11 à 21 h 58 (47 s, 7 vues) n'est pas de l'autopilote : pas touchée.
| Reels d'essai Instagram | Recette | Vues | Portée | Enreg. |
|---|---|---|---|---|
| 55 charge la nuit (DfW2dtllVSe) | nouvelle | **2 412** | 2 105 | 6 |
| 23 robot aspirateur (DfY8Tvekzit) | ancienne | 1 307 | 1 062 | 1 |
| batterie externe recyclée (DfWXdmnlQq1) | jour 3 | 765 | 617 | 3 |
| 22 (DfWXhlwCu_o) | ancienne | 710 | 571 | 0 |
| gourde recyclée (DfY8T38E_QA) | ancienne | 91 | 80 | 0 |
| premier signal (6 h) : 60 charge rapide (DfbhHVekbbz) | nouvelle | 1 387 | 1 275 | 1 |
| premier signal (6 h) : 27 frigo (DfbhGhajQ6I) | nouvelle | 1 175 | 1 039 | 0 |
Médiane des Reels jugés : 765 → PAS ENCORE. Mais les 3 Reels de la nouvelle recette sont tous au-dessus de 1 000 (2 412 jugé ; 1 387 et 1 175 en 6 h). Stories : Windsor n'en renvoie aucune, **donnée manquante**. Abonnés Instagram : 34 576 (34 573 le 6.11).
Verdict : **TikTok PAS ENCORE** (la nouvelle recette fait 328, dans la bande 300–600 ; la médiane de la fenêtre, 268, vient des anciennes vidéos et des R, déjà abandonnés ; le verdict « ne marche pas » demande aussi « aucun Reel ≥ 1 000 », ce qui n'est pas le cas). **Instagram PAS ENCORE, en nette hausse** : on ne change rien sur Instagram.
Pourquoi : la meilleure vidéo des deux réseaux est la même (55). Sur TikTok, les gens regardent 18 s sur 68 (26 %) ; les 2 seules vidéos TikTok sorties au-dessus de 600 (jours 1 et 3) duraient 37 et 40 s. Metricool (meilleures heures, 8–9.11) met déjà 10 h et 18 h en tête : l'heure n'est pas le levier.
Décision (une seule chose changée, TikTok seulement) : **durée**. Les 4 vidéos TikTok des 8 et 9.11 passent en version courte de 50 à 53 s (37 : 53,0 s ; 59 : 49,7 ; 32 : 52,2 ; 70 : 50,5), en retirant des phrases entières (bonus, 2e chiffre, retour au duel), sans changer ni l'accroche, ni la légende, ni l'heure. Instagram (Stories et Reels d'essai) garde les versions longues. À juger à l'analyse du 9.11 (37 et 32) et du 11.11 (59 et 70) : temps moyen regardé et vues contre la vidéo 55 (328 vues, 18 s) et 60.
Production :
- `tools/tk_short.py NN i,j,k` : retire des phrases (indices de `studio/timeline.json`), coupe au milieu des blancs, fondu son 40 ms ; `days/dayNN/tk_cuts.json` garde la liste. Contrôle par un agent neuf : faits et son OK, mais 1 à 3 images de la phrase retirée (fondu de sortie, sous-titre suivant) apparaissaient après chaque raccord. Correction : l'image s'arrête à la fin de la voix et reste figée jusqu'au raccord + 0,15 s (le son ne change pas). Planche revérifiée : plus aucune image ni sous-titre de phrase retirée.
- Whisper (pont) : textes conformes, aucun mot incertain ; il n'entend pas les lettres seules « G » et « C » (classes énergie) ni « Èl-Gé », déjà le cas dans les versions longues contrôlées le 06.11 (affichées à l'écran).
- Cloudinary : envoi direct refusé par le proxy (api.cloudinary.com) ; `upload-asset` depuis raw.githubusercontent (commit be41ca9) marche. Buffer : `edit_post` (vidéo seule, légende, titre et isAiGenerated gardés).
- Dans ffmpeg, plusieurs `trim` sur la même entrée tuent le processus (mémoire) : une entrée `-ss/-to` par passage.

## 09.11.2026 — Analyse tous les 2 jours n° 2 (13 h 17) : TikTok NE MARCHE PAS (275), Instagram ÇA MARCHE (1 514)
Sources : Buffer `list_posts` avec chiffres (mis à jour le 9.11 à 12 h 42), Metricool (abonnés TikTok), Windsor (Instagram, 9.11). Fenêtre : vidéos publiées depuis l'analyse du 7.11 (7.11 → 9.11), jugées à 18 h d'âge au moins.
| TikTok (≥ 18 h) | Version | Durée | Vues | Temps moyen regardé | J'aime | Partages | Comm. |
|---|---|---|---|---|---|---|---|
| 37 linge au salon (8.11, 10 h) | courte | 53 s | **323** | 16,7 s | 13 | 0 | 1 |
| 60 charge rapide (7.11, 10 h) | longue | 69 s | 275 | 16,2 s | 21 | 0 | 0 |
| 59 veille télé (8.11, 18 h) | courte | 50 s | 275 | 16,1 s | 10 | 0 | 0 |
| 27 frigo, A (7.11, 18 h) | longue | 64 s | 251 | 14,1 s | 10 | 0 | 0 |
Médiane : **275** (< 300). Premier signal : 32 lave-linge (9.11, 10 h, 3 h 40) : 84 vues, 13,2 s. Pour rappel, 55 : 345 vues, 17,4 s (mis à jour). Abonnés TikTok : 76 (dernier chiffre Metricool, 7.11 ; rien pour le 8 et le 9 : **donnée manquante**). La publication « #milestone » (6.11, 86 vues) n'est pas de l'autopilote : pas touchée.
| Reels d'essai (≥ 18 h) | Vues | Portée | Partages | Enreg. |
|---|---|---|---|---|
| 37 linge au salon (DfeGAs4Fm8R) | **2 492** | 2 105 | 9 | 4 |
| 60 charge rapide (DfbhHVekbbz) | 1 558 | 1 437 | 0 | 2 |
| 59 veille télé (DfeGBBFCGBN) | 1 470 | 1 262 | 5 | 5 |
| 27 frigo (DfbhGhajQ6I) | 1 294 | 1 147 | 0 | 0 |
| premier signal (6 h) : 70 Suisse/France iPhone (Dfgrd0DFMso) | 1 598 | 1 455 | 2 | 3 |
| premier signal (6 h) : 32 lave-linge, A (Dfgrf9KFHur) | 410 | 363 | 1 | 0 |
Médiane des Reels jugés : **1 514** (≥ 1 000). Les 4 Reels jugés passent tous 1 000. Stories : Windsor n'en renvoie aucune, **donnée manquante**. Abonnés Instagram : 34 560 (34 576 le 7.11, −16).
Verdict : **Instagram ÇA MARCHE** (médiane 1 514). **TikTok, pris seul, NE MARCHE PAS** (275 < 300 ; la clause « aucun Reel ≥ 1 000 » n'est pas remplie, mais c'est Instagram qui répond, pas TikTok : on applique « garder ce qui marche sur le réseau qui répond, changer les leviers de l'autre »).
Pourquoi : la même vidéo fait 1 300 à 2 500 vues en Reel d'essai et 250 à 345 sur TikTok. Sur TikTok, toutes les vidéos s'arrêtent au premier groupe test (≈ 250–345), quelle que soit la durée : le test du 7.11 (50–53 s au lieu de 64–69 s) n'a rien changé aux vues (323 et 275 contre 345 et 275) ni au temps regardé (16,7 et 16,1 s contre 17,4 et 16,2 s), seulement la part regardée (31 % contre 25 %). La nouvelle recette a triplé le temps regardé (6–9 s → 14–17 s) et les j'aime (1–7 → 10–21), sans débloquer la 2e vague. Seules vidéos TikTok jamais passées au-dessus de 600 : jours 1 et 3 (1 013 et 785 vues), 37–40 s, le chiffre et la réponse dès les 4 premières secondes (« Non. » + contre-pied). La recette actuelle garde la réponse pour le milieu (suspense), ce qui marche sur Instagram mais pas sur TikTok. Format A plus faible sur les deux réseaux (frigo 251 et 1 294 ; lave-linge 410 en 6 h contre 1 598 pour une V à la même heure).
vidIQ : recherche d'outliers impossible (plus de crédits gratuits) ; décision tirée de nos propres chiffres.
Décision :
1. **Instagram : on garde tout** (recette, versions longues, Stories, Reels d'essai).
2. **Partie 2 du jour 37** (2 492 vues en Reel) : **jour 74 « linge au salon + déshumidificateur »**, mardi 10.11 à 18 h, à la place du jour 58 (micro-ondes, format A, statut « remplacée », vidéo gardée pour plus tard). Faits : fiche Stadler Form Albert (270 W, 20 L/24 h dès 22 °C et 70 %), Q-Wash/ADEME (2 L), ElCom (27,7 ct hors TVA), OFSP (30–50 %), TCS ; calcul « au mieux » 2 h 24 → 0,648 kWh → ≈ 18 ct. TikTok + Story (Buffer, mêmes publications modifiées) et Reel d'essai (reels_queue.json, 10.11 19 h).
3. **TikTok : nouvelle idée testée sur les 4 créneaux des 10 et 11.11 : « réponse d'abord »**. Même vidéo qu'Instagram, phrases réordonnées : le duel (1–2 phrases), puis tout de suite la phrase-réponse chiffrée (avant 8 s), puis l'explication, la surprise, la question, « abonne-toi » ; 42 à 59 s. 56 box (10.11, 10 h) 42,1 s ; 74 (10.11, 18 h) 51,6 s ; 71 Suisse/France kWh (11.11, 10 h) 59,2 s ; 57 vaisselle (11.11, 18 h) 44,3 s. Légendes, titres, heures et couvertures inchangés (une seule chose change). À juger le 11.11 (56 et 74, premier signal) et le 13.11 (les 4) contre la médiane 275 et le temps regardé 16 s.
Production :
- `tools/tk_reorder.py NN i,j,k[,n@fin]` : réordonne des phrases entières ; `n@65.1` coupe la dernière phrase (garder « Abonne-toi » seul) et fige l'écran de fin sans la carte d'annonce, sous-titre masqué, « Abonne-toi ! » écrit (vidéo 56 : son micro-ondes n'est plus au plan).
- **Défaut trouvé par le contrôle : 0,15 s de silence au 1er raccord et tout le son décalé de 0,15 s après** (le morceau d'image 0 durait 0,15 s de plus que son son ; concat ajoute un blanc au son). Corrigé dans tk_reorder.py (chaque morceau d'image dure exactement comme son son ; image figée 0,15 s au début du morceau). **`tk_short.py` a le même défaut : les versions courtes 37 et 59 (déjà publiées) et 32 et 70 (9.11) en souffrent** ; ne plus utiliser tk_short.py sans le corriger.
- Contrôle (2 agents neufs) : 71 réordonnée avait perdu la TVA (27,7 ct affichés, 31 CHF calculés avec 29,9 ct) et l'explication de « 8 CHF abonnement réparti » : segments 3, 8 et 11 remis. 74 : « tarif médium » entendu par Whisper → nouvelle prise s09 (graine 11) ; fin « Lui paie au mieux dix-huit centimes, hors TVA » (prise s15 nouvelle) ; tampon « AU MIEUX · HORS TVA » ; plus de compteur 0,0 → 2 L. Petits trous de son de 5 à 30 ms aux raccords (mineur) : à lisser avec un fondu croisé la prochaine fois.


## 12.11.2026 — Reels d'essai à 24 h : le sujet compte plus que la longueur de l'accroche
Source : vidIQ `vidiq_instagram_owner_insights` (mode reels), relevé le 12.11 à 17 h. Chiffres à vie au moment du relevé.
| Reel d'essai | Publié | Vues | J'aime | Envois | Enreg. | Passages | Regardé |
|---|---|---|---|---|---|---|---|
| 24 mode sombre (DfoZQIBDky-) | 12.11, 7 h 19 | **1 179** | 31 | 3 | 1 | 36,9 % | 27,6 % |
| 62 douche ou bain (DfoZO-miGBX) | 12.11, 7 h 19 | 192 | 0 | 0 | 0 | 44,5 % | 14,4 % |
| 71 machine à laver CH/FR (Dfmyk5_iP4L) | 11.11, 16 h 22 | **1 224** | 10 | 0 | 1 | 45,2 % | 28,5 % |
| 57 lave-vaisselle (DfmyiPjCkTL) | 11.11, 16 h 22 | 228 | 2 | 0 | 0 | 53,5 % | 11,2 % |
Abonnés Instagram : 34 548 (34 562 le 11.11, −14). Aucune donnée d'abonnés par Reel.

Constats :
1. **Deux paires publiées à la même minute, même format « duel », et dans les deux le sujet d'eau perd par 5 à 6** :
   douche 192 contre mode sombre 1 179 ; lave-vaisselle 228 contre machine à laver 1 224. Seulement 2 paires : hypothèse, pas règle.
2. **La part de passages départage les Reels** (15 Reels « chiffres en francs ») : les 6 à 37 % ou moins ont tous dépassé
   1 100 vues ; sur les 6 à 44 % ou plus, 5 sont restés à 750 vues ou moins (exception : 71, 1 224 vues à 45,2 %).
3. **La longueur de la première phrase n'explique rien** : 60 charge rapide, 6 mots dits en 2,7 s → 30,5 % ;
   59 veille télé, 15 mots en 4,6 s → 30,0 % ; 56 box, 8 mots en 2,4 s → 46,6 % ; 57 lave-vaisselle, 15 mots en 6,2 s → 53,5 %.
   (Mots de la phrase s01 de `draft.json`, minutage `asr/out`.)
4. Seul 24 a des envois (3) : légende « Envoie-la à ton collègue qui jure que le mode sombre sauve sa batterie », sur un mythe connu.
Décision : test « sujets d'eau », point 7 du bloc du 11.11 dans RUNBOOK.md. Rien d'autre ne change.

## 13.11.2026 — Bilan de S2 (6.11 → 12.11) et bilan de la recette du 05.11 : ROUGE ; TikTok change de type de sujet
Sources : Buffer `list_posts` avec chiffres (mis à jour le 12.11 à 9 h 45), Metricool (vues, durées, abonnés TikTok jusqu'au 10.11), Windsor (Instagram, 13.11). vidIQ : plus de crédits (recherche de tendances impossible, **donnée manquante**).
| TikTok, nouvelle recette (≥ 18 h) | Version | Durée | Vues | Regardé | J'aime | Comm. |
|---|---|---|---|---|---|---|
| 55 charge la nuit (5.11) | longue | 68 s | **356** | 17,5 s | 20 | 1 (2 partages) |
| 37 linge au salon (8.11) | courte | 53 s | 326 | 16,6 s | 13 | 2 |
| 59 veille télé (8.11) | courte | 49 s | 298 | 15,8 s | 11 | 0 |
| 60 charge rapide (7.11) | longue | 68 s | 275 | 16,2 s | 21 | 0 |
| 56 box (10.11) | réponse d'abord | 42 s | 269 | 9,8 s | 6 | 0 |
| 74 déshumidificateur (10.11) | réponse d'abord | 51 s | 268 | 9,2 s | 7 | 0 |
| 71 kWh CH/FR (11.11) | réponse d'abord | 59 s | 267 | 10,4 s | 9 | 0 |
| 57 vaisselle (11.11) | réponse d'abord | 44 s | 260 | 6,6 s | 5 | 0 |
| 70 iPhone CH/FR (9.11) | courte | 50 s | 259 | 15,1 s | 11 | 0 |
| 27 frigo, A (7.11) | longue | 63 s | 252 | 14,1 s | 10 | 0 |
| 32 lave-linge, A (9.11) | courte | 52 s | 240 | 14,3 s | 6 | 0 |
Médiane de la recette : **268** (avant : ≈ 265) ; 0 sur 11 au-dessus de 400 ; rétention 24 % ; temps regardé moyen 13,2 s (avant : 3–11 s).
Semaine S2 (12 vidéos du 6.11 au 11.11, avec 23 et Aeotec) : médiane 267,5 ; abonnés 75 → 79 (+4, jusqu'au 10.11) ; 2 commentaires, 0 partage. Note R1 : min(267,5/600 ; 4/60) = 0,07 → **ROUGE**. 12.11 (62 et 24) : pas encore de chiffres.
- Par format : V 269 (9), A 246 (2). Instagram : A 1 152 et 1 295 contre V 1 487 de médiane. A plus faible sur les deux réseaux, 2e semaine de suite.
- Par heure : 10 h et 18 h au même niveau (rien à conclure).
- « Réponse d'abord » (10–11.11) : même vues (260–269) et temps regardé plus court (9 s contre 15,6 s) : **échec**, abandonné.
- 3 meilleures TikTok : 55 (question « ça abîme la batterie ? », mythe sur le téléphone, 68 s), 37 (duel linge, 53 s), 59 (veille télé, 49 s). 3 moins bonnes : 32 (A, lave-linge), 27 (A, frigo), 70 (Suisse/France). Écart de 116 vues : toutes s'arrêtent au premier groupe test.
- Publications qui ne viennent pas de l'autopilote : « #milestone » (6.11, 86 vues) et « J'ai créé mon premier jeu… Fletch » (12.11, 18 h 30) : pas touchées.
| Reels d'essai de S2 | Vues | Portée | Partages | Enreg. |
|---|---|---|---|---|
| 37 linge au salon | **2 537** | 2 145 | 9 | 4 |
| 70 iPhone CH/FR | **2 174** | 1 995 | 2 | 4 |
| 74 déshumidificateur | 1 742 | 1 541 | 1 | 3 |
| 60 charge rapide | 1 559 | 1 438 | 0 | 2 |
| 59 veille télé | 1 487 | 1 278 | 5 | 5 |
| 23 robot aspirateur (ancienne) | 1 310 | 1 065 | 0 | 1 |
| 27 frigo (A) | 1 295 | 1 148 | 0 | 0 |
| 24 mode sombre | 1 229 | 1 061 | 3 | 1 |
| 71 kWh CH/FR | 1 227 | 1 073 | 0 | 1 |
| 32 lave-linge (A) | 1 152 | 1 054 | 1 | 1 |
| 56 box | 352 | 321 | 0 | 1 |
| 57 lave-vaisselle (eau) | 228 | 201 | 0 | 0 |
| 62 douche/bain (eau) | 206 | 196 | 0 | 0 |
Médiane : 1 295 (recette seule 1 262), 10 sur 13 ≥ 1 000. Abonnés Instagram : 34 573 (6.11) → 34 550 (13.11) ; 4 à 9 nouveaux par jour, pas de hausse visible. Stories : **donnée manquante**.

Constaté :
1. La recette a doublé le temps regardé sur TikTok, sans jamais débloquer la 2e vague : sur TikTok, 22 vidéos de l'autopilote d'affilée sont restées entre 240 et 356 vues, quels que soient la durée (42–69 s), l'ordre (suspense ou réponse d'abord), l'heure et le format.
2. Les 2 seules vidéos TikTok jamais passées au-dessus de 600 (jours 1 et 3) sont les seules « chiffre de la boîte » d'un produit qu'on achète (robot tondeuse 45 %, batterie 20 000 mAh). Depuis le 05.11, aucun créneau n'a refait ce type de sujet : tous étaient des habitudes en francs.
3. Instagram répond à la recette (≈ 1 300 vues) mais pas aux sujets d'eau (2 sur 2 sous un tiers de leur paire) : plus aucun sujet d'eau.
Hypothèse à tester (S3) : sur TikTok, le type de sujet « chiffre de la boîte d'un produit qu'on achète » (recherche, intention d'achat avant le Black Friday) passe mieux que les habitudes en francs.
Décision (autonomie, point 5 du bloc du 05.11) : Instagram inchangé ; TikTok : 10 h = « chiffre de la boîte » 40–50 s (image 0 : produit + chiffre de la boîte + « ≠ » ou « ? » ; phrase 1 : le chiffre en question ; phrase 2 : « Non. » + contre-pied), 18 h = vérité du quotidien en francs. Paires de Reels à la même minute : comparaison propre sur Instagram aussi. Jugement les 15, 17 et 20.11. Point 2 du bloc du 11.11 (fin Instagram « ABONNE-TOI » de 2 s pour les jours impairs) : pas fait ce matin faute de temps ; on garde la coupe actuelle et la légende « abonnement » les jours impairs.

Production du 13.11 (vidéos de 10 h, 13 au 19.11 : jours 25, 73, 49, 42, 52, 40, 50) — enseignements :
- **Pont GitHub : ne jamais pousser un commit `[skip-bridge]` pendant qu'un passage non-skip attend** : la file de concurrence remplace le passage en attente par le nouveau, qui ne fait rien (voix des 6 vidéos annulées une fois, le passage d'avant ne voyait que le jour 25). Quand un passage attend, pousser seulement des commits sans `[skip-bridge]`. Les commits du pont lui-même ne relancent rien.
- Faits et scripts préparés par 2 agents en parallèle (3 vidéos chacun), contrôle par des agents neufs (2 vidéos chacun), Whisper sur chaque version : 13 reprises de phrases au total (mots ajoutés en fin de phrase, « SuisseEnergie » entendu « Tu s'énergies », « ATM » → écrire « a-té-èm », « TVA » → « té-vé-a », Wi-Fi → « ouaï-faï », « Pixel neuf A de Google » entendu « 9 à 2 »).
- Marques dont Marcio a reçu des produits (r_queue.json) : Apple, Samsung, Dyson, iRobot, Dreame, Philips, Kärcher… Les exemples de produits ont été pris chez LG, Xiaomi, Honor, Bosch, Garmin, Casio, Anker, Google, Nintendo.
- Les contrôleurs relèvent souvent : tag de moins de 36 px trop large (> 900 px), « exemple » oublié sur un écran qui reprend un chiffre d'exemple, légende qui généralise un fait sourcé sur un seul modèle, #blackfriday hors sujet.
- Point 2 du bloc du 11.11 (fin Instagram de 2 s « ABONNE-TOI » les jours impairs) : pas fait, faute de temps ; légende « abonnement » les jours impairs seulement.

Production du 13.11 (après-midi, vidéos de 18 h, 13 au 19.11 : jours 58, 34, 61, 72, 28, 29, 75) — enseignements :
- Jour 58 (fait le 6.11, jamais publié) : seule la fin changée (prise day58cta), voix refaite avec `merge_voice.py 58 b c cta` puis `SRC=… finish.sh 58 A` ; vidéos A de 69 s = 164 Mo à la sortie : toujours réencoder en crf 24 avant `git push` (GitHub refuse > 100 Mo).
- Faits, scripts et scènes préparés par 3 agents en parallèle (2 vidéos chacun, 20 min) pendant que le pont faisait les voix ; 3 agents de contrôle neufs (2 vidéos chacun).
- Le contrôle a trouvé : une conclusion non sourcée (Wi-Fi « 10 fois plus de puissance permise et il traverse quand même moins bien » : la source compare à puissance égale) ; un verdict sur un effet du mode avion qu'aucune source ne chiffre ; un règlement abrogé (244/2009) présenté comme actuel ; des valeurs dérivées d'un exemple (8 h par nuit) sans « exemple » ; « au moins 7 fr. 50 » sans la condition (batterie vidée chaque jour). Corrigés avant publication.
- Whisper : une prise Chatterbox de 23 s pour une phrase de 13 mots (fin hallucinée qui répète la phrase) : contrôler la durée de chaque prise (secondes par mot > 0,75 = suspect) avant de monter. Mal dits : « Xiaomi » (entendu « Kaomiss » ; phrase réécrite sans la marque), « Asus » (« l'assu » ; remplacé par « un fabricant »), « elle-eu-dé » (« LUD » ; « èl-eu-dé » donne « LED »), « éteins-moi » (« étais-moi »).
- Pont : la tâche de midi a poussé des commits `[skip-bridge]` pendant qu'un passage attendait : passage annulé (vu avec `actions_list`), relancé par un commit vide sans `[skip-bridge]`.
- Cloudinary, Buffer et Google Docs (connecteurs) en panne de 14 h 30 à 16 h 40 (502/503) : URLs GitHub raw provisoires et drapeau `cloudinary_a_faire`, reprise programmée 40 min plus tard (send_later), tout rattrapé ensuite. Buffer plein (10 par canal) après le jour 72 : 28, 29, 75 « prêts » pour la tâche de 7 h 13.
- Point 2 du bloc du 11.11 (fin Instagram « ABONNE-TOI » de 2 s) : pas fait, faute de temps ; légende « abonnement » les jours impairs.
- Jour 29 : la réponse (2,4 GHz) tombe à 11 s au lieu du milieu (relevé par le contrôle) ; laissé tel quel faute de temps : à comparer au bilan.

## 15.11.2026 — Analyse tous les 2 jours n° 3 (13 h 17) : TikTok NE MARCHE PAS (247,5), Instagram ÇA MARCHE (1 327)
Sources : Buffer `list_posts` avec chiffres (mis à jour le 15.11 à 5 h 48 UTC), Metricool (vues TikTok du 15.11, abonnés jusqu'au 14.11), Windsor (Instagram, 15.11 vers 13 h). Fenêtre : vidéos de l'autopilote publiées depuis le bilan du 13.11 (5 h 37).
| TikTok (≥ 18 h) | Type | Durée | Vues | Regardé | J'aime | Comm. | Partages |
|---|---|---|---|---|---|---|---|
| 25 chauffage −1 °C (13.11, 10 h) | quotidien en francs (exception) | 69 s | 257 | 12,1 s | 4 | 0 | 0 |
| 73 Switch 2 CH/FR (14.11, 10 h) | Suisse/France (exception, partie 2 du 70) | 69 s | 252 | 16,5 s | 15 | 1 | 0 |
| 34 mode avion (14.11, 18 h) | quotidien en francs | 69 s | 242–243 | 10,6 s | 9 | 2 | 0 |
| 58 micro-ondes, A (13.11, 18 h) | quotidien en francs | 69 s | **1** | 6 s | 1 | 0 | 1 |
Médiane : **247,5** (252 sans le jour 58). Premier signal : 49 TV 65 pouces (15.11, 10 h, 1er vrai « chiffre de la boîte » de S3, 57 s) : 205 vues après 4 h (Metricool), temps regardé pas encore disponible.
- **Jour 58 : 1 vue en 44 h** (Buffer et Metricool d'accord). Jamais vu jusqu'ici (plancher habituel ≈ 240) : la vidéo n'a pas été montrée, même au premier groupe test. Cause inconnue (**donnée manquante** : TikTok Studio inaccessible d'ici). Format A, personnages IA, `isAiGenerated` true comme les autres A (27 et 32 : ≈ 250). À surveiller sur le jour 28 (A, 17.11, 18 h).
- Abonnés TikTok : 79 (12.11) → 80 (13.11) → 80 (14.11).
| Reels d'essai (≥ 18 h) | Vues | Portée | Partages | Enreg. | Appel |
|---|---|---|---|---|---|
| 73 Switch 2 CH/FR | **1 451** | 1 324 | 0 | 1 | envoi |
| 34 mode avion | 1 352 | 1 191 | 0 | 1 | envoi |
| 25 chauffage | 1 302 | 1 174 | 2 | 1 | abonnement |
| 58 micro-ondes (A) | 779 | 703 | 0 | 0 | abonnement |
Médiane : **1 327** ; 3 sur 4 ≥ 1 000 ; aucun ≥ 2 000 (pas de partie 2). Premier signal (7 h, publiés à la même minute) : 49 TV 65 pouces 1 257, 61 LED (A) 310. Abonnés Instagram : 34 550 (13.11) → 34 505 (15.11). Stories : **donnée manquante**.
- Publication de Marcio (pas de l'autopilote, pas touchée) : Reel PURE Evoke One (15.11) à 12 821 vues en 4 h, avec une portée de 152 ; sa version courte : 147 vues.

Constaté :
1. TikTok : 26 vidéos de l'autopilote d'affilée entre 240 et 356 vues (hors jour 58). Le test S3 décidé le 13.11 (10 h « chiffre de la boîte », 18 h « quotidien en francs ») n'a encore qu'un seul vrai « chiffre de la boîte » publié (49, 4 h), les 13 et 14.11 à 10 h étant des exceptions annoncées.
2. Instagram : le format A est encore le plus faible (58 : 779 ; 61 : 310 en premier signal, contre 1 257 pour la vidéo V publiée à la même minute). 3e semaine de suite.
Décision (point 7 du bloc du 05.11, « une seule nouvelle idée testée à la fois ») : TikTok ne marche pas, mais la nouvelle idée est déjà en test depuis le 13.11 et ses vidéos tombent justement sur les 2 jours suivants (42 Mpx le 16.11 et 52 aspirateur le 17.11 à 10 h, contre 72 Netflix et 28 couvercle à 18 h). En lancer une autre maintenant mélangerait deux tests : **on ne remplace rien**, jugement du type de sujet à l'analyse du 17.11 (premier signal) et au bilan du 20.11. Instagram inchangé. Aucune partie 2 (aucune vidéo ≥ 600 TikTok ou ≥ 2 000 Instagram). À noter pour le bilan du 20.11 : le format A (4 créneaux de 18 h en S3) fait moins bien sur Instagram, et le jour 58 n'a pas été diffusé sur TikTok.

## 17.11.2026 — Analyse tous les 2 jours n° 4 (13 h 17) : TikTok NE MARCHE PAS (255,5), Instagram en chute (226)
Sources : Buffer `list_posts` avec chiffres (mis à jour le 17.11 à 10 h 06 UTC), Metricool (abonnés TikTok), Windsor (Instagram, 17.11 vers 13 h 20). Fenêtre : vidéos publiées depuis l'analyse du 15.11 (13 h 17), plus le jour 49 (premier signal du 15.11).
| TikTok (≥ 18 h) | Type | Durée | Vues | Regardé | J'aime | Comm. | Partages |
|---|---|---|---|---|---|---|---|
| 49 TV 65 pouces (15.11, 10 h) | chiffre de la boîte | 57 s | 253 | 12,1 s | 16 | 2 | 0 |
| 61 LED la nuit, A (15.11, 18 h) | quotidien en francs | 69 s | 271 | 9,7 s | 5 | 0 | 0 |
| 42 200 Mpx (16.11, 10 h) | chiffre de la boîte | 56 s | 247 | 8,3 s | 2 | 0 | 0 |
| 72 Netflix CH/FR (16.11, 18 h) | Suisse/France | 69 s | 258 | 6,0 s | 6 | 0 | 0 |
Médiane : **255,5**. Premier signal : 52 aspirateur (17.11, 10 h) 77 vues en 4 h. Abonnés TikTok : 80 (16.11), inchangé.
- Test S3 par type de sujet : « chiffre de la boîte » 253 et 247 (médiane 250) contre « quotidien / Suisse-France » 271 et 258 (264,5). **Aucune différence** : 30 vidéos d'affilée entre 240 et 356 vues, quel que soit le sujet.
| Reels d'essai (≥ 18 h) | Vues | Portée | Partages | Enreg. |
|---|---|---|---|---|
| 49 TV 65 pouces | **1 319** | 1 205 | 0 | 1 |
| 61 LED (A) | 333 | 315 | 1 | 0 |
| 42 200 Mpx | 119 | 109 | 0 | 0 |
| 72 Netflix | **1** | 1 | 0 | 0 |
Médiane : **226** (1 327 au 15.11). Premier signal (6 h) : 52 aspirateur 119, 28 couvercle (A) 149. Abonnés Instagram : 34 505 (15.11) → 34 540. Stories : **donnée manquante**.
- **Chute brutale depuis le 16.11** : les 4 Reels d'essai publiés les 16 et 17.11 font 1, 119, 119 et 149, tous sujets confondus, alors que la même recette faisait 1 000 à 1 450 jusqu'au 15.11. Le jour 72 (Netflix) n'a pas été diffusé (1 vue), comme le jour 58 sur TikTok. Au même moment, le compte publie beaucoup plus de Reels par jour : Reels de Marcio (PURE, échiquier, Dual : 9 800 à 13 500 vues pour une portée de 150 à 310), ses reprises en Reels d'essai (5 par jour depuis le 16.11, 20 à 122 vues) et 2 Reels « Fletch » le 17.11. Lien possible, **pas prouvé** (aucune donnée Instagram sur la cause).
- Publications qui ne viennent pas de l'autopilote, pas touchées : TikTok « Fletch » programmé dans Buffer le 18.11 à 19 h 45 ; Reels de Marcio ci-dessus.

Verdict : **TikTok NE MARCHE PAS** (255,5). **Instagram en chute** : médiane 226 (sous 300), mais un Reel ≥ 1 000 (49), donc le cas « ne marche pas » des règles n'est pas rempli.
Décision :
1. **TikTok, nouvelle idée : la longueur des 2 seules vidéos sorties.** Les jours 1 et 3 (1 013 et 785 vues) duraient 37 et 40 s ; depuis, toutes les vidéos font 50 à 69 s (la coupe à 50–53 s du 7.11 n'avait rien changé). Les 3 vidéos V des 18 et 19.11 passent en version courte par `tools/tk_short.py` (phrases entières retirées, accroche, chiffre, verdict, question et « abonne-toi » gardés) : **40 montre 39,4 s** (retirées 4, 5, 7, 10), **29 Wi-Fi 39,0 s** (1, 6, 7, 8, 9, 13), **50 batterie 47,1 s** (9, 10 ; la chaîne de calcul exige le reste). **75 robot (A) reste longue** : sans la veille de la station, la comparaison robot/traîneau devenait trompeuse ; elle sert de témoin. Légendes, titres, heures, couverture et `isAiGenerated` inchangés ; Stories et Reels d'essai gardent la version longue.
2. **Instagram : rien changé dans le contenu.** La chute touche tous les sujets d'un coup, le même jour, avec une recette qui marchait depuis 3 semaines : changer la recette maintenant mélangerait les causes. Jugement le 19.11 (Reels 40, 29, 50, 75).
3. Aucune partie 2 (aucune vidéo ≥ 600 TikTok ni ≥ 2 000 Instagram). vidIQ sans crédits : décision tirée de nos chiffres.
Production :
- Contrôle par un agent neuf (planches autour de chaque raccord, image 0, logique du texte) : 3 × OK ; « 2,4 GHz » de l'image 0 du jour 29 frôle la zone droite de quelques pixels (déjà ainsi dans la version longue).
- Whisper (pont, commit 5116187) : textes conformes ; mêmes approximations que les versions longues (« Kaomi », « Perdict », « J'ai Google »), affichées juste à l'écran.
- Cloudinary `upload-asset` depuis raw.githubusercontent (curl vers res.cloudinary.com refusé par le proxy, 403) ; Buffer `edit_post` sur 6af6b071… (40), 6afa9f97… (29), 6af6b4fd… (50).

## 19.11.2026 — Analyse tous les 2 jours n° 5 (13 h 17) : TikTok NE MARCHE PAS (247), Instagram NE MARCHE PAS (213)
Sources : Buffer `list_posts` avec chiffres (mis à jour le 19.11 à 1 h 52 UTC), Metricool (en retard : abonnés jusqu'au 16.11 seulement, vues du 17.11 seulement), Windsor (Instagram, 19.11 vers 13 h 30). vidIQ : plus de crédits (**donnée manquante** pour les tendances). Fenêtre : vidéos publiées depuis l'analyse du 17.11, plus le jour 52 (premier signal du 17.11).
| TikTok (≥ 18 h) | Type | Durée | Vues | Regardé | J'aime | Comm. | Partages |
|---|---|---|---|---|---|---|---|
| 52 aspirateur 60 min (17.11, 10 h) | chiffre de la boîte | 57 s | 237 | 10,5 s | 9 | 0 | 0 |
| 28 couvercle, A (17.11, 18 h) | quotidien en francs | 69 s | 254 | 5,9 s | 8 | 0 | 0 |
| 40 montre 50 m (18.11, 10 h) | chiffre de la boîte, **courte** | 39,6 s | 253 | 10,7 s | 6 | 0 | 0 |
| 29 Wi-Fi (18.11, 18 h) | quotidien, **courte** | 39,1 s | 241 | 10,3 s | 7 | 0 | 0 |
Médiane : **247**. Versions courtes (253 et 241) : aucun effet. 50 batterie courte (19.11, 10 h) : pas encore de chiffres. Abonnés : 80 (dernier relevé, 16.11).
- Hors autopilote (pas touchées) : GTA 6 jour 90 (texte, 12 s) 234 vues, 4,3 s ; GTA 6 jour 91 (minuit) 1 vue au relevé de 1 h 52 ; clips « Tomo » (vidéo d'un autre créateur, campagne payée) 215 et 247 ; Fletch 238. **Tout le compte plafonne au même palier**, même avec le sujet le plus recherché du jour (GTA 6).
| Reels d'essai (≥ 18 h) | Vues | Portée | Partages | Enreg. |
|---|---|---|---|---|
| 29 Wi-Fi | **631** | 577 | 0 | 1 |
| 40 montre | 265 | 241 | 0 | 1 |
| 28 couvercle (A) | 161 | 144 | 0 | 0 |
| 52 aspirateur | 126 | 119 | 0 | 0 |
Médiane : **213** ; aucun ≥ 1 000. Premier signal (6 h) : 50 batterie 136, 75 robot 134. Stories : **donnée manquante**.
- Depuis le 16.11, **tous** les nouveaux Reels du compte ont une portée de 43 à 363 : reprises de Marcio en Reels d'essai (102–123), Fletch (104–119), clips Tomo republiés aussi sur Instagram (43 et 113), Reels de Marcio (99–363 de portée). La baisse est au niveau du compte, pas du contenu de l'autopilote. Hypothèse (**pas prouvée**) : le compte publie depuis le 16.11 beaucoup de Reels par jour, dont des contenus déjà publiés (reprises) et la vidéo d'un autre créateur (Tomo) ; le Centre d'aide d'Instagram dit que les contenus non originaux et déjà partagés sont moins recommandés.

Verdict : **TikTok ÇA NE MARCHE PAS** (247), **Instagram ÇA NE MARCHE PAS** (213, aucun Reel ≥ 1 000).
Décision :
1. **TikTok, nouvelle stratégie : le carrousel photo** (jamais testé ; autre format de diffusion, pas de voix). 1er essai **ce soir à 18 h** : la publication Buffer du jour 75 (6afbf11e…) passe de la vidéo de 69 s à 8 images (même sujet, mêmes faits de facts.md, `tools/carousel75.py`), contrôlée par un agent neuf (OK ; corrections cosmétiques facultatives non faites). Puis les 4 créneaux TikTok des 20 et 21.11 (bloc du 19.11 de RUNBOOK.md). Jugement les 21 et 23.11.
   - Buffer a accepté `edit_post` vidéo → images ; `isAiGenerated` est resté à true ; la légende dit « image du robot générée par IA ».
2. **Instagram : contenu inchangé** (la cause touche tous les Reels du compte) ; Story et Reel d'essai du jour 75 restent la vidéo. Hypothèse signalée à Marcio (reprises en série et clips d'un autre créateur), sans rien toucher à ses publications.
3. Aucune partie 2 (aucune vidéo ≥ 600 TikTok ni ≥ 2 000 Instagram).
4. Règle « jamais republier la vidéo d'un autre créateur » : les 2 clips Tomo du 18.11 (TikTok et Instagram) ne viennent pas de cette tâche ; notés ici, pas touchés.

## 20.11.2026 — Bilan de S3 (13.11 → 19.11) : ROUGE ; format A abandonné, test carrousel maintenu
Sources : Buffer `list_posts` avec chiffres (mis à jour le 20.11 à 0 h 53 UTC), Metricool (abonnés TikTok jusqu'au 18.11), Windsor (Reels Instagram et abonnés, 20.11 vers 5 h 50). vidIQ : pas utilisé (plus de crédits aux analyses précédentes ; **donnée manquante** pour les tendances). Stories Instagram : Windsor ne les renvoie pas (**donnée manquante**).
| TikTok S3 | Type | Format | Vues | Regardé |
|---|---|---|---|---|
| 61 LED la nuit (15.11, 18 h) | quotidien | A | **273** | 9,7 s |
| 72 Netflix CH/FR (16.11, 18 h) | Suisse/France | V | 262 | 5,9 s |
| 25 chauffage (13.11, 10 h) | quotidien | V | 259 | 12,0 s |
| 49 TV 65 pouces (15.11, 10 h) | boîte | V | 257 | 11,8 s |
| 28 couvercle (17.11, 18 h) | quotidien | A | 254 | 5,9 s |
| 40 montre (18.11, 10 h, courte) | boîte | V | 254 | 10,7 s |
| 73 Switch 2 CH/FR (14.11, 10 h) | Suisse/France | V | 252 | 16,5 s |
| 34 mode avion (14.11, 18 h) | quotidien | V | 249 | 10,7 s |
| 42 200 Mpx (16.11, 10 h) | boîte | V | 249 | 8,3 s |
| 29 Wi-Fi (18.11, 18 h, courte) | quotidien | V | 245 | 10,3 s |
| 75 robot aspirateur (19.11, 18 h) | quotidien | **carrousel** | 239 (à 8 h) | 4,1 s |
| 52 aspirateur 60 min (17.11, 10 h) | boîte | V | 238 | 10,4 s |
| 50 batterie (19.11, 10 h, courte) | boîte | V | **4** | 4,0 s |
| 58 micro-ondes (13.11, 18 h) | quotidien | A | **1** | 6,0 s |
Médiane : **250,5** (objectif 900). Abonnés TikTok : 80 (13.11) → 84 (18.11), +4 (objectif +100). Note R1 : min(0,28 ; 0,04) = **ROUGE**. 0 partage, 5 commentaires en tout.
- Par type : boîte 251,5 (5) ; quotidien 249 (6, carrousel compris) ; Suisse/France 257 (2). Par format : V 252 (10) ; A 254 (3, dont 58 non diffusé). Par heure : 10 h 252, 18 h 249,5. Aucun écart qui dépasse le bruit.
- 2 publications non diffusées cette semaine (58 et 50 : 1 et 4 vues), sans cause visible ; elles font la même chose que les autres en apparence.
- Carrousel du jour 75 : 239 vues à 8 h, comme les vidéos à 8 h ; temps regardé 4,1 s (8 images). Premier signal seulement.
- Hors autopilote (pas touchées) : GTA 6 jour 90 236, jour 91 3 ; clips Tomo 216 et 247 ; Fletch 240 ; 4 publications Fletch programmées par Marcio (20, 22, 24, 26.11 à 18 h 45).
| Reels d'essai S3 (autopilote) | Vues | Portée |
|---|---|---|
| 73 Switch 2 CH/FR | **1 454** | 1 326 |
| 34 mode avion | 1 356 | 1 193 |
| 49 TV 65 pouces | 1 320 | 1 206 |
| 25 chauffage | 1 308 | 1 180 |
| 58 micro-ondes (A) | 782 | 707 |
| 29 Wi-Fi | 631 | 577 |
| 61 LED (A) | 333 | 315 |
| 40 montre | 265 | 241 |
| 28 couvercle (A) | 161 | 144 |
| 50 batterie | 147 | 135 |
| 75 robot aspirateur (A) | 147 | 136 |
| 52 aspirateur | 126 | 119 |
| 42 200 Mpx | 119 | 109 |
| 72 Netflix | 1 | 1 |
Médiane : **299** ; publiés jusqu'au 15.11 : 782 à 1 454 ; publiés depuis le 16.11 : 1 à 631 (médiane 147). Abonnés Instagram : 34 540 (17.11) → 34 578 (20.11) ; nouveaux abonnés par jour 4 à 6 jusqu'au 15.11, puis 38 et 61 les 16 et 17.11 (jours des Reels de Marcio à 9 800–13 600 vues), 11 le 18, 0 le 19.

Ce qui a marché : sur Instagram jusqu'au 15.11, la recette (Suisse/France, mode avion, TV 65 pouces, chauffage : 1 300–1 450) ; les sujets « Suisse contre France » restent en tête sur Instagram (73 : 1 454 ; 70 : 2 178 en S2).
Ce qui n'a pas marché : TikTok, 35 publications d’affilée de l'autopilote entre 237 et 356 vues (hors 2 non diffusées), quel que soit le type de sujet, la durée (39–69 s), le format (V, A, carrousel) ou l'heure ; Instagram depuis le 16.11 (tous les Reels du compte, pas seulement ceux de l'autopilote) ; format A, plus faible sur Instagram pour la 3e semaine (782, 333, 161, 147 contre 1 300 pour V à la même période).
Décision (autonomie) :
1. **Format A abandonné** (règle R5 : perdant plus de 2 semaines de suite) : les 16 créneaux de S4 sont en V.
2. **Test carrousel maintenu tel que décidé le 19.11** (4 créneaux TikTok des 20 et 21.11 : 76, 84, 77, 85) ; jugement aux analyses du 21.11 et du 23.11. Changer autre chose maintenant mélangerait deux tests.
3. Instagram : contenu inchangé ; la baisse touche tout le compte depuis le 16.11 (hypothèse non prouvée : nombre de Reels par jour, reprises et clips d'un autre créateur, déjà signalée à Marcio le 19.11).
4. Plan S4 : semaine du Black Friday, sujets « chiffre de la boîte » de produits qu'on achète (enceinte, purificateur, chargeur sans fil, trottinette, clé USB, frigo, lampe torche, écran, montre, SSD), 3 « quotidien en francs » (guirlande, sèche-cheveux, four, console) et 2 « Suisse contre France » (AirPods Pro 3, Spotify).
5. Aucune partie 2 (aucune vidéo ≥ 600 TikTok ni ≥ 2 000 Instagram).
Production du 20.11 (10 h, jours 76 à 83) : faits, scripts, scènes et carrousels préparés par 4 agents en parallèle (2 vidéos chacun, 7 à 14 min) ; voix des 8 vidéos poussées dans un seul commit (b506213). Carrousels 76 et 77 contrôlés par un agent neuf : 5 points MAJEURS corrigés (texte jusqu'à x = 999 dans la zone droite → largeur 800 px ; « Seuls les watts RMS se comparent » plus fort que la source → « Compare les watts RMS, pas les watts crête » ; « 180 W » sans « sur secteur » ; notes en 34 px → 36 px). Firecrawl à court de crédits vers 6 h : les agents sont passés à Parallel et WebFetch.


## 20.11.2026 — Chute des Reels d'essai depuis le 16.11 : constat, recherche, nouvelle recette
Source : vidIQ `vidiq_instagram_owner_insights`, relevé le 20.11 vers 7 h 45 ; recherche web et analyse de nos chiffres par deux agents.
- Reels neufs : 15.11 TV 65 pouces 1 319, ampoule 332 ; **16.11 : 200 Mpx 118, Netflix 0** ; 17.11 couvercle 161 ; 18.11 Wi-Fi 631, montre 265 ; 19.11 robot 148, batterie 10 000 mAh 147.
- Reprises d'anciens Reels (demandées par Marcio, 5 par jour depuis le 17.11) : 100 à 290 vues, 37 à 89 % de passages.
- **La chute commence le 16.11 au matin, avant la première reprise (16.11, 22 h 35) et avant les clips du 18.11** : les reprises n'en sont pas la cause première. Cause inconnue.
- Abonnés gagnés par jour : 4 à 11 du 05.11 au 15.11 ; 38 (16.11), 61 (17.11), 11 (18.11), 0 (19.11). Les deux bons jours suivent des Reels normaux de produits publiés sur la grille par Marcio. Compte : 34 577.
- Recherche (sources officielles) : contenu d'autrui 10 fois en 30 jours = compte sorti des recommandations (creators.instagram.com/recommendations-and-originality) ; un Reel d'essai dont le contenu a déjà été partagé peut avoir une portée limitée ; aucune règle trouvée sur le nombre de Reels d'essai par jour.
Décision : bloc « Changements du 20.11.2026 » de RUNBOOK.md.

### Recette et sujets (analyse des 22 Reels d'essai du 05.11 au 15.11)
## 3. La recette

### Six règles

1. **Format V uniquement, 59 à 65 s.** Preuve : V 1 404 vues de médiane (n = 14, 12/14 à 1 000 ou plus) contre A 782 (n = 5, 2/5). Les 7 Reels du haut sont tous en V et durent 59 à 69 s.
2. **Ouvrir par le duel complet en s01–s03 : « Toi… Ton collègue… » puis une question « qui » ou « combien ».** Preuve : 7/7 du tiers du haut ; médiane 1 330 (n = 16). Limite : le duel ne compense pas un mauvais sujet (4 des 7 derniers sont des duels).
3. **Rester dans quatre familles : linge et gros appareils en francs, téléphone/batterie, Suisse contre France sur un produit connu, télé.** Preuve en format V : téléphone 4/4 à 1 000 ou plus (médiane 1 457), Suisse/France 3/3 (1 452), TV 2/2 (1 403), électricité 2/3 (1 773). n de 2 à 4 par famille : on ne sait pas laquelle est la meilleure, on les fait tourner.
4. **Un nombre ou un produit nommé dans la toute première phrase** (« Même iPhone 17 », « Ton téléphone charge à 45 W ? », « Toi, à 21 °C »). Preuve : 6/6 à 1 000 vues ou plus, 30,5 % de passages contre 40,1 % sans nombre (n = 6 contre 12). Piste, pas loi.
5. **Juger chaque Reel à 24 h sur la part de passages : objectif 37 % ou moins ; à 44 % ou plus, le sujet n'a pas de suite.** Preuve : 9/10 à 1 000 vues ou plus sous 37 % ; 5/6 sous 720 vues à 44 % ou plus ; corrélation −0,75 (n = 21).
6. **Une suite, et une seule, pour tout Reel à 2 000 vues ou plus.** Preuve : les 3 suites (linge → déshumidificateur 1 773 ; nuit → charge rapide 1 559 ; iPhone → Switch 2 1 452) dépassent toutes la médiane générale de 1 300, mais chacune perd 30 à 36 % sur l'original.

### Trois choses à ne plus faire

1. **Plus de sujet d'eau.** 231 et 208 vues, soit 5,4 et 6,0 fois moins que le Reel publié à la même minute ; 11 et 14 % regardés contre 29 % de médiane.
2. **Plus de format A (objet qui parle), ni de vidéos courtes de l'ancienne recette.** A : médiane 782, perdant dans 4 paires sur 4. Ancienne recette de 11 à 32 s : 714, 765 et 1 310 vues, aucun envoi.
3. **Plus de 2 Reels d'essai par jour.** Du 05.11 au 15.11, à 2 ou 3 par jour, la médiane est de 1 300. À 7 à 9 par jour depuis le 16.11, tout tombe vers 130 vues (200 mégapixels : 118).

À surveiller sans l'interdire : « un petit appareil laissé allumé la nuit ». Box (352) et ampoule LED (332, format A) sont deux des trois pires de la recette. n = 2, dont un en format A.

## 4. Quatorze sujets neufs

Aucun n'est dans `plan.json` (ni publié, ni en idée). Tous en format V, duel, environ 60 s. Les accroches ne contiennent aucun chiffre à vérifier : les chiffres viennent des sources citées et se mettent à partir de s03. Chaque prix se relève le jour de la production, et chaque comparaison Suisse/France précise la TVA.

| N° | Famille | Sujet | Accroche s01 | Où trouver le chiffre |
|---|---|---|---|---|
| 1 | Suisse contre France | PlayStation 5 : où est-elle la moins chère ? | Même PlayStation 5. Toi, tu l'achètes en Suisse.<br>Ton collègue, en France. Qui paie le moins ? | Boutique officielle PlayStation (pages Suisse et France) ; taux de TVA : Administration fédérale des contributions (AFC) et impots.gouv.fr |
| 2 | Suisse contre France | Capsules Nespresso : le café du matin | Même capsule Nespresso. Toi, commandée en Suisse.<br>Ton collègue, en France. Qui paie son café le plus cher ? | Site officiel Nespresso (boutiques Suisse et France) |
| 3 | Suisse contre France | Étagère BILLY d'IKEA | Même étagère BILLY. Toi, IKEA Suisse.<br>Ton collègue, IKEA France. Qui paie le moins ? | Sites officiels IKEA Suisse et IKEA France |
| 4 | Suisse contre France | Thermomix | Même Thermomix. Toi, acheté en Suisse.<br>Ton collègue, en France. Combien d'écart ? | Sites officiels Vorwerk Suisse et Vorwerk France |
| 5 | Suisse contre France | Spotify Premium sur un an | Même Spotify Premium. Toi, compte suisse.<br>Ton collègue, compte français. Qui paie le plus sur un an ? | Site officiel Spotify (pages tarifs Suisse et France) |
| 6 | Téléphone/batterie | Chargeur laissé dans la prise, sans téléphone | Toi, ton chargeur reste dans la prise toute la journée.<br>Ton collègue le débranche. Combien il gagne par an ? | Règlement européen d'écoconception des alimentations externes (EUR-Lex, consommation à vide) ; tarif médian ElCom |
| 7 | Téléphone/batterie | Changer la batterie ou changer de téléphone | Ton téléphone ne tient plus la journée. Toi, tu en rachètes un.<br>Ton collègue change la batterie. Combien il garde en poche ? | Page officielle de réparation du fabricant (tarif du remplacement de batterie en Suisse) ; prix du neuf sur la boutique suisse du même fabricant |
| 8 | Téléphone/batterie | Téléphone au froid sur les pistes | Au ski, toi, ton téléphone est dans la poche extérieure.<br>Ton collègue le garde contre lui. Lequel s'éteint en premier ? | Assistance officielle Apple et assistance officielle Samsung (plages de température d'utilisation) |
| 9 | Téléphone/batterie | Un an de recharges, en francs | Toi, tu recharges ton téléphone chaque nuit.<br>Ton collègue jure que ça pèse sur la facture. Combien par an, en vrai ? | Fiche technique du fabricant (capacité de la batterie en Wh) ; tarif médian ElCom |
| 10 | Électricité appareil | Console en mode repos ou éteinte | Toi, ta PlayStation 5 reste en mode repos.<br>Ton collègue l'éteint vraiment. Combien il gagne par an ? | Page officielle PlayStation sur la consommation électrique de la console ; tarif médian ElCom |
| 11 | Électricité appareil (linge) | Sèche-linge ancien ou à pompe à chaleur | Toi, un vieux sèche-linge à condensation.<br>Ton collègue, un modèle à pompe à chaleur. Combien d'écart par an ? | Base européenne EPREL (kWh par cycle sur l'étiquette énergie) ; Topten.ch ; SuisseEnergie ; tarif médian ElCom |
| 12 | Électricité appareil | Radiateur d'appoint au bureau | Toi, un petit radiateur d'appoint sous le bureau.<br>Ton collègue, un pull. Combien ça te coûte par mois ? | Plaque signalétique ou notice du fabricant (puissance en watts) ; tarif médian ElCom ; SuisseEnergie |
| 13 | Électricité appareil | Guirlande de Noël : LED ou ancienne | Toi, la vieille guirlande à ampoules.<br>Ton collègue, une guirlande LED. Qui paie le plus en décembre ? | Puissance indiquée sur l'emballage ou la notice du fabricant ; SuisseEnergie ; tarif médian ElCom |
| 14 | TV/écran | Télé allumée en fond sonore | Toi, ta télé tourne en fond toute la soirée.<br>Ton collègue l'allume pour un seul film. Combien d'écart par an ? | Base européenne EPREL (kWh pour 1 000 h sur l'étiquette énergie) ; tarif médian ElCom |

Notes de production :
- **Ordre conseillé** : alterner les quatre familles, 2 Reels par jour au plus, deux familles différentes le même jour.
- **Marques** : `learnings.md` (13.11) demande d'éviter comme exemples les marques dont des produits ont été reçus (Apple, Samsung, Dyson, iRobot, Dreame, Philips, Kärcher). Les sujets 1 à 5 et 10 n'en utilisent pas. Pour le sujet 7, prendre un fabricant hors de cette liste. Le sujet 8 cite Apple et Samsung comme sources d'assistance seulement.
- **Sujet 13** : de saison, à publier avant mi-décembre. Il ressemble à l'ampoule LED (332 vues en format A) : le faire en V, et le retirer de la série si la part de passages atteint 44 %.
- **Sujet 11** : le Reel du jour 37 citait déjà un sèche-linge à pompe à chaleur dans sa légende. La comparaison est nouvelle, le produit non.
- **Deux tests à glisser dans ces 14**, un seul à la fois : un prix en francs dans s01 (jamais essayé) ; fin « abonne-toi » contre fin « envoie-la » sur deux sujets de la même famille publiés à la même minute.


## 20.11.2026 (tâche de 11 h 37) — Production des 8 vidéos de 18 h (jours 84 à 89, 92, 93)
- 4 agents en parallèle pour faits, scripts, scènes et carrousels (≈ 12–15 min) ; voix des 8 vidéos dans un seul commit (7f62aff) ; un agent de contrôle neuf par vidéo.
- Carrousels TikTok 84 (20.11) et 85 (21.11) programmés à 18 h (test du 19.11) ; vidéo 86 programmée le 22.11 ; Buffer plein ensuite (10 TikTok, 10 Instagram) : 87, 88, 89, 92, 93 « prêtes » pour la tâche de 7 h 13.
- Reel d'essai du jour 84 publié par cette tâche à 14 h (la tâche de 7 h 13 était passée) : 2 Reels neufs le 20.11 (76, 84), règle respectée.
- Défauts trouvés par les contrôles et corrigés : compteurs d'image 0 qui partaient de valeurs non sourcées (87 « 2 jours », 89 « 12 CHF », 92 « 5 000 Mo/s ») → valeur sourcée fixe dès l'image 0 ; montant barré incohérent (84) ; « 0 » côté collègue (88) ; schémas sans mention « schéma » (92) ; « Selon VESA » au lieu d'« un article diffusé par VESA » (85) ; offre « 3 mois à 0 » non revérifiable côté suisse (89, phrase refaite).
- Whisper / Chatterbox : « èl-eu-dé » entendu « LUD » (84 : remplacé par « à diodes ») ; « Fri-Sinc/Fri-Sinque » entendu « fricent / s'enfuit cinq » (remplacé par « synchronisation adaptative ») ; « Amazfite » → « Masfit », « Houawei » → « Wawa » (phrases refaites sans la marque, marque à l'écran) ; « Sanndisk » → « son disque » (« un autre fabricant ») ; « vingt et un euros vingt-quatre » → « 20,1 euros 24 » (écrire « vingt-et-un euros et vingt-quatre centimes »). « Bébilisse » donne bien « Babyliss ».
- Après une reprise de phrase, `replace_segs.py` remonte la voix sans la correction de tempo de `finish.sh` (73 s au lieu de 69) : relancer `SRC=/home/claude/studio/dayNN/tts_merged bash tools/finish.sh NN V`.
- #blackfriday retiré des légendes sans rapport avec un achat (86, 87, 88, 93, carrousel 84).

## 23.11.2026 — Bilan du lundi : Reels d'essai de la semaine du 16.11 au 22.11 (file `reels_queue.json` seulement)
Source : vidIQ `vidiq_instagram_owner_insights` (mode reels + insights par Reel : reach, views, shares, saved), relevé le 23.11 vers 10 h 35. Chiffres à vie au moment du relevé ; les Reels du 21 et du 22.11 ont moins de 3 jours. Les Reels de Marcio (produits, Fletch, clips) sont exclus. Les 2 Reels publiés ce matin (79, 87) n'ont pas encore de chiffres.

| Jour | Sujet | Famille | Comptes touchés | Vues | Passages | Regardé | Partages | Enregistr. | Appel |
|---|---|---|---|---|---|---|---|---|---|
| 42 (16.11) | 200 mégapixels Redmi | téléphone | 111 | 122 | 47,3 % | 23,6 % | 0 | 0 | envoi |
| 72 (16.11) | Netflix Suisse/France | Suisse/France | 1 | 1 | 100 % | 1,0 % | 0 | 0 | envoi |
| 52 (17.11) | Aspirateur sans fil 80 min | batterie | 119 | 126 | 37,8 % | 20,7 % | 0 | 0 | abonnement |
| 28 (17.11) | Couvercle sur la casserole | électricité | 144 | 161 | 38,9 % | 16,0 % | 0 | 0 | abonnement |
| 40 (18.11) | Montre étanche 50 m | objet | 242 | 266 | 43,2 % | 27,5 % | 0 | 1 | envoi |
| 29 (18.11) | Wi-Fi 2,4 ou 5 GHz | maison | 579 | 633 | 37,0 % | 22,3 % | 0 | 1 | envoi |
| 50 (19.11) | Batterie externe 10 000 mAh | téléphone | 135 | 147 | 55,5 % | 16,2 % | 0 | 0 | abonnement |
| 75 (19.11) | Robot aspirateur, francs/an | électricité | 139 | 151 | 46,3 % | 15,4 % | 0 | 0 | abonnement |
| 76 (20.11) | Enceinte 100 W crête/RMS | chiffre de la boîte | **1 258** | 1 488 | 35,2 % | 32,2 % | 3 | 9 | envoi |
| 84 (20.11) | Guirlande LED, francs | électricité | 247 | 267 | 44,1 % | 20,1 % | 0 | 1 | envoi |
| 77 (21.11) | Purificateur « 50 m² » | chiffre de la boîte | 382 | 410 | 51,1 % | 17,8 % | 0 | 0 | abonnement |
| 85 (21.11) | Écran « 1 ms » | TV/écran | **1 200** | 1 290 | 24,0 % | 20,0 % | 0 | 1 | abonnement |
| 78 (22.11) | AirPods Pro 3 Suisse/France | Suisse/France | **1 051** | 1 150 | 27,2 % | 26,6 % | 0 | 0 | envoi |
| 86 (22.11) | Sèche-cheveux, francs/an | électricité | 349 | 370 | 34,4 % | 10,1 % | 0 | 0 | envoi |

Ce qui a marché :
- **Retour à 2 Reels par jour (depuis le 20.11) : la portée remonte.** Médiane des vues du 16 au 19.11 (8 Reels, plusieurs par jour) : 149. Médiane du 20 au 22.11 (6 Reels, 2 par jour) : 780. Trois Reels dépassent 1 000 comptes touchés (76, 85, 78) ; aucun ne dépasse 1 500 (seuil du message à Marcio).
- **La part de passages reste le meilleur signal** : les 3 Reels à plus de 1 000 comptes touchés ont 24 à 35 % de passages ; les 5 Reels à 44 % ou plus restent tous sous 420 vues.
- **Angle « le chiffre écrit sur la boîte ne veut pas dire ce que tu crois »** (enceinte 100 W crête, écran 1 ms) : les deux meilleurs Reels de la semaine. L'enceinte est le seul Reel avec des partages (3) et des enregistrements notables (9).
- **Suisse contre France sur un produit connu** : AirPods Pro 3, 1 051 comptes touchés, 27,2 % de passages.

Ce qui n'a pas marché :
- **« Combien en francs par an » pour un appareil électrique** : couvercle 161, robot 151, guirlande 267, sèche-cheveux 370 vues. 4 sur 4 sous 400 cette semaine ; le sèche-cheveux n'est regardé qu'à 10,1 %.
- **Téléphone/batterie expliqué par un calcul** (200 Mpx 122, batterie 10 000 mAh 147 avec 55,5 % de passages) : faible, mais publié pendant la période à plusieurs Reels par jour, donc pas jugeable seul.
- Netflix (16.11) : 1 seul compte touché. Cause inconnue (pas d'erreur dans la file) ; rien à conclure.
- **Partages quasi nuls** : 3 partages en tout, tous sur l'enceinte, alors que la moitié des légendes demandait « Envoie-la à… ».

Données qui manquent :
- **Abonnés gagnés par Reel : non disponibles** (Instagram ne donne pas le champ « follows » pour ces Reels). Compte entier du 16 au 22.11 : 207 abonnements et 60 désabonnements, mais la même semaine, les Reels normaux de Marcio (échecs, platine Dual, caméras GoXtreme) ont fait 9 953 à 13 734 vues : impossible d'attribuer ces abonnés aux Reels d'essai.
- Appel à l'action : depuis le 20.11, « envoi » 1 488, 1 150, 370, 267 vues ; « abonnement » 1 290, 410. Trop peu de Reels pour trancher ; décision au bilan du 30.11.

Ce que je change pour les prochains sujets :
1. Priorité à l'angle « chiffre de la boîte contre usage réel » (watts, mAh, « jusqu'à », « m² », « heures ») et à Suisse contre France sur un produit connu.
2. « Combien en francs par an » pour un appareil électrique : au plus 1 sujet sur 4, et seulement si le montant final surprend (plus de 50 CHF par an ou un écart de plus de 2 fois).
3. Toujours un chiffre ou un produit nommé dans s01, duel « Toi… Ton collègue… », 59 à 65 s.
4. Au bilan du 30.11, juger aussi les 2 Reels du 23.11 (chargeur sans fil, montre « 14 jours », même angle « chiffre de la boîte »).

## 24.11.2026 — Tâche Instagram : Reels 88 et 89 publiés ; réserve 80 et 81
- Reels d'essai publiés (tâche lancée à 16 h 52, en retard) : 88 (four) et 89 (Spotify Suisse/France).
- Réserve : les jours 80 (trottinette « 40 km ») et 81 (clé « USB 3.2 »), produits pour TikTok le 19.11 puis annulés, jamais publiés, ont été repris pour Instagram : accroche en duel (s01–s03 refaites), fin Instagram (s15 = prise du jour 95, même phrase), phrase qui répond au duel (80 s12, 81 s10), demandée par le contrôle. En file pour le 29.11 (11:00 et 19:00, appel « abonnement »).
- Whisper sur la voix montée entière : il a trouvé un bruit « Et écris-tu » à la fin de s13 du jour 81, déjà présent dans la version TikTok contrôlée le 19.11 (reprise s13 avec une autre graine). Toujours faire passer la voix montée complète, pas seulement les phrases refaites.
- « un virgule six gigabit » : Chatterbox étire « gigabit » devant une nouvelle phrase (« gigabitre ») ou dit « à virgule » ; solution : début de la prise d'origine + fin de la reprise, collés dans un silence (`tts/out/day81s`).
- Conteneur neuf : les bruitages `/home/claude/studio/sfx` manquaient ; les recréer avec `python3 audio/synth.py sfx /home/claude/studio/sfx` avant `finish.sh`.

## 25.11.2026 — Tâche Instagram : Reels 82 et 92 publiés ; réserve 96 et 97
- Reels d'essai publiés à 10 h 23 et 10 h 24 : 82 (étiquette énergie du frigo) et 92 (SSD « 7 000 Mo/s »).
- Réserve : 96 (BILLY d'IKEA, Suisse/France : 4.78 CHF d'écart pour une, 14.33 pour trois, 4.21 pour quatre à cause de la franchise de 150 francs) et 97 (écran HDR 400 contre HDR 1000, critères VESA DisplayHDR 1.2 : lumière × 2,5, contraste minimum × 23). En file pour le 30.11 (11:00 et 19:00, appel « envoi »).
- Prix IKEA France : la page directe refuse l'outil d'extraction ; le fournisseur Firecrawl « ikea-com » (recherche + fiche produit) donne le prix officiel. Numéro d'article différent selon le pays (002.638.50 / 205.220.46), même description et mêmes matériaux.
- Contrôle neuf : « 50 / 50 » (lumière = moitié du HDR) non sourcé, retiré ; 235.60 dit au lieu de 235.59 (l'écart serait 4.20) ; formule affichée avec 49,99 arrondi fausse au centime (écrire 59,99 / 1,2).
- Whisper / Chatterbox : « Billy » lu « billet » → écrire « Bili » ; « Combien de fois mieux, vraiment ? » a produit « vraiment » deux fois → phrase sans « vraiment » ; une phrase longue de chiffres (s13 du 97) a été avalée à la 1re prise → phrase plus simple (« passe de … à … »).

## 27.11.2026 (tâche de 10 h 19) — Réserve
- Publiés : 95 (écouteurs Sony) et 80 (trottinette), Reels d'essai SS_PERFORMANCE.
- Ajouté à la file : **100 — téléphone au froid sur les pistes** (sujet n° 8 de la liste du 20.11, famille téléphone/batterie), prévu le 01.12 à 11 h. Contrôle : ouverture « 0 °C » refusée par l'agent (0 °C est encore dans la plage 0–35 °C) → reprise « Sous zéro… ».
- **Jour 99 (câble USB-C 60/240 W) abandonné** : sujet déjà traité au jour 7 (29.10, « Deux câbles USB-C identiques : 60 W ou 240 W »). Ne pas le produire (voix `tts/out/day99` inutilisée).
- **Jour 98 (Nespresso Livanto Suisse/France) en attente, pas dans la file** : prix suisse vérifié (5.70 CHF/10, site officiel), livraison « France métropolitaine uniquement » vérifiée (FAQ et CGV Nespresso France), règles OFDF connues ; mais le **prix France (4,60 €/10) n'a pas pu être relevé** aujourd'hui (page Nespresso France rendue en JavaScript ; Firecrawl, Tavily et Exa sans crédit). La voix (prévue pour un cours ≈ 0,913) suppose : 4,60 € × cours = 4.20 CHF ; 377e capsule seulement si le cours est entre 0,9126 et 0,9149. Whisper : s10 « Cent capsules » entendu « Son capsule » → à refaire (« Avec cent capsules, … »). Montage prêt (`days/day98/scene.js`, s11 retiré, `make_cues.py`), à finir seulement si le prix France est vérifié sur le site officiel.
- File après cette tâche : 4 entrées en attente (81, 96, 97, 100) : il manque encore des vidéos pour la réserve de 6.

## 28.11.2026 (tâche de 10 h 19) — Reels 81 et 96 publiés ; réserve 101 et 102
- Publiés à 10 h 23 et 10 h 25 : 81 (clé « USB 3.2 ») et 96 (BILLY d'IKEA), Reels d'essai SS_PERFORMANCE.
- Ajoutés à la file pour le 02.12 (11:00 et 19:00, appel « envoi », à revoir selon le bilan du 30.11) : **101 — disque d'1 To affiché 931 Go sous Windows** (Seagate, Apple) et **102 — chargeur 65 W à 3 ports** (fiche Anker 735 Nano II, A2667 : 45 + 20 W, 40 + 12 + 12 W, 12 + 12 = 24 W). Angle « chiffre de la boîte », priorité du bilan du 23.11.
- 98 (Nespresso) toujours bloqué : la page Nespresso France ne montre pas le prix (rendu JavaScript, essayé avec Parallel le 28.11). En plus, le cours BNS du 24.11 (0,9197) est hors de la plage prévue par la voix (0,9126–0,9149) : il faudrait refaire s06, s10, s14.
- Whisper / Chatterbox : « Sigate » entendu « Si Gatt », « Ankeur » entendu « en cœur » (pourtant accepté au jour 50) → marques seulement à l'écran et dans la légende. « Exemple : ce modèle à trois ports » a donné « dans chaque cas » et « trois torts » : phrase retirée.
- Voix trop longues (212 mots = 82 et 87 s brutes) : 3 à 5 phrases retirées au montage. Viser 160 à 175 mots.
- Le pont saute parfois une transcription quand plusieurs commits se suivent : vérifier que chaque `asr/out/<nom>.json` attendu est bien arrivé, sinon repousser `todo.txt`.
- Pas de Reel d'essai au-dessus de 1 500 comptes touchés (meilleur récent : SSD 92, 1 165 vues).

## 29.11.2026 (tâche de 10 h 19) — Reels 97 et 100 publiés ; réserve 83 et 103
- Publiés à 10 h 29 et 10 h 31 : 97 (écran HDR 400 / HDR 1000) et 100 (téléphone au froid sur les pistes), Reels d'essai SS_PERFORMANCE.
- Ajoutés à la file pour le 03.12 (11:00 et 19:00, appel « abonnement », jour impair ; à revoir selon le bilan du 30.11) : **83 — lampe torche 10 000 lumens** (vidéo TikTok du 20.11 jamais publiée, reprise comme 80 et 81 : duel turbo / mode fort, s11 qui répond au duel, fin Instagram) et **103 — batterie externe en avion** (OFAC : bagage à main seulement, 100 Wh / 160 Wh ; fiches Xiaomi 20 000 mAh = 74 Wh, 30 000 mAh = 111 Wh). Famille téléphone/batterie, angle « chiffre de la boîte » (mAh contre Wh).
- Contrôle neuf : sous-titres qui coupaient « 1 h 25 » et une page de 3 lignes corrigés ; « 111 Wh » à l'écran : « accord préalable obligatoire » + guide IATA 2026 (powerbanks limitées à 100 Wh), pour ne pas laisser croire qu'un accord suffit toujours.
- Whisper / Chatterbox : « mesure les lumens » entendu « l'élimine » (prise du 20.11, jour 83) → « mesure la lumière ». « milliampères-heure » et « wattheures » sont bien compris (« mAh », « Wh »). Une prise Chatterbox de 15,8 s contenait 7 s de blanc final : toujours passer `trim_sil.py` avant `finish.sh` (tempo 1,24 sans, 1,09 avec).
- Le fichier `asr/todo.txt` est une liste cumulée : ajouter des lignes, ne jamais le remplacer.
- 98 (Nespresso) toujours bloqué : la page Nespresso France n'affiche pas le prix à l'extraction (Parallel, 29.11) ; Firecrawl sans crédit.
- File après cette tâche : 4 en attente (101, 102, 83, 103).

## 30.11.2026 — Bilan du lundi : Reels d'essai de la semaine du 23.11 au 29.11 (file `reels_queue.json` seulement)
Source : vidIQ `vidiq_instagram_owner_insights` (mode reels ; insights par Reel « reach » pour les 7 premiers), relevé le 30.11 vers 10 h 30. Chiffres à vie au moment du relevé ; les Reels du 28 et du 29.11 ont 1 à 2 jours. Exclus : Reels de Marcio (FYTA « produit offert » 24.11 : 8 001 vues ; Fletch 23, 24, 25.11 : 10 à 164 vues). 14 Reels d'essai de la file, publiés 2 par jour.

| Jour (publié) | Sujet | Famille / angle | Comptes touchés | Vues | Passages | Regardé | Partages | Enregistr. | Appel |
|---|---|---|---|---|---|---|---|---|---|
| 79 (23.11) | Chargeur sans fil 15 W → 7,5 W | téléphone, chiffre de la boîte | 135 | 147 | 49,3 % | 10,4 % | 0 | 0 | abonnement |
| 87 (23.11) | Montre « 14 jours » | chiffre de la boîte | 257 | 280 | 35,5 % | 18,3 % | 0 | 0 | abonnement |
| 88 (24.11) | Four sans préchauffage | électricité | 792 | 869 | 35,1 % | 24,7 % | 3 | 0 | envoi |
| 89 (24.11) | Spotify Suisse/France | Suisse/France | 147 | 155 | 42,7 % | 22,1 % | 0 | 0 | abonnement |
| 82 (25.11) | Frigo classé B | électricité | 122 | 131 | 60,2 % | 16,7 % | 0 | 0 | envoi |
| 92 (25.11) | SSD « 7 000 Mo/s » | chiffre de la boîte | 1 075 | 1 167 | 38,4 % | 23,5 % | 2 | 4 | envoi |
| 93 (26.11) | PS5 en mode repos | électricité, francs/an | 286 | 324 | 45,9 % | 14,5 % | 0 | 0 | envoi |
| 94 (26.11) | Thermomix Suisse/France | Suisse/France | – | 1 144 | 29,7 % | 34,9 % | 1 | 1 | envoi |
| 95 (27.11) | Écouteurs Sony « 24 h » | chiffre de la boîte | – | 174 | 30,0 % | 20,3 % | 0 | 0 | envoi |
| 80 (27.11) | Trottinette « 40 km » | chiffre de la boîte | – | 443 | 29,7 % | 29,7 % | 0 | 0 | abonnement |
| 81 (28.11) | Clé « USB 3.2 » | chiffre de la boîte | – | 142 | 51,1 % | 10,1 % | 0 | 1 | abonnement |
| 96 (28.11) | BILLY d'IKEA Suisse/France | Suisse/France | – | 1 246 | 30,2 % | 30,8 % | 0 | 0 | envoi |
| 97 (29.11) | Écran HDR 400 / 1000 | TV/écran | – | 1 148 | 34,5 % | 26,4 % | 0 | 2 | envoi |
| 100 (29.11) | Téléphone au froid, ski | téléphone/batterie | – | 1 175 | 34,4 % | 28,0 % | 1 | 0 | abonnement |

(« – » : comptes touchés pas relevés ; partout, les comptes touchés sont un peu sous les vues. Aucun Reel ne dépasse 1 500 comptes touchés : pas de message de partage à Marcio.)

Ce qui a marché :
- **Médiane de la semaine : 384 vues (n = 14), 6 Reels au-dessus de 1 000** (BILLY 1 246, téléphone au ski 1 175, SSD 1 167, HDR 1 148, Thermomix 1 144, et le four à 869 juste dessous).
- **Accroche = une vraie question A ou B, réponse gardée pour la fin** : « BILLY… qui paie le moins », « Thermomix… qui paie le moins », « HDR 400 ou HDR 1000 », « poche extérieure ou intérieure, lequel s'éteint en premier ». 4 des 6 meilleurs.
- **Suisse contre France sur un produit connu** : BILLY 1 246 et Thermomix 1 144 (les deux mieux regardés : 30,8 et 34,9 %). Spotify (155) fait exception.
- **La part de passages reste le meilleur signal** : les 6 Reels à 869 vues ou plus sont tous entre 29,7 et 38,4 % ; les 4 Reels à 45 % ou plus (frigo, clé USB, chargeur sans fil, PS5) sont tous sous 330 vues.

Ce qui n'a pas marché :
- **Accroche qui donne déjà la réponse** : « Chargeur sans fil 15 W : ton téléphone en prend peut-être seulement 7,5 W » (147), « Clé USB 3.2 : peut-être 5 Gbit/s seulement » (142), « Frigo classé B : ce que la lettre veut dire » (131). Les 3 pires de la semaine, 49 à 60 % de passages.
- **« Combien en francs par an » pour un appareil électrique** : PS5 324, frigo 131 (le four, 869, s'en sort grâce au chiffre « 20 % » de SuisseEnergie). Confirme le bilan du 23.11.
- Écouteurs Sony (174) et trottinette (443) : peu de passages (30 %) mais peu de vues. Cause inconnue (publiés le même jour, 27.11).

Appel à l'action (décision demandée pour ce bilan) :
- **Vues** : « envoi » médiane 1 007 (n = 8 ; 4 au-dessus de 1 000) ; « abonnement » médiane 218 (n = 6 ; 1 au-dessus de 1 000).
- **Partages** : « envoi » 6 en tout (four 3, SSD 2, Thermomix 1) ; « abonnement » 1 (ski).
- **Abonnés gagnés par Reel : donnée absente** (Instagram ne renvoie pas « follows » pour ces Reels, vérifié aujourd'hui sur 7 Reels). Compte entier (nouveaux abonnés par jour, Instagram) : 30 (23.11), 34 (24.11), 61 (25.11), 23 (26.11), 18 (27.11), 32 (28.11), 0 et 0 (29 et 30.11, sans doute pas encore calculés). Le 24.11, Marcio a publié le Reel FYTA (8 001 vues) : impossible d'attribuer ces abonnés aux Reels d'essai, ni à un appel plutôt qu'à l'autre.
- **Décision : on garde « envoi »** (plus de vues et plus de partages ; rien ne montre que « abonnement » rapporte plus d'abonnés). Limite : les sujets Suisse/France et HDR, forts, avaient tous l'appel « envoi » ; le sujet compte sans doute plus que l'appel.

Ce que je change pour les prochains sujets :
1. **Accroche en question A ou B, réponse jamais dans la 1re ligne de la légende ni dans s01–s03** (« X ou Y : lequel… ? », « qui paie le moins ? »). Plus de titre-réponse du type « seulement 7,5 W ».
2. Priorité : Suisse contre France sur un produit très connu (avec un vrai prix officiel relevé le jour même), duel « lequel tient / lequel gagne » sur le téléphone, écran/TV.
3. « Combien en francs par an » : évité, sauf si le montant final surprend (plus de 50 CHF par an).
4. Appel à l'action « envoi » pour toutes les nouvelles légendes (règle écrite dans INSTAGRAM.md). Les légendes déjà en file (83, 103) gardent leur texte.

## 30.11.2026 (tâche de 10 h 19) — Reels 101 et 102 publiés ; réserve 104 et 105
- Publiés à 10 h 25 et 10 h 26 : 101 (disque d'1 To = 931 Go) et 102 (chargeur 65 W à 3 ports), Reels d'essai SS_PERFORMANCE.
- Ajoutés à la file pour le 04.12 (11:00 et 19:00, appel « envoi », décision du bilan) : **104 — KALLAX d'IKEA Suisse/France** (même numéro d'article ; 8 cases : France moins chère de 5.01 CHF ; 16 cases : Suisse moins chère de 9.04 CHF, BNS 27.11 = 0,9159) et **105 — câble HDMI 18 ou 48 Gbit/s pour la 4K à 120 images sur PS5** (HDMI.org, support PlayStation).
- Prix IKEA : fournisseur Firecrawl « ikea-com » (recherche) donne les prix officiels des deux pays ; Disney+ : la page fr-ch ne s'ouvre en suisse qu'avec `location: CH` (sinon redirection vers le site américain). Parallel, Tavily et Exa : sans crédit ce jour.
- Contrôle neuf : question absente de l'image 0 (bulle qui n'arrivait qu'à 1 s) → `head(..., t0 = -1)` ; bandeaux trop larges coupés à gauche ; 105 révélait « Ultra » à l'écran avant la fin et disait « 4K à 60 » avec une croix (plus fort que la source « certifié 4K60 ») → « certifié 4K à 60 », « s'il est vraiment Ultra ».
- Whisper / Chatterbox : « TVA » entendu « teva » → « taxe » ; « cent huit francs nonante-neuf » entendu « 108 francs en 99 » → « cent huit francs, nonante-neuf centimes » ; « PS5 » entendu « P5 » et « HDMI » entendu « Admi » → mots retirés de la voix (« sa console », « ton câble télé », « l'organisme de la norme »), gardés à l'écran ; « Kalax » donne « calaxe » (acceptable) ; « dix-huit gigabits » parfois entendu « 18 GB » (garder la prise juste).
- File après cette tâche : 4 en attente (83, 103, 104, 105).

## 01.12.2026 (tâche de 10 h 19) — Reels 83 et 103 publiés ; réserve 106 et 107
- Publiés vers 10 h 30 : 83 (lampe torche 10 000 lumens) et 103 (batterie externe en avion), Reels d'essai SS_PERFORMANCE, légendes de la file telles quelles (appel « abonnement », écrites avant le bilan du 30.11).
- Ajoutés à la file pour le 05.12 (11:00 et 19:00, appel « envoi ») : **106 — même couteau suisse, Suisse ou France** (boutiques officielles Victorinox, même numéro d'article : Spartan 25.00 CHF / 27,00 € ; Huntsman 43.00 CHF / 45,00 € ; BNS 30.11 = 0,9153 → France moins chère de 0.29 et 1.81 CHF) et **107 — télé 55 ou 65 pouces** (pouce = 2,54 cm, NIST ; +18 % de diagonale, +39,7 % de surface ; aucun produit ni marque).
- Prix Victorinox : Firecrawl `scrape` avec `location` CH ou FR et une question en citation directe donne le prix affiché ; idem pour le cours BNS. LEGO écarté (page suisse incohérente : prix affiché ≠ prix des métadonnées, produit « retired »). IKEA évité (3e sujet IKEA en une semaine).
- Contrôle neuf : mentions de source en 28 px qui se touchaient → 36 px sur deux lignes ; lames du couteau qui passaient la ligne du milieu ; 107 : cotes arrondies dans la voix mais décimales à l'écran → « ≈ 122 × 68 cm », « ≈ +40 % » ; une image vide à 13–17 s (emoji sans nom) corrigée.
- Whisper / Chatterbox : « septante et un » entendu « 7 tentes et un » (graine 7) ; avec « vingt-quatre francs, et septante et un centimes » graine 11 : « 70 et un » (juste). « Un franc quatre-vingt-un » entendu « un franc, 4,20 » → « un franc et quatre-vingt-un centimes » (graines 11, 23, 42 toutes justes). Télé : transcription juste du premier coup.
- File après cette tâche : 4 en attente (104, 105, 106, 107).

## 01.12.2026 (après-midi) — Marcio : « ça ne marche pas, repense ta stratégie » → recette 2
- Constat (vidIQ, 30 jours) : 26 Reels d'essai de l'autopilote, médiane 367 vues, 20 % regardé, 40 % de passages, ~0 commentaire ; vrais Reels de Marcio en Reel normal : 8 014 à 13 074 vues. Compte : +573 / −316 abonnés en 30 jours.
- Exceptions du mois en français, sans visage (vidIQ) : @strata_878 chargeur en veille 1,7 M ; @askleonm cuiseur à riz 153 000 ; @pr_decrypte lave-vaisselle 137 000. Images claires et colorées, une idée, accroche qui vise quelqu'un de la maison, sujet à envoyer.
- Marcio veut garder les Reels d'essai, tous les jours, de qualité. Nouvelle recette écrite en tête d'INSTAGRAM.md : types « Ce qui se passe dedans » et « Quelqu'un chez toi… », 30–45 s, illustrations 3D Z-Image-Turbo (Hugging Face Spaces, gratuit et rapide, testé), fin en boucle.
- Aucune nouvelle compétence ni nouveau connecteur utile trouvé dans les catalogues ce jour ; le connecteur Hugging Face Spaces (déjà là) remplace les images lentes du pont GitHub.

## 01.12.2026 (soir) — Premiers Reels de la recette 2 publiés le jour même (demande de Marcio)
- 108 « Ton frigo ne fabrique pas de froid » (38 s, Beko et AEG) et 109 « Quelqu'un chez toi charge son téléphone sous l'oreiller ? » (45 s, consignes de sécurité Apple, marque non dite ni montrée) publiés vers 17 h 40 en Reels d'essai : https://www.instagram.com/reel/Dgabds3APZf/ et https://www.instagram.com/reel/Dgabej6CBm4/ . Ce jour-là : 4 Reels d'essai (83, 103, 108, 109), sur demande explicite de Marcio.
- Contrôle neuf : images trop dramatiques (grille arrière comme un radiateur incandescent, téléphone sous la couette avec fumée) → remplacées ; « n'arrive plus à s'en débarrasser » → « a plus de mal » ; « dans les normes » limité à « chez ce fabricant » (la source ne parle que de ses appareils) ; autocollant trop large réduit.
- Whisper : « ne fabrique » parfois entendu « ne s'abrique » (graines 11, 23) ; graine 42 juste. « Et toi, ton frigo » collé → « Et toi ? Ton frigo, … ».
- Quotas : ZeroGPU gratuit épuisé après 7 images ; Cloudinary 36 crédits sur 50 utilisés ce mois (4 images à 9 crédits). Il reste 14 crédits : économiser, privilégier Hugging Face chaque matin.
- À juger à 24 h : part de passages (objectif < 32 %) et part regardée (objectif > 30 %) contre la recette 1 (40 % et 20 %).

## 01.12.2026 (soir) — Premiers Reels de la recette 2 publiés le jour même (demande de Marcio)
- 108 « Ton frigo ne fabrique pas de froid » (38 s, Beko et AEG) et 109 « Quelqu'un chez toi charge son téléphone sous l'oreiller ? » (45 s, consignes de sécurité Apple, marque non dite ni montrée) publiés vers 17 h 40 en Reels d'essai : https://www.instagram.com/reel/Dgabds3APZf/ et https://www.instagram.com/reel/Dgabej6CBm4/ . Ce jour-là : 4 Reels d'essai (83, 103, 108, 109), sur demande explicite de Marcio.
- Contrôle neuf : images trop dramatiques (grille arrière comme un radiateur incandescent, téléphone sous la couette avec fumée) → remplacées ; « n'arrive plus à s'en débarrasser » → « a plus de mal » ; « dans les normes » limité à « chez ce fabricant » (la source ne parle que de ses appareils) ; autocollant trop large réduit.
- Whisper : « ne fabrique » parfois entendu « ne s'abrique » (graines 11, 23) ; graine 42 juste. « Et toi, ton frigo » collé → « Et toi ? Ton frigo, … ».
- Quotas : ZeroGPU gratuit épuisé après 7 images ; Cloudinary 36 crédits sur 50 utilisés ce mois (4 images à 9 crédits). Il reste 14 crédits : économiser, privilégier Hugging Face chaque matin.
- À juger à 24 h : part de passages (objectif < 32 %) et part regardée (objectif > 30 %) contre la recette 1 (40 % et 20 %).

## 02.12.2026 (tâche de 10 h 19) — Reels 104 et 105 publiés ; réserve 110 et 111 (recette 2)
- Publiés à 10 h 25 et 10 h 27 : 104 (KALLAX Suisse/France) https://www.instagram.com/reel/DgcOhAIuNyl/ et 105 (câble HDMI 18/48 Gbit/s) https://www.instagram.com/reel/DgcOtcXpe9B/ , Reels d'essai SS_PERFORMANCE.
- Ajoutés pour le 06.12 (11:00 et 19:00) : **110 — « Sur 5, ton radiateur ne chauffe pas plus vite »** (type A ; services cantonaux de l'énergie energie-environnement.ch + manuel Danfoss) et **111 — « Quelqu'un chez toi laisse l'enrouleur enroulé ? »** (type B ; Brennenstuhl, site suisse lectra-t.com : 1 000 W enroulé / 3 500 W déroulé, sécurité vers 65 °C). 45 s chacun.
- Images : ZeroGPU Hugging Face épuisé dès le matin (le quota se recharge mal après les 7 images de la veille au soir) → 2 images GPT Image 2 par Cloudinary (3 crédits chacune, reste 8 sur 50 ce mois) + 8 images Z-Image dans le pont GitHub (12 à 15 min chacune, 3 à 4 par passage). Compter environ 3 h pour 2 vidéos par le pont.
- Contrôle neuf : l'image GPT de l'enrouleur montrait un branchement impossible (câble de l'enrouleur branché dans sa propre prise) → refaite (un seul cordon au moyeu) ; image « tondeuse + enrouleur plein » sous « tout dérouler » et taille-haie absent → images séparées taille-haie / tondeuse avec câble étalé ; « la gaine fond » → « peut fondre » ; « ça passe » → « risque faible » ; la sécurité 65 °C attribuée à « ses enrouleurs » (source = ce fabricant). 110 : image de fenêtre sans vanne visible retirée ; mention de source passée de 36 à 44 px (la police mono paraît plus petite) ; titres limités à 800 px de large.
- Whisper / Chatterbox : « ne chauffe pas plus vite sur cinq » coupé en « …plus vite. Sur cinq, regarde… » (sens changé !) → phrase réécrite « Sur cinq, ton radiateur ne chauffe pas plus vite » (graine 23 juste). « tu aères » entendu « tu as air » → « tu ouvres la fenêtre ». « taille-haie » entendu « Taille A » → « Pour tailler la haie ». « Sans elle » entendu « Dans elle » → « Sans cette sécurité ». Voix 111 trop longue (53 s) : question commentaire (s10) retirée au montage.
- Pont GitHub : un commit `[skip-bridge]` poussé pendant qu'un passage attend fait sauter le passage en attente (concurrence GitHub) ; relancer avec `gh api -X POST repos/marcio198555/marcio-mota-tech/actions/workflows/tiktok-bridge.yml/dispatches -f ref=tiktok-autopilot`.
- File après cette tâche : 4 en attente (106, 107, 110, 111).
- Premier relevé recette 2 (vidIQ, 02.12 vers 14 h, ~21 h après publication) : 108 frigo 125 vues, 61,2 % de passages, 15,3 % regardé ; 109 téléphone/oreiller 118 vues, 63,0 % de passages, 10,0 % regardé. Pire que la recette 1 au même âge (104 : 219 vues, 39,8 % ; 105 : 251 vues, 38,4 %, à ~5 h). Publiés à 17 h 40 et deux d'un coup : prudence, jugement prévu lundi (point 9) après 6 Reels. Piste si ça se confirme : l'image 0 « dessin 3D » est zappée plus vite que le fond sombre à gros chiffre. Aucun Reel au-dessus de 1 500 comptes touchés.

## 03.12.2026 (tâche de 10 h 19) — Reels 106 et 107 publiés ; réserve 112 et 113 (recette 2)
- Publiés à 10 h 25 et 10 h 28 : 106 (couteau suisse Suisse/France) https://www.instagram.com/reel/DgezPuIzDy0/ et 107 (télé 55 ou 65 pouces) https://www.instagram.com/reel/DgeziCVgEZ2/ , Reels d'essai SS_PERFORMANCE (106 : environ 2 min 30 avant PUBLISHED).
- Ajoutés pour le 07.12 (11:00 et 19:00), 45 s chacun : **112 — « Ton micro-ondes ne chauffe pas de l'intérieur »** (type A ; FDA : extérieur par les ondes, cœur par conduction, récipient chauffé par l'aliment ; USDA : mélanger à mi-cuisson, repos d'au moins 3 min) et **113 — « Quelqu'un chez toi branche la bouilloire et le café sur la même multiprise ? »** (type B ; CIPI, centre suisse de prévention des incendies : multiprise 2300 W en général, café 1400 W, bouilloire 2000 W, disjoncteur parfois après plusieurs jours, jamais en cascade). Le CIPI (bfb-cipi.ch) est une très bonne source suisse pour d'autres sujets « Quelqu'un chez toi… » (sèche-linge, fer à repasser, batteries, télé, frigo).
- Images : 5 par Hugging Face ZeroGPU (quota épuisé au 8e essai ; 2 essais refusés par le filtre, qui renvoie une image « maybe not safe » quand le prompt contient « ice crystals » ou « fire / flames », même en négatif : ne plus écrire ces mots, dessiner la chaleur avec le moteur) + 3 par le pont GitHub (≈ 13 min chacune). Le pont dessine mal « une multiprise branchée dans une autre » (une seule multiprise à chaque fois).
- Petits affichages ou graduations des appareils dans les images IA : les effacer avec un aplat flou (PIL) avant `ai_asset.py` (micro-ondes : affichage bleu ; plafond de la cavité).
- Contrôle neuf : MAJEUR, la coupe du micro-ondes avait un disque cyan lumineux au centre du bol, compris comme « la chaleur est au cœur » pendant « l'extérieur d'abord » → disque effacé et plan remplacé par la lasagne (bords dorés, cœur bleu pâle) ; « attends 3 min » → « AU MOINS 3 MIN » ; « c'est la soupe » → « c'est l'aliment » ; bordure visible pendant les zooms à 1,0 → z0/z1 au moins 1,04 ; mention de source 44 → 48–54 px. 113 : sous-titre « plusieurs jours » affiché pendant le silence (captime se cale sur la fin du segment quand il y a une longue pause) → temps repris de Whisper dans timeline_words.json puis rendu sans repasser par captime ; « quelques minutes pour surchauffer » → « peuvent suffire ».
- Whisper / Chatterbox (graine 42) : les deux voix justes du premier coup.
- Le dossier `/home/claude/studio/sfx` n'existe pas dans un conteneur neuf : `python3 autopilot/audio/synth.py sfx /home/claude/studio/sfx` avant `finish.sh`.
- Relevé vidIQ du jour (Reels d'essai, à vie) : 108 frigo 125 vues (61,2 % de passages, 15,3 % regardé), 109 téléphone/oreiller 118 vues (63,0 %, 10,0 %), contre 104 KALLAX 412 vues (39,0 %) et 105 HDMI 269 vues (39,3 %) de la recette 1 au même âge. Aucun Reel d'essai au-dessus de 1 500 vues (meilleur : BILLY 1 246). Jugement de la recette 2 lundi 07.12, comme prévu (point 9).
- File après cette tâche : 4 en attente (110, 111, 112, 113).

## 04.12.2026 (tâche de 10 h 19) — Reels 110 et 111 publiés ; réserve 114 et 115 (recette 2)
- Publiés à 10 h 24 et 10 h 26 : 110 (radiateur sur 5) https://www.instagram.com/reel/DghX6RZSkBM/ et 111 (enrouleur) https://www.instagram.com/reel/DghYLY7PfgE/ , Reels d'essai SS_PERFORMANCE (environ 1 min chacun avant PUBLISHED).
- Ajoutés pour le 08.12 (11:00 et 19:00) : **114 — « Ton four ne chauffe pas tout le temps »** (type A, 44 s ; notices Siemens HB556AB, Bosch, Neff : « coupures de chauffe », enfourner quand le symbole s'éteint la 1re fois, porte le moins possible) et **115 — « Quelqu'un chez toi oublie le filtre du sèche-linge ? »** (type B, 43 s ; notices Bosch WTS865B1FF et ASKO TDC112HP + CIPI). Aucune notice ne dit en toutes lettres « pour maintenir la température » : ne pas l'affirmer.
- Notices BSH (Bosch, Siemens, Neff) : très bonnes sources pour le type A (« Ce qui se passe dedans ») ; Firecrawl `search` avec une phrase exacte entre guillemets trouve vite le bon PDF ; un agent neuf extrait les citations mot pour mot (texte de certains PDF Bosch/Neff codé : relire).
- Images : 6 images Hugging Face ZeroGPU ce matin, sans refus ni quota atteint (prompts sans « fire », « flames », « ice »). Le modèle dessine souvent un affichage avec du faux texte sur les appareils : l'effacer en peignant la couleur du panneau prise **hors de l'ombre** (sinon tache grise) avec un masque arrondi flou. Une image « intérieur de four » calme + allumé/éteint dessiné par le moteur (halo / ellipse sombre sur la résistance) marche mieux qu'une image avec des vagues de chaleur (qui ressemblent à des flammes).
- `assemble_vo.py --gaps sNN=x` ajoute la pause **après** sNN (pas avant).
- Contrôle neuf : MAJEUR, 114 « …ÇA COUPE » à l'écran après le mot « coupe » (cycle régulier) → allumé/éteint calé sur les temps des mots (timeline_words) ; 115 : nom exact du CIPI à l'écran, croix semi-transparentes, mention de source sur pastille sombre.
- Whisper : 114 juste du premier coup ; 115 « tapis dessous » entendu « tapis de seau » → « tapis sous l'appareil » (graines 11, 23, 42 toutes justes, gardé 23). captime répartit mal les mots d'une prise remplacée : temps repris de Whisper dans timeline_words.json, puis rendu et mixage sans repasser par captime.
- Relevé vidIQ du jour : 106 couteau suisse Suisse/France (recette 1) 1 385 vues, 35,2 % regardé, 21,3 % de passages (le meilleur Reel d'essai à ce jour, sous les 1 500) ; 107 télé 55/65 pouces 127 vues, 59,2 % de passages. Le Reel normal de Marcio (4 boîtes JLab, 03.12) : 18 602 vues. Jugement de la recette 2 lundi 07.12.
- File après cette tâche : 4 en attente (112, 113, 114, 115).

## 05.12.2026 (tâche de 10 h 19) — Reels 112 et 113 publiés ; réserve 116 et 117 (recette 2)
- Publiés à 10 h 24 et 10 h 26 : 112 (micro-ondes) https://www.instagram.com/reel/Dgj8vbFhVIn/ et 113 (bouilloire + café sur la même multiprise) https://www.instagram.com/reel/Dgj86lNh22Z/ , Reels d'essai SS_PERFORMANCE (environ 1 min 30 chacun avant PUBLISHED).
- Ajoutés pour le 09.12 (11:00 et 19:00), 45 s chacun : **116 — « Ton disjoncteur ne coupe pas toujours tout de suite »** (type A ; FAQ Legrand : thermique = bilame, 2 min à plusieurs min ; magnétique = courts-circuits, < 0,02 s ; Larousse pour « bilame ») et **117 — « Quelqu'un chez toi charge sa trottinette dans le couloir ? »** (type B ; CIPI, page batteries lithium-ion : recharge, voies d'évacuation, nuit, garage froid en hiver, heures ou jours après une chute). La page CIPI lithium-ion donne encore des sujets (téléphone après une chute, stockage à 50 %, batteries au soleil).
- Images : Hugging Face ZeroGPU épuisé dès la 1re image ce matin (et la seule image faite, une « vue en coupe d'un disjoncteur », ressemblait à un visage) → 6 images par le pont GitHub (≈ 13 min chacune, 3 par passage après les voix). Les vues en coupe d'un mécanisme sont ratées par Z-Image : **dessiner le mécanisme avec le moteur** (schéma du disjoncteur : bilame qui chauffe et se plie, bobine qui tire le noyau, manette qui bascule), les images IA gardent le décor. Prompt « empty space at top and bottom » : parfois la moitié basse de l'image reste blanche (dj_salon_noir, rejetée ; lampes allumées en plus pour une « coupure de courant »).
- Faux texte sur les objets (étiquette de batterie, petite étiquette de rail) : effacé ; une tache se répare mieux en recopiant un morceau voisin identique (module suivant du tableau) qu'avec un aplat de couleur.
- Contrôle neuf (2 agents) : MAJEUR, beaucoup de titres affichés en entier dès le début de la phrase, 1,5 à 4 s avant le mot → **titres découpés ligne par ligne, chaque ligne calée sur le temps du mot dans timeline_words.json** (à faire d'emblée pour les prochaines scènes). « elle finit par tout couper » → « couper le courant » (un disjoncteur ne coupe que son circuit) ; « électroaimant » sans source → « le deuxième gardien est magnétique ». Sous-titres `maxWidth` 740 et `y` 1420 (les lignes longues touchaient x ≈ 910) ; titres `maxWidth` 760 ; mention de source sous les sous-titres (y 1560) pour ne pas couvrir le schéma.
- Whisper : « une batterie » entendu « une bateau-vie » (graine 42) → graines 11, 23 et 7 toutes justes (gardé 23) ; « il guette les courts-circuits » entendu « il gâte les courses de pluie » (graine 42), justes avec 11 et 23. Un passage du pont = voix puis images ; Whisper passe avant les voix, donc compter un passage de plus pour vérifier une nouvelle prise.
- Le conteneur ne peut pas télécharger le modèle Whisper (Hugging Face bloqué) : Whisper seulement par le pont.
- File après cette tâche : 4 en attente (114, 115, 116, 117).
- Relevé vidIQ du jour (vers 13 h, Reels d'essai, à vie) : recette 2 — 110 radiateur 267 vues (60,2 % de passages, 14,2 % regardé), 111 enrouleur 149 (47,8 %, 25,4 %), 112 micro-ondes 67 (46,9 %, 15,0 %, ~3 h), 113 multiprise 139 (57,4 %, 15,1 %, ~3 h) ; recette 1 — 106 couteau suisse 1 388 vues (21,3 %, 35,2 %, toujours le meilleur, sous les 1 500), 104 KALLAX 413, 105 HDMI 269, 107 télé 127. Aucun Reel d'essai au-dessus de 1 500. Jugement de la recette 2 lundi 07.12 (point 9) : pour l'instant la part de passages reste au-dessus de 32 % sur tous les Reels de la recette 2.

## 07.12.2026 (tâche de 10 h 19) — Reels 114 et 115 publiés
- Publiés à 10 h 26 et 10 h 28 : 114 (four) https://www.instagram.com/reel/DgpGfvNzDiG/ et 115 (filtre du sèche-linge) https://www.instagram.com/reel/DgpGtbzx7YE/ , Reels d'essai SS_PERFORMANCE (environ 45 s chacun avant PUBLISHED).
- Aucune trace d'une tâche le 06.12 (pas de commit ce jour-là) : rien n'a été publié le 06.12.

## 07.12.2026 — Bilan du lundi : Reels d'essai de la semaine du 01.12 au 05.12 (file `reels_queue.json` seulement) et jugement de la recette 2 (point 9)
Source : vidIQ `vidiq_instagram_my_post_analytics` (Reels, publiés du 01.12 au 07.12), relevé le 07.12 vers 10 h 30, chiffres à vie. Exclus : le Reel normal de Marcio (4 boîtes JLab, 03.12 : 18 649 vues, 38,3 % regardé, 9,4 % de passages) et 114/115 (publiés ce matin, 0 vue). « Comptes touchés » : non renvoyés par cet outil ; « partages » : 0 partout, y compris pour le Reel JLab à 18 649 vues, donc **donnée probablement absente** (pas un vrai zéro). 12 Reels d'essai de la file.

| Jour | Sujet | Recette | Vues | Regardé | Passages | Durée |
|---|---|---|---|---|---|---|
| 83 (01.12) | Lampe torche 10 000 lumens | 1 | 272 | 17,4 % | 42,1 % | 63 s |
| 103 (01.12) | Batterie externe en avion | 1 | 167 | 18,0 % | 48,4 % | 63 s |
| 104 (02.12) | KALLAX Suisse/France | 1 | 417 | 27,2 % | 39,0 % | 63 s |
| 105 (02.12) | Câble HDMI 18/48 Gbit/s | 1 | 269 | 15,0 % | 40,1 % | 63 s |
| 106 (03.12) | Couteau suisse Suisse/France | 1 | 1 390 | 35,2 % | 21,3 % | 63 s |
| 107 (03.12) | Télé 55 ou 65 pouces | 1 | 127 | 15,3 % | 60,0 % | 63 s |
| 108 (01.12, 17 h 40) | Frigo (dedans) | 2 | 125 | 15,3 % | 61,2 % | 38 s |
| 109 (01.12, 17 h 40) | Téléphone sous l'oreiller | 2 | 118 | 10,0 % | 63,0 % | 45 s |
| 110 (04.12) | Radiateur sur 5 (dedans) | 2 | 267 | 14,6 % | 60,2 % | 45 s |
| 111 (04.12) | Enrouleur enroulé | 2 | 149 | 25,4 % | 47,8 % | 45 s |
| 112 (05.12) | Micro-ondes (dedans) | 2 | 104 | 12,7 % | 52,0 % | 45 s |
| 113 (05.12) | Bouilloire + café, multiprise | 2 | 151 | 16,5 % | 59,0 % | 45 s |

**Recette 2 contre recette 1 (médianes, n = 6 chacune)** : vues 137 contre 271 ; part regardée 15,0 % contre 17,7 % ; passages 59,6 % contre 41,1 %. La recette 2 fait moitié moins de vues et beaucoup plus de passages, malgré des vidéos plus courtes. Aucun Reel au-dessus de 1 500 vues (meilleur : couteau suisse 1 390).

Ce qui a marché :
- **Suisse contre France sur un produit très connu** reste de loin le meilleur : couteau suisse 1 390 vues, 21,3 % de passages (le plus bas jamais mesuré), 35,2 % regardé ; KALLAX 417. Avec BILLY (1 246) et Thermomix (1 144) la semaine d'avant, c'est 4 des 5 meilleurs Reels d'essai.
- Dans la recette 2, le seul sujet regardé correctement est l'enrouleur (25,4 %, 47,8 % de passages) : un geste concret et une conséquence visible.

Ce qui n'a pas marché :
- **La 1re image « illustration 3D »** : les 6 Reels de la recette 2 ont 48 à 63 % de passages, contre 21 à 48 % pour la recette 1 (fond sombre, question et chiffre en gros), sauf la télé (60 %). Hypothèse la plus probable : le dessin 3D se lit comme une pub ou un dessin animé et se fait zapper avant la question.
- « Ce qui se passe dedans » (frigo, radiateur, micro-ondes) : 104 à 267 vues ; « Quelqu'un chez toi… » : 118 à 151 vues. Aucun des deux types ne fonctionne mieux.
- Une accroche affirmative (« Ton frigo ne fabrique pas de froid ») au lieu d'une question A ou B : la règle du bilan du 30.11 n'a pas été suivie par la recette 2.

**Jugement (point 9) : la recette 2 échoue** (médiane 137 vues < 700, passages 59,6 % > 32 %). Ce que je change (écrit en tête d'INSTAGRAM.md, « Révision du 07.12 ») : on garde un sujet « dedans » et un sujet « Quelqu'un chez toi… » par jour (consigne de la tâche), mais
1. **première seconde = fond sombre de la recette 1, la question A ou B en très gros (avec un chiffre si possible)** ; les illustrations 3D seulement après 2 s, en appui ;
2. **accroche toujours en question A ou B**, réponse gardée pour la fin (« Sur 5 ou sur 3 : lequel chauffe plus vite ? ») ;
3. durée 40 à 50 s ;
4. si le prochain jugement échoue encore, le sujet B devient « Suisse contre France sur un produit très connu » (le seul format qui marche).
Prochain jugement : quand 6 Reels de la révision auront 3 jours (les premiers partent le 10.12, après 116 et 117 déjà en file).

Nouveaux outils (recherche du lundi, SearchSkills et SearchMcpRegistry : voix, images, montage, Instagram) : rien de nouveau, gratuit et utile ; les connecteurs déjà là (vidIQ, Hugging Face Spaces, Cloudinary, Supermetrics) restent les meilleurs.

## 08.12.2026 (tâche de 10 h 19) — Reels 116 et 117 publiés ; réserve 118 et 119 (recette 2 révisée du 07.12)
- Publiés à 10 h 24 et 10 h 25 : 116 (disjoncteur) https://www.instagram.com/reel/DgrrGf8Bqwh/ et 117 (trottinette dans le couloir) https://www.instagram.com/reel/DgrrSUihvg_/ , Reels d'essai SS_PERFORMANCE (environ 45 s chacun avant PUBLISHED).
- La tâche du 07.12 avait préparé 118 (bouilloire : 100 °C ou vapeur ?, Ingenia / Royal Academy of Engineering) et 119 (vraies bougies sur le sapin : cire ou LED ?, CIPI / bpa / Suva 25.11.2026) jusqu'aux voix et aux reprises Whisper, sans les finir ni les noter ici. **Toujours regarder `days/` et `tts/out/` avant de commencer de nouveaux sujets** : j'avais déjà cherché d'autres sujets (induction, bougies de l'Avent) avant de m'en apercevoir.
- Prises gardées : 118 = voix d'origine (graine 42) + s09 et s12 de `day118b` (l'original répétait « À 100 degrés… » et finissait par « et ») ; 119 = voix d'origine + s02 et s10 de `day119r1` (« les spécialistes suisses » au lieu du nom inexact) + s11 de `day119b`. « LED » est transcrit « l'aide » par Whisper dans s01 (prononcé « lède ») : accepté. Montage depuis un dossier de travail `/home/claude/studio/srcNN` (copie de `tts/out/dayNN` + prises remplacées, manifest mis à jour), `SRC=… GAP=0.05 TGT=50 finish.sh NN` : 48,1 s et 48,8 s.
- Ajoutés pour le 10.12 (11:00 et 19:00). Ce sont les premiers Reels de la révision du 07.12 (image 0 sombre avec la question A ou B en très gros, illustrations 3D après 2 s, réponse à la fin).
- Contrôle neuf : aucun défaut critique ni majeur. Mineurs laissés : « descend jusqu'au socle » un peu plus affirmatif que « souvent près du socle » ; deux libellés de source différents dans 118 (Royal Academy / Ingenia) ; étiquettes de 30 à 38 px (viser 40 px) ; 119 dit « pendant l'Avent » alors que le communiqué parle de « l'Avent et Noël » (la légende dit « l'Avent et Noël ») ; la fin n'est pas une vraie boucle (carte « Abonne-toi » au lieu de l'image 0). Pour les prochaines scènes : finir sur le cadre de l'image 0, étiquettes ≥ 40 px.
- Hugging Face ZeroGPU : épuisé dès la 2e image ce matin (la 1re, une plaque à induction, montrait une flamme de gaz : rejetée). Idées gardées pour les prochaines réserves, sources déjà lues : **plaque à induction « c'est la plaque ou la casserole qui chauffe ? »** (Siemens CH : le champ magnétique « agit directement sur le fond de l'ustensile » ; « La plaque est en fait chauffée par la chaleur dégagée par le récipient » ; sans casserole adaptée, le niveau clignote et le foyer s'éteint après 90 s ; Bosch CH : test de l'aimant de frigo) et **bougies de l'Avent laissées allumées en quittant la pièce** (communiqué CIPI/bpa/Suva 2025 : couronne sèche « peut s'enflammer en quelques secondes », bougies à remplacer à deux doigts, surface résistant au feu ; à ne faire qu'en 2027 ou en changeant d'angle, trop proche de 119).
- File après cette tâche : 2 en attente (118, 119). La prochaine tâche doit produire 2 vidéos neuves (préparer les images par le pont dès le début : ZeroGPU ne suffit pas).

## 08.12.2026 (11 h) — Marcio : « Tes Reels d'essai ne marchent pas, change de stratégie » → recette 3 (format R)
- Chiffres vidIQ (Reels du 08.11 au 08.12) : vraies vidéos de Marcio en Reel normal 8 053 à 18 659 vues (9 à 24 % de passages) ; meilleurs Reels d'essai IA 1 145 à 1 498 (recette 1) ; recette 2 : 94 à 267 (48 à 68 % de passages). Décision écrite en tête d'INSTAGRAM.md (« Recette 3 ») : les Reels d'essai se font maintenant avec les vraies vidéos de Marcio (`r_queue.json`), seulement ses plans (pas les rendus ni la fin de la marque), 25 à 30 s, accroche en gros, sa voix d'origine.
- 118 et 119 passent « en pause ». Premiers Reels d'essai R pour le 09.12 : **r120 montre GPS PAJ** (Dc1oggUCm5w, 10 922 vues à l'origine ; 30,9 s, transitions de son montage gardées) et **r121 FRITZ!Box 5690 XGS** (DdMALi2j44w, 10 738 vues ; 25,7 s ; rendus 3D de la marque coupés, phrase coupée retirée).
- Légende d'origine introuvable par vidIQ (`watch_shortform_content` ne la donne pas ; `ig_profile_reels` ne remonte pas à une date) : mention « Publicité · produit offert par @marque » mise d'après les tags vus dans la vidéo (@paj_gps / @influenster, @fritz.com_ch). `watch_shortform_content` (10 crédits) dit si le son est une voix et quels passages viennent de la marque : utile avant chaque montage R. Voix FRITZ = voix de synthèse ; `isAiGenerated` true pour les deux par prudence.
- Sources déjà téléchargées pour les prochains : `bridge/out/ig_DewZUCXjCS-.mp4` (Kaiweets, 5 209 vues) et `ig_DcRlK3Xlc47.mp4` (Meross, 3 306). Les autres « à faire » : à importer (vidiq_video_upload avec le lien du Reel, ou Windsor § 12).

## 09.12.2026 (tâche de 10 h 19) — Reels d'essai R r120 et r121 publiés ; réserve r122 et r123 (recette 3)
- Publiés à 10 h 24 et 10 h 26 : r120 (montre GPS PAJ) https://www.instagram.com/reel/DguP-PWypR0/ et r121 (FRITZ!Box 5690 XGS) https://www.instagram.com/reel/DguQMjnsvOb/ , Reels d'essai SS_PERFORMANCE (environ 40 s et 55 s avant PUBLISHED). Premiers Reels d'essai du format R.
- Ajoutés pour le 10.12 (11:00 et 19:00), format R : **r122 PicoCalc** (DdMDjmvCNHk, 6 001 vues à l'origine ; 24,5 s, 9 passages : écran BASIC au début et à la fin = vraie boucle, montage entre les deux) et **r123 JLab 5 boîtes** (DeFV83ilHZB, 5 616 vues ; 25 s, ses 5 déballages dans l'ordre 1 à 5, cartes « studio » IA d'origine coupées). Son : musique libre `synth.py bed --novoice` (la voix IA de JLab est retirée), donc `isAiGenerated` false pour les deux.
- Règle des 60 jours appliquée : Kaiweets (DewZUCXjCS-, 21.10) sauté, pas encore 60 jours ; il redevient possible à partir du 20.12. Water-to-Go sauté (sujet d'eau). Prochaines sources : Temtop W100 (DeFc8Qlm7Z1, déjà dans `bridge/out/`, 87 s, légende lue), puis Ecowitt, Kinera, manette…
- Récupération qui marche sans Windsor : `vidiq_video_upload` avec le lien du Reel (gratuit) → lien GCS signé ; le conteneur ne peut pas le télécharger (proxy 403) mais le pont oui : `bridge/urls.txt`, push sans `[skip-bridge]`, fichier dans `bridge/out/` en 3 à 5 min. Légende d'origine : Windsor `get_data` (connector instagram, champs media_shortcode, media_url, media_caption) **avec `date_from` couvrant la date de publication** (sans date : 0 ligne).
- `urls.txt` vidé après usage (les anciennes lignes étaient re-téléchargées à chaque passage).
- Contrôle par un agent neuf : aucun défaut critique ni majeur ; phrase d'envoi de r122 corrigée (« démonte tout » → « veut tout monter lui-même ») ; « LDAC avec source compatible » précisé.
- File après cette tâche : 2 en attente (r122, r123) ; 118 et 119 en pause. Prochaine tâche : produire 2 nouveaux R (Temtop + suivant).

## 10.12.2026 (tâche de 10 h 19) — Reels d'essai R r122 et r123 publiés ; réserve r124 et r125 (recette 3)
- Publiés à 10 h 25 et 10 h 26 : r122 (PicoCalc) https://www.instagram.com/reel/Dgw05L4xXKz/ et r123 (JLab 5 boîtes) https://www.instagram.com/reel/Dgw1A7PBVcW/ , Reels d'essai SS_PERFORMANCE (environ 35 s et 30 s avant PUBLISHED).
- Ajoutés pour le 11.12 (11:00 et 19:00), format R : **r124 Temtop W100** (DeFc8Qlm7Z1, 5 376 vues à l'origine ; 22,3 s ; l'écran sorti de la boîte en premier, puis le déballage, « la finition est soignée », fin « Arrête de deviner ce que tu respires » ; voix et sous-titres d'origine ; rendus 3D, décors IA et carte de fin orange de la marque coupés) et **r125 Ecowitt Wittboy WS3901** (DcqoC13gTrE, 3 044 vues ; 22,8 s ; capteur WS90 sorti de la boîte puis console ; musique libre ; plans extérieurs sur ciel bleu, sans doute de la marque, coupés).
- Sources écartées : **Audeze Maxwell 2** (DcEQql7DlbH) : mains tatouées et deux décors différents, plus des plans studio, peut-être pas les images de Marcio → « exclue » ; **devolo Magic 2** (DcCLnfNEZ7m) : un présentateur filmé de face (visage) et des rendus → « exclue » ; **Meross** (DcRlK3Xlc47) : vidéo paysage dans un cadre avec captures d'appli, trop petite en 9:16 (sautée, pas exclue). Toujours faire la planche (`--scan`) avant de choisir : 2 des 4 sources du jour n'étaient pas filmées par Marcio.
- Coupe dans une voix sur musique : `silencedetect` ne trouve rien (la musique masque) ; ce qui marche : filtre 300–3400 Hz puis énergie par tranches de 50 ms (musique ≈ 50–55 dB, voix ≈ 65–75 dB). Les sous-titres incrustés ont environ 0,3–0,5 s de retard sur la voix.
- Source avec bandes floues en haut et en bas (Ecowitt) : recadrer la source avant `ig_cut.py` (`crop=540:960:90:150,scale=720:1280`, zoom ≈ 1,33).
- Contrôle par un agent neuf : aucun défaut critique. Corrigé : accroche r124 qui promettait « CO2 » sans mesure à l'image → « Elle mesure aussi l'air de mon appart » ; « produit offert » sans preuve dans la légende d'origine → « Publicité · partenariat avec @temtopaqm » (règle : « produit offert » seulement si la légende d'origine parle de cadeau ou de « merci pour cette découverte »). Laissé : r125 finit sur la console encore éteinte (pas de vraie boucle). Pas de Whisper pour les R (voix d'origine, sous-titres d'origine).
- Voix de r124 : on ne sait pas si c'est la voix de Marcio ou une voix de synthèse → `isAiGenerated` true par prudence.
- Deux stations météo le même jour (r124, r125) : à éviter ensuite (varier les catégories). Prochaines sources : Kinera Sylvie (Db1YrNSkYVK), manette (Db48wigAoAL), écouteurs (Db41fIfiWO_), DcF9frbFc2f (outil de mesure) ; Kaiweets possible dès le 20.12.
- File après cette tâche : 2 en attente (r124, r125) ; 118 et 119 en pause. Jugement de la recette 3 lundi 14.12.
- Relevé vidIQ du jour (vers 10 h 45, à vie) : premiers R après ~1 jour : r120 montre GPS 119 vues (13,4 % regardé, 48,2 % de passages), r121 FRITZ!Box 73 vues (12,9 %, 72,2 %). Pour l'instant pas mieux que la recette 2 (116 disjoncteur 191, 117 trottinette 183). À confirmer au jugement du 14.12. Aucun Reel d'essai au-dessus de 1 500.

## 11.12.2026 (tâche de 10 h 19) — Reels d'essai R r124 et r125 publiés ; réserve r126 et r127 (recette 3)
- Publiés à 10 h 24 et 10 h 25 : r124 (Temtop W100) https://www.instagram.com/reel/DgzZklWRa8K/ et r125 (Ecowitt WS3901) https://www.instagram.com/reel/DgzZrvavYtQ/ , Reels d'essai SS_PERFORMANCE (environ 25 s et 35 s avant PUBLISHED).
- Ajoutés pour le 12.12 (11:00 et 19:00), format R : **r126 Kinera Sylvie** (Db1YrNSkYVK, 2 723 vues à l'origine ; 24 s ; écouteur tenu en main en premier, puis boîtier, intérieur, modes, boîtier ouvert ; fin sur le même plan de l'écouteur = vraie boucle) et **r127 Qingping Air Monitor 2** (Db6eMfAFS_E, 1 778 vues ; 21,7 s ; écran des mesures touché au doigt en premier, boîte, menus, dos de l'appareil, retour à l'écran = boucle ; écran « New York City » et carte de fin de la marque coupés). Son : musique libre (`synth.py bed --novoice`), `isAiGenerated` false pour les deux.
- Sources écartées après la planche : **Kaiweets HT208D** (DcF9frbFc2f, « exclue ») : seul le kit sur la table est marqué « mon vrai kit », les tests sur l'établi ont un autre décor ; **manette GameSir G7 Pro** (Db48wigAoAL, « exclue ») : plusieurs décors et des mains différentes ; **BOBOVR** (DcHPqnNiqXa, « exclue ») : surtout des images de la marque dans un cadre ; **Zemismart ZMR4** (DcHPll7iAHs) : vidéo dans un cadre, trop petite (sautée) ; **avant/après** (DZhxR7gifnP) : 8 s seulement (sautée). 5 des 7 sources du jour inutilisables : en télécharger 3 ou 4 d'un coup (une seule poussée du pont, environ 4 min) plutôt qu'une paire.
- `ig_cut.py` : « | » dans `--hook` force un retour à la ligne (évite un mot seul sur une ligne) ; `--hook-y 170` quand l'objet occupe le haut du cadre.
- Contrôle par un agent neuf : r127 publiable ; r126 avait 4 images d'un autre plan au tout début (coupe à 28,3 s au lieu de 28,6 s) et une fin sans boucle : corrigés (début à 28,6 s, plan de l'écouteur répété à la fin) puis vérifiés image par image. Toujours regarder les 8 premières images après montage. Laissés : textes incrustés de Marcio en anglais ou sans accents (« 7 metrics, live », « Boitier cuir graine »), « IPX4 » à l'écran (texte de Marcio, pas repris dans la légende).
- File après cette tâche : 2 en attente (r126, r127) ; 118 et 119 en pause. Prochaines sources possibles : écouteurs Db41fIfiWO_ (attention : 2e paire d'écouteurs, à espacer), DcHNegNgg61 (Apple Watch), DcHGda8kbWY (Flextail), Db_H2YEj63_ (devolo, vérifier qu'il n'y a pas de présentateur), Kaiweets DewZUCXjCS- dès le 20.12.
- Relevé vidIQ (vers 10 h 50, 7 derniers jours, à vie) : R — r120 montre GPS 119 vues (48,2 % de passages), r122 PicoCalc 114 (57,7 %), r121 FRITZ!Box 76 (71,2 %), r123 JLab 51 (79,5 %) ; recette 2 — 116 disjoncteur 191, 117 trottinette 183 (37,9 %). Pour l'instant le format R ne fait pas mieux. Aucun Reel d'essai au-dessus de 1 500. Jugement lundi 14.12.

## 11.12.2026 (après-midi, Marcio présent) — Recette 4 : « Suisse ou France » + « Le tableau de Marcio » (plus humain)
Marcio : « Ta stratégie pour les Reels ne fonctionne pas, essaie de changer », « aide-toi de tes agents, regarde sur le web s'il y a des skills », « fais vraiment un effort de réflexion », « je veux que le contenu soit plus humanoïde, pour ne pas ressembler aux contenus faits par d'autres IA », « tous les jours au moins 2 Reels d'essai avec les bons hashtags et le bon texte ».
- **Diagnostic chiffré** (vidIQ, Reels d'essai, à vie) : recette 1 du 21.11 au 03.12 = médiane 324 vues, 8 sur 29 au-dessus de 1 000 ; famille « Suisse ou France » = 5 sur 6 au-dessus de 1 000 (couteau suisse 1 390 et 21 % de passages, iPhone 17 le 09.11 : 2 174) ; recette 2 = médiane 148 (58 % de passages) ; recette 3 (reprises) = médiane 110 (57 %). Depuis le 04.12, portée du compte 200 à 400 par jour (1 000 à 3 600 en novembre).
- **Pourquoi la recette 3 a échoué** : le Centre d'aide Instagram dit qu'un Reel d'essai déjà partagé « may get limited reach » ; Mosseri (oct. 2026) sévit contre les essais du même contenu. Les gros chiffres des Reels normaux ne se comparent pas aux Reels d'essai (Mosseri : comparer un essai à un essai).
- **Recherche (agents)** : signaux pour les non-abonnés = temps regardé, envois, j'aime, passages avant 2–3 s (fiche Meta « Reels chaining ») ; règle IA du 02.12.2026 (voix réaliste non déclarée = plus recommandée) → `isAiGenerated` true partout, déjà le cas. Outils gratuits trouvés : skills Vyral (MIT, installés dans `autopilot/skills/`), Kyutai Pocket TTS, pycaps, HyperFrames, faster-whisper (notés dans `skills/README.md`).
- **vidIQ, recherche d'exceptions** : le thème France/Suisse en écran partagé explose en Romandie (« Le même métier » 1,1 M de vues, 541 fois la médiane du compte ; infirmier France/Suisse 179 000 ; stations de ski 1,7 M).
- **Sujets** : l'iPhone 17 était déjà fait (09.11) → remplacé par l'iPad Air (la Suisse moins chère : +34.80 et +51.32 CHF en France) ; LEGO Titanic (France −84.84 CHF, puis TVA suisse à la douane 51.37 → 33.47 CHF d'économie). Swatch : même référence plus chère en France (85 € contre 75 CHF), écarts faibles ; gardé en idée.
- **Plus humain** : ardoise et craie dessinées par le moteur (`render/ardoise.js`), polices manuscrites Caveat et Kalam (OFL), bruits de craie générés, voix Chatterbox clonée sur une vraie voix d'homme française donnée sous CC0 (Kyutai, `unmute-prod-website/fabieng-enhanced-v2.wav`, F0 ≈ 140 Hz), exaggeration 0,65, cfg 0,4 ; texte parlé (« J'ai fait le calcul. », « Bon. », « Mais attends. »), fin « Moi, je mesure tout. Toi, envoie-la à… ». Cette voix parle plus lentement (≈ 2,9 mots/s avec les pauses) : `trim_sil.py` sur une copie, puis `TGT=63` (tempo ≈ 1,07).
- Whisper : « En France ! » suivi d'un « en franc » parasite (s08 du 130) et « nonante-trois » entendu « 3 » (s06) → reprises avec les graines 11 et 23. Toujours écouter la fin des phrases exclamatives.
- Le pont : un MP4 de 161 Mo est refusé par GitHub → réencoder (`-crf 21 -maxrate 9M`) avant le commit.
- r126 et r127 (reprises) passent « en pause ». Le texte de la tâche programmée dit encore « Recette 2 » : il n'a pas pu être changé dans cette session (accord de Marcio nécessaire) ; la note en tête d'INSTAGRAM.md dit de lire « Recette 4 ».

## 12.12.2026 (tâche de 10 h 19) — rien à publier (day130 et day131 déjà partis à 8 h 33) ; réserve day132 et day133 (recette 4)
- Publication : 2 Reels d'essai déjà publiés aujourd'hui (day130 iPad Air, day131 LEGO Titanic, à 8 h 33 à la demande de Marcio) → aucune publication par la tâche (2 par jour au plus).
- La tâche dit encore « Recette 2 » ; INSTAGRAM.md (qui prime) a la Recette 4 en tête (décision de Marcio du 11.12) : réserve faite en recette 4.
- Ajoutés pour le 13.12 (11:00 et 19:00), « Le tableau de Marcio », 63,8 s chacun :
  - **day132 montre de course Garmin Forerunner 265** (010-02810-10) : la Suisse gagne. 359.90 CHF contre 419,99 € = 389.71 CHF (+29.81 en France) ; avec la remise de fin d'année Garmin Suisse (−50, jusqu'au 27.12) : 309.90, soit +79.81 en France. Accroche « une promo de Noël qui creuse l'écart » (le contrôle a refusé « qui change tout » : la promo ne change pas le gagnant).
  - **day133 mousseur Nespresso Aeroccino 3 noir** : la France gagne (sujet « surprise », marque suisse). 89.00 CHF contre 79,00 € + 0,36 € d'éco-participation = 73.64 CHF (−15.36 en France, Suisse +20,9 %) ; franchise-valeur de TVA jusqu'à 150 francs par personne et par jour (OFDF).
  - Cours BNS du 11.12.2026 : 0,9279. Prix lus en direct par des agents (Firecrawl, sans cache) ; Garmin, Nespresso : jamais de produit offert à Marcio.
- Autres prix relevés, utilisables plus tard (12.12, boutiques officielles) : **Swatch** SB01B127 « OOPS! » 140 CHF contre 160 € (= 148.46 CHF) et SO28B100 « MASA » 70 CHF contre 80 € : la Suisse 5,7 % moins chère, prix FR lus seulement dans les balises meta ; **Sonos Era 100** 189 CHF = 189 € (promo des deux côtés, normal 229 = 229) ; **Sonos Ace** 189 CHF contre 199 € (promo) ; **GoPro HERO13 Black** 419.90 CHF contre 449.99 € mais épuisée des deux côtés ; Nespresso Vertuo Lattissima Fr. 399 contre 199 € (à revérifier, prix FR peut-être conjoncturel). Bose et PlayStation : pas de boutique officielle suisse en ligne.
- Nouveaux dessins à la craie : `ARD.watch` (montre) et `ARD.frother` (mousseur sans anse) ; `ARD.divider` accepte `{ y2 }` pour ne pas couper « Qui paie le moins ? » ni « J'ai fait le calcul. » (y2 1135 dans l'accroche, 1080 en s02).
- Voix (Chatterbox, fabieng) : **« TVA » est lu « teva » ou « toi » → écrire « té-vé-a »** (juste avec les graines 7 et 11). **« Envoie-la… » avec points de suspension donne « en voilà »** ; « envoie-la donc » aussi souvent (3 prises sur 4) ; la prise d'origine sans pause était juste pour 133. « Prix des sites… » en début de phrase devient « Puis décide » → « Les prix viennent des sites… ». Une prise juste peut finir par un bruit parasite (« et l'ex-a- ») : couper le WAV au dernier mot (horodatage Whisper) avant le montage.
- Contrôle par un agent neuf : aucun défaut critique ; corrigés : accroche 132, « jusqu'à 150 francs » partout (règle : « n'excède pas »), prononciations, lignes pointillées. Laissé : la page FR de l'Aeroccino n'affiche pas de référence (même nom, couleur, capacités et dimensions).
- File après cette tâche : 2 en attente (day132, day133). La prochaine tâche publie ces 2 et doit refaire 2 vidéos (moins de 6 en attente). Compter environ 2 h 30 pour 2 vidéos avec 2 tours de reprises de voix : lancer les reprises des deux vidéos ensemble.
- Relevé vidIQ (vers 12 h 30, à vie, ~5 h après publication) : **day131 LEGO Titanic 1 365 vues, 41,7 % regardé, 30,9 % de passages, 3 partages** (déjà le meilleur début depuis le couteau suisse) ; day130 iPad Air 301 vues, 28,0 % regardé, 33,7 % de passages. Recette 4 : premiers passages sous 35 %, l'objectif du jugement du 21.12. Aucun Reel d'essai au-dessus de 1 500 comptes touchés pour l'instant (à revoir demain pour le LEGO).

## 13.12.2026 (tâche de 10 h 19) — day132 et day133 publiés ; réserve day134 et day135 (recette 4)
- Publiés à 10 h 31 et 10 h 34 : day132 (Garmin Forerunner 265) https://www.instagram.com/reel/Dg4j6prhOiO/ et day133 (Nespresso Aeroccino 3) https://www.instagram.com/reel/Dg4kLwTBA8B/ , Reels d'essai SS_PERFORMANCE. Pour day133, vidIQ a d'abord répondu « réponse de publication non concluante » : un nouvel appel avec le même containerId a donné PUBLISHED, sans lien ; le lien a été retrouvé avec `vidiq_instagram_my_post_analytics` (un seul Reel publié, pas de doublon).
- Relevé vidIQ (vers 10 h 35, à vie, ~27 h après publication) : **day131 LEGO Titanic 1 466 vues, 1 297 comptes touchés, 42,5 % regardé, 30,8 % de passages, 3 partages** ; day130 iPad Air 580 vues, 525 comptes touchés, 29,4 % regardé, 32,3 % de passages, 0 partage. La version « piège de la douane » (LEGO) fait mieux que « la Suisse gagne » (iPad). Aucun Reel d'essai au-dessus de 1 500 comptes touchés.
- Réserve pour le 14.12 (11:00 et 19:00), « Le tableau de Marcio », 63,7 s chacun, sur le modèle du LEGO (douane) :
  - **day134 Sonos Move 2** : type « piège ». 499 CHF = 499 € (« le même chiffre ! ») ; 499 € = 463.02 CHF (−35.98 en France), mais TVA suisse 37.50 à la douane → environ 500.52 CHF, 1.52 de plus qu'en Suisse.
  - **day135 KitchenAid Artisan 5KSM175 crème** : 619 CHF contre 569 € = 527.98 CHF (−91.02), TVA 42.77 → environ 48.25 CHF d'économie.
  - Prix lus en direct le 13.12 par des agents (Firecrawl, sans cache). Cours BNS du 11.12.2026 : 0,9279.
- Sujets écartés : **Samsung** (a offert des produits à Marcio, `r_queue.json` : @samsungswitzerland) ; Dyson Airwrap i.d. (349 CHF contre 549 €, mais promo suisse à la date de fin douteuse) ; De'Longhi Magnifica S et Dyson Supersonic Nural (en rupture en Suisse). Gardés pour plus tard : **Philips Hue** (kit 3 ampoules + Bridge, 200 CHF contre 199,99 € : même piège, la France plus chère de 0.60 CHF après la douane), **Swatch C-BLACK SB03B100** (130 CHF contre 150 € = 139.19 : la Suisse gagne de 9.19, sous 150 francs), Sonos Era 100 (189 = 189, promo des deux côtés), Dyson Airwrap Co-anda2x (529 CHF en promo contre 649 €).
- Nouveaux dessins à la craie : `ARD.speaker` (enceinte) et `ARD.mixer` (robot pâtissier).
- Voix : une prise de 16 s pour une phrase de 4 s (s11 de 135, du charabia après la phrase) : **toujours regarder la durée de chaque WAV avant le montage** ; la prise juste a été coupée au dernier mot. « Envoie-la à celui qui croit… » est encore devenu « en voilà » (2 graines sur 3) : « envoie cette vidéo à celui qui… » est juste avec les deux graines. « Les prix viennent… » est sorti « Les prisions » une fois (reprise juste avec la graine 23).
- Contrôle par un agent neuf : aucun défaut critique. Corrigés : « ≈ » devant « + 1.52 CHF en France » (la douane convertit à son propre cours), cercles agrandis, sous-titre de 135 s11 aligné sur la voix (« environ 48 francs »), « Office fédéral de la douane » plus grand et plus clair. Laissés : « le cours du jour » (c'est le cours du 11.12, dit à la fin), accroche « Ta Sonos en France ? » alors que « toi » est côté Suisse (même accroche que les Reels précédents), fin de 134 « envoie cette vidéo » au lieu de « envoie-la ».
- File après cette tâche : 2 en attente (day134, day135). Lundi 14.12 : la prochaine tâche fait aussi le bilan de la semaine.

## 14.12.2026 (tâche de 10 h 19, lundi) — accès Instagram expiré : rien publié ; réserve day136 et day137 (recette 4) ; pas de bilan chiffré
- **Publication impossible** : à 10 h 27, `vidiq_instagram_publish_reel` pour day134 (Sonos) a répondu « Instagram access expired or was revoked » (Meta code 190). `vidiq_social_account_list` disait pourtant `canPublish: true` quelques minutes avant : **ce champ ne prouve pas que le jeton Meta est encore valable**. day134 passe en « erreur » (consigne : pas de nouvel essai) ; day135 n'a pas été tenté (même accès), il reste « en attente ». Marcio a reçu un message pour reconnecter Instagram dans vidIQ.
- **Bilan du lundi impossible** : `vidiq_instagram_my_post_analytics` refuse aussi (accès expiré), et Windsor (connecteur instagram, compte 17841468820761900) répond « session invalidated because the user changed their password or Facebook has changed the session » : les deux jetons Meta sont tombés en même temps. Aucun chiffre de la semaine n'est donc disponible ; aucun n'est inventé. Derniers chiffres connus (relevé du 13.12, ci-dessus) : day131 LEGO 1 466 vues, day130 iPad 580 vues. Le jugement de la recette 4 reste prévu le lundi 21.12 (point 8), si l'accès est revenu.
- **Outils (recherche hebdomadaire)** : SearchSkills (« instagram reels », « hook », « voiceover », « subtitles ») : rien. SearchMcpRegistry : rien de nouveau et gratuit pour nous ; Windsor.ai est déjà connecté et sert de 2e source de chiffres Instagram quand vidIQ ne répond pas (champs valides : `media_shortcode`, `timestamp`, `media_views`, `media_reach`, `media_shares`, `media_reel_skip_rate`, `media_reel_avg_watch_time` ; pas `media_reel_views` ni `media_timestamp`).
- Réserve pour le 15.12 (11:00 et 19:00), « Le tableau de Marcio », 63,7 s chacune, prix lus en direct le 14.12 (Firecrawl, maxAge 0) :
  - **day136 Google Pixel 10 128 Go** (type « la Suisse gagne, et la douane en plus ») : 699 CHF contre 799 € = 741.39 CHF (+42.39 en France), TVA 60.05 → environ 801.44 CHF, soit environ 102.44 de plus en France. Les prix sont sur les pages `store.google.com/ch|fr/config/pixel_10?hl=fr` (la page produit dit seulement « à partir de »). Offres coque de Noël des deux côtés : non comptées.
  - **day137 Swatch C-BLACK SB03B100** (type « la Suisse gagne, sous la franchise ») : 130 CHF contre 150 € = 139.19 CHF (+9.19 en France), sous 150 francs donc pas de TVA. Prix lisible dans `og:product:price:amount` des pages Swatch.
  - Écartés : Bose QuietComfort Ultra 2 (promo « durée limitée » à 349,95 € en France) ; Philips Hue (Marcio a publié un test Hue en juillet, `r_queue.json` : on ne sait pas si le produit était offert, donc on évite).
  - Nouveaux dessins à la craie : `ARD.phone` (téléphone vu de dos, barre photo) et `ARD.analogWatch` (montre à aiguilles).
- Voix (Chatterbox, graine 7) :
  - **Deux phrases très courtes dans un segment sont coupées** : « En Suisse : 699 francs. En France : 799 euros. » est sorti en 2,96 s (seule la 1re phrase), et la phrase BNS en 2,64 s. Signe à surveiller : une durée nettement sous 2,5 mots par seconde → prise coupée. Les graines 23 et 42 donnent la phrase entière ; ou une seule phrase avec des virgules.
  - Même texte + même graine = même prise : la phrase BNS coupée l'était dans les deux vidéos ; la reprise (graine 11) a servi aux deux.
  - « francs » en fin de phrase courte est sorti « freins » (« Encore soixante francs. ») : « encore soixante francs suisses » est juste (graine 23). « même numéro. Qui paie… » a donné « qui peut le moins » (graine 7) ; graine 23 juste. Une prise finissait par un « Côté… » parasite : coupée à 3,25 s.
  - Un blanc de 0,6 s au milieu de « sept cent quarante… et un francs » (relevé par le contrôle) : blanc retiré à la main dans la prise (ffmpeg `aselect`).
- Contrôle par un agent neuf : aucun défaut critique ; mineurs laissés : ovales qui touchent la ligne du milieu, « + 42.39 CHF » proche du bord droit, « Qui paie le moins ? » déjà écrit sur l'image de fin de boucle.
- Environnement : Whisper ne peut pas tourner ici (huggingface.co refusé par le proxy) → Whisper par le pont ; l'envoi direct à Cloudinary (`api.cloudinary.com`) est refusé → MP4 réencodé (`crf 21`, 10 Mo au lieu de 161 Mo) dans `media/reels/`, puis `upload-asset` depuis raw.githubusercontent. Les jobs du pont en attente sont annulés par le push suivant : mettre toutes les transcriptions dans `asr/todo.txt` avant de pousser (le fichier est relu en entier).
- File après cette tâche : 3 en attente (day135, day136, day137) ; day134 en erreur (vidéo prête : à remettre en file seulement si Marcio le demande, puisque la consigne interdit de réessayer).

## 15.12.2026 (tâche lancée à 21 h 21) — accès Instagram toujours expiré : rien publié ; erreur de TVA trouvée ; réserve day136 (refait), day138, day139
- **Publication impossible** : à 21 h 27, day135 (KitchenAid) refusé par Instagram (« access expired or was revoked », code 190), comme la veille, alors que `canPublish` disait encore `true`. day135 passe en « erreur », day136 n'a pas été tenté. Message et notification envoyés à Marcio : reconnecter Instagram dans vidIQ.
- **ERREUR DE FAIT TROUVÉE (règle à appliquer toujours)** : la page OFDF de la franchise de 150 francs dit : « Est déterminante la valeur après déduction de la TVA étrangère, pour autant que cette dernière soit indiquée sur la quittance ou la facture. » Donc le seuil de 150 francs ET la TVA suisse de 8,1 % se calculent sur **prix français ÷ 1,20**, pas sur le prix TTC. Seuil réel : prix TTC ÷ 1,20 × cours ≤ 150 CHF, soit environ 193 € TTC au cours de 0,9317. Vidéos touchées :
  - day131 LEGO Titanic (**déjà publié le 12.12**) : TVA dite 51.37 → 42.81 CHF si la TVA figure sur la facture ; économie dite 33.47 → environ 42.03 CHF. La conclusion (la France gagne) ne change pas. Pas modifié (interdit de toucher aux publications).
  - day134 Sonos (en erreur, jamais publié) : 37.50 → 31.25 CHF, total 494.27 CHF : **la conclusion s'inverse** (la France gagne de 4.73 CHF). Ne pas remettre en file.
  - day135 KitchenAid (en erreur, jamais publié) : 42.77 → 35.64 CHF, économie 55.38 au lieu de 48.25. Ne pas remettre en file tel quel.
  - day136 Pixel 10 : refait (50.04 au lieu de 60.05 ; 92.43 CHF de plus en France) et remis en file.
- **day138 Birkenstock Boston** : 185 CHF contre 165 € = 153.73 CHF (−31.27) ; dépasse 150 de 3.73, mais 137,50 € sans TVA = 128.11 CHF : rien à payer. Nouveau type « le ticket de caisse » (piège puis solution), à comparer avec le LEGO.
- **day139 Logitech MX Master 4** : 129.90 CHF contre 129,99 € = 121.11 CHF (−8.79), et 109,99 € avec la remise du 15.12 = 102.48 CHF (−27.42). Fin de la remise inconnue : datée à l'image et dans la légende.
- Autre prix relevé (15.12, officiel) : Nike Air Force 1 '07 blanche CW2288-111 : 135 CHF contre 119,99 € = 111.79 CHF (−23.21), exclue des promotions : bon sujet de réserve.
- Nouveaux dessins : `ARD.clog` (sabot), `ARD.receipt` (ticket), `ARD.mouse` (souris). Phrase « Les prix viennent du site… » retirée de 136 et 138 (source écrite à l'image) pour rester sous un tempo de 1,11.
- Voix : une prise de 40 s pour une phrase de 8 s (139 s03, charabia après « Regarde. ») : coupée à 5,0 s. « la douane, rien à payer » entendu « viennent à payer » → « Et la douane ? Tu ne paies rien du tout » (graine 11 juste). « francs suisses » sorti « suces » une fois (graine 23) : deux prises collées sur la pause.
- Pont : le départ d'un passage prend environ 5 min (dépôt lourd), puis environ 1 min par phrase ; un passage lit le commit du push, pas les suivants.
- Contrôle par un agent neuf : aucun défaut critique ni majeur sur les 3 vidéos ; règle OFDF relue en direct et confirmée.
- File après cette tâche : 4 en attente (day137, day136, day138, day139).

## 16.12.2026 (tâche de 10 h 19) — accès Instagram toujours expiré (3e jour) : rien publié ; réserve day140 et day141 (recette 4)
- **Publication impossible** : contrôle de l'accès avant de publier avec `vidiq_instagram_my_post_analytics` (même jeton) : « access expired or been revoked » à 10 h 25, vers 12 h et encore à 12 h 10, alors que `canPublish` dit toujours `true`. **Aucune entrée n'a été tentée, donc aucune n'est passée en « erreur »** : faire toujours ce contrôle d'abord, pour ne pas brûler une vidéo par jour. Notification et message envoyés à Marcio. Aucun chiffre disponible aujourd'hui.
- **day140 On Cloud 6** : 190 CHF contre 160 € = 149.07 CHF (−40.93). Marque suisse moins chère en France, et 0.93 CHF sous la limite de 150 francs. Dire « née en Suisse » (rapport annuel), pas « née à Zurich » (pas écrit).
- **day141 LEGO tour Eiffel 10307** : 669 CHF contre 629,99 € = 586.96 CHF (−82.04), TVA 39.62 (calcul OFDF corrigé) → environ 42.42 CHF d'économie. Même type que le Titanic (meilleur début de la recette 4) : à comparer. Pas avant le 19.12 (7 jours après le Titanic).
- Autre prix relevé (16.12) : Nike Air Force 1 '07 CW2288-111 : 119,99 € en France, prix suisse à relire.
- Nouveaux dessins : `ARD.sneaker` (basket) et `ARD.eiffel` (tour Eiffel). Une barrière levée touche le titre si son pied est à moins de 480 px sous le titre.
- Voix : « Lego » est dit « logo » → écrire **« Légo »** (juste, graines 7 et 23). Charabia après la phrase : 141 s11 (14,8 s, graine 7) et 140 s03 (graine 23). Phrases réutilisables sans rien recalculer : BNS à 0,9317 (`day138` s06), « Mais attends. Au-dessus de cent cinquante francs… » (`day140` s09).
- Phrase « Les prix viennent du site… » retirée des deux (source écrite à l'image) : tempo 1,075 et 1,045. Pour les prochains scripts : 12 phrases, pas 13.
- Pont : environ 1 min par phrase ; 4 passages pour 2 vidéos. Ne rien pousser (même avec [skip-bridge]) tant qu'un passage utile est en attente : il est annulé. Toujours `git pull` avant de copier les voix.
- Contrôle par un agent neuf : aucun défaut critique ni majeur ; prix, cours BNS et règle OFDF relus en direct. Corrigé : barrière qui touchait « pièces ». Laissés : « Qui paie le moins ? » serré contre le sous-titre, petit saut à la boucle (la question est déjà écrite sur l'image de fin).
- File après cette tâche : 6 en attente (day136 à day141). Les prix sont datés dans les légendes ; les sujets disent « pour Noël » : après le 24.12, refaire plutôt que publier ce qui reste.

## 17.12.2026 (tâche de 10 h 19) — accès Instagram toujours expiré (4e jour) : rien publié ; réserve inchangée
- **Publication impossible** : contrôle de l'accès avec `vidiq_instagram_my_post_analytics` avant de publier : « access expired or been revoked », alors que `canPublish` dit toujours `true`. Aucune entrée tentée, donc aucune passée en « erreur ». Notification et message envoyés à Marcio. Aucun chiffre disponible.
- File : 6 en attente (day136 à day141), donc pas de nouvelle vidéo (seuil : moins de 6). À 2 par jour, il faut 3 jours pour les publier : après le 24.12, refaire plutôt que publier ce qui reste (sujets « pour Noël », prix datés du 14 au 16.12).

## 20.12.2026 (tâche de 10 h 19, dimanche) — accès Instagram toujours expiré : rien publié ; réserve inchangée
- `vidiq_social_account_list` dit maintenant `connectionActive: false` et `canPublish: false` (avant, il disait encore `true`) ; `vidiq_instagram_my_post_analytics` : « access expired or been revoked ». Aucune entrée tentée, donc aucune passée en « erreur ». Message et notification envoyés à Marcio : reconnecter Instagram dans vidIQ. Aucun chiffre disponible.
- File : 6 en attente (day136 à day141) → pas de nouvelle vidéo (seuil : moins de 6). Rappel : les sujets disent « pour Noël » et les prix datent du 14 au 16.12 ; si l'accès revient après le 24.12, refaire plutôt que publier ce qui reste.

## 21.12.2026 (tâche de 10 h 19, lundi) — accès Instagram toujours expiré : rien publié ; pas de bilan chiffré ; jugement de la recette 4 reporté
- **Publication impossible** : `vidiq_social_account_list` : `connectionActive: false`, `canPublish: false` ; `vidiq_instagram_my_post_analytics` : accès expiré ou retiré. Aucune entrée tentée, aucune passée en « erreur ». Notification et message envoyés à Marcio.
- **Aucun Reel de la file publié depuis le 13.12** (day132 et day133) : il n'y a donc aucun nouveau Reel d'essai sur les 7 derniers jours complets (14 au 20.12).
- **Chiffres de la semaine : non disponibles, aucun inventé.** Sources essayées : vidIQ (accès expiré) ; Windsor (compte inactif, raison donnée : mot de passe changé) ; Metricool (seul TikTok y est relié) ; Supermetrics (Instagram pas relié, essai gratuit terminé). La comparaison recette 2 contre recette 1 reste celle du 07.12 (137 vues de médiane contre 271 ; la recette 2 est arrêtée).
- **Jugement de la recette 4 (point 8, prévu aujourd'hui) reporté** : 4 Reels publiés seulement (day130 à day133), et les derniers chiffres datent du 13.12 (day131 LEGO 1 466 vues, day130 iPad 580 vues) ; il en faut 6 à 10 âgés de 3 jours. La recette 4 continue sans changement jusqu'à ce que les chiffres reviennent. Premier travail au retour de l'accès : relever day130 à day133.
- **Outils (recherche hebdomadaire)** : SearchSkills : rien. SearchMcpRegistry : VideoDB, Cardboard et Picsart Media Studio (montage vidéo) existent et ne sont pas installés ; gratuité non vérifiée, et notre moteur fait déjà le montage. Rien d'installé.
- File : 6 en attente (day136 à day141) → pas de nouvelle vidéo (seuil : moins de 6). Si l'accès revient avant la tâche du 22.12, les 6 partent les 22, 23 et 24.12, juste à temps pour Noël ; plus tard, refaire celles qui restent (sujets « pour Noël », prix du 14 au 16.12).

## 23.12.2026 (tâche de 10 h 19, mercredi) — accès Instagram toujours expiré : rien publié ; réserve inchangée
- `vidiq_social_account_list` : `connectionActive: false`, `canPublish: false` (proposition de reconnexion). Aucune entrée tentée, aucune passée en « erreur ». Message et notification envoyés à Marcio : reconnecter Instagram dans vidIQ. Aucun chiffre disponible.
- L'outil `vidiq_instagram_publish_reel` n'apparaît plus dans cette session (seuls la liste des comptes, l'envoi de vidéo et les statistiques sont chargés) : au retour de l'accès, vérifier d'abord quel outil vidIQ publie un Reel d'essai.
- Pas de note du 22.12 dans ce fichier (rien trouvé).
- File : 6 en attente (day136 à day141) → pas de nouvelle vidéo (seuil : moins de 6). Si l'accès revient demain 24.12, seuls 2 partent à temps pour Noël ; à partir du 25.12, refaire plutôt que publier ce qui reste (sujets « pour Noël », prix du 14 au 16.12).
- Relance du soir (23.12, 17 h 26, demandée par Marcio) : `vidiq_social_account_list` dit toujours `connectionActive: false`, `canPublish: false`. Aucun Reel publié aujourd'hui, rien tenté ; file inchangée (6 en attente), donc pas de nouvelle vidéo.

## 25.12.2026 (tâche de 10 h 19, vendredi) — accès Instagram toujours expiré : rien publié ; réserve inchangée
- `vidiq_social_account_list` : `connectionActive: false`, `canPublish: false` (proposition de reconnexion). Aucune entrée tentée, aucune passée en « erreur ». Message et notification envoyés à Marcio : reconnecter Instagram dans vidIQ. Aucun chiffre disponible.
- File : 6 en attente (day136 à day141) → pas de nouvelle vidéo (seuil : moins de 6). Noël est passé : au retour de l'accès, ces 6 vidéos (sujets « pour Noël », prix du 14 au 16.12) sont à refaire avant d'être publiées.
- Dépôt : le `git fetch` complet a dépassé 10 min ; `git fetch --depth=1 --filter=blob:none` puis `git sparse-checkout set autopilot` prend moins de 2 min.

## 26.12.2026 (tâche de 10 h 19, samedi) — accès Instagram toujours expiré : rien publié ; réserve inchangée
- `vidiq_social_account_list` : `connectionActive: false`, `canPublish: false` (proposition de reconnexion). Aucune entrée tentée, aucune passée en « erreur ». Message et notification envoyés à Marcio : reconnecter Instagram dans vidIQ. Aucun chiffre disponible.
- File : 6 en attente (day136 à day141) → pas de nouvelle vidéo (seuil : moins de 6). Rappel : sujets « pour Noël » et prix du 14 au 16.12 ; au retour de l'accès, les refaire avant de les publier.
- Dépôt : `git fetch --depth=1` de la branche seule a pris moins d'une minute.

## 28.12.2026 (tâche de 10 h 19, lundi) — accès Instagram toujours expiré : rien publié ; pas de bilan chiffré
- `vidiq_social_account_list` : `connectionActive: false`, `canPublish: false` (proposition de reconnexion) ; `vidiq_instagram_my_post_analytics` (7 jours) : accès expiré ou retiré. Aucune entrée tentée, aucune passée en « erreur ». Message et notification envoyés à Marcio : reconnecter Instagram dans vidIQ.
- **Chiffres de la semaine : non disponibles, aucun inventé.** Aucun Reel de la file publié depuis le 13.12, donc aucun Reel d'essai neuf sur les 7 derniers jours. Comparaison recette 2 contre recette 1 : toujours celle du 07.12 (137 contre 271 vues de médiane ; recette 2 arrêtée). Jugement de la recette 4 encore reporté (4 Reels publiés seulement). Rien changé.
- **Outils (recherche hebdomadaire)** : SearchSkills : rien. SearchMcpRegistry : rien de neuf (VideoDB et Windsor.ai for Social Media déjà vus, pas installés ; gratuité non vérifiée). Rien d'installé.
- File : 6 en attente (day136 à day141) → pas de nouvelle vidéo (seuil : moins de 6). Ces 6 vidéos parlent de Noël et ont des prix du 14 au 16.12 : au retour de l'accès, les refaire avant de publier.

## 29.12.2026 (tâche de 10 h 19, mardi) — accès Instagram revenu : 2 Reels d'essai publiés ; 4 vidéos de Noël refaites
- **Accès revenu** : `vidiq_social_account_list` : `connectionActive: true`, `canPublish: true`. `vidiq_instagram_publish_reel` n'existe plus : publication par `vidiq_social_post_draft_create` (trialParams SS_PERFORMANCE, isAiGenerated true) + `vidiq_social_post_publish` (procédure notée en tête d'INSTAGRAM.md). Les deux sont sortis en Reels d'essai.
- **Publiés** : day142 Pixel 10 (https://www.instagram.com/reel/Dhh1RG4J2iV/, 11 h 11) et day143 Swatch (https://www.instagram.com/reel/Dhh1qZ4hABI/, 11 h 15).
- **Vidéos de Noël** : day136 à day141 passent « en pause » (voix « pour Noël », cours BNS du 11 ou 15.12). Prix relus le 29.12 sur les sites officiels : inchangés (Google 699 CHF / 799 € ; Swatch 130 / 150 ; Birkenstock 185 / 165 ; On 190 / 160 ; LEGO tour Eiffel 669 / 629,99). Cours BNS du 28.12 : 0,9239. Refaites : 136→142, 137→143, 138→144, 140→145 (en file les 30.12 à 11 h et 19 h). 139 (Logitech, remise française datée) et 141 (LEGO tour Eiffel) restent en pause : à refaire si besoin.
- **Contrôle (agent neuf)** : a trouvé 615.17 au lieu de **615.16** (799 ÷ 1,20 × 0,9239), « tous ses cadeaux » resté à l'écran de 143, matériau « biocéramique » pas sourcé (ajouté : page Swatch) ; corrigé avant publication.
- **Voix** : la phrase s06 (« … un peu moins de nonante-trois centimes ») sort coupée à 2,6 s avec la graine 7 → reprendre la prise `tts/out/day136b/s06.wav` (graine 11, juste). Nouvelle s06 de 144/145 (« Pour la Banque nationale suisse, c'est… ») : syllabes parasites « À la H » à la fin → coupées au dernier blanc. 143 s04 finissait par « Côté… » en trop (déjà vu en 137) → coupé. 144 s01 graine 7 : « Birkenstock » mal dit → graine 11 juste. Whisper local impossible (huggingface.co bloqué par le proxy) : passer par le pont.
- **Pont** : un push pendant qu'un passage tourne annule le passage en attente précédent (concurrence GitHub) ; ce n'est pas grave, le dernier passage reprend tous les jobs sans manifest.
- **Fichier** : MP4 de 153 Mo refusé par GitHub → réencodage (`-crf 21 -maxrate 9M`) : environ 10 Mo.
- **Chiffres de la recette 4 (relevé du 29.12, à vie, Reels d'essai)** : iPad 581 vues (525 comptes touchés, 32,4 % de passages, 0 partage) ; LEGO Titanic 1 523 vues (1 349 comptes, 31 %, 4 partages) ; Garmin 1 031 vues (945 comptes, 33,4 %, 0 partage) ; Nespresso 308 vues (271 comptes, 35,2 %, 0 partage). Médiane 806 vues (> 800 : la recette 4 est gardée selon le point 8, mais 4 Reels seulement, pas 6). Passages 31 à 35 % contre 48 à 80 % pour les recettes 2 et 3 : nette amélioration. Aucun Reel au-dessus de 1 500 comptes touchés. Un Reel « Tourne l'œuf » publié ce matin à 07 h 56 ne vient pas de la file (pas touché).
- File après cette tâche : 2 en attente (day144, day145). Il en faudra 2 nouvelles demain (sujets neufs « Suisse ou France », pas Noël).

## 30.12.2026 (tâche de 10 h 19, mercredi) — day144 et day145 publiés ; réserve day146 (Apple Watch) et day147 (POÄNG)
- **Publiés** (Reels d'essai SS_PERFORMANCE, isAiGenerated true, par `vidiq_social_post_draft_create` + `vidiq_social_post_publish`) : day144 Birkenstock https://www.instagram.com/reel/DhkU48rxYix/ (10 h 26) et day145 On https://www.instagram.com/reel/DhkU68SuQmQ/ (10 h 27). Environ 5 à 10 minutes de traitement chez Instagram avant `completed` (la 145 a montré « Instagram is still processing the post », puis s'est publiée seule).
- **Nouvelles vidéos (recette 4)** : day146 Apple Watch Series 12 42 mm GPS (369 CHF / 449 € ; la Suisse gagne, puis la douane ajoute ≈ 27.96 CHF : 73.16 CHF de moins en Suisse) et day147 IKEA POÄNG 696.415.90 (169 CHF / 169 € « même chiffre » ; la France gagne de 13.10, le ticket évite la TVA). Cours BNS du 29.12 : 0,9225. En file le 31.12 à 11 h et 19 h.
- **Prix** : la page apple.com/chfr/… renvoie une page 404 ; la bonne adresse suisse est apple.com/**ch-fr**/shop/buy-watch/apple-watch. IKEA : les adresses /p/ devinées renvoient au catalogue ; passer par le fournisseur Alexandria `ikea-com` (products/search puis products/product), même numéro d'article des deux côtés. Sonos Era 100 écarté : promotion suisse temporaire (189 au lieu de 229 jusqu'au 05.01.2027).
- **Dessins** : ajoutés à `render/ardoise.js` : `smartWatch` (montre carrée, anneaux d'activité, sans logo) et `armchair` (fauteuil en bois cintré vu de côté).
- **Voix (Whisper)** : « Poang » est dit « Poing » → nom retiré de la voix (« le fameux fauteuil d'Ikéa, en bois courbé »), gardé à l'écran. « écrite sur le ticket » sorti « sous le ticket » avec la graine 11 → reprise graine 5 avec « bien écrite sur le ticket ». « 28 francs » entendu « 1,8 francs » → « encore vingt-huit francs » (graine 23). « veut acheter » est transcrit « veut t'acheter » : c'est la liaison normale, pas une faute. « TVA » est toujours transcrit « teva / atva / toile » par Whisper : accepté comme dans les vidéos précédentes.
- **Contrôle (agent neuf)** : aucun défaut critique ; corrigés : « 155.90 : 5.90 de trop » (deux-points lus comme une division) → « 5.90 CHF de trop ! » ; ellipse finale trop large (proche des bords) → texte 780 px, ellipse 445. Laissé : « Qui paie le moins ? » visible sur la dernière image de la boucle mais pas à 0 s (petit saut).
- **Pont** : avec `git fetch --depth=5`, la fusion peut refuser (« unrelated histories ») ; `--depth=20` suffit. Ne pas faire `git pull --rebase` dans ce clone superficiel (il tente de tout rapatrier) : vérifier avec `git ls-remote` puis `fetch --depth=20` + `merge --ff-only`.
- Durée : 182 mots → 63,9 s avec TGT=63 (comme les vidéos du 29.12) ; viser 150 à 160 mots pour s'approcher de 58 s.
- File après cette tâche : 2 en attente (day146, day147) ; 6 en pause (day136, 137, 139, 141 + 118, 119). Il faudra 2 nouvelles vidéos demain (marques à éviter jusqu'au 06.01 : Birkenstock, On, Apple, IKEA, Google, Swatch).
- Relevé vidIQ (30.12 vers 11 h 50, à vie) : Swatch (day143) 1 222 vues après ~1 jour, 30,7 % de passages ; Pixel 10 (day142) 335 vues, 31,5 % ; Birkenstock 107 et On 129 vues après ~1 h 30. Comptes touchés non fournis par cet appel ; aucun signe d'un Reel d'essai au-dessus de 1 500. Aucun message à Marcio.

## 31.12.2026 (tâche de 10 h 19, jeudi) — day146 et day147 publiés ; Marcio : « tes Reels d'essai ne marchent pas très bien » → vidéos plus courtes ; réserve day148 (LEGO tour Eiffel) et day149 (Nike Air Force 1)
- **Publiés** (Reels d'essai SS_PERFORMANCE, isAiGenerated true) : day146 Apple Watch https://www.instagram.com/reel/Dhm5nGTpD9i/ et day147 IKEA POÄNG https://www.instagram.com/reel/Dhm5n1aBsV2/ (10 h 24 ; environ 5 min avant `completed`).
- **Relevé vidIQ du 31.12 vers 10 h 40 (à vie, Reels d'essai)** : Swatch 1 223 vues (temps moyen 23,4 s sur 63, 30,7 % de passages), Garmin 1 031 (18,3 s, 33,4 %), On 443 (22,0 s, 30,6 %), Pixel 10 335 (22,5 s, 31,5 %), Nespresso 308, Birkenstock 108 (8,7 s, 45,7 %). Comptes touchés non fournis (sauf anciens relevés) ; aucun Reel d'essai au-dessus de 1 500 vues. À comparer : la vraie vidéo de Marcio « fondue Winterland » (Reel normal) 6 028 vues, 24,8 % de passages. Recette 2 contre recette 1 : pas de nouveau chiffre (recette 2 arrêtée depuis le 07.12).
- **Message de Marcio (11 h 20 environ)** : « Tes reel de enssaye ne marche pas très bien ». Décision (sans question, comme demandé) : vidéos de 30 à 40 s, 8 à 9 phrases (note en tête d'INSTAGRAM.md). Raison : on perd les gens après environ 22 s sur 63.
- **day148** LEGO tour Eiffel 10307 refait (669 CHF / 629,99 €, inchangés ; BNS 0,9206 du 30.12 ; −89.03, TVA 39.15, reste 49.88) et **day149** Nike Air Force 1 '07 CW2288-111 (135 CHF / 119,99 € ; une paire −24.54 sans douane ; piège deux paires : 184.10 CHF sans TVA française > 150 → 14.91 de TVA, reste −34.16). Voix complètes faites avant la décision, donc raccourcies en retirant des phrases (s03, s06, s12 pour 148 ; s03, s06 pour 149) : 47,9 s et 49,4 s. En file le 01.01.2027 à 11 h et 19 h.
- **Prix** : Nike : la donnée schema.org de la page officielle (Firecrawl, maxAge 0) donne le prix par référence ; la page suisse en français est nike.com/ch/fr/t/chaussure-air-force-1-07-pour-rWtqPn/CW2288-111. Le nom « Nike » n'est pas dit à la voix (risque de mauvaise prononciation) : écrit seulement.
- **Voix** : « il ne paie rien » (graine 11) entendu « une ne perd rien » → reprise graine 23 juste (day149b). Des bruits faibles restent 0,8 à 4,5 s après la dernière phrase (148 s11 : 8,8 s pour 4,2 s de parole) : couper 0,25 s après le dernier mot de Whisper (script `trim` du 31.12) avant `assemble_vo.py`, sinon la vidéo s'allonge pour rien.
- **Pont** : environ 30 min pour 24 phrases (démarrage compris) ; chaque passage Whisper environ 8 à 10 min. Pousser les WAV pour Whisper dès qu'une voix arrive.
- **Contrôle (agents neufs)** : aucun défaut critique ni majeur sur 148 et 149 ; prix, cours et règle OFDF relus en direct. Mineurs laissés : petit saut à la boucle (« Qui paie le moins ? » sur la dernière image) ; CHF avec point et euros avec virgule (voulu).
- Fichiers de travail (`/home/claude/studio`) perdus à la fin de la session ; tout ce qui sert est dans le dépôt.
- File après cette tâche : 2 en attente (day148, day149). Il faudra 2 nouvelles vidéos demain, **courtes dès le script** (marques à éviter jusqu'au 07.01 : Apple, IKEA, Google, Swatch, Birkenstock, On, LEGO, Nike).

## 01.01.2027 (tâche de 10 h 19, vendredi) — day148 et day149 publiés ; réserve day150 (Lindt LINDOR) et day151 (adidas Samba OG), courtes dès le script
- **Publiés** (Reels d'essai SS_PERFORMANCE, isAiGenerated true, `vidiq_social_post_draft_create` + `vidiq_social_post_publish`) : day148 LEGO tour Eiffel https://www.instagram.com/reel/DhpeWmihGTm/ et day149 Nike Air Force 1 https://www.instagram.com/reel/DhpeWobnH50/ (10 h 27 ; environ 5 min de traitement, « Instagram is still processing the post » puis `completed`).
- **Nouvelles vidéos (recette 4 courte)** : day150 Lindt LINDOR Lait 1 kg (47.50 CHF / 39,99 € ; surprise « chocolat suisse moins cher en France », −10.53 CHF, alors que la TVA écrite sur les pages est de 5,5 % en France contre 2,6 % en Suisse) et day151 adidas Samba OG B75806 (140 CHF / 120 € ; −29.07 une paire ; piège deux paires : 184.88 CHF sans TVA française > 150 → 14.98 de TVA ; reste −43.16). Cours BNS du 31.12.2026 : 0,9244. 41,2 s chacune (TGT=40.5, tempo 1,08). En file le 02.01 à 11 h et 19 h.
- **Durée** : 121–124 mots donnent environ 44 s de voix Chatterbox après coupe des fins et `trim_sil.py` → pour 38 s, viser **100 à 105 mots**.
- **Prix** : le résumé (`formats: ["summary"]`) de Firecrawl invente parfois des chiffres (il donnait 0,9244 « du 30.12 » pour la BNS) : toujours lire le texte brut (markdown ou rawHtml enregistré, puis grep). adidas.ch : prix dans le HTML (« CHF 140 », offre schema.org). GoPro HERO13 : en rupture des deux côtés sur gopro.com (écarté). Fjällräven : pas de boutique suisse (écarté). Bose : bose.ch n'a pas de boutique. Samsung et Dyson : liés à des produits reçus (écartés).
- **Voix (Whisper)** : « il ne paie rien » est encore sorti « une ne perd rien » (graine 11) : graine 23 juste, comme le 31.12 → écrire directement ces phrases avec la graine 23 ou les éviter. « nonante-sept » seul après « francs » est compris « en 1997 » et « cent dix francs nonante-trois » « 110 ans 93 » → dire « … francs et nonante-sept centimes ». « Qui paie le moins » sorti « qui pèsent le moins » avec la graine 11 (juste avec 23). « paires » transcrit « pères » : homophone, accepté.
- **Contrôle (agent neuf)** : tous les chiffres et les 6 pages relus en direct, justes. **Défaut majeur trouvé** : les lacets de `ARD.sneaker` (4 traits bleus parallèles en diagonale) ressemblent aux bandes d'adidas → option `crossLaces: true` (lacets croisés) ajoutée et utilisée pour day151 ; l'utiliser pour toute basket. Mineur corrigé : ellipse de « – 43.16 » élargie. Laissé : la condition « si la TVA est sur le ticket » est écrite à l'écran et dans la légende, pas dite.
- **Dessin** ajouté à `render/ardoise.js` : `truffle` (bouchée de chocolat emballée, sans logo) ; `divider` accepte `y1`.
- **Pont** : un push pendant qu'un passage attend annule le passage en attente, mais le suivant reprend tous les jobs de voix sans sortie (vu encore aujourd'hui). Voix des 2 vidéos : environ 20 min ; chaque passage Whisper environ 8 min.
- Fichiers de travail (`/home/claude/studio`) perdus à la fin de la session ; ce qui sert est dans le dépôt.
- File après cette tâche : 2 en attente (day150, day151). Il faudra 2 nouvelles vidéos demain (marques à éviter jusqu'au 08.01 : Apple, IKEA, Google, Swatch, Birkenstock, On, LEGO, Nike, Lindt, adidas ; pas de basket avant le 08.01).

## 02.01.2027 (tâche de 10 h 19, samedi) — day150 et day151 publiés ; réserve day152 (Ray-Ban Wayfarer) et day153 (Levi's 501)
- **Publiés** (Reels d'essai SS_PERFORMANCE, isAiGenerated true, `vidiq_social_post_draft_create` + `vidiq_social_post_publish`) : day150 Lindt https://www.instagram.com/reel/DhsC_JAhnue/ et day151 adidas https://www.instagram.com/reel/DhsDGAepp49/ (10 h 25 ; environ 5 min de traitement). La 151 a fini `completed` sans `postUrl` : le lien vient de `vidiq_instagram_my_post_analytics` (liste des derniers Reels).
- **Relevé vidIQ (02.01 vers 10 h 30, à vie)** : premières versions courtes (48–49 s) : Nike 1 246 vues (temps moyen 16,8 s, 34,9 % de passages), LEGO tour Eiffel 1 145 (15,9 s, 36,1 %) ; POÄNG 1 419 (23,0 s, 27,7 %, 6 partages), Apple Watch 528, On 448, Swatch 1 224, Pixel 336, Birkenstock 108. Comptes touchés non fournis ; aucun Reel au-dessus de 1 500 vues. Pas encore de conclusion sur la durée (jugement le 11.01).
- **Nouvelles vidéos** : day152 Ray-Ban Original Wayfarer Classic RB2140 901 50-22 (199 CHF / 169 € ; 156.22 > 150, mais sans TVA française 130.19 → pas de TVA suisse ; −42.78) et day153 Levi's 501 Original 005010101 (119.90 CHF / 110 € ; −18.22, 15 %). BNS 0,9244 (31.12.2026, pas de nouveau cours le 02.01). En file le 03.01 à 11 h et 19 h. 41,2 s et 39,2 s.
- **Écartés** : Le Creuset (soldes −30 % en Suisse : prix temporaire) ; DJI Store (Firecrawl renvoie toujours la boutique américaine, même avec `location`) ; KitchenAid, Sonos, Logitech déjà faits pour Noël.
- **Prix** : Ray-Ban : HTML brut, champ `"listPrice"` (Suisse) et offre schema.org (France), même UPC 805289126577. Levi's : `regularPrice` et `softPrice` (null = pas de promotion), même référence 005010101.
- **Voix (Whisper)** : « Envoie-la à celui » est sorti « en voilà celui » avec 5 prises sur 6 (graines 23, 11, 42, 5) pour day152 ; juste avec la graine 7. « envoie-la vite à » marche pour day153 (graine 11) mais pas pour day152. → pour la fin, lancer d'emblée 3 graines (7, 11, 23). « jean » est dit comme le prénom Jean (Whisper : « genre », « Jean ») : ne pas dire ce mot ; « mille huit cent septante-trois » sort « 1800, c'est en trois » : éviter les années. « cent nonante-neuf francs… » (s03) a été coupé à 0,9 s une fois (graine 23) : toute phrase trop courte pour son texte est à refaire avant Whisper. Graine 23 par défaut n'est pas meilleure que 11.
- **Contrôle (agents neufs)** : day152 et day153 publiables, prix et règle OFDF relus en direct. Mineurs laissés : « au cours du jour » (c'est le cours du 31.12, daté à l'écran) → dire « au cours de la BNS » la prochaine fois ; ellipse finale à 54 px du bord ; « − 42.78 » sous le prix français peut se lire comme une soustraction.
- **Dessins** ajoutés à `render/ardoise.js` : `sunglasses` (lunettes à monture épaisse) et `jeans` (jean droit vu de face), sans logo.
- **Pont** : environ 2 h 30 pour les deux vidéos à cause de 4 allers-retours voix → Whisper (chaque passage 8 à 10 min). Un commit de fusion sans « [skip-bridge] » relance le pont pour rien : mettre « [skip-bridge] » dans le message de fusion.
- File après cette tâche : 2 en attente (day152, day153). Marques à éviter jusqu'au 09.01 : Apple, IKEA, Google, Swatch, Birkenstock, On, LEGO, Nike, Lindt, adidas, Ray-Ban, Levi's ; pas de basket avant le 08.01.
