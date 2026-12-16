// PixelDeck Android Offline Engine (22 FPS, 42 animations, 3 games, drawing, clock, text, media, notifications)
(function (global) {
  'use strict';

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function hsvToRgb(h, s, v) {
    h = ((h % 1) + 1) % 1;
    const i = Math.floor(h * 6);
    const f = h * 6 - i;
    const p = v * (1 - s);
    const q = v * (1 - f * s);
    const t = v * (1 - (1 - f) * s);
    let r = 0, g = 0, b = 0;
    switch (i % 6) {
      case 0: r = v; g = t; b = p; break;
      case 1: r = q; g = v; b = p; break;
      case 2: r = p; g = v; b = t; break;
      case 3: r = p; g = q; b = v; break;
      case 4: r = t; g = p; b = v; break;
      case 5: r = v; g = p; b = q; break;
    }
    return [(r * 255) | 0, (g * 255) | 0, (b * 255) | 0];
  }

  function hexToRgb(hex, fb) {
    if (!hex) return fb;
    const c = hex.replace('#', '');
    if (c.length !== 6) return fb;
    const n = parseInt(c, 16);
    if (isNaN(n)) return fb;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function shiftHueRgb(r, g, b, deg) {
    if (!deg) return [r, g, b];
    const rad = deg * Math.PI / 180;
    const c = Math.cos(rad), s = Math.sin(rad);
    const m00 = c + (1 - c) / 3, m01 = (1 - c) / 3 - Math.sqrt(1 / 3) * s, m02 = (1 - c) / 3 + Math.sqrt(1 / 3) * s;
    const m10 = (1 - c) / 3 + Math.sqrt(1 / 3) * s, m11 = c + (1 - c) / 3, m12 = (1 - c) / 3 - Math.sqrt(1 / 3) * s;
    const m20 = (1 - c) / 3 - Math.sqrt(1 / 3) * s, m21 = (1 - c) / 3 + Math.sqrt(1 / 3) * s, m22 = c + (1 - c) / 3;
    return [
      clamp((r * m00 + g * m01 + b * m02) | 0, 0, 255),
      clamp((r * m10 + g * m11 + b * m12) | 0, 0, 255),
      clamp((r * m20 + g * m21 + b * m22) | 0, 0, 255)
    ];
  }

  const FONT_5X6 = {
    '0': ['01110','11011','11011','11011','11011','01110'],
    '1': ['00110','01110','00110','00110','00110','01111'],
    '2': ['01110','11011','00011','00110','01100','11111'],
    '3': ['11110','00011','01110','00011','00011','11110'],
    '4': ['11011','11011','11111','00011','00011','00011'],
    '5': ['11111','11000','11110','00011','00011','11110'],
    '6': ['01111','11000','11110','11011','11011','01110'],
    '7': ['11111','00011','00110','01100','01100','01100'],
    '8': ['01110','11011','01110','11011','11011','01110'],
    '9': ['01110','11011','11011','01111','00011','11110']
  };

  const ANIMATIONS_META = [
    // Новый год и уют
    { id: 'snowfall', name: 'Снегопад (сугроб)', cat: 'Зима', icon: '❄️', interactive: true },
    { id: 'snowflake', name: 'Снежинка', cat: 'Зима', icon: '❅' },
    { id: 'xmas_tree', name: 'Ёлка с гирляндой', cat: 'Зима', icon: '🎄' },
    { id: 'fireplace', name: 'Камин', cat: 'Зима', icon: '🪵' },
    { id: 'confetti', name: 'Конфетти', cat: 'Зима', icon: '🎉', interactive: true },
    // Интерактив (тап/ведешь пальцем по превью!)
    { id: 'eyes_follow', name: 'Следящие глаза', cat: 'Интерактив', icon: '👀', interactive: true },
    { id: 'fireworks', name: 'Фейерверк (тап)', cat: 'Интерактив', icon: '🎆', interactive: true },
    { id: 'ripple', name: 'Рябь на воде (тап)', cat: 'Интерактив', icon: '💧', interactive: true },
    { id: 'sparks', name: 'Искры (тап)', cat: 'Интерактив', icon: '✨', interactive: true },
    { id: 'fire_trail', name: 'Огненный шлейф', cat: 'Интерактив', icon: '🔥', interactive: true },
    { id: 'bubbles', name: 'Пузыри (тап)', cat: 'Интерактив', icon: '🫧', interactive: true },
    { id: 'magnet', name: 'Магнит (тап)', cat: 'Интерактив', icon: '🧲', interactive: true },
    { id: 'comet', name: 'Комета (тап)', cat: 'Интерактив', icon: '☄️', interactive: true },
    // Природа и Космос
    { id: 'starfield', name: 'Звёздное небо', cat: 'Космос', icon: '🌌' },
    { id: 'aurora', name: 'Северное сияние', cat: 'Космос', icon: '🌠' },
    { id: 'galaxy', name: 'Галактика', cat: 'Космос', icon: '🌀' },
    { id: 'blackhole', name: 'Чёрная дыра', cat: 'Космос', icon: '🕳️' },
    { id: 'meteors', name: 'Метеориты', cat: 'Космос', icon: '💫' },
    { id: 'fire', name: 'Огонь', cat: 'Природа', icon: '🔥' },
    { id: 'lava', name: 'Лава-лампа', cat: 'Природа', icon: '🫧' },
    { id: 'rain', name: 'Дождь', cat: 'Природа', icon: '🌧️' },
    { id: 'lightning', name: 'Гроза и молнии', cat: 'Природа', icon: '⚡' },
    { id: 'fireflies', name: 'Светлячки', cat: 'Природа', icon: '🪲' },
    { id: 'aquarium', name: 'Аквариум', cat: 'Природа', icon: '🐠' },
    // Гипноз и Неон
    { id: 'plasma', name: 'Плазма', cat: 'Гипноз', icon: '🌈' },
    { id: 'rainbow', name: 'Радужная волна', cat: 'Гипноз', icon: '🌊' },
    { id: 'vortex', name: 'Водоворот', cat: 'Гипноз', icon: '🌪️' },
    { id: 'hypno', name: 'Гипноз-спираль', cat: 'Гипноз', icon: '😵‍💫' },
    { id: 'portal', name: 'Портал', cat: 'Гипноз', icon: '🟣' },
    { id: 'cyberpunk', name: 'Киберпанк неон', cat: 'Гипноз', icon: '🌆' },
    { id: 'dna', name: 'Спираль ДНК', cat: 'Гипноз', icon: '🧬' },
    { id: 'lasers', name: 'Лазерное шоу', cat: 'Гипноз', icon: '🔦' },
    { id: 'disco', name: 'Диско-шар', cat: 'Гипноз', icon: '🪩' },
    { id: 'neon_pulse', name: 'Неон-пульс', cat: 'Гипноз', icon: '💠' },
    // Ретро и Залипалки
    { id: 'tetris', name: 'Авто-Тетрис', cat: 'Ретро', icon: '🧱' },
    { id: 'matrix', name: 'Матрица', cat: 'Ретро', icon: '🟩' },
    { id: 'pacman', name: 'Пакман', cat: 'Ретро', icon: '🟡' },
    { id: 'invaders', name: 'Пришельцы', cat: 'Ретро', icon: '👾' },
    { id: 'equalizer', name: 'Эквалайзер', cat: 'Ретро', icon: '📊' },
    { id: 'radar', name: 'Радар', cat: 'Ретро', icon: '📡' },
    { id: 'heartbeat', name: 'Пульс сердца', cat: 'Ретро', icon: '❤️' },
    { id: 'hourglass', name: 'Песочные часы', cat: 'Ретро', icon: '⏳' }
  ];

  // TETRIS SHAPES
  const TETRO = [
    { c: [0, 230, 255], s: [[1,1,1,1]] },
    { c: [255, 220, 0], s: [[1,1],[1,1]] },
    { c: [180, 60, 255], s: [[0,1,0],[1,1,1]] },
    { c: [50, 230, 70], s: [[0,1,1],[1,1,0]] },
    { c: [255, 50, 60], s: [[1,1,0],[0,1,1]] },
    { c: [50, 120, 255], s: [[1,0,0],[1,1,1]] },
    { c: [255, 140, 20], s: [[0,0,1],[1,1,1]] }
  ];

  function rotMat(m) {
    const h = m.length, w = m[0].length;
    const out = Array.from({ length: w }, () => Array(h).fill(0));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[x][h - 1 - y] = m[y][x];
    return out;
  }

  class PixelEngine {
    constructor() {
      this.w = 16;
      this.h = 16;
      this.mode = 'snowfall';
      this.powered = true;
      this.brightness = 30;
      this.animSpeed = 1.0;
      this.hueShift = 0;
      this.rotation = 0;
      this.flipX = false;
      this.serpentine = false; // WLED 16 handles serpentine itself!
      this.wledIp = '192.168.1.77';
      this.ddpPort = 4048;

      this.frame = new Uint8Array(this.w * this.h * 3);
      this.canvasBuf = new Uint8Array(this.w * this.h * 3);

      // Clock / Text
      this.clockHCol = '#ffffff';
      this.clockMCol = '#38bdf8';
      this.scrollText = 'С НОВЫМ ГОДОМ!';
      this.scrollColor = '#38bdf8';
      this.scrollLetterColors = [];
      this.scrollSpeed = 12;
      this.scrollCanvas = document.createElement('canvas');
      this._rebuildScrollText();

      // Media (Photo / GIF)
      this.mediaFrames = []; // [{rgb: Uint8Array, dur: ms}]
      this.mediaIdx = 0;
      this.mediaNextTs = 0;

      // Notifications
      this.notifyType = null;
      this.notifyUntil = 0;

      // Interactive pointer
      this.touchX = 0.5;
      this.touchY = 0.5;
      this.touchActiveUntil = 0;

      // Persistent animation states
      this._initAnimStates();
      this._initGames();

      this._t0 = performance.now();
      this._lastStep = performance.now();
    }

    resize(w, h) {
      w = clamp(parseInt(w) || 16, 8, 64);
      h = clamp(parseInt(h) || 16, 8, 64);
      if (w === this.w && h === this.h) return;
      this.w = w;
      this.h = h;
      this.frame = new Uint8Array(w * h * 3);
      this.canvasBuf = new Uint8Array(w * h * 3);
      this._initAnimStates();
      this._initGames();
      this._rebuildScrollText();
    }

    _initAnimStates() {
      const w = this.w, h = this.h;
      // Snowfall piling state
      this.snowPile = Array.from({ length: h }, () => Array(w).fill(0));
      this.snowFlakes = [];
      this.snowFlash = 0;
      this.snowLastTick = 0;

      // Auto-Tetris state
      this.atBoard = Array.from({ length: h }, () => Array(w).fill(null));
      this.atPiece = null;
      this.atFlash = 0;
      this.atLastTick = 0;

      // Matrix drops
      this.matDrops = Array.from({ length: w }, () => ({ y: Math.random() * h, sp: 4 + Math.random() * 7, len: 4 + ((Math.random() * 6) | 0) }));
      // Stars
      this.stars = Array.from({ length: 34 }, () => ({ x: Math.random() * w, y: Math.random() * h, z: 0.2 + Math.random() * 0.8, ph: Math.random() * 6.28 }));
      // Fireflies
      this.flies = Array.from({ length: 14 }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2, ph: Math.random() * 6.28 }));
      // Interactive particles
      this.ripples = [];
      this.sparks = [];
      this.bubbles = [];
      this.fireworks = [];
      this.comets = [];
      this.confetti = Array.from({ length: 24 }, () => ({ x: Math.random() * w, y: Math.random() * h, vy: 2 + Math.random() * 4, c: hsvToRgb(Math.random(), 0.9, 1) }));
      // Eyes autonomous target
      this.eyeX = 0.5;
      this.eyeY = 0.5;
      this.eyeTargetX = 0.5;
      this.eyeTargetY = 0.5;
      this.eyeNextMove = 0;
      this.eyeBlinkUntil = 0;
      this.eyeNextBlink = performance.now() + 2500;
      // Living radar targets
      this.radarObjs = [];
      this.radarSpawnT = 0.4;
      // Detailed Black Hole: 6 orbiting particles + pulse + localized absorption highlights
      this.bhParts = Array.from({ length: 6 }, (_, i) => ({
        a: i * (6.283 / 6) + (Math.random() - 0.5) * 0.6,
        r: 2.4 + i * 0.72,
        hue: Math.random(),
        sp: 0.45 + Math.random() * 0.3
      }));
      this.bhPulse = 0;
      this.bhFlashes = [];
    }

    _spawnRadarObj(x, y) {
      const w = this.w, h = this.h;
      const kinds = ['blip', 'blip', 'plane', 'spider', 'monster', 'ufo'];
      const kind = kinds[(Math.random() * kinds.length) | 0];
      let vx = 0, vy = 0;
      if (x === undefined || y === undefined) {
        const side = (Math.random() * 4) | 0;
        if (side === 0) { x = -1.5; y = 2 + Math.random() * (h - 4); vx = 1 + Math.random() * 1.4; vy = (Math.random() - 0.5) * 1.2; }
        else if (side === 1) { x = w + 0.5; y = 2 + Math.random() * (h - 4); vx = -(1 + Math.random() * 1.4); vy = (Math.random() - 0.5) * 1.2; }
        else if (side === 2) { x = 2 + Math.random() * (w - 4); y = -1.5; vx = (Math.random() - 0.5) * 1.2; vy = 1 + Math.random() * 1.4; }
        else { x = 2 + Math.random() * (w - 4); y = h + 0.5; vx = (Math.random() - 0.5) * 1.2; vy = -(1 + Math.random() * 1.4); }
      } else {
        const a = Math.random() * 6.283, sp = 1.1 + Math.random() * 1.2;
        vx = Math.cos(a) * sp; vy = Math.sin(a) * sp;
      }
      let col = [255, 240, 80];
      if (kind === 'monster') { vx *= 0.55; vy *= 0.55; col = [255, 65, 45]; }
      else if (kind === 'spider') { vx *= 0.85; vy *= 0.85; col = [255, 165, 30]; }
      else if (kind === 'plane') { vx *= 1.35; vy *= 1.35; col = [140, 255, 255]; }
      else if (kind === 'ufo') { vx *= 1.6; vy *= 1.6; col = [210, 110, 255]; }
      this.radarObjs.push({ kind, x, y, vx, vy, ping: 1, trail: [], col, step: Math.random() * 6.28 });
      if (this.radarObjs.length > 5) this.radarObjs.shift();
    }

    _initGames() {
      this.game = {
        active: 'snake',
        score: 0,
        best: { snake: 0, tetris: 0, breakout: 0 },
        over: false,
        lastTick: 0,
        // Snake
        snake: [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }],
        dir: { x: 1, y: 0 },
        nextDir: { x: 1, y: 0 },
        food: { x: 12, y: 8 },
        // Tetris
        tBoard: Array.from({ length: this.h }, () => Array(this.w).fill(null)),
        tPiece: null,
        // Breakout
        bPadX: 6,
        bBall: { x: 8, y: 11, vx: 0.35, vy: -0.35 },
        bBricks: []
      };
      this.resetGame('snake');
    }

    resetGame(kind) {
      const g = this.game;
      g.active = kind || g.active;
      g.score = 0;
      g.over = false;
      g.lastTick = performance.now();
      const w = this.w, h = this.h;
      if (g.active === 'snake') {
        const cx = (w / 2) | 0, cy = (h / 2) | 0;
        g.snake = [{ x: cx, y: cy }, { x: cx - 1, y: cy }, { x: cx - 2, y: cy }];
        g.dir = { x: 1, y: 0 };
        g.nextDir = { x: 1, y: 0 };
        this._spawnFood();
      } else if (g.active === 'tetris') {
        g.tBoard = Array.from({ length: h }, () => Array(w).fill(null));
        this._spawnPlayerTetro();
      } else if (g.active === 'breakout') {
        g.bPadX = ((w - 4) / 2) | 0;
        g.bBall = { x: w / 2, y: h - 4, vx: 0.32, vy: -0.35 };
        g.bBricks = [];
        for (let y = 1; y < Math.min(6, h - 6); y++) {
          for (let x = 1; x < w - 1; x++) {
            g.bBricks.push({ x, y, c: hsvToRgb((y * 0.16 + x * 0.02) % 1, 0.9, 1) });
          }
        }
      }
    }

    _spawnFood() {
      const g = this.game;
      for (let i = 0; i < 60; i++) {
        const fx = (Math.random() * this.w) | 0;
        const fy = (Math.random() * this.h) | 0;
        if (!g.snake.some(s => s.x === fx && s.y === fy)) {
          g.food = { x: fx, y: fy };
          return;
        }
      }
    }

    _spawnPlayerTetro() {
      const g = this.game;
      const tpl = TETRO[(Math.random() * TETRO.length) | 0];
      g.tPiece = { s: tpl.s.map(r => r.slice()), c: tpl.c, x: ((this.w - tpl.s[0].length) / 2) | 0, y: 0 };
      if (!this._tetroFits(g.tBoard, g.tPiece.s, g.tPiece.x, g.tPiece.y)) {
        g.over = true;
      }
    }

    _tetroFits(board, shape, px, py) {
      for (let y = 0; y < shape.length; y++) {
        for (let x = 0; x < shape[0].length; x++) {
          if (!shape[y][x]) continue;
          const bx = px + x, by = py + y;
          if (bx < 0 || bx >= this.w || by >= this.h) return false;
          if (by >= 0 && board[by][bx]) return false;
        }
      }
      return true;
    }

    gameAction(action) {
      const g = this.game;
      if (action === 'restart') { this.resetGame(g.active); return; }
      if (g.over) { this.resetGame(g.active); return; }
      if (g.active === 'snake') {
        if (action === 'up' && g.dir.y !== 1) g.nextDir = { x: 0, y: -1 };
        if (action === 'down' && g.dir.y !== -1) g.nextDir = { x: 0, y: 1 };
        if (action === 'left' && g.dir.x !== 1) g.nextDir = { x: -1, y: 0 };
        if (action === 'right' && g.dir.x !== -1) g.nextDir = { x: 1, y: 0 };
      } else if (g.active === 'tetris' && g.tPiece) {
        const p = g.tPiece;
        if (action === 'left' && this._tetroFits(g.tBoard, p.s, p.x - 1, p.y)) p.x--;
        if (action === 'right' && this._tetroFits(g.tBoard, p.s, p.x + 1, p.y)) p.x++;
        if (action === 'down' && this._tetroFits(g.tBoard, p.s, p.x, p.y + 1)) p.y++;
        if (action === 'up' || action === 'action') {
          const r = rotMat(p.s);
          if (this._tetroFits(g.tBoard, r, p.x, p.y)) p.s = r;
        }
      } else if (g.active === 'breakout') {
        if (action === 'left') g.bPadX = Math.max(0, g.bPadX - 2);
        if (action === 'right') g.bPadX = Math.min(this.w - 4, g.bPadX + 2);
      }
    }

    interact(nx, ny) {
      this.touchX = clamp(nx, 0, 1);
      this.touchY = clamp(ny, 0, 1);
      this.touchActiveUntil = performance.now() + 2500;
      const px = this.touchX * this.w;
      const py = this.touchY * this.h;
      const now = performance.now() / 1000;

      if (this.mode === 'ripple') {
        this.ripples.push({ x: px, y: py, t0: now, hue: Math.random() });
        if (this.ripples.length > 12) this.ripples.shift();
      } else if (this.mode === 'sparks' || this.mode === 'fire_trail') {
        for (let i = 0; i < 8; i++) {
          const a = Math.random() * 6.28, sp = 2 + Math.random() * 6;
          this.sparks.push({ x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, hue: this.mode === 'fire_trail' ? 0.04 + Math.random() * 0.08 : Math.random() });
        }
        if (this.sparks.length > 50) this.sparks.splice(0, this.sparks.length - 50);
      } else if (this.mode === 'bubbles') {
        for (let i = 0; i < 4; i++) {
          this.bubbles.push({ x: px + (Math.random() - 0.5) * 3, y: py, vy: -(2 + Math.random() * 3), hue: 0.5 + Math.random() * 0.25 });
        }
        if (this.bubbles.length > 35) this.bubbles.splice(0, this.bubbles.length - 35);
      } else if (this.mode === 'fireworks') {
        const hue = Math.random();
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * 6.28, sp = 3 + Math.random() * 5;
          this.fireworks.push({ x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, hue });
        }
        if (this.fireworks.length > 60) this.fireworks.splice(0, this.fireworks.length - 60);
      } else if (this.mode === 'comet') {
        this.comets.push({ x: px, y: py, vx: (Math.random() - 0.5) * 14, vy: (Math.random() - 0.5) * 14, life: 1, hue: Math.random() });
        if (this.comets.length > 15) this.comets.shift();
      } else if (this.mode === 'snowfall') {
        for (let i = 0; i < 4; i++) {
          this.snowFlakes.push({ x: clamp((px + (Math.random() - 0.5) * 3) | 0, 0, this.w - 1), y: 0 });
        }
      } else if (this.mode === 'confetti') {
        for (let i = 0; i < 8; i++) {
          this.confetti.push({ x: px, y: py, vy: 2 + Math.random() * 5, c: hsvToRgb(Math.random(), 0.9, 1) });
        }
        if (this.confetti.length > 45) this.confetti.splice(0, this.confetti.length - 45);
      } else if (this.mode === 'radar') {
        this._spawnRadarObj(px, py);
      }
    }

    setPixel(x, y, hex) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      const [r, g, b] = hexToRgb(hex, [0, 0, 0]);
      const idx = (y * this.w + x) * 3;
      this.canvasBuf[idx] = r;
      this.canvasBuf[idx + 1] = g;
      this.canvasBuf[idx + 2] = b;
    }

    clearCanvas() { this.canvasBuf.fill(0); }

    fillCanvas(hex) {
      const [r, g, b] = hexToRgb(hex, [0, 0, 0]);
      for (let i = 0; i < this.canvasBuf.length; i += 3) {
        this.canvasBuf[i] = r; this.canvasBuf[i + 1] = g; this.canvasBuf[i + 2] = b;
      }
    }

    setScrollText(text, colorHex, speed, letterColors) {
      this.scrollText = (text || 'PIXELDECK').slice(0, 120);
      if (colorHex) this.scrollColor = colorHex;
      if (speed) this.scrollSpeed = clamp(parseFloat(speed) || 12, 3, 30);
      if (Array.isArray(letterColors)) this.scrollLetterColors = letterColors.slice();
      this._rebuildScrollText();
    }

    _rebuildScrollText() {
      const h = this.h;
      const txt = this.scrollText.trim() || 'PIXELDECK';
      const chars = Array.from(txt);
      const c = this.scrollCanvas;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      const fontSize = Math.max(11, Math.round(h * 0.82));
      ctx.font = `bold ${fontSize}px sans-serif`;
      const widths = chars.map(ch => Math.max(2, ctx.measureText(ch).width));
      const tw = Math.ceil(widths.reduce((a, b) => a + b, 0));
      c.width = tw + this.w * 2;
      c.height = h;
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, c.width, h);
      ctx.font = `bold ${fontSize}px sans-serif`;
      ctx.fillStyle = '#ffffff';
      ctx.textBaseline = 'middle';
      const colIdx = new Int16Array(c.width);
      colIdx.fill(-1);
      let cx = this.w;
      for (let i = 0; i < chars.length; i++) {
        ctx.fillText(chars[i], cx, Math.round(h / 2) + 1);
        const xStart = Math.max(0, Math.floor(cx));
        const xEnd = Math.min(c.width, Math.ceil(cx + widths[i]));
        for (let x = xStart; x < xEnd; x++) colIdx[x] = i;
        cx += widths[i];
      }
      this._scrollPixels = ctx.getImageData(0, 0, c.width, h).data;
      this._scrollW = c.width;
      this._scrollColIdx = colIdx;
      const defRgb = hexToRgb(this.scrollColor, [56, 189, 248]);
      this._scrollCharRgb = chars.map((_, i) => {
        const lc = this.scrollLetterColors[i];
        return lc ? hexToRgb(lc, defRgb) : defRgb;
      });
    }

    triggerNotify(type, sec) {
      this.notifyType = type;
      this.notifyUntil = performance.now() + clamp(sec || 8, 2, 60) * 1000;
    }

    clearNotify() {
      this.notifyType = null;
      this.notifyUntil = 0;
    }

    _put(buf, x, y, r, g, b) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      const i = (y * this.w + x) * 3;
      buf[i] = clamp(r | 0, 0, 255);
      buf[i + 1] = clamp(g | 0, 0, 255);
      buf[i + 2] = clamp(b | 0, 0, 255);
    }

    _add(buf, x, y, r, g, b) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      const i = (y * this.w + x) * 3;
      buf[i] = Math.min(255, buf[i] + (r | 0));
      buf[i + 1] = Math.min(255, buf[i + 1] + (g | 0));
      buf[i + 2] = Math.min(255, buf[i + 2] + (b | 0));
    }

    _drawFont5x6(buf, text, ox, oy, rgb) {
      let cx = ox;
      for (const ch of text) {
        const g = FONT_5X6[ch];
        if (g) {
          for (let ry = 0; ry < g.length; ry++) {
            for (let rx = 0; rx < g[ry].length; rx++) {
              if (g[ry][rx] === '1') this._put(buf, cx + rx, oy + ry, rgb[0], rgb[1], rgb[2]);
            }
          }
          cx += g[0].length + 1;
        } else {
          cx += 3;
        }
      }
    }

    step() {
      const now = performance.now();
      const dt = Math.min(0.1, (now - this._lastStep) / 1000) * this.animSpeed;
      this._lastStep = now;
      const t = ((now - this._t0) / 1000) * this.animSpeed;

      const buf = this.frame;
      buf.fill(0);

      if (!this.powered) return buf;

      if (this.notifyType && now < this.notifyUntil) {
        this._renderNotify(buf, t);
      } else {
        if (this.notifyType && now >= this.notifyUntil) this.notifyType = null;
        if (this.mode === 'canvas') {
          buf.set(this.canvasBuf);
        } else if (this.mode === 'clock') {
          this._renderClock(buf, now / 1000);
        } else if (this.mode === 'text') {
          this._renderText(buf, now / 1000);
        } else if (this.mode === 'media') {
          this._renderMedia(buf, now);
        } else if (this.mode === 'game') {
          this._renderGame(buf, now);
        } else {
          this._renderAnim(buf, this.mode, t, dt, now);
        }
      }

      if (this.hueShift !== 0 && this.mode !== 'canvas' && this.mode !== 'media') {
        for (let i = 0; i < buf.length; i += 3) {
          if (buf[i] || buf[i + 1] || buf[i + 2]) {
            const [r, g, b] = shiftHueRgb(buf[i], buf[i + 1], buf[i + 2], this.hueShift);
            buf[i] = r; buf[i + 1] = g; buf[i + 2] = b;
          }
        }
      }
      return buf;
    }

    _renderClock(buf, t) {
      const d = new Date();
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      const hc = hexToRgb(this.clockHCol, [255, 255, 255]);
      const mc = hexToRgb(this.clockMCol, [56, 189, 248]);
      const ox = Math.max(0, ((this.w - 11) / 2) | 0);
      const oy = Math.max(0, ((this.h - 14) / 2) | 0);
      this._drawFont5x6(buf, hh, ox, oy, hc);
      this._drawFont5x6(buf, mm, ox, oy + 8, mc);
      if (((t * 2) | 0) % 2 === 0) {
        this._put(buf, 0, (this.h / 2) | 0, 250, 204, 21);
        this._put(buf, this.w - 1, (this.h / 2) | 0, 250, 204, 21);
      }
    }

    _renderText(buf, t) {
      if (!this._scrollPixels) return;
      const sw = this._scrollW, w = this.w, h = this.h;
      const maxX = Math.max(1, sw - w);
      const x0 = Math.floor(t * this.scrollSpeed) % maxX;
      const defRgb = hexToRgb(this.scrollColor, [56, 189, 248]);
      const px = this._scrollPixels;
      const colIdx = this._scrollColIdx;
      const charRgb = this._scrollCharRgb;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const sx = x0 + x;
          const si = (y * sw + sx) * 4;
          if (px[si] > 110) {
            const ci = colIdx ? colIdx[sx] : -1;
            const rgb = (ci >= 0 && charRgb && charRgb[ci]) ? charRgb[ci] : defRgb;
            this._put(buf, x, y, rgb[0], rgb[1], rgb[2]);
          }
        }
      }
    }

    _renderMedia(buf, now) {
      if (!this.mediaFrames.length) return;
      if (this.mediaFrames.length > 1 && now >= this.mediaNextTs) {
        this.mediaIdx = (this.mediaIdx + 1) % this.mediaFrames.length;
        this.mediaNextTs = now + this.mediaFrames[this.mediaIdx].dur;
      }
      const f = this.mediaFrames[this.mediaIdx];
      if (f && f.rgb.length === buf.length) buf.set(f.rgb);
    }

    _renderNotify(buf, t) {
      const blink = ((t * 5) | 0) % 2 === 0;
      const colors = {
        call: [34, 197, 94],
        alarm: [239, 68, 68],
        msg: [56, 189, 248],
        warn: [250, 204, 21]
      };
      const c = colors[this.notifyType] || [56, 189, 248];
      const w = this.w, h = this.h;
      if (blink) {
        for (let x = 0; x < w; x++) {
          this._put(buf, x, 0, c[0], c[1], c[2]);
          this._put(buf, x, h - 1, c[0], c[1], c[2]);
        }
        for (let y = 0; y < h; y++) {
          this._put(buf, 0, y, c[0], c[1], c[2]);
          this._put(buf, w - 1, y, c[0], c[1], c[2]);
        }
      }
      const icons = {
        call: ['00110000','01111000','01100000','00110000','00011000','00001100','00011110','00001100'],
        alarm: ['00011000','00111100','01111110','01111110','01111110','11111111','00011000','00000000'],
        msg: ['11111111','10000001','10111101','10000001','11111111','00110000','01000000','00000000'],
        warn: ['00011000','00111100','00100100','01100110','01111110','11100111','11111111','00000000']
      };
      const pat = icons[this.notifyType] || icons.msg;
      const ox = ((w - 8) / 2) | 0, oy = ((h - 8) / 2) | 0;
      const ic = blink ? [255, 255, 255] : c;
      for (let ry = 0; ry < pat.length; ry++) {
        for (let rx = 0; rx < pat[ry].length; rx++) {
          if (pat[ry][rx] === '1') this._put(buf, ox + rx, oy + ry, ic[0], ic[1], ic[2]);
        }
      }
    }

    _renderGame(buf, now) {
      const g = this.game, w = this.w, h = this.h;
      if (g.active === 'snake') {
        if (!g.over && now - g.lastTick > 160) {
          g.lastTick = now;
          g.dir = g.nextDir;
          const head = { x: (g.snake[0].x + g.dir.x + w) % w, y: (g.snake[0].y + g.dir.y + h) % h };
          if (g.snake.some(s => s.x === head.x && s.y === head.y)) {
            g.over = true;
          } else {
            g.snake.unshift(head);
            if (head.x === g.food.x && head.y === g.food.y) {
              g.score += 10;
              g.best.snake = Math.max(g.best.snake, g.score);
              this._spawnFood();
            } else {
              g.snake.pop();
            }
          }
        }
        this._put(buf, g.food.x, g.food.y, 255, 50, 60);
        g.snake.forEach((s, idx) => {
          this._put(buf, s.x, s.y, idx === 0 ? 120 : 30, idx === 0 ? 255 : 210, idx === 0 ? 120 : 60);
        });
      } else if (g.active === 'tetris') {
        if (!g.over && now - g.lastTick > 360 && g.tPiece) {
          g.lastTick = now;
          const p = g.tPiece;
          if (this._tetroFits(g.tBoard, p.s, p.x, p.y + 1)) {
            p.y++;
          } else {
            for (let y = 0; y < p.s.length; y++) {
              for (let x = 0; x < p.s[0].length; x++) {
                if (p.s[y][x] && p.y + y >= 0) g.tBoard[p.y + y][p.x + x] = p.c;
              }
            }
            for (let y = h - 1; y >= 0; y--) {
              if (g.tBoard[y].every(Boolean)) {
                g.tBoard.splice(y, 1);
                g.tBoard.unshift(Array(w).fill(null));
                g.score += 100;
                g.best.tetris = Math.max(g.best.tetris, g.score);
                y++;
              }
            }
            this._spawnPlayerTetro();
          }
        }
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g.tBoard[y][x]) this._put(buf, x, y, ...g.tBoard[y][x]);
        if (g.tPiece) {
          const p = g.tPiece;
          for (let y = 0; y < p.s.length; y++) for (let x = 0; x < p.s[0].length; x++) if (p.s[y][x]) this._put(buf, p.x + x, p.y + y, ...p.c);
        }
      } else if (g.active === 'breakout') {
        if (!g.over && now - g.lastTick > 45) {
          g.lastTick = now;
          const b = g.bBall;
          b.x += b.vx; b.y += b.vy;
          if (b.x <= 0 || b.x >= w - 1) { b.vx = -b.vx; b.x = clamp(b.x, 0, w - 1); }
          if (b.y <= 0) { b.vy = Math.abs(b.vy); b.y = 0; }
          if (b.y >= h - 2 && b.x >= g.bPadX - 0.5 && b.x <= g.bPadX + 3.5 && b.vy > 0) {
            b.vy = -Math.abs(b.vy);
            b.vx = clamp((b.x - (g.bPadX + 1.5)) * 0.22, -0.5, 0.5);
          }
          if (b.y >= h) g.over = true;
          const bx = Math.round(b.x), by = Math.round(b.y);
          const hitIdx = g.bBricks.findIndex(br => br.x === bx && br.y === by);
          if (hitIdx >= 0) {
            g.bBricks.splice(hitIdx, 1);
            b.vy = -b.vy;
            g.score += 10;
            g.best.breakout = Math.max(g.best.breakout, g.score);
            if (!g.bBricks.length) this.resetGame('breakout');
          }
        }
        g.bBricks.forEach(br => this._put(buf, br.x, br.y, ...br.c));
        for (let i = 0; i < 4; i++) this._put(buf, g.bPadX + i, h - 1, 56, 189, 248);
        this._put(buf, Math.round(g.bBall.x), Math.round(g.bBall.y), 255, 255, 255);
      }

      if (g.over && (((now / 250) | 0) % 2 === 0)) {
        for (let i = 0; i < w; i++) {
          this._put(buf, i, 0, 239, 68, 68);
          this._put(buf, i, h - 1, 239, 68, 68);
        }
      }
    }

    _renderAnim(buf, id, t, dt, now) {
      const w = this.w, h = this.h;
      const cx = (w - 1) / 2, cy = (h - 1) / 2;

      switch (id) {
        case 'snowfall': {
          if (this.snowFlash > 0) {
            this.snowFlash -= dt;
            const on = ((this.snowFlash * 10) | 0) % 2 === 0;
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
              if (this.snowPile[y][x]) this._put(buf, x, y, on ? 255 : 60, on ? 210 : 180, on ? 80 : 255);
            }
            if (this.snowFlash <= 0) {
              this.snowPile = Array.from({ length: h }, () => Array(w).fill(0));
              this.snowFlakes = [];
            }
            break;
          }
          if (now - this.snowLastTick > 110 / Math.max(0.3, this.animSpeed)) {
            this.snowLastTick = now;
            if (Math.random() < 0.75) this.snowFlakes.push({ x: (Math.random() * w) | 0, y: 0 });
            const next = [];
            for (const f of this.snowFlakes) {
              const ny = f.y + 1;
              if (ny >= h || this.snowPile[ny][f.x]) {
                // Slide diagonally if possible
                if (ny < h && f.x > 0 && !this.snowPile[ny][f.x - 1]) { f.x--; f.y = ny; next.push(f); }
                else if (ny < h && f.x < w - 1 && !this.snowPile[ny][f.x + 1]) { f.x++; f.y = ny; next.push(f); }
                else {
                  this.snowPile[f.y][f.x] = 1;
                  if (f.y <= 1) this.snowFlash = 1.4;
                }
              } else {
                f.y = ny;
                next.push(f);
              }
            }
            this.snowFlakes = next.slice(-40);
          }
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            if (this.snowPile[y][x]) this._put(buf, x, y, 175, 225, 255);
          }
          for (const f of this.snowFlakes) this._put(buf, f.x, f.y, 255, 255, 255);
          break;
        }

        case 'snowflake': {
          const ang = t * 0.9;
          const maxR = Math.min(w, h) * 0.46;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const dx = x - cx, dy = y - cy;
            const r = Math.hypot(dx, dy);
            if (r > maxR) continue;
            let a = Math.atan2(dy, dx) - ang;
            const sector = Math.abs(((a % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6);
            const arm = Math.abs(Math.sin(sector) * r);
            if (arm < 0.72 || r < 1.3) {
              const glow = clamp(1 - arm / 0.85, 0.25, 1);
              this._put(buf, x, y, 170 + 85 * glow, 225 + 30 * glow, 255);
            } else if (r > maxR * 0.45 && r < maxR * 0.75 && Math.abs(arm - 1.5) < 0.45) {
              this._put(buf, x, y, 80, 170, 255);
            }
          }
          break;
        }

        case 'xmas_tree': {
          for (let y = 2; y < h - 2; y++) {
            const half = ((y - 1) * (w * 0.45)) / (h - 3);
            for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) {
              this._put(buf, x, y, 15, 130, 35);
              if (((x * 7 + y * 13) % 11) === 0) {
                const c = hsvToRgb(((t * 0.4 + x * 0.1 + y * 0.1) % 1), 1, 1);
                this._put(buf, x, y, ...c);
              }
            }
          }
          this._put(buf, Math.round(cx), 1, 255, 220, 40);
          for (let y = h - 2; y < h; y++) for (let x = Math.floor(cx); x <= Math.ceil(cx); x++) this._put(buf, x, y, 120, 65, 25);
          break;
        }

        case 'fireplace':
        case 'fire': {
          for (let y = 0; y < h; y++) {
            const ny = (h - 1 - y) / h;
            for (let x = 0; x < w; x++) {
              const n = Math.sin(x * 0.7 + t * 5) * 0.25 + Math.cos(y * 0.6 - t * 7 + x * 0.3) * 0.25 + 0.5;
              const heat = clamp((1 - ny * 1.15) * 1.2 + (n - 0.5) * 0.55, 0, 1);
              if (id === 'fireplace' && y >= h - 2 && x > 1 && x < w - 2) {
                this._put(buf, x, y, 90, 35, 10);
              } else if (heat > 0.12) {
                const r = Math.min(255, heat * 380);
                const g = clamp((heat - 0.28) * 340, 0, 255);
                const b = clamp((heat - 0.72) * 350, 0, 255);
                this._put(buf, x, y, r, g, b);
              }
            }
          }
          break;
        }

        case 'eyes_follow': {
          if (now < this.touchActiveUntil) {
            this.eyeTargetX = this.touchX;
            this.eyeTargetY = this.touchY;
          } else if (now > this.eyeNextMove) {
            this.eyeNextMove = now + 1100 + Math.random() * 1400;
            this.eyeTargetX = 0.12 + Math.random() * 0.76;
            this.eyeTargetY = 0.2 + Math.random() * 0.6;
          }
          if (now > this.eyeNextBlink) {
            this.eyeBlinkUntil = now + 180;
            this.eyeNextBlink = now + 2600 + Math.random() * 2500;
          }
          this.eyeX += (this.eyeTargetX - this.eyeX) * Math.min(1, dt * 8);
          this.eyeY += (this.eyeTargetY - this.eyeY) * Math.min(1, dt * 8);
          const blinking = now < this.eyeBlinkUntil;
          const centers = [w * 0.27, w * 0.73];
          const ey = h * 0.5;
          const rx = w * 0.2, ry = h * 0.28;
          for (const ex of centers) {
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
              const d = ((x - ex) / rx) ** 2 + ((y - ey) / ry) ** 2;
              if (d <= 1) {
                if (blinking) {
                  if (Math.abs(y - ey) < 0.8) this._put(buf, x, y, 160, 200, 255);
                } else {
                  this._put(buf, x, y, 220, 235, 255);
                }
              }
            }
            if (!blinking) {
              const px = Math.round(ex + (this.eyeX - 0.5) * rx * 1.2);
              const py = Math.round(ey + (this.eyeY - 0.5) * ry * 1.2);
              for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
                if (dx * dx + dy * dy <= 1) this._put(buf, px + dx, py + dy, 20, 120, 255);
              }
              this._put(buf, px, py, 10, 10, 25);
            }
          }
          break;
        }

        case 'tetris': {
          if (this.atFlash > 0) {
            this.atFlash -= dt;
            const on = ((this.atFlash * 10) | 0) % 2 === 0;
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
              if (this.atBoard[y][x]) this._put(buf, x, y, on ? 255 : 40, on ? 255 : 40, on ? 255 : 60);
            }
            if (this.atFlash <= 0) {
              this.atBoard = Array.from({ length: h }, () => Array(w).fill(null));
              this.atPiece = null;
            }
            break;
          }
          if (now - this.atLastTick > 100 / Math.max(0.3, this.animSpeed)) {
            this.atLastTick = now;
            if (!this.atPiece) {
              const tpl = TETRO[(Math.random() * TETRO.length) | 0];
              let best = null, bestScore = -1e9;
              let sh = tpl.s;
              for (let r = 0; r < 4; r++) {
                for (let x = 0; x <= w - sh[0].length; x++) {
                  let y = 0;
                  while (this._tetroFits(this.atBoard, sh, x, y + 1)) y++;
                  if (this._tetroFits(this.atBoard, sh, x, y)) {
                    let holes = 0;
                    for (let sy = 0; sy < sh.length; sy++) for (let sx = 0; sx < sh[0].length; sx++) {
                      if (sh[sy][sx] && y + sy + 1 < h && !this.atBoard[y + sy + 1][x + sx]) holes++;
                    }
                    const sc = y * 3 - holes * 4 + Math.random() * 0.5;
                    if (sc > bestScore) { bestScore = sc; best = { s: sh, c: tpl.c, tx: x, x: ((w - sh[0].length) / 2) | 0, y: 0 }; }
                  }
                }
                sh = rotMat(sh);
              }
              if (!best) { this.atFlash = 1.2; } else { this.atPiece = best; }
            } else {
              const p = this.atPiece;
              if (p.x < p.tx && this._tetroFits(this.atBoard, p.s, p.x + 1, p.y)) p.x++;
              else if (p.x > p.tx && this._tetroFits(this.atBoard, p.s, p.x - 1, p.y)) p.x--;
              if (this._tetroFits(this.atBoard, p.s, p.x, p.y + 1)) {
                p.y++;
              } else {
                for (let sy = 0; sy < p.s.length; sy++) for (let sx = 0; sx < p.s[0].length; sx++) {
                  if (p.s[sy][sx] && p.y + sy >= 0) this.atBoard[p.y + sy][p.x + sx] = p.c;
                }
                for (let y = h - 1; y >= 0; y--) {
                  if (this.atBoard[y].every(Boolean)) {
                    this.atBoard.splice(y, 1);
                    this.atBoard.unshift(Array(w).fill(null));
                    y++;
                  }
                }
                if (this.atBoard[1].some(Boolean)) this.atFlash = 1.2;
                this.atPiece = null;
              }
            }
          }
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (this.atBoard[y][x]) this._put(buf, x, y, ...this.atBoard[y][x]);
          if (this.atPiece) {
            const p = this.atPiece;
            for (let sy = 0; sy < p.s.length; sy++) for (let sx = 0; sx < p.s[0].length; sx++) if (p.s[sy][sx]) this._put(buf, p.x + sx, p.y + sy, ...p.c);
          }
          break;
        }

        case 'matrix': {
          for (let x = 0; x < w; x++) {
            const d = this.matDrops[x];
            d.y = (d.y + d.sp * dt) % (h + d.len);
            for (let k = 0; k < d.len; k++) {
              const py = Math.floor(d.y) - k;
              if (py >= 0 && py < h) {
                const br = 1 - k / d.len;
                this._put(buf, x, py, k === 0 ? 180 : 0, (255 * br) | 0, k === 0 ? 180 : (40 * br) | 0);
              }
            }
          }
          break;
        }

        case 'starfield': {
          for (const s of this.stars) {
            const tw = 0.45 + 0.55 * Math.sin(t * (2 + s.z * 3) + s.ph);
            const c = (255 * tw * s.z) | 0;
            this._put(buf, s.x | 0, s.y | 0, c, c, Math.min(255, c + 40));
          }
          break;
        }

        case 'aurora': {
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const v = Math.sin(x * 0.35 + t * 1.3) + Math.sin(y * 0.25 - t * 0.8 + x * 0.15);
            const k = clamp((v + 1.2) / 2.6, 0, 1);
            const c = hsvToRgb(0.36 + k * 0.28, 0.9, k * (1 - y / (h * 1.4)));
            this._put(buf, x, y, ...c);
          }
          break;
        }

        case 'plasma': {
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const v = Math.sin(x * 0.4 + t * 2) + Math.sin(y * 0.4 + t * 1.6) + Math.sin((x + y) * 0.3 - t * 1.4);
            this._put(buf, x, y, ...hsvToRgb((v * 0.18 + t * 0.08 + 10) % 1, 0.95, 0.95));
          }
          break;
        }

        case 'rainbow': {
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            this._put(buf, x, y, ...hsvToRgb(((x + y) / (w + h) - t * 0.35 + 10) % 1, 1, 0.95));
          }
          break;
        }

        case 'lava': {
          const b1x = cx + Math.sin(t * 0.9) * (w * 0.3), b1y = cy + Math.cos(t * 0.7) * (h * 0.3);
          const b2x = cx + Math.cos(t * 1.1) * (w * 0.3), b2y = cy + Math.sin(t * 1.3) * (h * 0.3);
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const v = 12 / (1 + (x - b1x) ** 2 + (y - b1y) ** 2) + 12 / (1 + (x - b2x) ** 2 + (y - b2y) ** 2);
            if (v > 0.65) this._put(buf, x, y, ...hsvToRgb(0.02 + clamp((v - 0.65) * 0.12, 0, 0.15), 1, clamp(v * 0.85, 0, 1)));
          }
          break;
        }

        case 'galaxy':
        case 'vortex':
        case 'hypno':
        case 'portal': {
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const dx = x - cx, dy = y - cy;
            const r = Math.hypot(dx, dy);
            const a = Math.atan2(dy, dx);
            if (id === 'hypno') {
              const v = Math.sin(r * 1.3 - a * 2 - t * 5) > 0 ? 1 : 0;
              this._put(buf, x, y, ...hsvToRgb((t * 0.15 + r * 0.04) % 1, 0.9, v));
            } else if (id === 'portal') {
              const ring = Math.exp(-((r - (w * 0.34 + Math.sin(t * 3) * 0.8)) ** 2) / 3.5);
              this._put(buf, x, y, ...hsvToRgb((0.72 + Math.sin(a * 3 + t * 4) * 0.08) % 1, 0.95, ring));
            } else {
              const arm = 0.5 + 0.5 * Math.sin(a * (id === 'galaxy' ? 3 : 2) + r * 0.7 - t * 3.5);
              const hue = id === 'galaxy' ? (0.58 + arm * 0.25) % 1 : ((a / 6.28 + t * 0.2 + r * 0.04) + 10) % 1;
              this._put(buf, x, y, ...hsvToRgb(hue, 0.9, arm * clamp(1 - r / (w * 0.8), 0.15, 1)));
            }
          }
          break;
        }

        case 'blackhole': {
          this.bhPulse = Math.max(0, this.bhPulse - dt * 1.6);
          this.bhFlashes = this.bhFlashes.filter(f => { f.s -= dt * 1.35; return f.s > 0.03; });

          const horizonR = 1.75 + this.bhPulse * 0.32;
          const vortexR = Math.min(w, h) * 0.34;

          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const dx = x - cx, dy = y - cy;
            const r = Math.hypot(dx, dy);
            if (r < horizonR - 0.35 || r > vortexR + 0.8) continue;
            const ang = Math.atan2(dy, dx);
            if (r >= horizonR && r <= vortexR) {
              const arm = 0.5 + 0.5 * Math.sin(ang * 2 + r * 1.15 - t * 2.6);
              const falloff = Math.pow(1 - (r - horizonR) / Math.max(0.5, vortexR - horizonR), 1.6);
              const vi = (0.14 + 0.28 * arm) * falloff;
              this._add(buf, x, y, 75 * vi, 40 * vi, 155 * vi);
            }
            const rimD = Math.abs(r - horizonR);
            if (rimD < 0.72) {
              const rk = Math.pow(1 - rimD / 0.72, 1.4);
              const bg = (0.24 + 0.26 * this.bhPulse) * rk;
              let rr = 115 * bg, gg = 65 * bg, bb = 165 * bg;
              for (const f of this.bhFlashes) {
                let da = Math.abs((((ang - f.a + Math.PI) % 6.283 + 6.283) % 6.283) - Math.PI);
                if (da < 0.95) {
                  const spot = Math.pow(1 - da / 0.95, 1.6) * f.s * rk;
                  rr += 135 * spot; gg += 95 * spot; bb += 55 * spot;
                }
              }
              this._add(buf, x, y, rr, gg, bb);
            }
          }

          for (const p of this.bhParts) {
            p.a += (2.3 / Math.max(1.15, p.r * 0.65)) * dt;
            p.r -= (p.sp + 0.85 / Math.max(1.2, p.r)) * dt;
            if (p.r <= horizonR + 0.08) {
              this.bhPulse = Math.min(1, this.bhPulse + 0.75);
              this.bhFlashes.push({ a: ((p.a % 6.283) + 6.283) % 6.283, s: 0.9 });
              if (this.bhFlashes.length > 6) this.bhFlashes.shift();
              p.r = Math.min(w, h) * (0.39 + Math.random() * 0.09);
              p.a = Math.random() * 6.283;
              p.hue = Math.random();
              p.sp = 0.45 + Math.random() * 0.3;
              continue;
            }
            const ta = p.a - 0.26;
            const tx = Math.round(cx + Math.cos(ta) * (p.r + 0.15));
            const ty = Math.round(cy + Math.sin(ta) * (p.r + 0.15));
            this._add(buf, tx, ty, ...hsvToRgb(0.58 + p.hue * 0.22, 0.75, 0.30));
            const px = Math.round(cx + Math.cos(p.a) * p.r);
            const py = Math.round(cy + Math.sin(p.a) * p.r);
            this._add(buf, px, py, ...hsvToRgb(0.55 + p.hue * 0.25, 0.65, 0.88));
          }

          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            if (Math.hypot(x - cx, y - cy) < horizonR - 0.45) this._put(buf, x, y, 0, 0, 0);
          }
          break;
        }

        case 'ripple': {
          if (Math.random() < 0.03 && this.ripples.length < 3) {
            this.ripples.push({ x: Math.random() * w, y: Math.random() * h, t0: now / 1000, hue: Math.random() });
          }
          const ts = now / 1000;
          this.ripples = this.ripples.filter(rp => ts - rp.t0 < 2.2);
          for (const rp of this.ripples) {
            const rad = (ts - rp.t0) * 7;
            const fade = clamp(1 - (ts - rp.t0) / 2.2, 0, 1);
            const [r, g, b] = hsvToRgb(rp.hue, 0.9, fade);
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
              if (Math.abs(Math.hypot(x - rp.x, y - rp.y) - rad) < 0.85) this._add(buf, x, y, r, g, b);
            }
          }
          break;
        }

        case 'sparks':
        case 'fire_trail': {
          if (Math.random() < 0.25 && this.sparks.length < 18) {
            this.sparks.push({ x: cx + (Math.random() - 0.5) * 4, y: cy + (Math.random() - 0.5) * 4, vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8, life: 1, hue: id === 'fire_trail' ? 0.06 : Math.random() });
          }
          for (const p of this.sparks) {
            p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 0.95;
            if (p.life > 0) this._add(buf, p.x | 0, p.y | 0, ...hsvToRgb(p.hue, 0.95, p.life));
          }
          this.sparks = this.sparks.filter(p => p.life > 0);
          break;
        }

        case 'fireworks': {
          if (Math.random() < 0.05 && this.fireworks.length < 15) {
            const fx = 2 + Math.random() * (w - 4), fy = 2 + Math.random() * (h - 5), hue = Math.random();
            for (let i = 0; i < 14; i++) {
              const a = (i / 14) * 6.28, sp = 3 + Math.random() * 5;
              this.fireworks.push({ x: fx, y: fy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, hue });
            }
          }
          for (const p of this.fireworks) {
            p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 4 * dt; p.life -= dt * 0.85;
            if (p.life > 0) this._add(buf, p.x | 0, p.y | 0, ...hsvToRgb(p.hue, 1, p.life));
          }
          this.fireworks = this.fireworks.filter(p => p.life > 0);
          break;
        }

        case 'bubbles': {
          if (Math.random() < 0.2 && this.bubbles.length < 18) {
            this.bubbles.push({ x: Math.random() * w, y: h - 1, vy: -(2 + Math.random() * 3), hue: 0.52 + Math.random() * 0.16 });
          }
          for (const b of this.bubbles) {
            b.y += b.vy * dt; b.x += Math.sin(t * 3 + b.y) * 0.8 * dt;
            this._add(buf, b.x | 0, b.y | 0, ...hsvToRgb(b.hue, 0.8, 1));
          }
          this.bubbles = this.bubbles.filter(b => b.y >= -1);
          break;
        }

        case 'magnet': {
          const mx = (now < this.touchActiveUntil ? this.touchX : 0.5 + 0.35 * Math.sin(t * 1.4)) * w;
          const my = (now < this.touchActiveUntil ? this.touchY : 0.5 + 0.35 * Math.cos(t * 1.1)) * h;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const d = Math.hypot(x - mx, y - my);
            const v = Math.exp(-d * 0.35);
            this._put(buf, x, y, ...hsvToRgb((0.55 + d * 0.05 + t * 0.1) % 1, 0.95, v));
          }
          break;
        }

        case 'comet': {
          if (Math.random() < 0.08 && this.comets.length < 4) {
            this.comets.push({ x: 0, y: Math.random() * h, vx: 8 + Math.random() * 6, vy: (Math.random() - 0.5) * 4, life: 1, hue: Math.random() });
          }
          for (const c of this.comets) {
            c.x += c.vx * dt; c.y += c.vy * dt; c.life -= dt * 0.55;
            for (let k = 0; k < 5; k++) {
              this._add(buf, (c.x - c.vx * k * 0.04) | 0, (c.y - c.vy * k * 0.04) | 0, ...hsvToRgb(c.hue, 0.8, c.life * (1 - k * 0.18)));
            }
          }
          this.comets = this.comets.filter(c => c.life > 0);
          break;
        }

        case 'confetti': {
          for (const p of this.confetti) {
            p.y += p.vy * dt;
            if (p.y >= h) { p.y = 0; p.x = Math.random() * w; }
            this._put(buf, p.x | 0, p.y | 0, ...p.c);
          }
          break;
        }

        case 'rain':
        case 'lightning': {
          for (let x = 0; x < w; x++) {
            const y = ((t * (7 + (x % 4) * 2) + x * 5) % h) | 0;
            this._put(buf, x, y, 40, 140, 255);
            if (y > 0) this._put(buf, x, y - 1, 15, 50, 120);
          }
          if (id === 'lightning' && Math.sin(t * 17) > 0.94) {
            let bx = (w / 2) | 0;
            for (let y = 0; y < h; y++) {
              this._put(buf, bx, y, 255, 255, 220);
              bx = clamp(bx + (((Math.sin(y * 9 + t * 30) > 0) ? 1 : -1)), 1, w - 2);
            }
          }
          break;
        }

        case 'meteors': {
          for (let m = 0; m < 4; m++) {
            const p = ((t * (5 + m) + m * 5) % (w + h));
            for (let k = 0; k < 5; k++) {
              const x = (p - k) | 0, y = (p - k + m * 3) % h;
              this._add(buf, x, y, 255 * (1 - k * 0.2), 200 * (1 - k * 0.2), 100 * (1 - k * 0.2));
            }
          }
          break;
        }

        case 'fireflies': {
          for (const f of this.flies) {
            f.x = (f.x + f.vx * dt + w) % w;
            f.y = (f.y + f.vy * dt + h) % h;
            const g = 0.25 + 0.75 * Math.max(0, Math.sin(t * 2.5 + f.ph));
            this._add(buf, f.x | 0, f.y | 0, 220 * g, 255 * g, 60 * g);
          }
          break;
        }

        case 'aquarium': {
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            if (y === h - 1) this._put(buf, x, y, 160, 130, 60);
            else if (x % 5 === 1 && y > h - 5) this._put(buf, x, y, 20, 140, 45);
          }
          const fx = ((t * 4) % (w + 4)) - 2;
          const fy = Math.round(h * 0.4 + Math.sin(t * 2.5) * 2);
          this._put(buf, fx | 0, fy, 255, 130, 20);
          this._put(buf, (fx + 1) | 0, fy, 255, 180, 40);
          this._put(buf, (fx - 1) | 0, fy - 1, 255, 90, 20);
          this._put(buf, (fx - 1) | 0, fy + 1, 255, 90, 20);
          break;
        }

        case 'dna': {
          for (let y = 0; y < h; y++) {
            const x1 = Math.round(cx + Math.sin(y * 0.45 + t * 3) * (w * 0.34));
            const x2 = Math.round(cx - Math.sin(y * 0.45 + t * 3) * (w * 0.34));
            if (y % 2 === 0) {
              for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) this._put(buf, x, y, 50, 90, 140);
            }
            this._put(buf, x1, y, 56, 189, 248);
            this._put(buf, x2, y, 244, 114, 182);
          }
          break;
        }

        case 'radar': {
          const beam = ((t * 2.4) % 6.283 + 6.283) % 6.283;
          const maxR = Math.min(w, h) * 0.49;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const d = Math.hypot(x - cx, y - cy);
            if (d > maxR) continue;
            const a = ((Math.atan2(y - cy, x - cx) % 6.283) + 6.283) % 6.283;
            const diff = ((beam - a) % 6.283 + 6.283) % 6.283;
            if (diff < 1.25) {
              const g = 175 * Math.pow(1 - diff / 1.25, 1.7);
              this._put(buf, x, y, 0, g, g * 0.22);
            } else if (Math.abs(d - Math.min(w, h) * 0.47) < 0.55) {
              this._put(buf, x, y, 0, 48, 14);
            }
          }
          this._put(buf, Math.round(cx), Math.round(cy), 0, 95, 25);

          this.radarSpawnT -= dt;
          if (this.radarSpawnT <= 0 && this.radarObjs.length < 4) {
            this._spawnRadarObj();
            this.radarSpawnT = 1.8 + Math.random() * 1.8;
          }
          const alive = [];
          for (const obj of this.radarObjs) {
            obj.x += obj.vx * dt; obj.y += obj.vy * dt; obj.step += dt * 7;
            const oa = ((Math.atan2(obj.y - cy, obj.x - cx) % 6.283) + 6.283) % 6.283;
            const od = ((beam - oa) % 6.283 + 6.283) % 6.283;
            const px = Math.round(obj.x), py = Math.round(obj.y);
            if (od < 0.38) {
              obj.ping = 1;
              if (!obj.trail.length || obj.trail[obj.trail.length - 1].x !== px || obj.trail[obj.trail.length - 1].y !== py) {
                obj.trail.push({ x: px, y: py, l: 0.85 });
                if (obj.trail.length > 4) obj.trail.shift();
              }
            } else {
              obj.ping = Math.max(0.24, obj.ping - dt * 0.55);
            }
            obj.trail = obj.trail.filter(tr => {
              tr.l -= dt * 0.45;
              if (tr.l > 0.08) { this._add(buf, tr.x, tr.y, 30 * tr.l, 180 * tr.l, 50 * tr.l); return true; }
              return false;
            });
            const br = obj.ping;
            const r = obj.col[0] * br, g = obj.col[1] * br, b = obj.col[2] * br;
            if (obj.kind === 'blip') {
              this._put(buf, px, py, r, g, b);
              if (br > 0.72) { this._add(buf, px + 1, py, r / 3, g / 3, b / 3); this._add(buf, px - 1, py, r / 3, g / 3, b / 3); }
            } else if (obj.kind === 'plane') {
              const dx = obj.vx >= 0 ? 1 : -1;
              this._put(buf, px + dx, py, Math.min(255, r + 60), Math.min(255, g + 60), Math.min(255, b + 60));
              this._put(buf, px, py, r, g, b);
              this._put(buf, px, py - 1, r, g, b);
              this._put(buf, px, py + 1, r, g, b);
              this._put(buf, px - dx, py, r / 2, g / 2, b / 2);
            } else if (obj.kind === 'spider') {
              const wig = ((obj.step | 0) % 2);
              this._put(buf, px, py, r, g, b);
              this._put(buf, px - 1, py - 1 + wig, r, g / 2, b);
              this._put(buf, px + 1, py - 1 + (1 - wig), r, g / 2, b);
              this._put(buf, px - 1, py + 1 - wig, r, g / 2, b);
              this._put(buf, px + 1, py + 1 - (1 - wig), r, g / 2, b);
            } else if (obj.kind === 'monster') {
              const st = ((obj.step * 0.6) | 0) % 2;
              for (let my = -1; my <= 0; my++) for (let mx = -1; mx <= 1; mx++) this._put(buf, px + mx, py + my, r, g, b);
              this._put(buf, px - 1, py - 1, 255, 255, 180);
              this._put(buf, px + 1, py - 1, 255, 255, 180);
              this._put(buf, px - 1, py + 1 + st, r, g, b);
              this._put(buf, px + 1, py + 1 + (1 - st), r, g, b);
            } else if (obj.kind === 'ufo') {
              this._put(buf, px, py - 1, 180, 255, 255);
              this._put(buf, px - 1, py, r, g, b);
              this._put(buf, px, py, r, g, b);
              this._put(buf, px + 1, py, r, g, b);
            }
            if (obj.x >= -3 && obj.x <= w + 3 && obj.y >= -3 && obj.y <= h + 3) alive.push(obj);
          }
          this.radarObjs = alive;
          break;
        }

        case 'equalizer': {
          for (let x = 0; x < w; x++) {
            const bh = Math.round((0.15 + 0.85 * Math.abs(Math.sin(t * (3 + (x % 5)) + x * 0.7))) * h);
            for (let y = h - 1; y >= h - bh; y--) {
              const k = (h - 1 - y) / h;
              this._put(buf, x, y, k > 0.65 ? 255 : 40, k < 0.7 ? 230 : 60, 40);
            }
          }
          break;
        }

        case 'cyberpunk': {
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            if (y < h * 0.55) {
              const sun = Math.hypot(x - cx, y - h * 0.35) < w * 0.25;
              if (sun && y % 2 === 0) this._put(buf, x, y, 255, 80 + y * 15, 120);
            } else {
              const grid = ((x + Math.round(t * 2)) % 3 === 0) || ((y + Math.round(t * 4)) % 3 === 0);
              if (grid) this._put(buf, x, y, 210, 40, 255);
            }
          }
          break;
        }

        case 'heartbeat': {
          const beat = 0.7 + 0.35 * Math.pow(Math.max(0, Math.sin(t * 4.5)), 4);
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const nx = (x - cx) / (w * 0.34 * beat);
            const ny = -(y - cy) / (h * 0.34 * beat);
            const eq = (nx * nx + ny * ny - 1) ** 3 - nx * nx * ny * ny * ny;
            if (eq <= 0) this._put(buf, x, y, 255, 25, 65);
          }
          break;
        }

        case 'pacman': {
          const px = ((t * 5) % (w + 6)) - 3;
          const open = Math.abs(Math.sin(t * 10)) * 0.7;
          for (let x = 2; x < w; x += 3) if (x > px) this._put(buf, x, cy | 0, 255, 255, 255);
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const dx = x - px, dy = y - cy;
            if (Math.hypot(dx, dy) <= 3.6 && Math.abs(Math.atan2(dy, dx)) > open) {
              this._put(buf, x, y, 255, 225, 0);
            }
          }
          break;
        }

        case 'invaders': {
          const f1 = ['00100000100','00010001000','00111111100','01101110110','11111111111','10111111101','10100000101','00011011000'];
          const f2 = ['00100000100','10010001001','10111111101','11101110111','11111111111','01111111110','00100000100','01000000010'];
          const pat = (((t * 2.5) | 0) % 2 === 0) ? f1 : f2;
          const ox = Math.round((w - 11) / 2 + Math.sin(t * 1.5) * 2);
          const oy = ((h - 8) / 2) | 0;
          const c = hsvToRgb((t * 0.12) % 1, 0.9, 1);
          for (let ry = 0; ry < pat.length; ry++) for (let rx = 0; rx < pat[ry].length; rx++) {
            if (pat[ry][rx] === '1') this._put(buf, ox + rx, oy + ry, ...c);
          }
          break;
        }

        case 'hourglass': {
          const p = (t * 0.14) % 1;
          for (let y = 1; y < h - 1; y++) {
            const d = Math.abs(y - cy);
            const hw = Math.max(1, Math.round(d * 0.85));
            this._put(buf, Math.round(cx - hw), y, 120, 180, 255);
            this._put(buf, Math.round(cx + hw), y, 120, 180, 255);
            if (y < cy && (y / cy) > p) {
              for (let x = Math.round(cx - hw) + 1; x < Math.round(cx + hw); x++) this._put(buf, x, y, 250, 200, 50);
            }
            if (y > cy && ((h - 1 - y) / cy) < p) {
              for (let x = Math.round(cx - hw) + 1; x < Math.round(cx + hw); x++) this._put(buf, x, y, 250, 200, 50);
            }
          }
          break;
        }

        case 'lasers': {
          for (let i = 0; i < 3; i++) {
            const a = t * (2 + i * 0.7) + i * 2.1;
            const c = hsvToRgb((i * 0.33 + t * 0.1) % 1, 1, 1);
            for (let r = 0; r < w; r += 0.5) {
              this._add(buf, Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), ...c);
            }
          }
          break;
        }

        case 'disco': {
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            if (((x + Math.round(t * 4)) % 2 === 0) && ((y + Math.round(t * 2)) % 2 === 0)) {
              this._put(buf, x, y, ...hsvToRgb(((x * 0.13 + y * 0.17 + t * 0.4) % 1), 0.9, 1));
            }
          }
          break;
        }

        case 'neon_pulse':
        default: {
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const r = Math.hypot(x - cx, y - cy);
            const v = 0.5 + 0.5 * Math.sin(r * 1.1 - t * 4);
            this._put(buf, x, y, ...hsvToRgb((0.55 + r * 0.04 + t * 0.1) % 1, 0.95, v));
          }
          break;
        }
      }
    }

    encodeDdpBase64() {
      const w = this.w, h = this.h;
      const norm = this.brightness / 100.0;
      const scale = this.powered ? (0.008 + 0.992 * Math.pow(norm, 2.2)) : 0.0;
      const out = new Uint8Array(w * h * 3);
      if (scale > 0) {
        const rot = this.rotation % 360;
        const flipX = this.flipX;
        const serp = this.serpentine;
        const srcBuf = this.frame;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const sx = flipX ? (w - 1 - x) : x;
            const sy = y;
            let px, py, pw;
            if (rot === 90) { px = h - 1 - sy; py = sx; pw = h; }
            else if (rot === 180) { px = w - 1 - sx; py = h - 1 - sy; pw = w; }
            else if (rot === 270) { px = sy; py = w - 1 - sx; pw = h; }
            else { px = sx; py = sy; pw = w; }

            const dx = (!serp || (py % 2 === 1)) ? px : (pw - 1 - px);
            const ledIdx = py * pw + dx;
            if (ledIdx >= 0 && ledIdx < w * h) {
              const s = (y * w + x) * 3;
              const d = ledIdx * 3;
              out[d] = (srcBuf[s] * scale) | 0;
              out[d + 1] = (srcBuf[s + 1] * scale) | 0;
              out[d + 2] = (srcBuf[s + 2] * scale) | 0;
            }
          }
        }
      }
      let bin = '';
      for (let i = 0; i < out.length; i++) bin += String.fromCharCode(out[i]);
      return btoa(bin);
    }
  }

  global.PixelEngine = PixelEngine;
  global.ANIMATIONS_META = ANIMATIONS_META;
})(window);
