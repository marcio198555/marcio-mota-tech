// Words and finger of the 3.0 trailer, drawn over the real game. __words(lines), __over(t, {dot, flash, zoom})
window.__overlay = (wide, font) => {
  const st = document.createElement('style');
  st.textContent = `
  @font-face{font-family:Baloo;src:url(/fonts/Baloo2.ttf);font-weight:400 800}@font-face{font-family:Rounded;src:url(/fonts/MPLUSRounded1c-Black.ttf)}
  .hud-top>*,.hud-bottom,.topbar,.c-tip,.c-top{opacity:0 !important}#toast,.toast,.hud-note,#banner,#modal,.tut,.combo{display:none !important}
  #ov{position:fixed;inset:0;z-index:9999;pointer-events:none;font-family:${font},Baloo,sans-serif}
  #ov .cap{position:absolute;${wide ? 'left:30px;width:276px;top:50%;text-align:left;font-size:47px' : 'left:10px;right:10px;top:64px;text-align:center;font-size:47px'};font-weight:800;line-height:1.0;color:#fff;letter-spacing:-.3px}
  #ov .cap span{display:block;-webkit-text-stroke:.19em #1b2160;paint-order:stroke fill;filter:drop-shadow(0 3.5px 0 #12174a) drop-shadow(0 7px 9px rgba(6,8,34,.42))}#ov .cap span+span{color:#ffd23f}
  #ov .dot{position:absolute;width:42px;height:42px;margin:-21px 0 0 -21px;border-radius:50%;background:rgba(255,255,255,.4);border:3px solid #fff;box-shadow:0 3px 12px rgba(0,0,0,.4)}
  #ov .ring{position:absolute;width:42px;height:42px;margin:-21px 0 0 -21px;border-radius:50%;border:3px solid #fff}
  #ov .flash{position:absolute;inset:0;background:#fff;opacity:0}`;
  document.head.appendChild(st);
  const ov = document.createElement('div'); ov.id = 'ov';
  ov.innerHTML = '<div class="ring"></div><div class="dot"></div><div class="flash"></div><div class="cap"></div>';
  document.body.appendChild(ov);
  const cap = ov.querySelector('.cap'), dot = ov.querySelector('.dot'), ring = ov.querySelector('.ring'), flash = ov.querySelector('.flash');
  const cl = (x) => Math.max(0, Math.min(1, x)), back = (x) => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2);
  let born = [];
  /** Lines of the caption; a line that was there already does not jump again. */
  window.__words = (lines, t) => {
    if (!lines) { cap.innerHTML = ''; born = []; return; }
    const old = [...cap.children].map((e) => e.textContent);
    cap.innerHTML = lines.map((l) => `<span>${l}</span>`).join(''); born = lines.map((l, i) => (old[i] === l ? born[i] : t));
    let s = 47; cap.style.fontSize = s + 'px'; if (/Rounded/.test(font)) cap.style.whiteSpace = 'nowrap';
    const lim = wide ? 272 : 336; const w = () => Math.max(...[...cap.children].map((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width; }));
    while (s > 22 && w() > lim) cap.style.fontSize = (s -= 1) + 'px';
  };
  let hit = null;
  window.__over = (t, f) => {
    cap.style.transform = wide ? 'translateY(-50%)' : '';
    [...cap.children].forEach((e, i) => { const u = t - born[i]; e.style.opacity = cl(u / .1); e.style.transform = `translateY(${(1 - cl(u / .3)) * 14}px) scale(${.7 + .3 * back(cl(u / .32))})`; e.style.transformOrigin = wide ? '0 50%' : '50% 50%'; });
    dot.style.display = f.dot ? '' : 'none';
    if (f.dot) { dot.style.left = f.dot[0] + 'px'; dot.style.top = f.dot[1] + 'px'; dot.style.transform = `scale(${f.dot[2] ? .7 : 1})`; if (f.dot[2]) hit = [f.dot[0], f.dot[1], t]; }
    const r = hit ? (t - hit[2]) / .3 : 9; ring.style.display = r < 1 ? '' : 'none'; if (r < 1) { ring.style.left = hit[0] + 'px'; ring.style.top = hit[1] + 'px'; ring.style.transform = `scale(${1 + r * 1.5})`; ring.style.opacity = (1 - r) * .9; }
    flash.style.opacity = f.flash || 0;
    const app = document.getElementById('app'); if (app && f.zoom) { app.style.transform = `scale(${f.zoom})`; app.style.transformOrigin = f.org || '50% 50%'; }
  };
};
