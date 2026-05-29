/* ============================================================
   QUEST LOG — 8-Bit To-Do App
   Vanilla JS · No dependencies · localStorage persistence
   ============================================================ */

// ── Quest Type Definitions ───────────────────────────────────
// Each quest gets a random rarity tier with matching XP reward
const QUEST_TYPES = [
  { xp: 10,  label: '+10 XP  SIDE QUEST',    rarity: 'common',    badge: 'COMMON'    },
  { xp: 15,  label: '+15 XP  DAILY QUEST',   rarity: 'common',    badge: 'COMMON'    },
  { xp: 20,  label: '+20 XP  MAIN QUEST',    rarity: 'uncommon',  badge: 'UNCOMMON'  },
  { xp: 30,  label: '+30 XP  RARE QUEST',    rarity: 'rare',      badge: 'RARE'      },
  { xp: 40,  label: '+40 XP  EPIC QUEST',    rarity: 'epic',      badge: 'EPIC'      },
  { xp: 50,  label: '+50 XP  BOSS FIGHT',    rarity: 'legendary', badge: 'LEGENDARY' },
];

// ── App State ────────────────────────────────────────────────
let tasks         = [];
let currentFilter = 'all';

// ── DOM References ───────────────────────────────────────────
const taskInput    = document.getElementById('task-input');
const inputWrapper = document.getElementById('input-wrapper');
const addBtn       = document.getElementById('add-btn');
const questList    = document.getElementById('quest-list');
const emptyState   = document.getElementById('empty-state');
const scoreDisplay = document.getElementById('score-display');
const activeCount  = document.getElementById('active-count');
const clearedCount = document.getElementById('cleared-count');
const totalCount   = document.getElementById('total-count');

// ── Initialization ───────────────────────────────────────────
function init() {
  // Set filter BEFORE loading and rendering anything
  currentFilter = 'all';

  loadTasks();
  bindEvents();

  // Update button states to match the filter
  document.querySelectorAll('.filter-btn').forEach(btn => {
    const isActive = btn.dataset.filter === 'all';
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });

  // Render with the filter already set
  render();
}

// ── Event Binding ────────────────────────────────────────────
function bindEvents() {
  addBtn.addEventListener('click', handleAdd);

  taskInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
  });

  // Filter buttons — delegate via querySelectorAll
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => setFilter(btn.dataset.filter, btn));
  });
}

// ── Filter ───────────────────────────────────────────────────
function setFilter(filter, activeBtn) {
  currentFilter = filter;
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn === activeBtn);
    btn.setAttribute('aria-pressed', btn === activeBtn ? 'true' : 'false');
  });
  render();
}

function getFilteredTasks() {
  if (currentFilter === 'active') {
    return tasks.filter(t => t.completed !== true);
  }
  if (currentFilter === 'completed') {
    return tasks.filter(t => t.completed === true);
  }
  return tasks; // 'all' filter
}

// ── Add Task ─────────────────────────────────────────────────
function handleAdd() {
  const name = taskInput.value.trim().toUpperCase();

  if (!name) {
    // Shake the input wrapper to signal "nothing to add"
    inputWrapper.classList.remove('shake');
    void inputWrapper.offsetWidth; // force reflow to restart animation
    inputWrapper.classList.add('shake');
    setTimeout(() => inputWrapper.classList.remove('shake'), 300);
    taskInput.focus();
    return;
  }

  const questType = QUEST_TYPES[Math.floor(Math.random() * QUEST_TYPES.length)];

  const task = {
    id:         Date.now(),
    name,
    completed:  false,
    xp:         questType.xp,
    xpLabel:    questType.label,
    rarity:     questType.rarity,
    badge:      questType.badge,
    createdAt:  Date.now(),
  };

  tasks.unshift(task); // newest first
  saveTasks();
  render();

  taskInput.value = '';
  taskInput.focus();
}

// ── Toggle Complete ──────────────────────────────────────────
function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  task.completed = !task.completed;
  saveTasks();
  updateStats();

  const item = document.querySelector(`.quest-item[data-id="${id}"]`);
  if (item && task.completed) {
    triggerExplosion(item, render); // 8-bit explosion, then re-render
  } else {
    render();
  }
}

