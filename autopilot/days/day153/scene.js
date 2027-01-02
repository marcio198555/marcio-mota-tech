// Vidéo 153 (02.01.2027) — « Le tableau de Marcio » : jean Levi's 501 Original, Suisse ou France ? La France gagne, sous la franchise (Reel d'essai, recette 4 courte).
// Prix des sites officiels Levi's (02.01.2027) ; cours BNS du 31.12.2026 ; douane : OFDF ; calculs : days/day153/facts.md.
// Tout est écrit et dessiné à la craie par le moteur (render/ardoise.js) : aucune image IA, aucun logo.
(function () {
  const { S, E, block, captions } = ENG;
  const A = ARD, K = ARD.COL;
  const END = E('s08') + 0.9;
  const HOOK_T = 1.15;
  const mid = (id, f) => S(id) + f * (E(id) - S(id));
  const OBJ = (ctx, x, y, s, t, o = {}) => A.jeans(ctx, x, y, s * 0.7, t, o);

  function hook(ctx, t, t0) {
    A.write(ctx, 'Ton jean en France ?', 540, 330, t, { size: 92, font: 'CraieGras', color: K.white, maxWidth: 920 });
    A.underline(ctx, 140, 940, 395, t, { width: 6, color: K.yellow });
    A.divider(ctx, t, { y2: 1135 });
    A.flagCH(ctx, 300, 520, 0.8, t); A.flagFR(ctx, 780, 520, 0.8, t);
    A.write(ctx, 'toi', 300, 625, t, { size: 60 }); A.write(ctx, 'ton frère', 780, 625, t, { size: 60 });
    const w = Math.sin(t * 2.2) * 0.02;
    ctx.save(); ctx.translate(300, 850); ctx.rotate(-0.04 + w); OBJ(ctx, 0, 0, 0.85, t); ctx.restore();
    ctx.save(); ctx.translate(780, 850); ctx.rotate(0.04 - w); OBJ(ctx, 0, 0, 0.85, t); ctx.restore();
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
        A.write(ctx, "Levi's 501 Original · réf. 005010101", 540, 400, t, { size: 56, color: K.yellow, t0: S('s02') + 0.45, dur: 0.6, maxWidth: 940 });
        A.divider(ctx, t, { y2: 1080 }); OBJ(ctx, 300, 790, 0.8, t); OBJ(ctx, 780, 790, 0.8, t);
        A.write(ctx, "J'ai fait le calcul.", 540, 1150, t, { size: 74, t0: mid('s02', 0.6), dur: 0.6 });
      });
      block(ctx, t, S('s03'), S('s04'), () => {
        A.write(ctx, "Sites officiels Levi's · 02.01.2027", 540, 370, t, { size: 60, color: K.yellow, t0: S('s03'), dur: 0.5, maxWidth: 940 });
        A.divider(ctx, t); A.flagCH(ctx, 300, 520, 0.7, t); A.flagFR(ctx, 780, 520, 0.7, t);
        OBJ(ctx, 300, 790, 0.62, t); OBJ(ctx, 780, 790, 0.62, t);
        price(ctx, '119.90 CHF', 300, 1080, t, S('s03') + 0.15, K.red, { size: 72, rx: 212 });
        price(ctx, '110,00 €', 780, 1080, t, mid('s03', 0.5), K.blue, { size: 78, rx: 212 });
      });
      block(ctx, t, S('s04'), S('s05'), () => {
        A.write(ctx, 'cours BNS du 31.12.2026 : 1 € = 0,9244 CHF', 540, 380, t, { size: 54, color: K.yellow, t0: S('s04'), dur: 0.4, maxWidth: 900 });
        A.write(ctx, '110,00 × 0,9244', 540, 520, t, { size: 110, font: 'CraieGras', t0: S('s04') + 0.1, dur: 0.6 });
        A.line(ctx, 210, 610, 870, 612, t, { t0: S('s04') + 0.7, dur: 0.3 });
        A.write(ctx, '= 101.68 CHF', 540, 740, t, { size: 124, font: 'CraieGras', color: K.blue, t0: mid('s04', 0.5), dur: 0.6 });
        A.circle(ctx, 540, 745, 440, 112, t, { color: K.yellow, t0: mid('s04', 0.5) + 0.6, dur: 0.45 });
      });
      block(ctx, t, S('s05'), S('s06'), () => {
        A.divider(ctx, t, { y2: 880 }); A.flagCH(ctx, 300, 500, 0.6, t); A.flagFR(ctx, 780, 500, 0.6, t);
        A.write(ctx, '119.90', 300, 680, t, { size: 104, font: 'CraieGras', color: K.red });
        A.write(ctx, '101.68', 780, 680, t, { size: 104, font: 'CraieGras', color: K.green });
        A.write(ctx, '– 18.22 CHF', 780, 820, t, { size: 76, font: 'CraieGras', color: K.green, t0: S('s05') + 0.3, dur: 0.5, maxWidth: 390 });
        A.write(ctx, '101.68 < 150 → douane : 0.00', 540, 1010, t, { size: 70, font: 'CraieGras', color: K.yellow, t0: mid('s05', 0.55), dur: 0.5, maxWidth: 920 });
      });
      block(ctx, t, S('s06'), S('s07'), () => {
        A.write(ctx, '18.22 ÷ 119.90', 540, 480, t, { size: 110, font: 'CraieGras', t0: S('s06'), dur: 0.5 });
        A.line(ctx, 210, 570, 870, 572, t, { t0: S('s06') + 0.5, dur: 0.3 });
        A.write(ctx, '= 15,2 %', 540, 720, t, { size: 150, font: 'CraieGras', color: K.green, t0: mid('s06', 0.45), dur: 0.5 });
        A.circle(ctx, 540, 725, 330, 120, t, { color: K.yellow, t0: mid('s06', 0.45) + 0.5, dur: 0.45 });
        A.write(ctx, 'du prix suisse', 540, 920, t, { size: 74, t0: mid('s06', 0.6), dur: 0.4 });
      });
      block(ctx, t, S('s07'), S('s08'), () => {
        A.write(ctx, 'le même modèle', 540, 360, t, { size: 84, font: 'CraieGras', t0: S('s07'), dur: 0.4 });
        OBJ(ctx, 540, 620, 0.75, t, { t0: S('s07') + 0.2, dur: 0.5 });
        A.write(ctx, '– 18.22 CHF en France', 540, 900, t, { size: 84, maxWidth: 780, font: 'CraieGras', color: K.green, t0: mid('s07', 0.35), dur: 0.5 });
        A.circle(ctx, 540, 905, 465, 90, t, { color: K.yellow, t0: mid('s07', 0.35) + 0.5, dur: 0.45 });
        A.write(ctx, "sources : Levi's CH et FR · BNS · OFDF", 540, 1080, t, { size: 50, alpha: 0.85, t0: mid('s07', 0.5), dur: 0.4, maxWidth: 900 });
        A.write(ctx, 'sans trajet ni détaxe', 540, 1150, t, { size: 50, alpha: 0.85, t0: mid('s07', 0.6), dur: 0.4, maxWidth: 900 });
      });
      block(ctx, t, S('s08'), E('s08') + 0.25, () => {
        A.write(ctx, 'Moi, je mesure tout.', 540, 420, t, { size: 84, font: 'CraieGras', color: K.yellow, t0: S('s08'), dur: 0.6 });
        A.envelope(ctx, 480, 680, 1.1, t, { t0: mid('s08', 0.35), dur: 0.4 });
        A.write(ctx, 'Envoie-la', 540, 900, t, { size: 110, font: 'CraieGras', t0: mid('s08', 0.4), dur: 0.5 });
        A.write(ctx, 'à celui qui a dix fois', 540, 1020, t, { size: 64, t0: mid('s08', 0.55), dur: 0.5, maxWidth: 940 });
        A.write(ctx, 'le même pantalon', 540, 1100, t, { size: 64, t0: mid('s08', 0.7), dur: 0.5, maxWidth: 940 });
      });
      block(ctx, t, E('s08') + 0.25, END + 1, () => hook(ctx, t, -10));
      A.signature(ctx);
      captions(ctx, t, { y: 1335, size: 64, maxWidth: 800, x: 515 });
    }
  };
})();
