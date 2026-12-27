(() => {
  const params = new URLSearchParams(location.search);
  const forced = params.get('newyear');
  const now = new Date();
  const month = now.getMonth(), day = now.getDate();
  const seasonal = (month === 11 && day >= 26) || (month === 0 && day <= 7);
  const enabled = forced === 'off' ? false : forced !== null || seasonal;
  const parsed = Number.parseInt(forced, 10);
  const year = parsed >= 2000 ? parsed : month === 11 ? now.getFullYear() + 1 : now.getFullYear();
  const banner = document.getElementById('newyear-banner');
  const hat = document.getElementById('party-hat');
  const status = document.getElementById('status');
  const canvas = document.getElementById('celebration');
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const colors = ['#ffcd81', '#85e1ca', '#fff3da', '#ff8a7a', '#7ac5ff'];
  let raf = null, restore = null, restoreTimer = null;

  banner.textContent = '🎉 Happy New Year ' + year + '! ✦';

  function countdown() {
    const target = new Date(year, 0, 1);
    let diff = Math.max(0, target - new Date());
    const h = Math.floor(diff / 36e5), m = Math.floor(diff / 6e4) % 60, s = Math.floor(diff / 1e3) % 60;
    banner.textContent = '🎉 Happy New Year ' + year + '! ✦ Midnight in ' +
      String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }
  if (month === 11 && day === 31) { countdown(); setInterval(countdown, 1000); }

  function launch() {
    if (reduced) return;
    canvas.width = innerWidth * devicePixelRatio;
    canvas.height = innerHeight * devicePixelRatio;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    const pieces = Array.from({length: 180}, (_, i) => ({
      burst: i >= 110,
      x: Math.random() * innerWidth,
      y: i >= 110 ? innerHeight * (0.2 + Math.random() * 0.4) : -20 - Math.random() * innerHeight * 0.4,
      vx: (Math.random() - 0.5) * (i >= 110 ? 6 : 1.2),
      vy: i >= 110 ? (Math.random() - 0.5) * 6 : 1.5 + Math.random() * 2.5,
      size: 5 + Math.random() * 7,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      sway: Math.random() * Math.PI * 2,
      color: colors[i % colors.length]
    }));
    const end = performance.now() + 3500;
    cancelAnimationFrame(raf);
    (function frame(t) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of pieces) {
        if (p.burst) { p.vy += 0.08; p.x += p.vx; p.y += p.vy; }
        else { p.sway += 0.05; p.x += p.vx + Math.sin(p.sway) * 0.8; p.y += p.vy; p.rot += p.vr; }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, Math.min(1, (end - t) / 800));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      }
      if (t < end) raf = requestAnimationFrame(frame);
      else { ctx.clearRect(0, 0, innerWidth, innerHeight); raf = null; }
    })(performance.now());
  }

  function celebrate() {
    banner.hidden = false;
    hat.toggleAttribute('hidden', false);
    if (!restore) restore = status.textContent;
    status.textContent = restore.includes('Tour complete')
      ? restore + ' 🎉 Happy New Year ' + year + '!'
      : '🎉 Happy New Year ' + year + '! ✦';
    status.classList.add('celebrating');
    launch();
    clearTimeout(restoreTimer);
    restoreTimer = setTimeout(() => {
      hat.toggleAttribute('hidden', true);
      status.classList.remove('celebrating');
      if (restore) status.textContent = restore;
      restore = null;
    }, 4500);
  }

  window.happyNewYear = celebrate;
  window.fireworks = celebrate;

  if (enabled) banner.hidden = false;
  banner.onclick = celebrate;
  document.addEventListener('knight:tour-complete', () => { if (enabled) celebrate(); });
  document.addEventListener('knight:reset', () => hat.toggleAttribute('hidden', true));

  const konami = ['arrowup','arrowup','arrowdown','arrowdown','arrowleft','arrowright','arrowleft','arrowright','b','a'];
  let keys = [], typed = '';
  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    const key = e.key.toLowerCase();
    keys = [...keys, key].slice(-konami.length);
    typed = (e.key.length === 1 ? typed + key : typed).slice(-20);
    if (keys.join(',') === konami.join(',') || typed.endsWith(String(year)) || typed.endsWith('happynewyear')) {
      keys = [];
      typed = '';
      celebrate();
    }
  });

  let clicks = 0, clickTimer = null;
  document.getElementById('title').addEventListener('click', () => {
    clicks++;
    clearTimeout(clickTimer);
    clickTimer = setTimeout(() => clicks = 0, 700);
    if (clicks >= 3) { clicks = 0; celebrate(); }
  });

  console.log('%c🎉 Happy New Year ' + year + '! ✦', 'font-size:16px;color:#ffcd81');
  console.log('Psst… run happyNewYear(), press ↑↑↓↓←→←→BA, type “' + year + '”, or triple-click the title.');

  if (forced !== null && forced !== 'off') setTimeout(celebrate, 350);
})();
