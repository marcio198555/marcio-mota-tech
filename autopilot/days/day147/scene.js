// Vidéo 147 (30.12.2026) — « Le tableau de Marcio » : fauteuil IKEA POÄNG, Suisse ou France ? Même chiffre sur l'étiquette ; la France gagne de 13 francs, la douane menace, le ticket sauve (Reel d'essai, recette 4).
// Prix des sites officiels IKEA (30.12.2026) ; cours BNS du 29.12.2026 ; règle OFDF : valeur sans la TVA étrangère si elle figure sur la quittance ; calculs : days/day147/facts.md.
// Tout est écrit et dessiné à la craie par le moteur (render/ardoise.js) : aucune image IA, aucun logo.
(function () {
  const { ease, prog, clamp, S, E, block, captions } = ENG;
  const A = ARD, K = ARD.COL;
  const END = E('s13') + 0.9;
  const HOOK_T = 1.15;
  const mid = (id, f) => S(id) + f * (E(id) - S(id));
  const OBJ = (ctx, x, y, s, t, o) => A.armchair(ctx, x, y + 20 * s, s * 0.78, t, o);

  function hook(ctx, t, t0) {
    A.write(ctx, 'Ton POÄNG en France ?', 540, 330, t, { size: 92, font: 'CraieGras', color: K.white, maxWidth: 920 });
    A.underline(ctx, 140, 940, 395, t, { width: 6, color: K.yellow });
    A.divider(ctx, t, { y2: 1135 });
    A.flagCH(ctx, 300, 520, 0.8, t); A.flagFR(ctx, 780, 520, 0.8, t);
    A.write(ctx, 'toi', 300, 625, t, { size: 60 }); A.write(ctx, 'ton voisin', 780, 625, t, { size: 60 });
    const w = Math.sin(t * 2.2) * 0.02;
    ctx.save(); ctx.translate(300, 860); ctx.rotate(-0.04 + w); OBJ(ctx, 0, 0, 0.85, t); ctx.restore();
    ctx.save(); ctx.translate(780, 860); ctx.rotate(0.04 - w); OBJ(ctx, 0, 0, 0.85, t); ctx.restore();
    const b = 1 + 0.05 * Math.sin(t * 5);
    ctx.save(); ctx.translate(300, 1090); ctx.scale(b, b); A.write(ctx, '? CHF', 0, 0, t, { size: 92, font: 'CraieGras', color: K.red }); ctx.restore();
    ctx.save(); ctx.translate(780, 1090); ctx.scale(2 - b, 2 - b); A.write(ctx, '? €', 0, 0, t, { size: 92, font: 'CraieGras', color: K.blue }); ctx.restore();
    A.write(ctx, 'Qui paie le moins ?', 540, 1210, t, { size: 78, color: K.yellow, t0: t0 + HOOK_T, dur: 0.55 });
  }
  function price(ctx, s, x, y, t, t0, col, o = {}) {
    A.write(ctx, s, x, y, t, { size: o.size || 84, font: 'CraieGras', color: col, t0, dur: 0.5, maxWidth: 440 });
    A.circle(ctx, x, y + 4, o.rx || 205, 74, t, { color: col, t0: t0 + 0.45, dur: 0.4, width: 5 });
  }

  window.SCENE = {
    duration: END,
    load: () => A.load(),
    draw(ctx, t) {
      A.board(ctx);
      block(ctx, t, 0, S('s02'), () => hook(ctx, t, 0));
      block(ctx, t, S('s02'), S('s03'), () => {
        A.write(ctx, 'même modèle', 540, 300, t, { size: 92, font: 'CraieGras', t0: S('s02'), dur: 0.45 });
        A.write(ctx, 'POÄNG · art. 696.415.90', 540, 400, t, { size: 64, color: K.yellow, t0: S('s02') + 0.45, dur: 0.6, maxWidth: 900 });
        A.divider(ctx, t, { y2: 1080 }); OBJ(ctx, 300, 820, 0.8, t); OBJ(ctx, 780, 820, 0.8, t);
        A.write(ctx, "J'ai fait le calcul.", 540, 1150, t, { size: 74, t0: mid('s02', 0.6), dur: 0.6 });
      });
      block(ctx, t, S('s03'), S('s05'), () => {
        A.write(ctx, 'Regarde les étiquettes', 540, 380, t, { size: 88, font: 'CraieGras', color: K.yellow, t0: S('s03'), dur: 0.55, maxWidth: 920 });
        A.divider(ctx, t, { y2: 1000 }); A.flagCH(ctx, 300, 540, 0.7, t); A.flagFR(ctx, 780, 540, 0.7, t);
        for (const [x, cur, col] of [[300, 'CHF', K.red], [780, '€', K.blue]]) {
          A.rect(ctx, x - 160, 650, 320, 230, t, { width: 7, t0: S('s03') + 0.4, dur: 0.4 });
          A.circle(ctx, x - 125, 690, 12, 12, t, { width: 4, t0: S('s03') + 0.7, dur: 0.15 });
          A.write(ctx, '169', x, 760, t, { size: 130, font: 'CraieGras', color: col, t0: S('s03') + 0.6, dur: 0.45 });
          A.write(ctx, cur, x, 850, t, { size: 60, color: col, t0: S('s03') + 0.9, dur: 0.3 });
        }
        A.write(ctx, 'le même chiffre !', 540, 1080, t, { size: 84, font: 'CraieGras', t0: mid('s03', 0.55), dur: 0.5 });
        A.write(ctx, 'Prix : site officiel IKEA, CH et FR', 540, 1190, t, { size: 58, color: K.yellow, t0: S('s04'), dur: 0.6, maxWidth: 900 });
      });
      block(ctx, t, S('s05'), S('s06'), () => {
        A.write(ctx, 'Site officiel IKEA · 30.12.2026', 540, 370, t, { size: 62, color: K.yellow, t0: S('s05'), dur: 0.5, maxWidth: 900 });
        A.divider(ctx, t); A.flagCH(ctx, 300, 520, 0.7, t); A.flagFR(ctx, 780, 520, 0.7, t);
        OBJ(ctx, 300, 790, 0.7, t); OBJ(ctx, 780, 790, 0.7, t);
        price(ctx, '169.00 CHF', 300, 1080, t, S('s05') + 0.15, K.red, { size: 72, rx: 190 });
        price(ctx, '169,00 €', 780, 1080, t, mid('s05', 0.5), K.blue, { size: 78, rx: 190 });
      });
      block(ctx, t, S('s06'), S('s07'), () => {
        A.write(ctx, 'Banque nationale suisse', 540, 400, t, { size: 66, color: K.yellow, t0: S('s06'), dur: 0.5 });
        A.write(ctx, '29.12.2026', 540, 480, t, { size: 56, color: K.white, t0: S('s06') + 0.4, dur: 0.3 });
        A.write(ctx, '1 € = 0,9225 CHF', 540, 760, t, { size: 120, font: 'CraieGras', t0: mid('s06', 0.45), dur: 0.7 });
        A.write(ctx, 'un peu plus de 92 centimes', 540, 930, t, { size: 66, color: K.yellow, t0: mid('s06', 0.7), dur: 0.6 });
      });
      block(ctx, t, S('s07'), S('s08'), () => {
        A.write(ctx, '169 × 0,9225', 540, 520, t, { size: 110, font: 'CraieGras', t0: S('s07') + 0.1, dur: 0.6 });
        A.line(ctx, 210, 610, 870, 612, t, { t0: S('s07') + 0.7, dur: 0.3 });
        A.write(ctx, '= 155.90 CHF', 540, 740, t, { size: 124, font: 'CraieGras', color: K.blue, t0: mid('s07', 0.5), dur: 0.6 });
        A.circle(ctx, 545, 745, 385, 105, t, { color: K.yellow, t0: mid('s07', 0.5) + 0.6, dur: 0.45 });
      });
      block(ctx, t, S('s08'), S('s09'), () => {
        A.divider(ctx, t); A.flagCH(ctx, 300, 520, 0.7, t); A.flagFR(ctx, 780, 520, 0.7, t);
        A.write(ctx, '169.00', 300, 800, t, { size: 110, font: 'CraieGras', color: K.red });
        A.write(ctx, '155.90', 780, 800, t, { size: 110, font: 'CraieGras', color: K.green });
        A.write(ctx, '– 13.10 CHF', 775, 1010, t, { size: 84, font: 'CraieGras', color: K.green, t0: S('s08') + 0.3, dur: 0.5, maxWidth: 400 });
        A.write(ctx, 'ton voisin gagne', 780, 1110, t, { size: 64, t0: mid('s08', 0.35), dur: 0.5 });
      });
      block(ctx, t, S('s09'), S('s10'), () => {
        A.write(ctx, 'Mais attends…', 540, 380, t, { size: 92, font: 'CraieGras', color: K.yellow, t0: S('s09'), dur: 0.5 });
        A.write(ctx, 'plus de 150 CHF', 600, 560, t, { size: 76, font: 'CraieGras', t0: mid('s09', 0.15), dur: 0.5 });
        A.barrier(ctx, 250, 740, 1, ease.out(prog(t, S('s09') + 0.4, 0.7)));
        A.write(ctx, '= TVA suisse 8,1 %', 660, 940, t, { size: 80, font: 'CraieGras', color: K.red, t0: mid('s09', 0.45), dur: 0.5, maxWidth: 640 });
        A.write(ctx, '155.90 : 5.90 de trop !', 540, 1090, t, { size: 78, font: 'CraieGras', color: K.yellow, t0: mid('s09', 0.72), dur: 0.5, maxWidth: 880 });
      });
      block(ctx, t, S('s10'), S('s11'), () => {
        A.write(ctx, 'La douane enlève', 540, 360, t, { size: 84, font: 'CraieGras', color: K.yellow, t0: S('s10'), dur: 0.5 });
        A.write(ctx, 'la TVA française', 540, 460, t, { size: 84, font: 'CraieGras', color: K.blue, t0: S('s10') + 0.6, dur: 0.5 });
        A.receipt(ctx, 540, 770, 1.2, t, { t0: S('s10') + 0.4, dur: 0.5 });
        A.circle(ctx, 540, 882, 165, 52, t, { color: K.red, width: 7, t0: mid('s10', 0.65), dur: 0.45 });
        A.write(ctx, "si elle est écrite dessus (règle de l'OFDF)", 540, 1120, t, { size: 58, t0: mid('s10', 0.68), dur: 0.6, maxWidth: 900 });
      });
      block(ctx, t, S('s11'), S('s12'), () => {
        A.write(ctx, '169 € ÷ 1,20 = 140,83 €', 540, 420, t, { size: 84, font: 'CraieGras', t0: S('s11'), dur: 0.5, maxWidth: 880 });
        A.write(ctx, '140,83 × 0,9225', 540, 560, t, { size: 84, font: 'CraieGras', t0: S('s11') + 0.45, dur: 0.45 });
        A.line(ctx, 210, 640, 870, 642, t, { t0: S('s11') + 0.9, dur: 0.2 });
        A.write(ctx, '≈ 129.92 CHF', 540, 750, t, { size: 118, font: 'CraieGras', color: K.blue, t0: mid('s11', 0.28), dur: 0.5 });
        A.write(ctx, 'moins de 150 : 0.00 à payer', 540, 930, t, { size: 78, font: 'CraieGras', color: K.green, t0: mid('s11', 0.6), dur: 0.5, maxWidth: 880 });
        A.write(ctx, 'si tu le ramènes toi-même', 540, 1070, t, { size: 62, t0: mid('s11', 0.75), dur: 0.5 });
      });
      block(ctx, t, S('s12'), S('s13'), () => {
        A.write(ctx, '– 13.10 CHF en France', 540, 400, t, { size: 88, maxWidth: 860, font: 'CraieGras', color: K.green, t0: S('s12') + 0.2, dur: 0.6 });
        A.circle(ctx, 540, 405, 470, 95, t, { color: K.yellow, t0: S('s12') + 0.8, dur: 0.45 });
        A.write(ctx, 'Mes sources :', 540, 600, t, { size: 70, color: K.yellow, t0: mid('s12', 0.25), dur: 0.35 });
        A.write(ctx, '· site IKEA CH et FR, 30.12.2026', 120, 710, t, { size: 56, align: 'left', t0: mid('s12', 0.32), dur: 0.5, maxWidth: 850 });
        A.write(ctx, '· cours BNS du 29.12.2026', 120, 800, t, { size: 56, align: 'left', t0: mid('s12', 0.42), dur: 0.5 });
        A.write(ctx, '· douane : OFDF', 120, 890, t, { size: 56, align: 'left', t0: mid('s12', 0.52), dur: 0.4 });
        A.write(ctx, '· sans trajet ni détaxe', 120, 980, t, { size: 56, align: 'left', t0: mid('s12', 0.6), dur: 0.4 });
      });
      block(ctx, t, S('s13'), E('s13') + 0.25, () => {
        A.write(ctx, 'Moi, je mesure tout.', 540, 420, t, { size: 84, font: 'CraieGras', color: K.yellow, t0: S('s13'), dur: 0.6 });
        A.envelope(ctx, 480, 680, 1.1, t, { t0: mid('s13', 0.35), dur: 0.4 });
        A.write(ctx, 'Envoie-la', 540, 900, t, { size: 110, font: 'CraieGras', t0: mid('s13', 0.4), dur: 0.5 });
        A.write(ctx, 'à celui qui passe la frontière', 540, 1020, t, { size: 64, t0: mid('s13', 0.55), dur: 0.5, maxWidth: 940 });
        A.write(ctx, 'pour aller chez IKEA', 540, 1100, t, { size: 64, t0: mid('s13', 0.7), dur: 0.5, maxWidth: 940 });
      });
      block(ctx, t, E('s13') + 0.25, END + 1, () => hook(ctx, t, -10));
      A.signature(ctx);
      captions(ctx, t, { y: 1335, size: 64, maxWidth: 800, x: 515 });
    }
  };
})();
