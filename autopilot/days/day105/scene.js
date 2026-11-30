// Vidéo 105 — Câble HDMI 18 Gbit/s (Premium High Speed) contre 48 Gbit/s (Ultra High Speed) : la 4K à 120 images sur PS5. Sources : days/day105/facts.md.
(function () {
  const { C, F, clamp, lerp, ease, prog, S, E, background, text, chip, captions, brand, block, roundRect } = ENG;
  const { RED, GOLD, GREEN, WHITE, f, pop, stamp, panel, big, line, tag, comment, head, duelFrame } = KIT;
  const END = E('s14') + 0.6;
  const A = '#ff9f43', B = '#4fd8ff'; // 18 Gbit/s (orange), 48 Gbit/s (cyan)
  // câble HDMI générique (sans marque) : prise trapézoïdale + câble ondulé ; impulsions lumineuses = débit
  function plug(ctx, x, y, s, col, rot = 0) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
    roundRect(ctx, -46, -40, 92, 80, 12); ctx.fillStyle = '#1b2232'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = col; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-38, 40); ctx.lineTo(38, 40); ctx.lineTo(30, 78); ctx.lineTo(-30, 78); ctx.closePath(); ctx.fillStyle = '#c9ced8'; ctx.fill();
    ctx.fillStyle = '#5b6374'; ctx.fillRect(-26, 52, 52, 10);
    ctx.restore();
  }
  function cable(ctx, x0, x1, y, col, t, speed, o = {}) {
    ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#11151f'; ctx.lineWidth = 26;
    const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push([lerp(x0, x1, u), y + 22 * Math.sin(u * Math.PI * 2 + 0.6)]); }
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.stroke();
    const n = o.n || Math.round(speed / 6);
    for (let k = 0; k < n; k++) {
      const u = ((t * speed / 40 + k / n) % 1 + 1) % 1, p = pts[Math.floor(u * 40)];
      ctx.fillStyle = WHITE; ctx.shadowColor = col; ctx.shadowBlur = 18; ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, 7); ctx.fill();
    }
    ctx.shadowBlur = 0; ctx.restore();
    plug(ctx, x0 - 10, y, 0.7, col, Math.PI / 2); plug(ctx, x1 + 10, y, 0.7, col, -Math.PI / 2);
  }
  // console générique (boîtier blanc arrondi, sans logo)
  function consoleBox(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 120, 90, 12, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-60, 115); ctx.quadraticCurveTo(-90, 0, -55, -120); ctx.lineTo(55, -120); ctx.quadraticCurveTo(90, 0, 60, 115); ctx.closePath();
    ctx.fillStyle = '#f2f4f8'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#aab1bd'; ctx.stroke();
    ctx.fillStyle = '#141a26'; ctx.fillRect(-14, -110, 28, 220);
    ctx.restore();
  }
  // compteur d'images par seconde : image animée à fps donné (balle qui traverse)
  function fpsScreen(ctx, x, y, w, t, fps, col, label) {
    KIT.tv(ctx, x, y, w, { on: 0.35, led: false });
    const h = w * 0.6, tt = Math.floor(t * fps) / fps, u = (tt * 0.9) % 1;
    ctx.save(); ctx.beginPath(); ctx.rect(x - w / 2 + 14, y - h / 2 + 14, w - 28, h - 28); ctx.clip();
    for (let k = 0; k < 4; k++) { const uu = u - k * 0.035 * (60 / fps); ctx.globalAlpha = 1 - k * 0.28; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x - w / 2 + 40 + (w - 80) * ((uu % 1 + 1) % 1), y + 10, 22, 0, 7); ctx.fill(); }
    ctx.restore();
    if (label) text(ctx, label, x, y + h / 2 + 70, { size: 64, family: F.mono, weight: 900, color: col });
  }
  function box(ctx, x, y, s, col, l1, l2, t, t0) {
    pop(ctx, t, t0, x, y, () => {
      ctx.scale(s, s); ctx.rotate(-0.04);
      roundRect(ctx, -170, -120, 340, 240, 16); ctx.fillStyle = '#0a1322'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = col; ctx.stroke();
      text(ctx, l1, 0, -40, { size: 46, weight: 900, color: WHITE, maxWidth: 310 });
      text(ctx, l2, 0, 40, { size: 64, family: F.mono, weight: 900, color: col, maxWidth: 310 });
    });
  }
  // fin propre à Instagram : pas d'@, pas de « ce soir », pas de carte TikTok
  function igEnd(ctx, t, t0) {
    const k = ease.back(prog(t, t0 + 0.25, 0.35));
    ctx.save(); ctx.globalAlpha *= clamp(k * 2); ctx.translate(500, 800); ctx.scale(0.9 + 0.1 * k, 0.9 + 0.1 * k);
    panel(ctx, -420, -190, 840, 380, { r: 40, border: GOLD, lw: 4, bg: 'rgba(201,168,76,0.12)' });
    text(ctx, 'CHAQUE JOUR', 0, -110, { size: 44, family: F.mono, weight: 700, color: GOLD, letter: 6 });
    text(ctx, 'un chiffre vérifié', 0, -10, { size: 72, weight: 900, color: WHITE, maxWidth: 780 });
    text(ctx, 'sur les objets', 0, 75, { size: 60, weight: 800, color: WHITE, maxWidth: 780 });
    text(ctx, 'de ta maison', 0, 145, { size: 60, weight: 800, color: WHITE, maxWidth: 780 });
    ctx.restore();
    const p = 1 + 0.05 * Math.sin((t - t0) * 7);
    pop(ctx, t, t0 + 0.5, 500, 1110, () => { ctx.scale(p, p); roundRect(ctx, -230, -58, 460, 116, 58); ctx.fillStyle = RED; ctx.fill(); text(ctx, 'ABONNE-TOI', 0, 2, { size: 56, weight: 900, color: WHITE }); });
  }
  window.SCENE = {
    duration: END,
    load: () => CHR.load(['thinking_face', 'television', 'magnifying_glass_tilted_left', 'check_mark_button', 'cross_mark', 'label', 'exploding_head']),
    draw(ctx, t) {
      background(ctx, t);
      // image 0 : deux câbles, deux débits en très gros qui battent, « ? » qui tourne
      block(ctx, t, 0, S('s03'), () => {
        big(ctx, 'PS5 · TÉLÉ 4K 120 HZ', 500, 345, t, undefined, { size: 70, family: F.display, color: WHITE });
        duelFrame(ctx, { y0: 430, y1: 1150 });
        cable(ctx, 120, 430, 700, A, t, 18); cable(ctx, 570, 880, 700, B, t, 48);
        const b = 1 + 0.06 * Math.sin(t * 5);
        ctx.save(); ctx.translate(275, 930); ctx.scale(b, b); text(ctx, '18', 0, 0, { size: 170, family: F.mono, weight: 900, color: A, stroke: 'rgba(0,0,0,0.6)' }); ctx.restore();
        ctx.save(); ctx.translate(725, 930); ctx.scale(2 - b, 2 - b); text(ctx, '48', 0, 0, { size: 170, family: F.mono, weight: 900, color: B, stroke: 'rgba(0,0,0,0.6)' }); ctx.restore();
        text(ctx, 'Gbit/s', 275, 1060, { size: 50, weight: 900, color: A }); text(ctx, 'Gbit/s', 725, 1060, { size: 50, weight: 900, color: B });
        ctx.save(); ctx.translate(500, 930); ctx.rotate(0.2 * Math.sin(t * 3)); text(ctx, '?', 0, 0, { size: 130, weight: 900, color: GOLD, stroke: 'rgba(0,0,0,0.6)' }); ctx.restore();
        head(ctx, 'LEQUEL PASSE LA 4K À 120 ?', 1195, t, 1.0, { size: 48 });
      });
      block(ctx, t, S('s03'), S('s04'), () => {
        tag(ctx, 'À LA FIN', 500, 430, t, S('s03'), { size: 46, color: GOLD });
        box(ctx, 500, 680, 1.25, GOLD, 'CÂBLE HDMI', '? ? ?', t, S('s03') + 0.1);
        CHR.emo(ctx, 'magnifying_glass_tilted_left', 700, 800, 180, t, f('s03', 0.3));
        big(ctx, 'PAS « 4K »', 500, 1000, t, f('s03', 0.6), { size: 100, family: F.display, color: RED });
      });
      block(ctx, t, S('s04'), S('s05'), () => {
        tag(ctx, 'SUPPORT PLAYSTATION (SONY)', 500, 420, t, S('s04'), { size: 40, color: GOLD });
        consoleBox(ctx, 250, 760, 1.1); KIT.tv(ctx, 690, 720, 440, { on: 0.6, led: false });
        big(ctx, '4K · 120 HZ', 690, 1000, t, f('s04', 0.4), { size: 80, color: B });
        line(ctx, 'HDMI 2.1', 250, 1000, t, f('s04', 0.6), { size: 56, family: F.mono, weight: 900, color: WHITE, dx: 0 });
      });
      block(ctx, t, S('s05'), S('s06'), () => {
        consoleBox(ctx, 200, 760, 0.9); KIT.tv(ctx, 760, 720, 380, { on: 0.6, led: false });
        cable(ctx, 300, 560, 820, B, t, 30);
        line(ctx, 'CÂBLE FOURNI ✓', 500, 470, t, S('s05') + 0.1, { size: 54, weight: 900, color: GREEN, dx: 0 });
        line(ctx, 'OU « ULTRA HIGH-SPEED » ✓', 500, 560, t, f('s05', 0.4), { size: 46, weight: 900, color: GREEN, dx: 0 });
        tag(ctx, 'PORT HDMI 2.1 DE LA TÉLÉ', 560, 1010, t, f('s05', 0.65), { size: 38, color: GOLD });
      });
      block(ctx, t, S('s06'), S('s07'), () => {
        tag(ctx, 'HDMI.ORG · CATÉGORIES DE CÂBLES', 500, 420, t, S('s06'), { size: 40, color: GOLD });
        box(ctx, 500, 700, 1.3, A, 'Premium High Speed', '18 Gbit/s', t, S('s06') + 0.2);
        cable(ctx, 200, 800, 1000, A, t, 18);
      });
      block(ctx, t, S('s07'), S('s08'), () => {
        tag(ctx, 'CERTIFIÉ POUR', 500, 420, t, S('s07'), { size: 44, color: GOLD });
        fpsScreen(ctx, 500, 720, 620, t, 60, A, '4K · 60 IMAGES/S');
        stamp(ctx, 'PAS 120', 500, 1110, t, f('s07', 0.5), { size: 80, color: RED });
      });
      block(ctx, t, S('s08'), S('s09'), () => {
        tag(ctx, 'ENCORE PLUS ANCIEN', 500, 420, t, S('s08'), { size: 44, color: GOLD });
        box(ctx, 500, 640, 1.1, '#9aa3b5', 'High Speed', '10,2 Gbit/s', t, S('s08') + 0.1);
        fpsScreen(ctx, 500, 960, 420, t, 30, '#9aa3b5', '');
        line(ctx, '4K · 30 IMAGES/S', 500, 1170, t, f('s08', 0.5), { size: 54, family: F.mono, weight: 900, color: '#c9d2e3', dx: 0 });
      });
      block(ctx, t, S('s09'), S('s10'), () => {
        tag(ctx, 'HDMI.ORG · FAQ OFFICIELLE', 500, 420, t, S('s09'), { size: 40, color: GOLD });
        line(ctx, '4K à 120 images ?', 500, 590, t, S('s09') + 0.1, { size: 70, weight: 900, color: WHITE, dx: 0 });
        stamp(ctx, 'NOUVEAU CÂBLE', 500, 760, t, f('s09', 0.4), { size: 80, color: RED });
        line(ctx, '« Ultra High Speed » requis', 500, 930, t, f('s09', 0.6), { size: 54, weight: 900, color: B, dx: 0 });
      });
      block(ctx, t, S('s10'), S('s11'), () => {
        tag(ctx, 'DÉBIT MAXIMAL', 500, 420, t, S('s10'), { size: 44, color: GOLD });
        const ka = ease.out(prog(t, S('s10') + 0.2, 0.6)), kb = ease.out(prog(t, f('s10', 0.35), 0.9));
        roundRect(ctx, 215, 1080 - 187 * ka, 120, 187 * ka + 4, 10); ctx.fillStyle = A; ctx.fill();
        roundRect(ctx, 665, 1080 - 500 * kb, 120, 500 * kb + 4, 10); ctx.fillStyle = B; ctx.fill();
        line(ctx, '18', 275, 840, t, S('s10') + 0.3, { size: 76, family: F.mono, weight: 900, color: A, dx: 0 });
        text(ctx, '48', 725, 1080 - 500 * kb - 50, { size: 76, family: F.mono, weight: 900, color: B });
        stamp(ctx, '× 2,7', 500, 1170, t, f('s10', 0.6), { size: 70, color: GREEN });
      });
      block(ctx, t, S('s11'), S('s12'), () => { comment(ctx, t, S('s11'), ['Ton câble HDMI,', 'il a quel âge ?', '18 ? 48 ?'], { color: GOLD, size: 62 }); });
      block(ctx, t, S('s12'), S('s13'), () => {
        duelFrame(ctx, { y0: 430, y1: 1150 });
        fpsScreen(ctx, 275, 700, 380, t, 60, A, '4K · 60');
        fpsScreen(ctx, 725, 700, 380, t, 120, B, '4K · 120');
        CHR.emo(ctx, 'cross_mark', 275, 1030, 110, t, f('s12', 0.2));
        CHR.emo(ctx, 'check_mark_button', 725, 1030, 110, t, f('s12', 0.55));
      });
      block(ctx, t, S('s13'), S('s14'), () => {
        tag(ctx, 'SUR LA BOÎTE ET LA GAINE', 500, 420, t, S('s13'), { size: 42, color: GOLD });
        big(ctx, 'ULTRA', 500, 620, t, S('s13') + 0.1, { size: 200, family: F.display, color: B });
        line(ctx, 'Ultra High Speed HDMI Cable', 500, 780, t, f('s13', 0.3), { size: 50, weight: 900, color: WHITE, dx: 0 });
        CHR.emo(ctx, 'label', 360, 960, 150, t, f('s13', 0.5));
        line(ctx, '+ ÉTIQUETTE QR', 600, 960, t, f('s13', 0.55), { size: 50, weight: 900, color: GREEN, dx: 0 });
        tag(ctx, 'TÉLÉ 4K 120 HZ + PORT HDMI 2.1', 500, 1100, t, f('s13', 0.65), { size: 36 });
      });
      block(ctx, t, S('s14'), END + 1, () => igEnd(ctx, t, S('s14')));
      brand(ctx, t);
      captions(ctx, t, { y: 1335, size: 64, maxWidth: 800, x: 515 });
    }
  };
})();
