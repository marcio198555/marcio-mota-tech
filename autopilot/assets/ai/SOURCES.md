# Images IA de la bibliothèque (autopilot/assets/ai)

Règles : RUNBOOK § 11.6. Une ligne par image : nom, modèle et licence, date, seed, prompt (résumé), repères pour `CHR.art`.

| Nom | Modèle (licence) | Date | Seed | Prompt (résumé) | Repères (fractions de l'image) |
|---|---|---|---|---|---|
| decor_salon | Z-Image-Turbo Q6_K (Apache 2.0), pont GitHub | 03.11.2026 | 11 | salon suisse lumineux, parquet clair, canapé gris, coussin bleu, fenêtre sur les Alpes, sol vide en bas, style film d'animation 3D | 576×1024 ; sol libre de y ≈ 0.55 à 1 |
| perso_robot | GPT Image 2 via Cloudinary (plan gratuit, 6 crédits), détouré rembg BiRefNet (MIT) | 03.11.2026 | — | robot aspirateur blanc rond vu de 3/4, grands yeux bleus sur l'avant du capot, petit sourire, pare-chocs noir, 2 brosses latérales, tourelle lidar, fond blanc | 760×554 ; bouche [0.454, 0.615, 0.12] ; yeux [[0.336, 0.496, 0.066, 0.083], [0.607, 0.52, 0.067, 0.087]] ; brosse [0.13, 0.75] ; lidar [0.526, 0.14] ; peau #f6f3f1 ; paupière #eeeae8 |
| decor_bureau | Z-Image-Turbo Q6_K (Apache 2.0), pont GitHub | 03.11.2026 | 21 | coin bureau, bureau en chêne clair vide au premier plan, étagères avec plantes et livres sans titres lisibles, fenêtre sur collines vertes, style film d'animation 3D | 576×1024 ; plateau du bureau libre de y ≈ 0.62 à 0.85 |
| decor_chambre | Z-Image-Turbo Q6_K (Apache 2.0), pont GitHub | 03.11.2026 | 21 | chambre calme au crépuscule, lit au linge gris, table de chevet en bois vide au premier plan, lampe chaude, fenêtre sur les montagnes, style film d'animation 3D | 576×1024 ; dessus de la table de chevet libre de y ≈ 0.68 à 0.85 (à gauche) |
| decor_cuisine | Z-Image-Turbo Q6_K (Apache 2.0), pont GitHub | 03.11.2026 | 21 | cuisine suisse lumineuse, meubles en bois clair, plan de travail blanc vide au premier plan, fenêtre sur les Alpes enneigées, plantes, style film d'animation 3D | 576×1024 ; plan de travail libre de y ≈ 0.72 à 0.92 |
| decor_entree | Z-Image-Turbo Q6_K (Apache 2.0), pont GitHub | 04.11.2026 | 21 | entrée d'appartement, parquet clair vide au premier plan, porte-manteau, meuble à chaussures, cartons de livraison sans impression, style film d'animation 3D | 576×1024 ; sol libre de y ≈ 0.62 à 1 |
| decor_magasin | Z-Image-Turbo Q6_K (Apache 2.0), pont GitHub | 04.11.2026 | 21 | rayon de magasin d'électronique générique, boîtes blanches sans marque, sol brillant vide au premier plan, style film d'animation 3D | 576×1024 ; sol libre de y ≈ 0.68 à 1 |
| decor_salle_de_bain | Z-Image-Turbo Q6_K (Apache 2.0), pont GitHub | 04.11.2026 | 21 | salle de bain claire, carrelage blanc et bois clair, lavabo, miroir, petite plante, style film d'animation 3D | 576×1024 ; plan du lavabo étroit (y ≈ 0.47 à 0.55, à droite) : objet posé plutôt en bas, devant le meuble |
| perso_machine | GPT Image 2 via Cloudinary (3 crédits), détouré rembg BiRefNet (MIT) | 06.11.2026 | — | machine à laver blanche à hublot, linge coloré dans le tambour, grands yeux mi-clos sarcastiques, petite bouche fermée, fond blanc | 472×775 ; bouche d'origine vers (245, 186) px, recouverte, bouche animée [0.519, 0.205, 0.15] ; yeux [[0.396, 0.163, 0.1, 0.053], [0.68, 0.161, 0.1, 0.054]] ; globes (px) centres (187, 140) et (321, 140), rx 45, ry 27 ; tambour (237, 415) r 106 ; sourcils (187, 68) et (316, 60) ; peau #ebe7e5 ; paupières couleur émail à bord fondu dessinées dans la scène (pas `eyes` de CHR.art) |
| perso_baignoire | GPT Image 2 via Cloudinary (3 crédits), détouré rembg BiRefNet (MIT) | 06.11.2026 | — | baignoire blanche sur pieds, mains sur les hanches, mousse, grands yeux, petite bouche fermée, fond blanc | 595×467 ; bouche [0.498, 0.625, 0.168] ; yeux [[0.373, 0.475, 0.074, 0.09], [0.649, 0.475, 0.066, 0.09]] ; globes (px) centres (222, 222) et (386, 222) ; sourcils (222, 151) et (394, 155) ; peau #d8d4cf ; paupière #e2ded8 ; scène day62 : yeux, sourcils et bouche redessinés par-dessus (fonction tub) |
| frigo_ouvert | Z-Image-Turbo (Apache 2.0), Hugging Face Spaces mcp-tools/Z-Image-Turbo (ZeroGPU gratuit) | 01.12.2026 | 108 | frigo blanc ouvert, brume froide bleue, légumes, lueur orange derrière, cuisine chaleureuse, film d'animation 3D, sans texte | 864×1536 réduit à 788×1400 ; recette 2 (jour 108) |
| frigo_coupe | idem | 01.12.2026 | 1082 | vue en coupe d'un frigo, air froid bleu, vagues de chaleur orange vers la grille | idem |
| frigo_grille | idem | 01.12.2026 | 1083 | grille arrière du frigo rougeoyante, air chaud qui monte | idem |
| frigo_colle | idem | 01.12.2026 | 10841 | frigo blanc encastré sans espace, lueur rouge de chaleur piégée | la graine 1084 avait des lettres sur la porte : rejetée |
| frigo_espace | idem | 01.12.2026 | 1085 | frigo avec un petit espace au mur, air qui circule | idem |
| tel_oreiller | idem | 01.12.2026 | 109 | chambre de nuit, téléphone qui charge contre l'oreiller, lueur orange | jour 109 ; quota ZeroGPU gratuit épuisé après 7 images ce jour-là |
| frigo_arriere | Nano Banana 2 via Cloudinary (9 crédits) | 01.12.2026 | — | arrière d'un frigo blanc, grille du condenseur, léger halo de chaleur, sans flamme ni fumée | remplace frigo_grille (rejetée au contrôle : radiateur incandescent) |
| rad_vanne | GPT Image 2 via Cloudinary (3 crédits) | 02.12.2026 | — | radiateur blanc, tête thermostatique lisse sans marquage, salon d'hiver | jour 110 ; ZeroGPU épuisé ce matin-là |
| enr_enroule | Z-Image-Turbo (pont GitHub, Apache 2.0) | 02.12.2026 | 11 | enrouleur bleu encore enroulé, un seul cordon branché au moyeu | jour 111 ; remplace la version GPT Image 2 (branchements incohérents, rejetée au contrôle) |
| rad_coupe | Z-Image-Turbo (pont GitHub, Apache 2.0) | 02.12.2026 | 11 | coupe d'une tête thermostatique, soufflet doré qui pousse la tige | jour 110 |
| enr_bobine | Z-Image-Turbo (pont GitHub, Apache 2.0) | 02.12.2026 | 11 | bobine de câble orange enroulée, fond clair (la lueur de chaleur est dessinée par le moteur) | jour 111 |
| enr_taille | Z-Image-Turbo (pont GitHub, Apache 2.0) | 02.12.2026 | 11 | taille-haie posé sur la pelouse devant une haie | jour 111 |
| enr_tondeuse | Z-Image-Turbo (pont GitHub, Apache 2.0) | 02.12.2026 | 11 | tondeuse verte, câble orange entièrement étalé sur la pelouse | jour 111 |
| mo_ext | Z-Image-Turbo (Apache 2.0), Hugging Face Spaces mcp-tools/Z-Image-Turbo (ZeroGPU gratuit) | 03.12.2026 | 112 | micro-ondes blanc sur plan de travail, bol de soupe fumante visible par la porte, cuisine chalet | jour 112 ; petit affichage bleu effacé (aplat de la couleur du panneau) pour qu'aucun chiffre n'apparaisse |
| mo_coupe | idem | 03.12.2026 | 113 | vue en coupe d'un micro-ondes, ondes bleues qui rebondissent, soupe orange au bord et bleue au centre | jour 112 |
| mo_bol | idem | 03.12.2026 | 114 | main qui mélange un bol de soupe devant un micro-ondes | jour 112 |
| mp_cuisine | idem | 03.12.2026 | 131 | bouilloire, machine à café et micro-ondes branchés sur une seule multiprise | jour 113 |
| mp_strip | idem | 03.12.2026 | 134 | multiprise blanche au sol, deux fiches, devant un canapé | jour 113 ; la chaleur est dessinée par le moteur. Quota ZeroGPU épuisé après 8 essais (2 refusés par le filtre : mots « ice crystals » et « fire » dans le prompt) |
| day112_plat | Z-Image-Turbo (pont GitHub, Apache 2.0) | 03.12.2026 | 11 | part de lasagne épaisse, bords gratinés, cœur pâle bleuté | jour 112 |
| day113_cascade | Z-Image-Turbo (pont GitHub, Apache 2.0) | 03.12.2026 | 11 | multiprise blanche au sol avec plusieurs fiches, salon (pas de vraie cascade : le modèle n'a dessiné qu'une multiprise) | jour 113 |
| day113_separe | Z-Image-Turbo (pont GitHub, Apache 2.0) | 03.12.2026 | 11 | bouilloire et machine à café, chacune branchée sur sa propre prise murale | jour 113 |
| four_ext | Z-Image-Turbo (Hugging Face Spaces mcp-tools/Z-Image-Turbo, Apache 2.0) | 04.12.2026 | 114 | four encastré blanc dans une cuisine en bois clair, gratin derrière la vitre (affichage effacé à la main) | jour 114 |
| four_coupe | idem | 04.12.2026 | 1142 | intérieur de four vu de face, résistance du haut allumée, plaque de biscuits | jour 114 ; allumé/éteint dessiné par le moteur |
| four_enfourne | idem | 04.12.2026 | 1143 | mains en maniques rouges qui enfournent une lasagne | jour 114 |
| sl_buanderie | idem | 04.12.2026 | 115 | sèche-linge blanc hublot ouvert, panier de serviettes (texte et affichage effacés) | jour 115 |
| sl_filtre | idem | 04.12.2026 | 1151 | main qui sort un filtre à peluches couvert de peluches grises (haut du panneau effacé) | jour 115 |
| sl_tambour | idem | 04.12.2026 | 1152 | sèche-linge, linge coloré dans le tambour, fond bleu (petit texte effacé) | jour 115 ; 6 images ZeroGPU ce matin sans refus |
| dj_tableau | Z-Image-Turbo (pont GitHub, Apache 2.0) | 05.12.2026 | 11 | couloir, tableau électrique ouvert, disjoncteurs blancs à manettes bleues (goutte bleue et petite étiquette effacées) | jour 116 |
| dj_cuisine | idem | 05.12.2026 | 11 | plan de travail : bouilloire, grille-pain, machine à café, micro-ondes branchés | jour 116 |
| tr_couloir | idem | 05.12.2026 | 11 | couloir devant la porte d'entrée, trottinette, chargeur à voyant vert | jour 117 |
| tr_garage | idem | 05.12.2026 | 11 | garage ouvert sur la neige, trottinette | jour 117 |
| tr_sol | idem | 05.12.2026 | 11 | batterie amovible et chargeur sur carrelage (étiquette à faux texte effacée) | jour 117 |
| bo_cuisine | Z-Image-Turbo (Hugging Face Spaces mcp-tools/Z-Image-Turbo, Apache 2.0), 864×1536, 8 étapes | 07.12.2026 | 98728 | bouilloire inox sur son socle, cuisine claire, fenêtre sur les Alpes (petit rond sur la fenêtre de niveau effacé) | jour 118 |
| bo_vapeur | idem | 07.12.2026 | 882688 | bouilloire inox, nuage de vapeur au bec, cuisine floue | jour 118 |
| bo_chalet | idem | 07.12.2026 | 729683 | cabane en bois dans la neige en haute montagne, bouilloire derrière la fenêtre éclairée | jour 118 |
| sa_bougies | idem | 07.12.2026 | 558443 | salon, sapin avec boules et petites bougies de cire allumées, cadeaux | jour 119 |
| sa_led | idem | 07.12.2026 | 192897 | salon, sapin avec guirlandes LED seulement (petite bougie posée sur un cadeau effacée) | jour 119 |
| sa_couronne | idem | 07.12.2026 | 91752 | couronne de l'Avent, 4 bougies rouges allumées, table en bois | jour 119 |
| sa_bougie_branche | idem | 07.12.2026 | 662018 | gros plan : bougie blanche dans un bougeoir à pince sur une branche de sapin | jour 119 |