// ── 8-Bit Explosion ──────────────────────────────────────────
function triggerExplosion(el, onComplete) {
  const rect = el.getBoundingClientRect();
  const cx   = rect.left + rect.width  / 2;
  const cy   = rect.top  + rect.height / 2;

  // Real fire / explosion palette — white core, yellow mid, orange outer
  const FRAG_COLORS = [
    '#ffffff', '#ffffff',          // bright white core (weighted)
    '#fff7a0', '#ffd700', '#ffd700', // yellow
    '#ffaa00', '#ff8c00', '#ff8c00', // amber / orange
    '#ff6600', '#ff4400',            // deep orange
  ];

  // Overlay holds all particle elements
  const overlay = document.createElement('div');
  overlay.className = 'explosion-overlay';
  document.body.appendChild(overlay);

  // ── Screen flash ────────────────────────────────────────────
  const flash = document.createElement('div');
  flash.className = 'exp-screen-flash';
  overlay.appendChild(flash);

  // ── Task box burst animation ─────────────────────────────────
  el.style.animation     = 'questExplode 0.56s steps(8) forwards';
  el.style.pointerEvents = 'none';

  // ── Dual shockwave rings ─────────────────────────────────────
  const ringInner = document.createElement('div');
  ringInner.className = 'exp-ring-inner';
  ringInner.style.left = cx + 'px';
  ringInner.style.top  = cy + 'px';
  overlay.appendChild(ringInner);

  const ringOuter = document.createElement('div');
  ringOuter.className = 'exp-ring-outer';
  ringOuter.style.left = cx + 'px';
  ringOuter.style.top  = cy + 'px';
  overlay.appendChild(ringOuter);

  // ── Pixel fragments ──────────────────────────────────────────
  const FRAG_COUNT = 52;
  for (let i = 0; i < FRAG_COUNT; i++) {
    const frag = document.createElement('div');
    frag.className = 'exp-frag';

    // Vary size — heavier weight toward small chunks (feels more like debris)
    const size  = [4, 4, 6, 6, 8, 10, 12, 14][Math.floor(Math.random() * 8)];
    const color = FRAG_COLORS[Math.floor(Math.random() * FRAG_COLORS.length)];

    // Evenly spread + small jitter so no obvious gaps
    const angle = (360 / FRAG_COUNT) * i + (Math.random() - .5) * (360 / FRAG_COUNT) * 1.6;
    // Stepped distances — outer debris goes further
    const dist  = 70 + Math.floor(Math.random() * 8) * 24; // 70 → 238 px, stepped
    const dx    = Math.cos(angle * Math.PI / 180) * dist;
    const dy    = Math.sin(angle * Math.PI / 180) * dist - 24; // upward bias

    // Stepped timing so motion is chunky / 8-bit
    const dur   = 360 + Math.floor(Math.random() * 5) * 80; // 360–720 ms
    const delay = Math.floor(Math.random() * 4) * 30;        // 0, 30, 60, 90 ms

    frag.style.cssText = `
      left:${cx - size / 2}px; top:${cy - size / 2}px;
      width:${size}px; height:${size}px;
      background:${color};
      --dx:${dx}px; --dy:${dy}px;
      --dur:${dur}ms; --delay:${delay}ms;
    `;
    overlay.appendChild(frag);
  }

  // ── Smoke puffs (start ~280 ms in, rise slowly after fire fades) ──
  const SMOKE_COUNT = 14;
  for (let i = 0; i < SMOKE_COUNT; i++) {
    const smoke = document.createElement('div');
    smoke.className = 'exp-smoke';

    // Spread smoke origin across the task box width, not just the centre
    const ox    = cx + (Math.random() - .5) * rect.width  * .7;
    const oy    = cy + (Math.random() - .5) * rect.height * .5;
    const size  = 8 + Math.floor(Math.random() * 5) * 6;   // 8,14,20,26,32 px
    const dx    = (Math.random() - .5) * 80;                // lateral drift
    const sdur  = 650 + Math.floor(Math.random() * 6) * 80; // 650–1050 ms
    const delay = 260 + Math.floor(Math.random() * 7) * 60; // 260–620 ms (starts mid-explosion)

    smoke.style.cssText = `
      left:${ox - size / 2}px; top:${oy - size / 2}px;
      width:${size}px; height:${size}px;
      --dx:${dx}px; --sdur:${sdur}ms; --delay:${delay}ms;
    `;
    overlay.appendChild(smoke);
  }

  // Re-render task list once the box has vanished (~580 ms)
  setTimeout(onComplete, 580);

  // Remove overlay after smoke fully clears (~1300 ms)
  setTimeout(() => overlay.remove(), 1350);
}

