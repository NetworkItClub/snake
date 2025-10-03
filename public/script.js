// public/script.js
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', { alpha: false });
  const scoreEl = document.getElementById('score');
  const statusEl = document.getElementById('status');
  const startBtn = document.getElementById('startBtn');
  const tauntPanel = document.getElementById('tauntPanel');

  // Game config
  const TARGET = 999;
  const TAUNT_THRESHOLD = 2; // trigger alert & taunt when score >= 2
  const GRID = 16;
  const COLS = Math.floor(canvas.width / GRID);
  const ROWS = Math.floor(canvas.height / GRID);

  let snake, dir, apple, score, running, tickId, particles = [];
  let tauntAlertShown = false; // show alert only once when threshold first reached

  const taunts = [
    "hahah yakin mau ke 999? lucunya kamu >_<",
    "Wah, serius? 999 itu jauh bro — semangat tapi juga lucu!",
    "Kok masih gigih? Nanti kecapean, haha.",
    "Probs: aku ngakak liat kelakuanmu, terus coba lagi~"
  ];

  function reset() {
    snake = [{ x: Math.floor(COLS/2), y: Math.floor(ROWS/2) }];
    dir = { x: 1, y: 0 };
    placeApple();
    score = 0;
    scoreEl.textContent = score;
    running = false;
    statusEl.textContent = 'Ready';
    clearInterval(tickId);
    particles = [];
    tauntPanel.innerHTML = '';
    tauntAlertShown = false;
  }

  function placeApple() {
    apple = {
      x: Math.floor(Math.random() * COLS),
      y: Math.floor(Math.random() * ROWS)
    };
    // avoid spawning on snake
    if (snake.some(s => s.x === apple.x && s.y === apple.y)) placeApple();
  }

  function drawGrid() {
    ctx.fillStyle = '#051821';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = 'rgba(255,255,255,0.02)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= COLS; i += 4) {
      ctx.beginPath();
      ctx.moveTo(i * GRID, 0);
      ctx.lineTo(i * GRID, canvas.height);
      ctx.stroke();
    }
    for (let j = 0; j <= ROWS; j += 4) {
      ctx.beginPath();
      ctx.moveTo(0, j * GRID);
      ctx.lineTo(canvas.width, j * GRID);
      ctx.stroke();
    }
  }

  function roundRect(ctx, x, y, w, h, r, fill, stroke) {
    if (typeof r === 'number') r = { tl: r, tr: r, br: r, bl: r };
    ctx.beginPath();
    ctx.moveTo(x + r.tl, y);
    ctx.lineTo(x + w - r.tr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r.tr);
    ctx.lineTo(x + w, y + h - r.br);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r.br, y + h);
    ctx.lineTo(x + r.bl, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r.bl);
    ctx.lineTo(x, y + r.tl);
    ctx.quadraticCurveTo(x, y, x + r.tl, y);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  }

  function drawApple() {
    const cx = apple.x * GRID + GRID/2;
    const cy = apple.y * GRID + GRID/2;
    const r = GRID * 0.45;
    const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, r*2);
    grad.addColorStop(0, 'rgba(255,90,90,0.95)');
    grad.addColorStop(0.6, 'rgba(255,90,90,0.45)');
    grad.addColorStop(1, 'rgba(255,90,90,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r*1.6, 0, Math.PI*2);
    ctx.fill();
    ctx.fillStyle = '#ff3b3b';
    roundRect(ctx, apple.x * GRID + 2, apple.y * GRID + 2, GRID - 4, GRID - 4, 6, true, false);
  }

  function drawSnake() {
    for (let i = snake.length - 1; i >= 0; i--) {
      const s = snake[i];
      const x = s.x * GRID, y = s.y * GRID;
      const t = i / snake.length;
      const hue = 270 - t * 60;
      ctx.fillStyle = `hsl(${hue} 80% 60%)`;
      roundRect(ctx, x+1, y+1, GRID-2, GRID-2, GRID * 0.25, true, false);
    }
    const head = snake[0];
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 2;
    roundRect(ctx, head.x * GRID + 1, head.y * GRID + 1, GRID - 2, GRID - 2, GRID * 0.25, false, true);
  }

  function spawnParticles(x, y, color) {
    for (let i = 0; i < 12; i++) {
      particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 3,
        vy: (Math.random() - 0.5) * 3,
        life: 40 + Math.random() * 20,
        color
      });
    }
  }

  function updateParticles() {
    for (let i = particles.length -1; i >=0; i--) {
      const p = particles[i];
      p.x += p.vx; p.y += p.vy;
      p.vy += 0.06;
      p.life--;
      if (p.life <= 0) particles.splice(i,1);
    }
  }

  function drawParticles() {
    particles.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life / 60);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI*2);
      ctx.fill();
      ctx.globalAlpha = 1;
    });
  }

  function drawEverything() {
    drawGrid();
    drawApple();
    drawSnake();
    drawParticles();
  }

  function tick() {
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    head.x = (head.x + COLS) % COLS;
    head.y = (head.y + ROWS) % ROWS;

    if (snake.some((s,i) => i>0 && s.x === head.x && s.y === head.y)) {
      endGame('Game Over — collided');
      return;
    }

    snake.unshift(head);

    if (head.x === apple.x && head.y === apple.y) {
      score += 1;
      scoreEl.textContent = score;
      spawnParticles(apple.x*GRID + GRID/2, apple.y*GRID + GRID/2, 'rgba(255,120,120,0.95)');

      // taunt if >= threshold
      if (score >= TAUNT_THRESHOLD) {
        showTaunt();
      }

      placeApple();
    } else {
      snake.pop();
    }

    updateParticles();
    drawEverything();
  }

  function start() {
    if (running) return;
    running = true;
    statusEl.textContent = 'Running';
    tickId = setInterval(tick, 90);
  }

  function endGame(msg) {
    running = false;
    clearInterval(tickId);
    statusEl.textContent = msg;
    submitScore();
  }

  function submitScore() {
    const payload = { score };
    fetch('/api/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store'
    })
    .then(r => r.text())
    .then(txt => {
      statusEl.textContent = txt;
    })
    .catch(err => {
      statusEl.textContent = 'Submission error';
      console.error(err);
    });
  }

  // taunt UI: show alert first time, then panel
  function showTaunt() {
    const msg = taunts[Math.floor(Math.random() * taunts.length)];

    if (!tauntAlertShown) {
      tauntAlertShown = true;
      try {
        alert(msg); // blocking popup once
      } catch (e) {
        // ignore if blocked
      }
    }

    tauntPanel.innerHTML = `<div class="taunt-msg">${escapeHtml(msg)}</div>`;
    setTimeout(() => { tauntPanel.innerHTML = ''; }, 3000);
  }

  function escapeHtml(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  // keyboard controls
  window.addEventListener('keydown', e => {
    if (['ArrowUp','w'].includes(e.key)) if (dir.y === 0) dir = {x:0,y:-1};
    if (['ArrowDown','s'].includes(e.key)) if (dir.y === 0) dir = {x:0,y:1};
    if (['ArrowLeft','a'].includes(e.key)) if (dir.x === 0) dir = {x:-1,y:0};
    if (['ArrowRight','d'].includes(e.key)) if (dir.x === 0) dir = {x:1,y:0};
    if (!running && ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d'].includes(e.key)) start();
    if (e.key === 'r') { reset(); start(); }
  });

  startBtn.addEventListener('click', () => { reset(); start(); });

  // init
  reset();
  drawEverything();
})();
