// Vidéo 149 (31.12.2026) — « Le tableau de Marcio » : Nike Air Force 1 '07, Suisse ou France ? La France gagne ; piège de la douane avec deux paires (Reel d'essai, recette 4).
// Prix des sites officiels Nike (31.12.2026) ; cours BNS du 30.12.2026 ; douane : OFDF ; calculs : days/day149/facts.md.
// Tout est écrit et dessiné à la craie par le moteur (render/ardoise.js) : aucune image IA, aucun logo.
(function () {
  const { ease, prog, clamp, S, E, block, captions } = ENG;
  const A = ARD, K = ARD.COL;
  const END = E('s13') + 0.9;
  const HOOK_T = 1.15;
  const mid = (id, f) => S(id) + f * (E(id) - S(id));
  const OBJ = (ctx, x, y, s, t, o) => A.sneaker(ctx, x, y, s * 1.1, t, o);

  function hook(ctx, t, t0) {
    A.write(ctx, 'Tes Nike en France ?', 540, 330, t, { size: 92, font: 'CraieGras', color: K.white, maxWidth: 920 });
    A.underline(ctx, 140, 940, 395, t, { width: 6, color: K.yellow });
    A.divider(ctx, t, { y2: 1135 });
    A.flagCH(ctx, 300, 520, 0.8, t); A.flagFR(ctx, 780, 520, 0.8, t);
    A.write(ctx, 'toi', 300, 625, t, { size: 60 }); A.write(ctx, 'ton pote', 780, 625, t, { size: 60 });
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
      block(ctx, t, S('s02'), S('s05'), () => {
        A.write(ctx, 'même modèle', 540, 300, t, { size: 92, font: 'CraieGras', t0: S('s02'), dur: 0.45 });
        A.write(ctx, "Air Force 1 '07 · réf. CW2288-111", 540, 400, t, { size: 60, color: K.yellow, t0: S('s02') + 0.45, dur: 0.6, maxWidth: 920 });
        A.divider(ctx, t, { y2: 1080 }); OBJ(ctx, 300, 820, 0.8, t); OBJ(ctx, 780, 820, 0.8, t);
        A.write(ctx, "J'ai fait le calcul.", 540, 1150, t, { size: 74, t0: mid('s02', 0.6), dur: 0.6 });
      });
      block(ctx, t, S('s05'), S('s07'), () => {
        A.write(ctx, 'Site officiel Nike · 31.12.2026', 540, 370, t, { size: 66, color: K.yellow, t0: S('s05'), dur: 0.5, maxWidth: 900 });
        A.divider(ctx, t); A.flagCH(ctx, 300, 520, 0.7, t); A.flagFR(ctx, 780, 520, 0.7, t);
        OBJ(ctx, 300, 790, 0.7, t); OBJ(ctx, 780, 790, 0.7, t);
        price(ctx, '135.00 CHF', 300, 1080, t, S('s05') + 0.15, K.red, { size: 72, rx: 212 });
        price(ctx, '119,99 €', 780, 1080, t, mid('s05', 0.5), K.blue, { size: 78, rx: 212 });
      });
      block(ctx, t, S('s07'), S('s08'), () => {
        A.write(ctx, 'cours BNS du 30.12.2026 : 1 € = 0,9206 CHF', 540, 380, t, { size: 54, color: K.yellow, t0: S('s07'), dur: 0.4, maxWidth: 900 });
        A.write(ctx, '119,99 × 0,9206', 540, 520, t, { size: 110, font: 'CraieGras', t0: S('s07') + 0.1, dur: 0.6 });
        A.line(ctx, 210, 610, 870, 612, t, { t0: S('s07') + 0.7, dur: 0.3 });
        A.write(ctx, '= 110.46 CHF', 540, 740, t, { size: 124, font: 'CraieGras', color: K.blue, t0: mid('s07', 0.5), dur: 0.6 });
        A.circle(ctx, 540, 745, 440, 112, t, { color: K.yellow, t0: mid('s07', 0.5) + 0.6, dur: 0.45 });
      });
      block(ctx, t, S('s08'), S('s09'), () => {
        A.divider(ctx, t); A.flagCH(ctx, 300, 520, 0.7, t); A.flagFR(ctx, 780, 520, 0.7, t);
        A.write(ctx, '135.00', 300, 800, t, { size: 110, font: 'CraieGras', color: K.red });
        A.write(ctx, '110.46', 780, 800, t, { size: 110, font: 'CraieGras', color: K.green });
        A.write(ctx, '– 24.54 CHF', 780, 1010, t, { size: 84, font: 'CraieGras', color: K.green, t0: S('s08') + 0.3, dur: 0.5, maxWidth: 390 });
        A.write(ctx, 'ton pote gagne', 780, 1110, t, { size: 64, t0: mid('s08', 0.35), dur: 0.5, maxWidth: 400 });
      });
      block(ctx, t, S('s09'), S('s10'), () => {
        A.write(ctx, 'et la douane ?', 540, 400, t, { size: 92, font: 'CraieGras', color: K.yellow, t0: S('s09'), dur: 0.5 });
        A.write(ctx, '110.46 < 150.00', 540, 620, t, { size: 110, font: 'CraieGras', t0: mid('s09', 0.3), dur: 0.6 });
        A.write(ctx, 'douane : 0.00 CHF', 540, 860, t, { size: 104, font: 'CraieGras', color: K.green, t0: mid('s09', 0.6), dur: 0.5, maxWidth: 880 });
      });
      block(ctx, t, S('s10'), S('s11'), () => {
        A.write(ctx, 'Mais attends…', 540, 380, t, { size: 92, font: 'CraieGras', color: K.yellow, t0: S('s10'), dur: 0.5 });
        OBJ(ctx, 330, 650, 0.75, t, { t0: S('s10') + 0.3, dur: 0.4 }); OBJ(ctx, 750, 650, 0.75, t, { t0: S('s10') + 0.6, dur: 0.4 });
        A.write(ctx, '2 paires', 540, 860, t, { size: 92, font: 'CraieGras', t0: mid('s10', 0.35), dur: 0.5 });
        A.write(ctx, '= 220.93 CHF', 540, 1000, t, { size: 104, font: 'CraieGras', color: K.blue, t0: mid('s10', 0.6), dur: 0.5 });
      });
      block(ctx, t, S('s11'), S('s12'), () => {
        A.write(ctx, 'sans la TVA française :', 540, 360, t, { size: 78, color: K.yellow, t0: S('s11'), dur: 0.5 });
        A.write(ctx, '239,98 ÷ 1,20 = 199,98 €', 540, 480, t, { size: 80, font: 'CraieGras', t0: S('s11') + 0.3, dur: 0.5, maxWidth: 880 });
        A.write(ctx, '× 0,9206 = 184.10 CHF', 540, 600, t, { size: 80, font: 'CraieGras', t0: mid('s11', 0.25), dur: 0.5, maxWidth: 880 });
        A.write(ctx, 'plus de 150 → TVA suisse 8,1 %', 540, 730, t, { size: 66, color: K.red, t0: mid('s11', 0.45), dur: 0.5, maxWidth: 900 });
        A.line(ctx, 210, 800, 870, 802, t, { t0: mid('s11', 0.6), dur: 0.2 });
        A.write(ctx, '≈ 14.91 CHF', 540, 910, t, { size: 118, font: 'CraieGras', color: K.red, t0: mid('s11', 0.66), dur: 0.5 });
        A.write(ctx, 'si la TVA est écrite sur le ticket (OFDF)', 540, 1080, t, { size: 58, t0: mid('s11', 0.75), dur: 0.5, maxWidth: 900 });
      });
      block(ctx, t, S('s12'), S('s13'), () => {
        A.write(ctx, '2 paires en Suisse : 270.00', 540, 330, t, { size: 66, font: 'CraieGras', color: K.red, t0: S('s12'), dur: 0.4, maxWidth: 900 });
        A.write(ctx, 'en France : 220.93 + 14.91', 540, 420, t, { size: 66, font: 'CraieGras', color: K.blue, t0: S('s12') + 0.3, dur: 0.4, maxWidth: 900 });
        A.write(ctx, '– 34.16 CHF en France', 540, 545, t, { size: 80, maxWidth: 760, font: 'CraieGras', color: K.green, t0: mid('s12', 0.25), dur: 0.5 });
        A.circle(ctx, 540, 550, 420, 85, t, { color: K.yellow, t0: mid('s12', 0.25) + 0.5, dur: 0.45 });
        A.write(ctx, 'Mes sources :', 540, 710, t, { size: 64, color: K.yellow, t0: mid('s12', 0.4), dur: 0.35 });
        A.write(ctx, '· site Nike CH et FR, 31.12.2026', 120, 805, t, { size: 54, align: 'left', t0: mid('s12', 0.45), dur: 0.4, maxWidth: 850 });
        A.write(ctx, '· cours BNS du 30.12.2026', 120, 890, t, { size: 54, align: 'left', t0: mid('s12', 0.52), dur: 0.4, maxWidth: 850 });
        A.write(ctx, '· douane : OFDF', 120, 975, t, { size: 54, align: 'left', t0: mid('s12', 0.59), dur: 0.4, maxWidth: 850 });
        A.write(ctx, '· sans trajet ni détaxe', 120, 1060, t, { size: 54, align: 'left', t0: mid('s12', 0.66), dur: 0.4, maxWidth: 850 });
      });
      block(ctx, t, S('s13'), E('s13') + 0.25, () => {
        A.write(ctx, 'Moi, je mesure tout.', 540, 420, t, { size: 84, font: 'CraieGras', color: K.yellow, t0: S('s13'), dur: 0.6 });
        A.envelope(ctx, 480, 680, 1.1, t, { t0: mid('s13', 0.35), dur: 0.4 });
        A.write(ctx, 'Envoie-la', 540, 900, t, { size: 110, font: 'CraieGras', t0: mid('s13', 0.4), dur: 0.5 });
        A.write(ctx, "à celui qui ne porte", 540, 1020, t, { size: 64, t0: mid('s13', 0.55), dur: 0.5, maxWidth: 940 });
        A.write(ctx, "que des baskets blanches", 540, 1100, t, { size: 64, t0: mid('s13', 0.7), dur: 0.5, maxWidth: 940 });
      });
      block(ctx, t, E('s13') + 0.25, END + 1, () => hook(ctx, t, -10));
      A.signature(ctx);
      captions(ctx, t, { y: 1335, size: 64, maxWidth: 800, x: 515 });
    }
  };
})();