// ── Delete Task ──────────────────────────────────────────────
function deleteTask(id) {
  const item = document.querySelector(`.quest-item[data-id="${id}"]`);
  if (!item) return;

  item.classList.add('removing');
  // Wait for slide-out animation before removing from data + re-rendering
  setTimeout(() => {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    render();
  }, 290);
}

// ── Render ───────────────────────────────────────────────────
function render() {
  // Ensure currentFilter is set properly
  if (!currentFilter) currentFilter = 'active';

  const filtered = getFilteredTasks();

  if (filtered.length === 0) {
    questList.innerHTML = '';
    emptyState.removeAttribute('hidden');
  } else {
    emptyState.setAttribute('hidden', '');
    // Extra safety: filter out completed tasks if currentFilter is 'active'
    let tasksToRender = filtered;
    if (currentFilter === 'active') {
      tasksToRender = filtered.filter(t => t.completed !== true);
    }
    questList.innerHTML = tasksToRender.map(buildTaskHTML).join('');

    // Attach interaction listeners to newly created elements
    questList.querySelectorAll('.quest-check').forEach(cb => {
      cb.addEventListener('change', () => toggleTask(Number(cb.dataset.id)));
    });
    questList.querySelectorAll('.btn-delete').forEach(btn => {
      btn.addEventListener('click', () => deleteTask(Number(btn.dataset.id)));
    });
  }

  updateStats();
}

// ── Build Task HTML ──────────────────────────────────────────
function buildTaskHTML(task) {
  const doneClass  = task.completed ? 'completed' : '';
  const badgeClass = task.completed ? 'badge-cleared' : `badge-${task.rarity}`;
  const badgeText  = task.completed ? 'CLEARED' : task.badge;
  const safeName   = escapeHtml(task.name);

  return `
    <li class="quest-item ${doneClass}" data-id="${task.id}">
      <input
        type="checkbox"
        class="quest-check"
        data-id="${task.id}"
        ${task.completed ? 'checked' : ''}
        aria-label="Mark quest complete: ${safeName}"
      >
      <div class="quest-info">
        <div class="quest-name">${safeName}</div>
        <div class="quest-meta">
          <span class="quest-xp">⚔ ${task.xpLabel}</span>
          <span class="quest-badge ${badgeClass}">${badgeText}</span>
        </div>
      </div>
      <button
        class="pixel-btn btn-delete"
        data-id="${task.id}"
        aria-label="Delete quest: ${safeName}"
      >DEL</button>
    </li>
  `.trim();
}

// ── Stats + Score Update ─────────────────────────────────────
function updateStats() {
  const active  = tasks.filter(t => !t.completed).length;
  const cleared = tasks.filter(t =>  t.completed).length;
  const total   = tasks.length;
  // Score = sum of XP from all completed tasks
  const score   = tasks
    .filter(t => t.completed)
    .reduce((sum, t) => sum + t.xp, 0);

  activeCount.textContent  = String(active).padStart(2, '0');
  clearedCount.textContent = String(cleared).padStart(2, '0');
  totalCount.textContent   = String(total).padStart(2, '0');
  scoreDisplay.textContent = 'SCORE:' + String(score).padStart(6, '0');
}

// ── localStorage ────────────────────────────────────────────
function saveTasks() {
  localStorage.setItem('questlog_v1', JSON.stringify(tasks));
}

function loadTasks() {
  try {
    const raw = localStorage.getItem('questlog_v1');
    tasks = raw ? JSON.parse(raw) : [];
  } catch {
    tasks = [];
  }
}

// ── Utility: safe HTML escaping ──────────────────────────────
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ── UFO Flyby ────────────────────────────────────────────────
const UFO_S = 4; // px per sprite-pixel (4 × 4 = 16-colour "pixel")

