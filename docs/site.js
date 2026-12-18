(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* orbit of 64 dots = 64 connections */
  const dots = $('#dots'), NS = 'http://www.w3.org/2000/svg';
  for (let i = 0; i < 64; i++) {
    const a = i / 64 * Math.PI * 2, c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', (180 + Math.cos(a) * 158).toFixed(2)); c.setAttribute('cy', (180 + Math.sin(a) * 158).toFixed(2)); c.setAttribute('r', 3.2);
    c.setAttribute('class', 'dot'); c.style.setProperty('--i', i); dots.append(c);
  }
  /* logo: spin on click, and once on load */
  const bolt = $('#bolt');
  const spin = () => { bolt.classList.remove('spin'); void bolt.offsetWidth; bolt.classList.add('spin') };
  bolt.addEventListener('click', spin); bolt.addEventListener('animationend', e => { if (e.animationName === 'flip') bolt.classList.remove('spin') });
  if (!calm) setTimeout(spin, 650);

  /* reveal on scroll */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), {threshold: .12, rootMargin: '0px 0px -6% 0px'});
  $$('.rv').forEach(el => io.observe(el));

  /* tilt the app window a little with the pointer */
  const win = $('#win'), show = $('#showcase');
  if (!calm && matchMedia('(hover:hover)').matches) {
    show.addEventListener('pointermove', e => {
      const r = show.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      win.style.setProperty('--ry', (x * 6).toFixed(2) + 'deg'); win.style.setProperty('--rx', (-y * 4).toFixed(2) + 'deg');
    });
    show.addEventListener('pointerleave', () => { win.style.setProperty('--rx', '0deg'); win.style.setProperty('--ry', '0deg') });
  }
  /* spotlight on feature cards */
  $$('.card').forEach(c => c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px') }));

  /* the splitting demo: 128 pieces, N connections each fetching one piece at a time */
  const grid = $('#grid'), n = $('#n'), out = $('#nOut'), sec = $('#sec'), TOTAL = 128, PIECE = .6;      // 0.6 simulated seconds per piece
  const cells = Array.from({length: TOTAL}, () => { const i = document.createElement('i'); grid.append(i); return i });
  let run = 0, visible = false;
  async function play() {
    const my = ++run, N = +n.value; let next = 0, done = 0, t0 = performance.now(), speed = calm ? 40 : 1;
    cells.forEach(c => c.className = ''); sec.textContent = '0.0';
    const lanes = Array.from({length: N}, () => ({cell: -1, left: 0}));
    let last = t0;
    return new Promise(res => {
      (function frame(now) {
        if (my !== run) return res();
        const dt = (now - last) / 1000 * speed; last = now;
        for (const l of lanes) {
          let budget = dt;
          while (budget > 0) {
            if (l.cell < 0) { if (next >= TOTAL) break; l.cell = next++; l.left = PIECE; cells[l.cell].className = 'act' }
            const use = Math.min(budget, l.left); l.left -= use; budget -= use;
            if (l.left <= 1e-9) { cells[l.cell].className = 'done'; l.cell = -1; done++ }
          }
        }
        const sim = Math.min((now - t0) / 1000 * speed, 999);
        if (done < TOTAL) { sec.textContent = sim.toFixed(1); requestAnimationFrame(frame) }
        else { sec.textContent = ((TOTAL / N) * PIECE + 0).toFixed(1); setTimeout(() => { if (my === run && visible) play() }, 1800); res() }
      })(performance.now());
    });
  }
  n.addEventListener('input', () => { out.textContent = n.value; if (visible) play() });
  $('#replay').addEventListener('click', () => { visible = true; play() });
  new IntersectionObserver(es => es.forEach(e => { const v = e.isIntersecting; if (v && !visible) { visible = true; play() } else if (!v) { visible = false; run++ } }), {threshold: .25}).observe($('#demo'));

  /* screenshot tabs */
  const SHOTS = [
    ['Downloads', 'main.png', 'Live speed, progress rings and a graph for every download.', false],
    ['Start dialog', 'start-dialog.png', 'Pick a folder, the number of connections and, if you like, a checksum to verify.', true],
    ['Progress', 'progress.png', 'A small window with a speed graph and a map of the pieces as they arrive.', true],
    ['Torrent files', 'torrent-files.png', 'See what is inside a torrent and tick only the files you want.', false],
    ['Select and menu', 'select-and-menu.png', 'Select several downloads and act on them together. Right-click for everything else.', false],
    ['Settings', 'settings.png', 'Schedule, sharing, sounds, what to do when a download finishes, and more.', false],
  ];
  const tabs = $('#tabs'), frames = $('#frames'), cap = $('#cap'), shot = $('#shot');
  SHOTS.forEach(([name, file, text, small], i) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = name; b.setAttribute('aria-selected', i === 0); b.id = 'tab' + i;
    const im = document.createElement('img'); im.src = 'assets/' + file; im.alt = name + ' screen of Volt. ' + text; im.loading = i ? 'lazy' : 'eager'; im.decoding = 'async';
    if (i === 0) im.classList.add('on');
    b.onclick = () => pick(i); tabs.append(b); frames.append(im);
  });
  function pick(i) {
    $$('#tabs button').forEach((b, j) => b.setAttribute('aria-selected', i === j));
    $$('#frames img').forEach((m, j) => m.classList.toggle('on', i === j));
    cap.textContent = SHOTS[i][2]; shot.classList.toggle('small', SHOTS[i][3]); cur = i;
  }
  let cur = 0; cap.textContent = SHOTS[0][2];
  tabs.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const d = e.key === 'ArrowRight' ? 1 : -1; const k = (cur + d + SHOTS.length) % SHOTS.length; pick(k); $('#tab' + k).focus() } });
  /* latest version and a direct download link, straight from GitHub (no tracking, one request) */
  fetch('https://api.github.com/repos/KrypticVX/Volt/releases/latest', {headers: {Accept: 'application/vnd.github+json'}})
    .then(r => r.ok ? r.json() : Promise.reject())
    .then(j => {
      const exe = (j.assets || []).find(a => /\.exe$/i.test(a.name));
      if (j.tag_name) $('#ver').textContent = j.tag_name.replace(/^v/, 'Version ') + ' · free for Windows 10 and 11';
      if (exe) $$('.dl').forEach(a => { a.href = exe.browser_download_url });
    }).catch(() => {});
})();
