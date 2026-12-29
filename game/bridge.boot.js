// The start of the version for Playgama (see src/portal.ts): first the kit of the site, then what the player has saved,
// then the game. The game itself writes to a shelf in memory; this file brings the shelf to the site, a few times a
// minute at most and always when the player leaves.
(() => {
  const kit = window.bridge;
  // What is worth keeping. The game's other notes (which screen crashed the graphics, …) only live as long as the page.
  const KEEP = ['fletch.save.v1', 'fletch.sharp3', 'fletch.web.v1'];
  const shelf = Object.create(null);
  const there = Object.create(null); // what the site already has
  let timer = 0;
  let last = 0;

  const write = () => {
    window.clearTimeout(timer);
    timer = 0;
    if (!kit) return;
    const keys = KEEP.filter((k) => shelf[k] !== undefined && shelf[k] !== there[k]);
    if (!keys.length) return;
    last = Date.now();
    const values = keys.map((k) => shelf[k]);
    keys.forEach((k, i) => (there[k] = values[i]));
    try {
      kit.storage.set(keys, values).catch(() => keys.forEach((k, i) => there[k] === values[i] && delete there[k]));
    } catch (e) {
      keys.forEach((k) => delete there[k]);
    }
  };
  const soon = () => {
    if (!timer) timer = window.setTimeout(write, Math.max(1500, 12000 - (Date.now() - last)));
  };
  window.__shelf = {
    getItem: (k) => (shelf[k] === undefined ? null : shelf[k]),
    setItem: (k, v) => {
      shelf[k] = String(v);
      if (KEEP.includes(k)) soon();
    },
    removeItem: (k) => {
      delete shelf[k];
    },
  };
  window.addEventListener('pagehide', write);
  document.addEventListener('visibilitychange', () => document.hidden && write());

  const wait = (ms) => new Promise((done) => window.setTimeout(done, ms));
  const within = (job, ms) => Promise.race([job, wait(ms).then(() => Promise.reject(new Error('late')))]);

  (async () => {
    try {
      await within(kit.initialize(), 15000);
      kit.setGameLoadingProgress(5);
    } catch (e) {
      /* no kit, no ads, nothing saved: the game can still be played */
    }
    for (let n = 0; kit && n < 3; n++) {
      try {
        const got = await within(kit.storage.get(KEEP), 5000);
        KEEP.forEach((k, i) => {
          const v = got && got[i];
          if (v === null || v === undefined || v === '') return;
          shelf[k] = there[k] = typeof v === 'string' ? v : JSON.stringify(v); // the kit gives objects back where a text was JSON
        });
        break;
      } catch (e) {
        await wait(400 * (n + 1));
      }
    }
    try {
      kit.setGameLoadingProgress(15);
    } catch (e) {
      /* see above */
    }
    const game = document.createElement('script');
    game.src = 'app.js';
    document.body.append(game);
  })();
})();