/* Draw one frame of the UFO sprite onto the given 2D context.
   lightTick advances every rAF call — used to cycle the belly lights. */
function drawUFOFrame(ctx, lightTick) {
  const W = 14, H = 7;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, W * UFO_S, H * UFO_S);

  const px = (c, r, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(c * UFO_S, r * UFO_S, UFO_S, UFO_S);
  };

  // ── Dome (rows 0–1) ────────────────────────────────────────
  [5, 6, 7, 8].forEach(c => px(c, 0, '#99bbcc'));
  [
    [4, '#aaccdd'], [5, '#bbd8e8'], [6, '#ddeeff'],
    [7, '#ffffff'], [8, '#ddeeff'], [9, '#aaccdd'],
  ].forEach(([c, col]) => px(c, 1, col));

  // ── Saucer body (rows 2–4) ─────────────────────────────────
  // row 2: inner shelf
  for (let c = 3; c <= 10; c++) px(c, 2, '#00cce0');
  // row 3: widest / brightest band
  for (let c = 1; c <= 12; c++) px(c, 3, '#00e5ff');
  // row 4: underside shadow
  for (let c = 1; c <= 12; c++) px(c, 4, '#0099b8');

  // ── Belly lights (row 5) — cycle Y→M→G, off every 3rd state ──
  const LIGHT_COLS   = [2, 4, 6, 8, 10, 12];
  const LIGHT_COLORS = ['#ffd700', '#ff006e', '#00ff41', '#ffd700', '#ff006e', '#00ff41'];
  const lightState   = Math.floor(lightTick / 10) % 3; // changes ~6× / sec
  LIGHT_COLS.forEach((c, i) => {
    const on    = (lightState + i) % 3 !== 2;
    px(c, 5, on ? LIGHT_COLORS[i] : '#001820');
  });

  // ── Bottom edge (row 6) — dark trim ───────────────────────
  for (let c = 2; c <= 11; c++) px(c, 6, '#005a70');
}

/* Assemble the UFO DOM node (canvas + beam div) */
function buildUFO() {
  const wrap = document.createElement('div');
  wrap.id    = 'ufo';
  wrap.style.cssText = 'position:fixed;top:0;left:0;pointer-events:none;z-index:500;';

  const canvas    = document.createElement('canvas');
  canvas.width    = 14 * UFO_S;  // 56 px
  canvas.height   =  7 * UFO_S;  // 28 px
  canvas.style.cssText =
    'display:block;image-rendering:pixelated;image-rendering:crisp-edges;';

  const beam      = document.createElement('div');
  beam.className  = 'ufo-beam';

  wrap.appendChild(canvas);
  wrap.appendChild(beam);
  return { wrap, canvas };
}

/* Launch one UFO flyby across the screen, then schedule the next. */
function launchUFO() {
  // Prevent double-spawning
  if (document.getElementById('ufo')) {
    setTimeout(launchUFO, 10000);
    return;
  }

  const { wrap, canvas } = buildUFO();
  document.body.appendChild(wrap);

  const ctx      = canvas.getContext('2d');
  const cW       = canvas.width;

  // ── Flight path ────────────────────────────────────────────
  const fromLeft  = Math.random() > 0.5;
  const startX    = fromLeft ? -(cW + 10)                    : window.innerWidth  + 10;
  const endX      = fromLeft ?  window.innerWidth + cW + 40  : -(cW + 40);
  // Random vertical band — keeps UFO in upper ~60 % of viewport
  const baseY     = 36 + Math.random() * (window.innerHeight * 0.58);
  const amplitude = 18 + Math.floor(Math.random() * 5) * 10; // 18–58 px, stepped
  const waveFreq  = 2   + Math.random() * 2.5;               // 2–4.5 full sine cycles
  const duration  = 4500 + Math.floor(Math.random() * 5) * 500; // 4.5–7 s

  const t0   = performance.now();
  let   tick = 0;

  function frame(now) {
    const progress = Math.min((now - t0) / duration, 1);

    // Horizontal: linear (mechanical feel)
    const x = startX + (endX - startX) * progress;
    // Vertical: sine wave bobbing
    const y = baseY  + Math.sin(progress * Math.PI * waveFreq) * amplitude;

    // Snap to integer pixels for crisp rendering; mirror when flying right-to-left
    wrap.style.transform =
      `translate(${Math.round(x)}px,${Math.round(y)}px) scaleX(${fromLeft ? 1 : -1})`;

    drawUFOFrame(ctx, tick++);

    if (progress < 1) {
      requestAnimationFrame(frame);
    } else {
      wrap.remove();
      setTimeout(launchUFO, 10000); // next flyby 10 s after this one finishes
    }
  }

  requestAnimationFrame(frame);
}

