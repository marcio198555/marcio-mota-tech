// Vidéo 130 — « Le tableau de Marcio » : iPad Air (puce M4), Suisse ou France ? 11 pouces puis 13 pouces (Reel d'essai, recette 4).
// Prix des boutiques Apple (pages lues le 11.12.2026) ; cours BNS du 10.12.2026 ; calculs : days/day130/facts.md.
// Tout est écrit et dessiné à la craie par le moteur (render/ardoise.js) : aucune image IA, aucun logo.
(function () {
  const { ease, prog, clamp, S, E, block, captions } = ENG;
  const A = ARD, K = ARD.COL;
  const END = E('s13') + 0.9;
  const HOOK_T = 1.15; // premier changement à l'image (la question s'écrit) avant 1,5 s

  // l'image 0 (et la dernière image : la vidéo boucle)
  function hook(ctx, t, t0) {
    A.write(ctx, 'Ton iPad en France ?', 540, 330, t, { size: 104, font: 'CraieGras', color: K.white, maxWidth: 900 });
    A.underline(ctx, 170, 910, 395, t, { width: 6, color: K.yellow });
    A.divider(ctx, t);
    A.flagCH(ctx, 300, 520, 0.8, t); A.flagFR(ctx, 780, 520, 0.8, t);
    A.write(ctx, 'toi', 300, 625, t, { size: 60 }); A.write(ctx, 'ton pote', 780, 625, t, { size: 60 });
    const w = Math.sin(t * 2.3) * 0.015;
    ctx.save(); ctx.translate(300, 860); ctx.rotate(-0.04 + w); A.tablet(ctx, 0, 0, 0.95, t); ctx.restore();
    ctx.save(); ctx.translate(780, 860); ctx.rotate(0.04 - w); A.tablet(ctx, 0, 0, 0.95, t); ctx.restore();
    const b = 1 + 0.05 * Math.sin(t * 5);
    ctx.save(); ctx.translate(300, 1100); ctx.scale(b, b); A.write(ctx, '? CHF', 0, 0, t, { size: 92, font: 'CraieGras', color: K.red }); ctx.restore();
    ctx.save(); ctx.translate(780, 1100); ctx.scale(2 - b, 2 - b); A.write(ctx, '? €', 0, 0, t, { size: 92, font: 'CraieGras', color: K.blue }); ctx.restore();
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
        A.write(ctx, 'même iPad Air', 540, 360, t, { size: 92, font: 'CraieGras', t0: S('s02'), dur: 0.5 });
        A.write(ctx, 'même puce M4 · même mémoire', 540, 470, t, { size: 62, color: K.yellow, t0: S('s02') + 0.5, dur: 0.6 });
        A.divider(ctx, t); A.tablet(ctx, 300, 820, 0.95, t); A.tablet(ctx, 780, 820, 0.95, t);
        A.write(ctx, "J'ai fait le calcul.", 540, 1150, t, { size: 74, color: K.white, t0: S('s02') + 0.4 * (E('s02') - S('s02')) + 0.4, dur: 0.6 });
      });
      block(ctx, t, S('s03'), S('s04'), () => {
        A.write(ctx, 'À la fin :', 540, 400, t, { size: 70, color: K.yellow, t0: S('s03'), dur: 0.35 });
        A.write(ctx, 'le grand modèle', 540, 520, t, { size: 104, font: 'CraieGras', t0: S('s03') + 0.3, dur: 0.6 });
        A.tablet(ctx, 540, 840, 1.25, t, { t0: S('s03') + 0.5, dur: 0.6 });
        A.write(ctx, '13 pouces', 540, 1130, t, { size: 76, color: K.yellow, t0: S('s03') + 0.9, dur: 0.4 });
      });
      block(ctx, t, S('s04'), S('s05'), () => {
        A.write(ctx, 'Boutiques officielles Apple', 540, 380, t, { size: 66, color: K.yellow, t0: S('s04'), dur: 0.6 });
        A.tablet(ctx, 540, 740, 1.05, t, { t0: S('s04') + 0.3, dur: 0.6 });
        A.write(ctx, '11 pouces · 128 Go · Wi-Fi', 540, 1080, t, { size: 70, t0: S('s04') + 0.45 * (E('s04') - S('s04')), dur: 0.6 });
        A.underline(ctx, 160, 920, 1130, t, { color: K.yellow, t0: S('s04') + 0.45 * (E('s04') - S('s04')) + 0.6, dur: 0.3 });
      });
      block(ctx, t, S('s05'), S('s06'), () => {
        A.divider(ctx, t); A.flagCH(ctx, 300, 520, 0.7, t); A.flagFR(ctx, 780, 520, 0.7, t);
        A.tablet(ctx, 300, 790, 0.75, t); A.tablet(ctx, 780, 790, 0.75, t);
        price(ctx, '729.00 CHF', 300, 1080, t, S('s05') + 0.15, K.red, { size: 78 });
        price(ctx, '819,00 €', 780, 1080, t, S('s05') + 0.5 * (E('s05') - S('s05')), K.blue, { size: 84 });
      });
      block(ctx, t, S('s06'), S('s07'), () => {
        A.write(ctx, 'Banque nationale suisse', 540, 400, t, { size: 66, color: K.yellow, t0: S('s06'), dur: 0.5 });
        A.write(ctx, '10.12.2026', 540, 480, t, { size: 56, color: K.dim, t0: S('s06') + 0.4, dur: 0.3 });
        A.write(ctx, '1 € = 0,9326 CHF', 540, 760, t, { size: 120, font: 'CraieGras', t0: S('s06') + 0.35 * (E('s06') - S('s06')), dur: 0.7 });
        A.write(ctx, 'un peu plus de 93 centimes', 540, 930, t, { size: 66, color: K.yellow, t0: S('s06') + 0.6 * (E('s06') - S('s06')), dur: 0.6 });
      });
      block(ctx, t, S('s07'), S('s08'), () => {
        A.write(ctx, '819 × 0,9326', 540, 520, t, { size: 104, font: 'CraieGras', t0: S('s07') + 0.1, dur: 0.6 });
        A.line(ctx, 250, 610, 830, 612, t, { t0: S('s07') + 0.7, dur: 0.3 });
        A.write(ctx, '= 763.80 CHF', 540, 740, t, { size: 120, font: 'CraieGras', color: K.blue, t0: S('s07') + 0.45 * (E('s07') - S('s07')), dur: 0.6 });
        A.circle(ctx, 540, 745, 330, 95, t, { color: K.yellow, t0: S('s07') + 0.45 * (E('s07') - S('s07')) + 0.6, dur: 0.45 });
      });
      block(ctx, t, S('s08'), S('s09'), () => {
        A.divider(ctx, t); A.flagCH(ctx, 300, 520, 0.7, t); A.flagFR(ctx, 780, 520, 0.7, t);
        A.write(ctx, '729.00', 300, 800, t, { size: 104, font: 'CraieGras', color: K.red });
        A.write(ctx, '763.80', 780, 800, t, { size: 104, font: 'CraieGras', color: K.blue });
        A.write(ctx, '+ 34.80 CHF', 780, 1010, t, { size: 92, font: 'CraieGras', color: K.red, t0: S('s08') + 0.25, dur: 0.5 });
        A.arrow(ctx, 520, 1080, 640, 1030, t, { color: K.red, t0: S('s08') + 0.75, dur: 0.3, bend: 10 });
        A.write(ctx, 'en France !', 780, 1110, t, { size: 70, color: K.white, t0: S('s08') + 0.55 * (E('s08') - S('s08')), dur: 0.4 });
      });
      block(ctx, t, S('s09'), S('s10'), () => {
        A.write(ctx, 'TVA comprise dans les deux prix', 540, 400, t, { size: 60, color: K.yellow, t0: S('s09'), dur: 0.6 });
        const t1 = S('s09') + 0.35 * (E('s09') - S('s09')), t2 = S('s09') + 0.7 * (E('s09') - S('s09'));
        A.flagFR(ctx, 330, 540, 0.6, t); A.flagCH(ctx, 750, 540, 0.65, t);
        A.hatch(ctx, 260, 1080 - 380, 140, 380, K.blue, t, { vertical: true, t0: t1, dur: 0.6, step: 10 });
        A.rect(ctx, 260, 700, 140, 380, t, { t0: t1, dur: 0.6 });
        A.write(ctx, '20 %', 330, 650, t, { size: 84, font: 'CraieGras', t0: t1 + 0.4, dur: 0.3 });
        A.hatch(ctx, 680, 1080 - 153, 140, 153, K.red, t, { vertical: true, t0: t2, dur: 0.5, step: 10 });
        A.rect(ctx, 680, 927, 140, 153, t, { t0: t2, dur: 0.5 });
        A.write(ctx, '8,1 %', 750, 870, t, { size: 84, font: 'CraieGras', t0: t2 + 0.35, dur: 0.3 });
        A.line(ctx, 200, 1082, 880, 1080, t, { width: 6 });
      });
      block(ctx, t, S('s10'), S('s11'), () => {
        A.write(ctx, '13 pouces · 128 Go', 540, 380, t, { size: 76, color: K.yellow, t0: S('s10'), dur: 0.5 });
        A.divider(ctx, t); A.flagCH(ctx, 300, 530, 0.7, t); A.flagFR(ctx, 780, 530, 0.7, t);
        A.tablet(ctx, 300, 800, 0.8, t); A.tablet(ctx, 780, 800, 0.8, t);
        price(ctx, '899.00 CHF', 300, 1090, t, S('s10') + 0.35 * (E('s10') - S('s10')), K.red, { size: 78 });
        price(ctx, '1 019,00 €', 780, 1090, t, S('s10') + 0.7 * (E('s10') - S('s10')), K.blue, { size: 78 });
      });
      block(ctx, t, S('s11'), S('s12'), () => {
        A.write(ctx, '1 019 × 0,9326', 540, 470, t, { size: 100, font: 'CraieGras', t0: S('s11'), dur: 0.5 });
        A.line(ctx, 230, 555, 850, 557, t, { t0: S('s11') + 0.5, dur: 0.25 });
        A.write(ctx, '= 950.32 CHF', 540, 680, t, { size: 116, font: 'CraieGras', color: K.blue, t0: S('s11') + 0.2 * (E('s11') - S('s11')), dur: 0.5 });
        A.write(ctx, '+ 51.32 CHF', 540, 900, t, { size: 110, font: 'CraieGras', color: K.red, t0: S('s11') + 0.5 * (E('s11') - S('s11')), dur: 0.5 });
        A.write(ctx, 'en France', 540, 1020, t, { size: 74, t0: S('s11') + 0.5 * (E('s11') - S('s11')) + 0.4, dur: 0.4 });
        A.circle(ctx, 540, 905, 290, 90, t, { color: K.yellow, t0: S('s11') + 0.5 * (E('s11') - S('s11')) + 0.5, dur: 0.4 });
      });
      block(ctx, t, S('s12'), S('s13'), () => {
        A.write(ctx, 'Mes sources :', 540, 420, t, { size: 74, color: K.yellow, t0: S('s12'), dur: 0.4 });
        A.write(ctx, '· sites Apple Suisse et France', 160, 560, t, { size: 60, align: 'left', t0: S('s12') + 0.2, dur: 0.6 });
        A.write(ctx, '· cours BNS du 10.12.2026', 160, 660, t, { size: 60, align: 'left', t0: S('s12') + 0.5, dur: 0.6 });
        A.write(ctx, '· sans livraison', 160, 760, t, { size: 60, align: 'left', t0: S('s12') + 0.8, dur: 0.5 });
        A.write(ctx, '11 pouces : + 34.80 CHF en France', 540, 930, t, { size: 56, color: K.red, t0: S('s12') + 1.0, dur: 0.6 });
        A.write(ctx, '13 pouces : + 51.32 CHF en France', 540, 1020, t, { size: 56, color: K.red, t0: S('s12') + 1.2, dur: 0.6 });
      });
      block(ctx, t, S('s13'), E('s13') + 0.25, () => {
        A.write(ctx, 'Moi, je mesure tout.', 540, 420, t, { size: 84, font: 'CraieGras', color: K.yellow, t0: S('s13'), dur: 0.6 });
        A.envelope(ctx, 480, 680, 1.1, t, { t0: S('s13') + 0.35 * (E('s13') - S('s13')), dur: 0.4 });
        A.write(ctx, 'Envoie-la', 540, 900, t, { size: 110, font: 'CraieGras', t0: S('s13') + 0.4 * (E('s13') - S('s13')), dur: 0.5 });
        A.write(ctx, 'à celui qui veut acheter', 540, 1020, t, { size: 66, color: K.white, t0: S('s13') + 0.55 * (E('s13') - S('s13')), dur: 0.5 });
        A.write(ctx, 'son iPad en France', 540, 1100, t, { size: 66, color: K.white, t0: S('s13') + 0.7 * (E('s13') - S('s13')), dur: 0.5 });
      });
      block(ctx, t, E('s13') + 0.25, END + 1, () => hook(ctx, t, -10)); // retour à l'image 0 : la vidéo boucle
      A.signature(ctx);
      captions(ctx, t, { y: 1335, size: 64, maxWidth: 800, x: 515 });
    }
  };
})();
