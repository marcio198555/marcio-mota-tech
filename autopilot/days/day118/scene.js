// Vidéo 118 — Recette 2 révisée (07.12), type A : la bouilloire s'arrête quand la vapeur arrive (Ingenia / Royal Academy of Engineering, schéma Strix).
// Image 0 : fond sombre + question A ou B en très gros ; images IA seulement après s01. Le mécanisme est dessiné par le moteur.
(function () {
  const LAST = 's12';
  const { C, F, clamp, lerp, ease, prog, S, E, background, text, captions, brand, block, roundRect, TL } = ENG;
  const { RED, GOLD, GREEN, WHITE, f, pop, stamp, panel } = KIT;
  const HOT = '#ff8a3d', COLD = '#6fd3ff', WATER = 'rgba(90,170,255,0.38)', STEEL = '#c9d1dc', COPPER = '#e08a4a';
  const END = E(LAST) + 0.6;
  // début du mot (dans display) qui contient `needle` ; repli : fraction u du segment
  function Wd(id, needle, u) {
    const sg = (TL.segments || []).find(s => s.id === id); const n = needle.toLowerCase();
    if (sg && sg.words) { const w = sg.words.find(w => w[2] !== '|' && w[2].toLowerCase().includes(n)); if (w) return w[0]; }
    return f(id, u ?? 0.3);
  }
  function src(ctx, t, t0, s, y, sz) { if (t > t0) { ctx.save(); ctx.globalAlpha *= clamp((t - t0) * 3) * 0.8; ctx.font = `700 ${sz || 48}px monospace`; const w = Math.min(980, s.length * (sz || 48) * 0.62 + 60); roundRect(ctx, 520 - w / 2, (y || 1250) - (sz || 48) * 0.85, w, (sz || 48) * 1.7, 18); ctx.fillStyle = 'rgba(3,4,8,0.85)'; ctx.fill(); ctx.restore(); } text(ctx, s, 520, y || 1250, { size: sz || 48, family: F.mono, weight: 700, color: WHITE, stroke: 'rgba(5,6,12,0.95)', strokeWidth: 10, alpha: clamp((t - t0) * 3) }); }
  function veil(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 1920);
    g.addColorStop(0, 'rgba(3,4,8,0.72)'); g.addColorStop(0.28, 'rgba(3,4,8,0.0)'); g.addColorStop(0.62, 'rgba(3,4,8,0.0)'); g.addColorStop(0.8, 'rgba(3,4,8,0.62)'); g.addColorStop(1, 'rgba(3,4,8,0.8)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
  }
  function shot(ctx, t, name, id0, id1, o = {}) {
    CHR.backdrop(ctx, t - S(id0), name, { dur: Math.max(1, E(id1) - S(id0)), z0: Math.max(1.06, o.z0 ?? 1.06), z1: o.z1 ?? 1.16, focus: o.focus || [0.5, 0.6], dim: o.dim, blur: o.blur });
    veil(ctx);
  }
  // lignes de titre ; times[i] = apparition de la ligne i (undefined = visible tout de suite)
  function title(ctx, t, times, lines, o = {}) {
    lines.forEach((ln, i) => {
      const t0 = Array.isArray(times) ? times[i] : times;
      const k = t0 === undefined ? 1 : ease.back(prog(t, t0, 0.28)); if (k <= 0.001) return;
      ctx.save(); ctx.translate(520, (o.y || 360) + 40 + i * (o.lh || 108)); ctx.scale(k, k);
      text(ctx, ln, 0, 0, { size: o.size || 92, weight: 900, family: F.display, color: (o.colors && o.colors[i]) || WHITE, stroke: 'rgba(5,6,12,0.95)', strokeWidth: 18, maxWidth: 760 });
      ctx.restore();
    });
  }
  function igEnd(ctx, t, t0) {
    const k = ease.back(prog(t, t0 + 0.15, 0.35));
    ctx.save(); ctx.globalAlpha *= clamp(k * 2); ctx.translate(520, 760); ctx.scale(0.9 + 0.1 * k, 0.9 + 0.1 * k);
    panel(ctx, -420, -170, 840, 340, { r: 40, border: GOLD, lw: 4, bg: 'rgba(8,12,22,0.86)' });
    text(ctx, "D'AUTRES SECRETS", 0, -60, { size: 66, weight: 900, color: WHITE, maxWidth: 780 });
    text(ctx, 'DE TA MAISON', 0, 30, { size: 66, weight: 900, color: GOLD, maxWidth: 780 });
    text(ctx, 'je mesure tout', 0, 112, { size: 46, family: F.mono, weight: 700, color: 'rgba(255,255,255,0.8)' });
    ctx.restore();
    const p = 1 + 0.05 * Math.sin((t - t0) * 7);
    pop(ctx, t, t0 + 0.35, 520, 1060, () => { ctx.scale(p, p); roundRect(ctx, -230, -58, 460, 116, 58); ctx.fillStyle = RED; ctx.fill(); text(ctx, 'ABONNE-TOI', 0, 2, { size: 56, weight: 900, color: WHITE }); });
  }
  function label(ctx, t, t0, s, x, y, col, o = {}) {
    pop(ctx, t, t0, x, y, () => {
      ctx.font = `900 ${o.size || 44}px InterDisplay`; const w = ctx.measureText(s).width + 44;
      roundRect(ctx, -w / 2, -36, w, 72, 20); ctx.fillStyle = 'rgba(5,7,12,0.9)'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = col; ctx.stroke();
      text(ctx, s, 0, 2, { size: o.size || 44, weight: 900, color: col });
    });
  }
  // bouilloire en coupe. o.heat 0..1 (résistance), o.boil 0..1, o.steam 0..1 (vapeur dans le conduit), o.tube (surligner le conduit),
  // o.sensor (surligner le capteur), o.snap 0..1 (disque retourné), o.plain (silhouette seule, sans intérieur)
  const KX = 500, KT = 700, KB = 1215;
  function kettle(ctx, t, o = {}) {
    const s = o.scale || 1; ctx.save(); ctx.translate(KX, 0); ctx.translate(0, (o.dy || 0)); if (s !== 1) { ctx.translate(0, KB); ctx.scale(s, s); ctx.translate(0, -KB); }
    // socle
    roundRect(ctx, -270, KB + 10, 540, 70, 26); ctx.fillStyle = '#2a2f3a'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#7a8496'; ctx.stroke();
    // poignée (avec conduit)
    ctx.lineWidth = 46; ctx.strokeStyle = '#1d222b'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(150, KT + 40); ctx.lineTo(270, KT + 40); ctx.quadraticCurveTo(310, KT + 40, 310, KT + 100); ctx.lineTo(310, KB - 60); ctx.quadraticCurveTo(310, KB - 10, 250, KB - 10); ctx.stroke();
    // corps
    ctx.beginPath(); ctx.moveTo(-165, KT); ctx.lineTo(165, KT); ctx.lineTo(225, KB); ctx.lineTo(-225, KB); ctx.closePath();
    const g = ctx.createLinearGradient(-225, 0, 225, 0); g.addColorStop(0, '#8d96a5'); g.addColorStop(0.35, '#e9edf3'); g.addColorStop(1, '#7c8594');
    ctx.fillStyle = o.plain ? g : 'rgba(20,26,36,0.88)'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = '#c9d1dc'; ctx.stroke();
    // bec
    ctx.beginPath(); ctx.moveTo(-170, KT + 70); ctx.lineTo(-270, KT - 10); ctx.lineTo(-250, KT - 30); ctx.lineTo(-160, KT + 20); ctx.closePath(); ctx.fillStyle = o.plain ? '#aeb6c3' : 'rgba(20,26,36,0.88)'; ctx.fill(); ctx.strokeStyle = '#c9d1dc'; ctx.lineWidth = 6; ctx.stroke();
    // couvercle
    roundRect(ctx, -150, KT - 34, 300, 34, 14); ctx.fillStyle = '#b8c0cc'; ctx.fill();
    roundRect(ctx, -34, KT - 70, 68, 40, 14); ctx.fillStyle = '#1d222b'; ctx.fill();
    if (!o.plain) {
      // eau
      ctx.save(); ctx.beginPath(); ctx.moveTo(-150, KT + 160); ctx.lineTo(150, KT + 160); ctx.lineTo(214, KB - 6); ctx.lineTo(-214, KB - 6); ctx.closePath(); ctx.clip();
      ctx.fillStyle = WATER; ctx.fillRect(-240, KT + 160 + 6 * Math.sin(t * 3), 480, 600);
      if (o.boil) { for (let i = 0; i < 18; i++) { const u = (t * (0.7 + (i % 5) * 0.12) + i * 0.137) % 1; const x = -170 + ((i * 97) % 340); const y = lerp(KB - 30, KT + 170, u); ctx.globalAlpha = o.boil * (1 - u * 0.6); ctx.beginPath(); ctx.arc(x + 8 * Math.sin(t * 5 + i), y, 8 + (i % 3) * 4, 0, 7); ctx.strokeStyle = 'rgba(230,245,255,0.9)'; ctx.lineWidth = 4; ctx.stroke(); } ctx.globalAlpha = 1; }
      ctx.restore();
      // résistance (sous l'eau)
      const h = o.heat || 0; ctx.save(); ctx.lineWidth = 12; ctx.lineCap = 'round';
      ctx.strokeStyle = h > 0.05 ? `rgba(255,${Math.round(lerp(150, 110, h))},60,${0.5 + 0.5 * h})` : '#5d6676'; if (h > 0.05) { ctx.shadowColor = HOT; ctx.shadowBlur = 30 * h; }
      ctx.beginPath(); for (let i = 0; i <= 40; i++) { const x = lerp(-185, 185, i / 40); const y = KB - 26 + 10 * Math.sin(i / 40 * Math.PI * 6); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); ctx.restore();
      // conduit de vapeur : du haut de la bouilloire, dans la poignée, jusqu'au capteur du socle
      const path = [[150, KT + 50], [270, KT + 50], [298, KT + 90], [298, KB - 60], [262, KB + 22]];
      ctx.save(); ctx.lineWidth = o.tube ? 16 : 10; ctx.strokeStyle = o.tube ? GOLD : 'rgba(200,210,225,0.55)'; ctx.setLineDash(o.tube ? [] : [12, 10]);
      ctx.beginPath(); path.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.restore();
      if (o.steam) {
        const L = []; let tot = 0; for (let i = 1; i < path.length; i++) { const d = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); L.push(d); tot += d; }
        const at = d => { for (let i = 0; i < L.length; i++) { if (d <= L[i]) { const u = d / L[i]; return [lerp(path[i][0], path[i + 1][0], u), lerp(path[i][1], path[i + 1][1], u)]; } d -= L[i]; } return path[path.length - 1]; };
        const head = tot * clamp(o.steam);
        for (let k = 0; k < 14; k++) { const d = head - k * 34 - ((t * 120) % 34); if (d < 0) continue; const p = at(d); ctx.beginPath(); ctx.arc(p[0], p[1], 15, 0, 7); ctx.fillStyle = `rgba(245,250,255,${0.85 - k * 0.05})`; ctx.fill(); }
        // vapeur au-dessus de l'eau
        for (let k = 0; k < 6; k++) { const u = (t * 0.6 + k / 6) % 1; ctx.beginPath(); ctx.arc(lerp(-80, 130, k / 5), lerp(KT + 150, KT + 70, u), 18 + 10 * u, 0, 7); ctx.fillStyle = `rgba(245,250,255,${0.5 * (1 - u)})`; ctx.fill(); }
      }
      // capteur : disque bilame (cuivre + acier) dans le socle
      const sn = clamp(o.snap || 0), cx = 262, cy = KB + 44;
      ctx.save(); ctx.translate(cx, cy);
      if (o.sensor) { ctx.beginPath(); ctx.arc(0, 0, 62 + 5 * Math.sin(t * 8), 0, 7); ctx.strokeStyle = GOLD; ctx.lineWidth = 6; ctx.stroke(); }
      const bow = lerp(-16, 16, ease.out(sn));
      for (const [col, off] of [[COPPER, -6], [STEEL, 6]]) { ctx.beginPath(); ctx.moveTo(-40, off); ctx.quadraticCurveTo(0, off + bow * 2, 40, off); ctx.strokeStyle = col; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.stroke(); }
      if (o.hotDisc) { ctx.shadowColor = HOT; ctx.shadowBlur = 30; ctx.beginPath(); ctx.arc(0, 0, 44, 0, 7); ctx.strokeStyle = `rgba(255,138,61,${o.hotDisc})`; ctx.lineWidth = 5; ctx.stroke(); ctx.shadowBlur = 0; }
      ctx.restore();
      // voyant de courant sur le socle
      const on = sn < 0.5 && (o.heat || 0) > 0.05;
      ctx.beginPath(); ctx.arc(-200, KB + 45, 14, 0, 7); ctx.fillStyle = on ? '#4dff88' : '#3b414d'; if (on) { ctx.shadowColor = '#4dff88'; ctx.shadowBlur = 20; } ctx.fill(); ctx.shadowBlur = 0;
    }
    ctx.restore();
  }
  // gros plan du disque bilame : deux couches, retourné quand snap = 1
  function discZoom(ctx, t, t0, snap, x, y) {
    pop(ctx, t, t0, x, y, () => {
      panel(ctx, -230, -150, 460, 300, { r: 34, border: GOLD, lw: 5, bg: 'rgba(8,12,22,0.92)' });
      const bow = lerp(-38, 38, ease.back(clamp(snap)));
      for (const [col, off] of [[COPPER, -14], [STEEL, 14]]) { ctx.beginPath(); ctx.moveTo(-160, off); ctx.quadraticCurveTo(0, off + bow * 2, 160, off); ctx.strokeStyle = col; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.stroke(); }
      text(ctx, 'MÉTAL 1', -100, -105, { size: 36, weight: 900, color: COPPER }); text(ctx, 'MÉTAL 2', 100, 112, { size: 36, weight: 900, color: STEEL });
    });
  }

  window.SCENE = {
    duration: END,
    load: () => Promise.all([CHR.load(['thinking_face']), CHR.loadArt(['bo_cuisine', 'bo_vapeur', 'bo_chalet'])]),
    draw(ctx, t) {
      ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, 1080, 1920);
      // image 0 : fond sombre, la question A ou B en entier, la bouilloire dessinée et deux réponses possibles
      block(ctx, t, 0, S('s02'), () => {
        background(ctx, t);
        title(ctx, t, undefined, ['TA BOUILLOIRE', "S'ARRÊTE À 100 °C", 'OU QUAND LA', 'VAPEUR ARRIVE ?'], { y: 330, size: 88, lh: 104, colors: [WHITE, GOLD, WHITE, COLD] });
        kettle(ctx, t, { plain: true, scale: 0.62, dy: 40 });
        const b = 1 + 0.07 * Math.sin(t * 6);
        ctx.save(); ctx.translate(250, 1060); ctx.scale(b, b); label(ctx, t, -1, '100 °C ?', 0, 0, GOLD, { size: 52 }); ctx.restore();
        ctx.save(); ctx.translate(790, 1060); ctx.scale(2 - b, 2 - b); label(ctx, t, -1, 'VAPEUR ?', 0, 0, COLD, { size: 52 }); ctx.restore();
      });
      block(ctx, t, S('s02'), S('s03'), () => {
        shot(ctx, t, 'bo_cuisine', 's02', 's02', { z0: 1.06, z1: 1.2, focus: [0.52, 0.66] });
        title(ctx, t, [S('s02'), Wd('s02', 'vraiment', 0.5)], ['REGARDE CE QUI', 'SE PASSE DEDANS'], { y: 360, size: 88, lh: 104, colors: [WHITE, GOLD] });
        src(ctx, t, S('s02') + 0.3, 'SOURCE : ROYAL ACADEMY OF ENGINEERING', 1290, 38);
      });
      // schéma en coupe sur l'image floutée
      block(ctx, t, S('s03'), S('s09'), () => {
        shot(ctx, t, 'bo_vapeur', 's03', 's08', { z0: 1.1, z1: 1.2, dim: 0.72, blur: 4, focus: [0.5, 0.6] });
        const st = {};
        if (t < S('s04')) { st.heat = clamp((t - Wd('s03', 'résistance', 0.4)) * 2); title(ctx, t, [S('s03'), Wd('s03', 'résistance', 0.4)], ['AU FOND :', 'UNE RÉSISTANCE'], { y: 360, colors: [WHITE, HOT] }); }
        else if (t < S('s05')) { st.heat = 1; st.sensor = t > Wd('s04', 'capteur', 0.3); title(ctx, t, [Wd('s04', 'capteur', 0.2), Wd('s04', 'même', 0.6)], ['LE CAPTEUR', "N'EST PAS DANS L'EAU"], { y: 360, size: 84, colors: [GOLD, WHITE] }); }
        else if (t < S('s06')) { st.heat = 1; st.tube = t > Wd('s05', 'conduit', 0.2); title(ctx, t, [Wd('s05', 'conduit', 0.2), Wd('s05', 'poignée', 0.5)], ['UN PETIT CONDUIT', 'SOUVENT DANS LA POIGNÉE'], { y: 360, size: 80, colors: [GOLD, WHITE] }); }
        else if (t < S('s07')) { st.heat = 1; st.tube = true; st.boil = clamp((t - Wd('s06', 'bout', 0.3)) * 2); st.steam = clamp((t - Wd('s06', 'vapeur', 0.5)) / Math.max(0.6, E('s06') - Wd('s06', 'vapeur', 0.5))); title(ctx, t, [Wd('s06', 'bout', 0.25), Wd('s06', 'vapeur', 0.5)], ["L'EAU BOUT :", 'LA VAPEUR DESCEND'], { y: 360, size: 86, colors: [WHITE, COLD] }); }
        else if (t < S('s08')) { st.heat = 1; st.boil = 1; st.steam = 1; st.hotDisc = clamp((t - Wd('s07', 'coup', 0.3)) * 2); title(ctx, t, [Wd('s07', 'chauffe', 0.1), Wd('s07', 'disque', 0.6)], ["ELLE CHAUFFE D'UN COUP", 'UN DISQUE À 2 MÉTAUX'], { y: 360, size: 74, lh: 96, colors: [COLD, GOLD] }); }
        else { const ts = Wd('s08', 'claque', 0.15); st.snap = clamp((t - ts) * 5); st.heat = st.snap > 0.5 ? 0 : 1; st.boil = st.snap > 0.5 ? clamp(1 - (t - ts)) : 1; st.steam = st.snap > 0.5 ? 0 : 1; title(ctx, t, [ts, Wd('s08', 'coupe', 0.75)], ['CLAC !', 'COURANT COUPÉ'], { y: 360, colors: [GOLD, RED] }); }
        kettle(ctx, t, st);
        if (t >= S('s04') && t < S('s05') && t > Wd('s04', 'capteur', 0.3)) label(ctx, t, Wd('s04', 'capteur', 0.3), 'CAPTEUR', 790, 1160, GOLD);
        if (t < S('s04')) label(ctx, t, Wd('s03', 'résistance', 0.4), 'RÉSISTANCE', 500, 1120, HOT);
        if (t >= S('s07') && t < S('s08')) discZoom(ctx, t, Wd('s07', 'disque', 0.6), 0, 520, 720);
        if (t >= S('s08')) discZoom(ctx, t, S('s08'), clamp((t - Wd('s08', 'claque', 0.15)) * 5), 520, 720);
      });
      block(ctx, t, S('s09'), S('s10'), () => {
        shot(ctx, t, 'bo_chalet', 's09', 's09', { z0: 1.04, z1: 1.12, focus: [0.5, 0.6] });
        title(ctx, t, [S('s09'), Wd('s09', 'thermostat', 0.4), Wd('s09', '100', 0.75)], ['POURQUOI PAS', 'UN THERMOSTAT', 'RÉGLÉ À 100 °C ?'], { y: 360, size: 88, lh: 104, colors: [WHITE, WHITE, GOLD] });
      });
      block(ctx, t, S('s10'), S('s11'), () => {
        shot(ctx, t, 'bo_chalet', 's10', 's10', { z0: 1.12, z1: 1.24, focus: [0.5, 0.62] });
        const tb = Wd('s10', 'bout', 0.45), tj = Wd('s10', 'jamais', 0.85);
        title(ctx, t, [S('s10')], ['À 1500 m :'], { y: 340, size: 96, colors: [WHITE] });
        title(ctx, t, [tb, Wd('s10', '95', 0.6)], ["L'EAU BOUT", 'VERS 95 °C'], { y: 470, size: 96, lh: 112, colors: [WHITE, COLD] });
        if (t > Wd('s10', 'couperait', 0.8)) stamp(ctx, 'IL NE COUPERAIT JAMAIS', 520, 1000, t, Wd('s10', 'couperait', 0.8), { size: 54, color: RED });
        src(ctx, t, S('s10') + 0.4, '≈ −0,5 °C PAR 150 m (INGENIA)', 1290, 38);
      });
      // retour à l'image 0 : fond sombre, la bouilloire dessinée, la réponse
      block(ctx, t, S('s11'), S(LAST), () => {
        background(ctx, t);
        kettle(ctx, t, { plain: true, scale: 0.62, dy: 40 });
        title(ctx, t, [S('s11'), Wd('s11', 'vapeur', 0.2)], ['LA RÉPONSE :', 'LA VAPEUR'], { y: 360, size: 100, lh: 120, colors: [WHITE, COLD] });
        if (t > Wd('s11', 'entendras', 0.6)) stamp(ctx, 'CLAC', 790, 900, t, Wd('s11', 'entendras', 0.6), { size: 60, color: GOLD });
      });
      block(ctx, t, S(LAST), END + 1, () => { background(ctx, t); igEnd(ctx, t, S(LAST)); });
      brand(ctx, t);
      captions(ctx, t, { y: 1420, size: 62, maxWidth: 740, x: 520 });
    }
  };
})();