// ── Starfield ────────────────────────────────────────────────
function buildStarfield() {
  const container = document.querySelector('.bg-deco');
  if (!container) return;

  // Colour palette from the reference image
  const STAR_COLORS = [
    '#ffffff', '#ffffff', '#ffffff', '#ffffff', // most stars = pure white
    '#c8d8ff', '#aac4ff',                       // cool blue-white
    '#ffd8a0', '#ffcc80',                       // warm yellow-orange
    '#ff9999', '#ff7070',                       // red giants
    '#aaffcc', '#88ffdd',                       // faint green-cyan
  ];

  // Helper: pick a position with slight bias toward viewport edges
  // so more stars land in the visible margins around the console panel
  function starPos() {
    // 60% of stars fully random, 40% biased to outer 20% of each edge
    if (Math.random() < 0.4) {
      const side = Math.floor(Math.random() * 4);
      if (side === 0) return { x: Math.random() * 18,        y: Math.random() * 100 }; // left strip
      if (side === 1) return { x: 82 + Math.random() * 18,   y: Math.random() * 100 }; // right strip
      if (side === 2) return { x: Math.random() * 100,       y: Math.random() * 18  }; // top strip
                      return { x: Math.random() * 100,       y: 82 + Math.random() * 18 }; // bottom strip
    }
    return { x: Math.random() * 100, y: Math.random() * 100 };
  }

  // ── Tiny dot stars (the dense field) ─────────────────────────
  const DOT_COUNT = 280;
  for (let i = 0; i < DOT_COUNT; i++) {
    const el    = document.createElement('span');
    const size  = [1, 1, 1, 1, 2, 2, 3][Math.floor(Math.random() * 7)]; // mostly 1px
    const color = STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)];
    const dur   = (1.2 + Math.random() * 4.5).toFixed(2);   // 1.2s – 5.7s
    const delay = (Math.random() * 5).toFixed(2);
    const baseOp = (0.3 + Math.random() * 0.6).toFixed(2);  // 0.3 – 0.9
    const pos   = starPos();

    el.className = 'px-star';
    el.style.cssText = `
      left:${pos.x.toFixed(2)}%;
      top:${pos.y.toFixed(2)}%;
      width:${size}px; height:${size}px;
      background:${color};
      --base-op:${baseOp};
      animation-duration:${dur}s;
      animation-delay:-${delay}s;
    `;
    container.appendChild(el);
  }

  // ── Cross-flare stars (bright foreground stars) ───────────────
  const CROSS_COUNT = 26;
  const CROSS_COLORS = ['#ff6060','#ff9999','#ffffff','#c8d8ff','#ffd700','#aaffcc'];
  for (let i = 0; i < CROSS_COUNT; i++) {
    const el    = document.createElement('span');
    const color = CROSS_COLORS[Math.floor(Math.random() * CROSS_COLORS.length)];
    const size  = [6, 7, 8, 9, 10, 12][Math.floor(Math.random() * 6)];
    const dur   = (2 + Math.random() * 3).toFixed(2);
    const delay = (Math.random() * 4).toFixed(2);
    const pos   = starPos();

    el.className = 'px-cross-star';
    el.style.cssText = `
      left:${Math.min(Math.max(pos.x, 2), 97).toFixed(2)}%;
      top:${Math.min(Math.max(pos.y, 2), 97).toFixed(2)}%;
      --cross-color:${color};
      --cross-size:${size}px;
      animation-duration:${dur}s;
      animation-delay:-${delay}s;
    `;
    container.appendChild(el);
  }

  // ── Ring stars (circled stars from the reference image) ───────
  const RING_COUNT = 12;
  const RING_COLORS = ['#ff7070','#ff9999','#c8d8ff','#aac4ff','#ffd700'];
  for (let i = 0; i < RING_COUNT; i++) {
    const el    = document.createElement('span');
    const color = RING_COLORS[Math.floor(Math.random() * RING_COLORS.length)];
    const dur   = (2.5 + Math.random() * 2.5).toFixed(2);
    const delay = (Math.random() * 3).toFixed(2);
    const pos   = starPos();

    el.className = 'px-ring-star';
    el.style.cssText = `
      left:${Math.min(Math.max(pos.x, 3), 96).toFixed(2)}%;
      top:${Math.min(Math.max(pos.y, 3), 96).toFixed(2)}%;
      --ring-color:${color};
      animation-duration:${dur}s;
      animation-delay:-${delay}s;
    `;
    container.appendChild(el);
  }
}

