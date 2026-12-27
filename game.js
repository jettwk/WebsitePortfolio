// The runner in the hero. It plays itself until someone presses "Play the game".
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const playBtn = document.getElementById('play');
  const scoreEl = document.getElementById('score');
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  const GRAVITY = 2300;
  const JUMP = 830;
  const AIR = (2 * JUMP) / GRAVITY; // seconds spent in the air per jump

  // All positions are in game units. "scale" turns them into CSS pixels.
  let W, H, scale, ground, px;
  let dist = 0;
  let speed = 330;
  let hero = { y: 0, vy: 0 };
  let trail = []; // where the astronaut has been, so the cat can follow
  let cacti = [];
  let items = [];
  let sparks = [];
  let nextSpawn = 0;
  let playing = false;
  let pages = 0;
  let best = 0;
  let last = 0;
  let frame = 0;
  let visible = true;

  try {
    best = Number(localStorage.getItem('best-pages')) || 0;
  } catch {
    // Storage can be blocked. The game works without a saved best score.
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    if (!box.width) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    scale = box.width < 700 ? 0.78 : Math.min(1.25, Math.max(1, box.width / 1300));
    W = box.width / scale;
    H = box.height / scale;
    ground = H - 104;
    // On wide screens, run beside the text and buttons instead of behind them
    px = box.width < 900 ? Math.max(118, W * 0.24) : W * 0.45;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    draw();
  }

  function reset() {
    hero = { y: 0, vy: 0 };
    trail = [];
    cacti = [];
    items = [];
    sparks = [];
    speed = 330;
    nextSpawn = dist;
  }

  function spawn() {
    const x = dist + W + 80;
    const h = 40 + Math.random() * 26;
    cacti.push({ x, h, arms: Math.random() > 0.35 });
    // An arc of things to collect, along the path of a well-timed jump
    for (let i = -1; i <= 1; i++) {
      const t = AIR / 2 + i * 0.17;
      items.push({ x: x + i * 0.17 * speed, y: JUMP * t - (GRAVITY * t * t) / 2 + 40, kind: i === 0 ? 'page' : i < 0 ? '0' : '1' });
    }
    nextSpawn = dist + speed * (AIR + 0.65 + Math.random() * 0.9);
  }

  function jump() {
    if (hero.y === 0) hero.vy = JUMP;
  }

  function start() {
    playing = true;
    pages = 0;
    reset();
    playBtn.hidden = true;
    playBtn.blur();
    scoreEl.textContent = 'Space or tap to jump';
    if (still.matches) run();
  }

  function stop(message) {
    playing = false;
    playBtn.hidden = false;
    playBtn.textContent = 'Play again';
    scoreEl.textContent = message;
    if (pages > best) {
      best = pages;
      try {
        localStorage.setItem('best-pages', best);
      } catch {
        // See above
      }
    }
  }

  function update(dt) {
    dist += speed * dt;
    if (playing) speed = Math.min(620, speed + 7 * dt);
    if (dist > nextSpawn) spawn();

    // Autopilot
    if (!playing) {
      const next = cacti.find((c) => c.x > dist + px);
      if (next && next.x - dist - px <= (speed * AIR) / 2) jump();
    }

    hero.y += hero.vy * dt;
    hero.vy -= GRAVITY * dt;
    if (hero.y <= 0) {
      hero.y = 0;
      hero.vy = 0;
    }
    trail.push({ d: dist, y: hero.y });
    while (trail.length > 2 && trail[1].d < dist - 74) trail.shift();

    const x = dist + px;
    items = items.filter((it) => {
      if (Math.abs(it.x - x) < 34 && Math.abs(it.y - hero.y - 40) < 44) {
        for (let i = 0; i < 7; i++) sparks.push({ x: it.x, y: it.y, vx: (Math.random() - 0.5) * 300, vy: Math.random() * 260, life: 0.45 });
        if (playing) {
          pages++;
          scoreEl.textContent = `${pages} collected`;
        }
        return false;
      }
      return it.x > dist - 60;
    });
    sparks = sparks.filter((s) => {
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy -= 700 * dt;
      return s.life > 0;
    });
    cacti = cacti.filter((c) => c.x > dist - 80);

    if (playing && cacti.some((c) => Math.abs(c.x - x) < 25 && hero.y < c.h - 8)) {
      const top = Math.max(pages, best);
      stop(`${pages} collected, best ${top}`);
      reset();
    }
  }

  // Drawing helpers
  function blob(color, points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    points();
    ctx.fill();
  }

  function pill(x, y, w, h, r, color) {
    blob(color, () => ctx.roundRect(x, y, w, h, r));
  }

  function hills(color, base, height, factor, step) {
    const shift = dist * factor;
    blob(color, () => {
      ctx.moveTo(0, H);
      for (let x = 0; x <= W + step; x += step) {
        const u = (x + shift) / 210;
        ctx.lineTo(x, base - height * (0.5 + 0.32 * Math.sin(u) + 0.18 * Math.sin(u * 2.3 + 1)));
      }
      ctx.lineTo(W + step, H);
    });
  }

  function turbines() {
    const gap = 330;
    const shift = dist * 0.12;
    for (let i = Math.floor(shift / gap) - 1; i * gap - shift < W + 100; i++) {
      const x = i * gap - shift + (((i * 73) % 90) + 90) % 90;
      const size = Math.min(1, H / 560);
      const tall = (128 + (((i * 41) % 50) + 50) % 50) * size;
      const y = ground - 40 - tall;
      ctx.fillStyle = '#e9fff5';
      ctx.beginPath();
      ctx.moveTo(x - 2, y);
      ctx.lineTo(x + 2, y);
      ctx.lineTo(x + 5, ground);
      ctx.lineTo(x - 5, ground);
      ctx.fill();
      for (let b = 0; b < 3; b++) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(size, size);
        ctx.rotate(dist / 190 + i + (b * Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.moveTo(-3, 0);
        ctx.quadraticCurveTo(-7, -16, 0, -54);
        ctx.lineTo(3, 0);
        ctx.fill();
        ctx.restore();
      }
      blob('#e9fff5', () => ctx.arc(x, y, 5, 0, 7));
    }
  }

  function cactus(c) {
    const x = c.x - dist;
    const y = ground;
    const half = (dx, w, h, color) => pill(x + dx, y - h, w, h + 8, [w / 2, w / 2, 0, 0], color);
    ctx.fillStyle = '#7d1f0c';
    ctx.beginPath();
    ctx.ellipse(x + 8, y + 8, 30, 5, 0, 0, 7);
    ctx.fill();
    if (c.arms) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 9;
      ctx.strokeStyle = '#0b4a48';
      ctx.beginPath();
      ctx.moveTo(x + 4, y - c.h * 0.32);
      ctx.lineTo(x + 20, y - c.h * 0.32);
      ctx.lineTo(x + 20, y - c.h * 0.66);
      ctx.stroke();
      ctx.strokeStyle = '#17786c';
      ctx.beginPath();
      ctx.moveTo(x - 4, y - c.h * 0.45);
      ctx.lineTo(x - 19, y - c.h * 0.45);
      ctx.lineTo(x - 19, y - c.h * 0.74);
      ctx.stroke();
    }
    half(-10, 20, c.h, '#0b4a48');
    half(-10, 11, c.h - 2, '#17786c');
    blob('#ff5a36', () => ctx.arc(x, y - c.h, 5, 0, 7));
  }

  function item(it) {
    const x = it.x - dist;
    const y = ground - it.y + Math.sin(dist / 60 + it.x) * 3;
    if (it.kind === 'page') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.12);
      blob('#0a2322', () => ctx.roundRect(-15, -19, 32, 41, 5));
      blob('#fff', () => {
        ctx.moveTo(-14, -18);
        ctx.lineTo(6, -18);
        ctx.lineTo(14, -10);
        ctx.lineTo(14, 18);
        ctx.lineTo(-14, 18);
      });
      pill(-9, -8, 13, 3, 1, '#ff5a36');
      for (let i = 0; i < 3; i++) pill(-9, -1 + i * 6, 18 - i * 3, 3, 1, '#8fb9b4');
      ctx.restore();
    } else {
      blob('#0a2322', () => ctx.arc(x, y + 2, 15, 0, 7));
      blob('#ffc531', () => ctx.arc(x, y, 14, 0, 7));
      ctx.fillStyle = '#0a2322';
      ctx.font = '16px "Dela Gothic One", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(it.kind, x, y + 1);
    }
  }

  function shadow(x, y, w) {
    ctx.fillStyle = '#7d1f0c';
    ctx.beginPath();
    ctx.ellipse(x, ground + 9, w * Math.max(0.45, 1 - y / 260), 5, 0, 0, 7);
    ctx.fill();
  }

  function limb(x, y, angle, length, width, color, tip) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    pill(-width / 2, -2, width, length, width / 2, color);
    pill(-width / 2, length - 9, width + (tip ? 5 : 0), 11, 5, '#ff5a36');
    ctx.restore();
  }

  function astronaut() {
    const step = dist / 26;
    const air = hero.y > 0;
    const swing = air ? 0.75 : Math.sin(step) * 0.8;
    const bob = air ? 0 : Math.abs(Math.cos(step)) * 3;
    shadow(px, hero.y, 26);
    ctx.save();
    ctx.translate(px, ground - hero.y - bob + 6);
    ctx.rotate(air ? -hero.vy / 5500 : 0.07);
    limb(3, -44, -swing - 0.5, 24, 10, '#c3dcd6');
    limb(3, -24, -swing, 24, 12, '#c3dcd6', true);
    pill(-25, -58, 18, 34, 7, '#8fb9b4');
    limb(-3, -24, swing, 24, 12, '#f4fbf8', true);
    pill(-15, -56, 30, 38, 11, '#f4fbf8');
    pill(-15, -34, 30, 16, 9, '#c3dcd6');
    pill(0, -44, 11, 9, 2, '#0b4a48');
    limb(-2, -48, swing - 0.4, 24, 10, '#f4fbf8');
    blob('#c3dcd6', () => ctx.arc(3, -73, 23, 0, 7));
    blob('#f4fbf8', () => ctx.arc(4, -75, 21, 0, 7));
    pill(-3, -87, 30, 23, 11, '#0b4a48');
    pill(1, -84, 15, 8, 4, '#2fb39c');
    ctx.restore();
  }

  function cat() {
    const x = px - 74;
    const y = trail.length ? trail[0].y : 0;
    const step = dist / 17;
    const air = y > 0;
    shadow(x, y, 24);
    ctx.save();
    ctx.translate(x, ground - y + 6 - (air ? 0 : Math.abs(Math.sin(step)) * 3));
    ctx.lineCap = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#e8842c';
    ctx.beginPath();
    ctx.moveTo(-18, -22);
    ctx.quadraticCurveTo(-36, -24, -32, -42 + Math.sin(step / 2) * 5);
    ctx.stroke();
    const legs = [[-14, 0], [-8, 2.4], [10, 1], [16, 3.4]];
    legs.forEach(([lx, phase], i) => {
      const a = air ? (i < 2 ? 0.9 : -0.9) : Math.sin(step + phase) * 0.8;
      ctx.save();
      ctx.translate(lx, -13);
      ctx.rotate(a);
      pill(-3, 0, 6, 14, 3, i % 2 ? '#fff' : '#f3ece2');
      ctx.restore();
    });
    pill(-22, -30, 44, 21, 10, '#f29a3c');
    pill(-14, -16, 32, 8, 4, '#fff');
    [-12, -4, 4].forEach((sx) => pill(sx, -30, 4, 10, 2, '#cf6a1c'));
    // Head and bubble helmet
    blob('#f29a3c', () => ctx.arc(24, -33, 12, 0, 7));
    blob('#f29a3c', () => {
      ctx.moveTo(14, -40);
      ctx.lineTo(16, -53);
      ctx.lineTo(24, -44);
      ctx.lineTo(32, -53);
      ctx.lineTo(34, -40);
    });
    pill(22, -33, 14, 9, 5, '#fff');
    blob('#0a2322', () => ctx.arc(28, -36, 2.2, 0, 7));
    blob('#ff5a36', () => ctx.arc(35, -31, 1.8, 0, 7));
    ctx.globalAlpha = 0.28;
    blob('#d9fff4', () => ctx.arc(24, -37, 21, 0, 7));
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#f4fbf8';
    ctx.beginPath();
    ctx.arc(24, -37, 21, 0, 7);
    ctx.stroke();
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    hills('#7fd0b2', ground - 4, 118, 0.06, 14);
    turbines();
    hills('#2b9c88', ground + 6, 84, 0.18, 12);
    hills('#0f6b62', ground + 14, 46, 0.4, 12);

    // Ground, in the same colour as the section below it
    ctx.fillStyle = '#ff7a45';
    ctx.fillRect(0, ground, W, H);
    ctx.fillStyle = '#e04a22';
    ctx.fillRect(0, ground + 14, W, H);
    ctx.fillStyle = '#bd3417';
    ctx.fillRect(0, ground + 46, W, H);
    for (let i = Math.floor(dist / 90); i * 90 - dist < W + 90; i++) {
      const n = ((i * 7919) % 53 + 53) % 53;
      pill(i * 90 - dist + n, ground + 22 + (n % 14), 14 + (n % 20), 6, 3, '#bd3417');
    }

    cacti.forEach(cactus);
    items.forEach(item);
    cat();
    astronaut();
    sparks.forEach((s) => pill(s.x - dist, ground - s.y, 6, 6, 1, s.life > 0.25 ? '#fff' : '#ffc531'));
  }

  function tick(now) {
    frame = 0;
    const dt = Math.min(0.033, (now - last) / 1000 || 0);
    last = now;
    update(dt);
    draw();
    if (!still.matches || playing) run();
  }

  function run() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }

  // Controls. Keys are only taken over while a game is running.
  playBtn.addEventListener('click', start);
  canvas.addEventListener('pointerdown', () => {
    if (playing) jump();
  });
  document.addEventListener('keydown', (e) => {
    if (!playing || e.target.closest('input, textarea')) return;
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      e.preventDefault();
      if (!e.repeat) jump();
    } else if (e.code === 'Escape') {
      stop(`${pages} collected`);
    }
  });
  document.addEventListener('visibilitychange', () => {
    last = 0;
    run();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    if (!visible && playing) stop(`${pages} collected`);
    run();
  }).observe(canvas);
  new ResizeObserver(resize).observe(canvas);

  resize();
  reset();
  // Open mid-run, so the first frame already has something in it
  for (let i = 0; i < 200; i++) update(1 / 60);
  draw();
  playBtn.hidden = false;
  document.fonts?.ready.then(draw);
  run();
})();