buildStarfield();

// ── Shooting Star ─────────────────────────────────────────────
function launchShootingStar() {

  // Random downward-diagonal angle: 15°–40°
  const angleDeg = 15 + Math.random() * 25;
  const angleRad = angleDeg * Math.PI / 180;

  // Start: upper portion of screen, left side biased
  const startX = 5  + Math.random() * 60;  // % from left
  const startY = 3  + Math.random() * 48;  // % from top

  // Trail length 100–160px; total travel so head fully clears trail
  const trailLen = 100 + Math.floor(Math.random() * 4) * 20; // 100,120,140,160
  const travelPx = trailLen + 260;
  const dur      = 800 + Math.random() * 300; // 800–1100 ms — slow enough to notice

  // ── Build DOM ──
  // position:fixed on body → renders above console (z:10), below scanlines (z:9999)
  const wrap = document.createElement('div');
  wrap.className = 'shooting-star-wrap';
  wrap.style.cssText = `
    position:fixed;
    left:${startX}%; top:${startY}%;
    pointer-events:none;
    width:0; height:0;
    z-index:500;
  `;

  // Streak: tail at origin (left), bright head extends to the right at `angleDeg`
  // transform-origin:left center keeps the tail anchored while we rotate
  const streak = document.createElement('div');
  streak.className = 'shooting-star-streak';
  streak.style.cssText = `
    position:absolute;
    width:${trailLen}px;
    height:2px;
    transform-origin: left center;
    transform: rotate(${angleDeg}deg);
    background: linear-gradient(
      to right,
      rgba(255,255,255,0)    0%,
      rgba(180,210,255,0.15) 25%,
      rgba(210,230,255,0.65) 65%,
      rgba(255,255,255,1)    100%
    );
  `;

  // Bright glowing pixel at the head (right/leading tip)
  const head = document.createElement('div');
  head.style.cssText = `
    position:absolute;
    right:-3px; top:-2px;
    width:4px; height:4px;
    background:#fff;
    box-shadow: 0 0 6px 2px rgba(180,220,255,0.9);
  `;
  streak.appendChild(head);
  wrap.appendChild(streak);
  document.body.appendChild(wrap);

  // ── Animate via Web Animations API ──
  const dx = Math.cos(angleRad) * travelPx;
  const dy = Math.sin(angleRad) * travelPx;

  // Move the wrapper across the screen
  wrap.animate([
    { transform: 'translate(0, 0)' },
    { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)` }
  ], { duration: dur, easing: 'linear', fill: 'forwards' });

  // Fade the streak in then out
  streak.animate([
    { opacity: 0 },
    { opacity: 0,   offset: 0.05 },
    { opacity: 1,   offset: 0.12 },
    { opacity: 1,   offset: 0.80 },
    { opacity: 0,   offset: 1 }
  ], { duration: dur, easing: 'linear', fill: 'forwards' });

  // Clean up
  setTimeout(() => wrap.remove(), dur + 150);

  // Schedule next: 5–10 s later
  setTimeout(launchShootingStar, 5000 + Math.random() * 5000);
}

// First shooting star: 2–4 s after page load
setTimeout(launchShootingStar, 2000 + Math.random() * 2000);

// ── Boot ─────────────────────────────────────────────────────
// Call init() immediately since script is at end of body
init();

// First UFO appears 10 s after page load; subsequent ones every 10 s after landing
setTimeout(launchUFO, 10000);
