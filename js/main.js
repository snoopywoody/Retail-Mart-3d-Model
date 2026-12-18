import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { BRANDS, TOUR_STOPS, SPEC_ZONES, CATALOG, MISSIONS } from './data.js';
import { createProductSystem } from './products.js';
import { buildStoreAndWorld } from './store.js';
import { createCharacterSystem } from './characters.js';

// =========================================================================
// 1. PROCEDURAL WEB AUDIO ENGINE
// =========================================================================
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.started = false;
    this.step = 0;
    this.comboLevel = 1;
    this.chords = [
      [220.00, 277.18, 329.63, 415.30],
      [185.00, 220.00, 277.18, 329.63],
      [146.83, 185.00, 220.00, 277.18],
      [164.81, 207.65, 246.94, 329.63]
    ];
    this.scale = [440, 493.88, 554.37, 659.25, 739.99, 880, 987.77, 1108.73];
  }

  init() {
    if (this.started) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.42;
      this.master.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.25;
      this.musicGain.connect(this.master);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.60;
      this.sfxGain.connect(this.master);

      this.started = true;
      this.loop();
    } catch {
      // AudioContext unavailable
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.08);
    }
    return this.muted;
  }

  loop() {
    const tick = () => {
      if (this.ctx && this.ctx.state === 'running' && !this.muted) {
        const now = this.ctx.currentTime;
        const bar = Math.floor(this.step / 8) % this.chords.length;
        const beat = this.step % 8;
        if (beat === 0) this.playChord(this.chords[bar], now, 4.0);
        if (beat === 0 || beat === 3 || beat === 6 || (this.comboLevel >= 3 && beat === 5)) {
          const chord = this.chords[bar];
          this.playPluck(chord[(this.step + beat) % chord.length] * 2, now, 0.048);
        }
        if (this.comboLevel >= 3 && beat % 2 === 0) {
          this.playPulse(now, beat === 0 || beat === 4 ? 0.075 : 0.038);
        }
        this.step++;
      }
      setTimeout(tick, 500);
    };
    tick();
  }

  playChord(freqs, time, dur) {
    freqs.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const filt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f * 0.5, time);
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(720, time);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(0.032, time + 0.65);
      g.gain.exponentialRampToValueAtTime(0.0006, time + dur);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    });
  }

  playPluck(freq, time, vol) {
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(1500, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0005, time + 0.8);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.85);
  }

  playPulse(time, vol) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(105, time);
    osc.frequency.exponentialRampToValueAtTime(46, time + 0.14);
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.18);
  }

  playStep() {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(98 + Math.random() * 20, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.045);
    g.gain.setValueAtTime(0.03, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playJump() {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.14);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playPickup(combo, isGold = false) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const base = this.scale[Math.min(Math.max(0, combo - 1), this.scale.length - 1)];
    const notes = isGold ? [base, base * 1.25, base * 1.5, base * 2] : [base, base * 1.25];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const t = now + i * 0.055;
      osc.type = isGold ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  playFridgeDoor() {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const sz = Math.floor(this.ctx.sampleRate * 0.22);
    const buf = this.ctx.createBuffer(1, sz, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < sz; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / sz);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1500;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.04, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    src.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  playCheckout() {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    [0, 0.11, 0.22].forEach(dt => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2150, now + dt);
      g.gain.setValueAtTime(0.05, now + dt);
      g.gain.exponentialRampToValueAtTime(0.001, now + dt + 0.055);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + dt);
      osc.stop(now + dt + 0.06);
    });
    [440, 554.37, 659.25, 880].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const t = now + 0.34 + i * 0.05;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.7);
    });
  }
}

const audio = new SoundEngine();

let toastTimer = null;
function showToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

function spawnFloat(text, isGold = false) {
  const layer = document.getElementById('float-layer');
  if (!layer) return;
  const el = document.createElement('div');
  el.className = 'float-pts' + (isGold ? ' gold' : '');
  el.textContent = text;
  el.style.left = (48 + Math.random() * 6) + '%';
  el.style.top = '44%';
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1000);
}

function loadBestScore() {
  try {
    return parseInt(localStorage.getItem('mohalla_best_v5') || '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBestScore(val) {
  try {
    localStorage.setItem('mohalla_best_v5', String(val));
  } catch {
    // Storage restricted
  }
}

// =========================================================================
// 2. THREE.JS r160 RENDERER, ROOM ENVIRONMENT & BLOOM COMPOSER
// =========================================================================
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fb8cc);
scene.fog = new THREE.FogExp2(0xd8cbb8, 0.0022);

const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.15, 290);

// Studio PBR Reflections
try {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
} catch {
  // Fallback cleanly if WebGL float textures are unsupported
}

// Architectural Bloom Post-Processing
let composer = null;
let bloomEnabled = false;
try {
  composer = new EffectComposer(renderer);
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  composer.setSize(window.innerWidth, window.innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.22,
    0.40,
    0.88
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  bloomEnabled = true;
} catch {
  composer = null;
  bloomEnabled = false;
}

const bloomBtn = document.getElementById('bloom-btn');
bloomBtn.classList.toggle('active', bloomEnabled);
bloomBtn.addEventListener('click', () => {
  if (!composer) {
    showToast('Bloom post-processing unavailable on this device');
    return;
  }
  bloomEnabled = !bloomEnabled;
  bloomBtn.classList.toggle('active', bloomEnabled);
  showToast(bloomEnabled ? 'Architectural Bloom ON' : 'Architectural Bloom OFF');
});

// =========================================================================
// 3. SMART CART, SCORING & POS RECEIPT SYSTEM
// =========================================================================
const cart = new Map();
let score = 0;
let bestScore = loadBestScore();
let combo = 1;
let comboTimer = 0;
let missionIdx = 0;
let activeTargets = [];
let goldenPick = null;
let readyToCheckout = false;
const COMBO_MAX = 10;
const flyingItems = [];

function updateScoreUI() {
  document.getElementById('score-val').textContent = score.toLocaleString();
  if (score > bestScore) {
    bestScore = score;
    saveBestScore(bestScore);
  }
  document.getElementById('best-val').textContent = bestScore.toLocaleString();
  const cEl = document.getElementById('combo-val');
  cEl.textContent = `x${combo}`;
  cEl.classList.remove('pop');
  void cEl.offsetWidth;
  cEl.classList.add('pop');
  document.getElementById('vip-badge').textContent =
    score >= 6000 ? 'PLATINUM' : score >= 3000 ? 'GOLD' : score >= 1200 ? 'SILVER' : 'BRONZE';
  audio.comboLevel = combo;
}

function addToCart(brandKey, zoneName) {
  const b = BRANDS[brandKey];
  if (!b) return;
  const prev = cart.get(brandKey);
  cart.set(brandKey, { key: brandKey, brand: b, zoneName, qty: prev ? prev.qty + 1 : 1 });
  document.getElementById('receipt-box').style.display = 'none';
  audio.playPickup(Math.min(8, cart.size + 1), b.pl);
  updateCartUI();
  showToast(`Added ${b.name} (₹${b.price}) to Smart Cart`);
}

function updateCartUI() {
  const list = document.getElementById('cart-items');
  let count = 0;
  let sub = 0;
  let weightedMargin = 0;

  cart.forEach(item => {
    count += item.qty;
    const lineVal = item.brand.price * item.qty;
    sub += lineVal;
    weightedMargin += lineVal * item.brand.margin;
  });

  document.getElementById('cart-count').textContent = String(count);
  const disc = Math.round(sub * 0.03);
  const total = sub - disc;
  const avgMargin = sub > 0 ? (weightedMargin / sub).toFixed(1) : '0';

  document.getElementById('bill-sub').textContent = '₹' + sub;
  document.getElementById('bill-disc').textContent = '-₹' + disc;
  document.getElementById('bill-margin').textContent = avgMargin + '%';
  document.getElementById('bill-total').textContent = '₹' + total;

  if (count === 0) {
    list.innerHTML =
      '<div class="cart-empty">Your basket is empty.<br><br>Click any product on shelves, coolers, produce crates, or bakery rack to inspect and add it.</div>';
    return;
  }

  list.innerHTML = '';
  cart.forEach(item => {
    const row = document.createElement('div');
    row.className = 'cart-row';
    row.innerHTML = `
      <div>
        <div class="cr-name">${item.brand.name} · ${item.brand.sub}</div>
        <div class="cr-sub">₹${item.brand.price} · ${item.brand.margin}% margin · ${item.zoneName}</div>
      </div>
      <div class="cr-qty">
        <button class="q-btn" data-act="dec" data-k="${item.key}">−</button>
        <span>${item.qty}</span>
        <button class="q-btn" data-act="inc" data-k="${item.key}">+</button>
      </div>`;
    list.appendChild(row);
  });

  list.querySelectorAll('.q-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const it = cart.get(btn.dataset.k);
      if (!it) return;
      if (btn.dataset.act === 'inc') {
        it.qty++;
      } else {
        it.qty--;
        if (it.qty <= 0) cart.delete(btn.dataset.k);
      }
      updateCartUI();
    });
  });
}

document.getElementById('cart-btn').addEventListener('click', () => {
  document.getElementById('cart-drawer').classList.add('open');
});
document.getElementById('cart-close').addEventListener('click', () => {
  document.getElementById('cart-drawer').classList.remove('open');
});
document.getElementById('pos-checkout-btn').addEventListener('click', () => {
  if (cart.size === 0) {
    showToast('Add products to cart first!');
    return;
  }
  const lines = [
    'MOHALLA MART 2.0 · KANDIVALI',
    'GSTIN: 27AABCM1234F1Z5',
    '--------------------------------'
  ];
  let sub = 0;
  cart.forEach(it => {
    const lt = it.brand.price * it.qty;
    sub += lt;
    lines.push(`${it.qty}x ${it.brand.name.slice(0, 14).padEnd(14)} ₹${lt}`);
  });
  const disc = Math.round(sub * 0.03);
  const net = sub - disc;
  lines.push(
    '--------------------------------',
    `Parivar Club 3% Off:   -₹${disc}`,
    `TOTAL PAID (UPI):       ₹${net}`,
    'Dekho · Chuno · Bharosa Karo!'
  );
  const rb = document.getElementById('receipt-box');
  rb.textContent = lines.join('\n');
  rb.style.display = 'block';
  audio.playCheckout();
  score += net;
  updateScoreUI();
  showToast(`POS Receipt Generated · +${net} VIP PTS!`);
  cart.clear();
  updateCartUI();
});

// =========================================================================
// 4. BUILD PRODUCTS, STORE WORLD & RIGGED 3D CHARACTERS
// =========================================================================
const productSys = createProductSystem(scene, renderer, addToCart, showToast);
const world = buildStoreAndWorld(scene, renderer, productSys);
const charSys = createCharacterSystem(scene, showToast);

charSys.loadAllCharacters().catch(() => {
  showToast('Running in offline character fallback mode');
});

document.getElementById('glb-btn').addEventListener('click', () => {
  document.getElementById('glb-input').click();
});
document.getElementById('glb-input').addEventListener('change', e => {
  const file = e.target.files?.[0];
  if (file) {
    charSys.swapPlayerGLB(file);
    e.target.value = '';
  }
});

// =========================================================================
// 5. SPEC PINS, FOOTFALL HEATMAP & VIP MISSIONS
// =========================================================================
const specLayer = document.getElementById('spec-layer');
const specPinEls = SPEC_ZONES.map(z => {
  const el = document.createElement('div');
  el.className = 'spec-pin';
  el.style.display = 'none';
  el.innerHTML = `<strong>${z.title}</strong><br>${z.info}`;
  specLayer.appendChild(el);
  return { ...z, el };
});

let specMode = false;
let heatMode = false;

document.getElementById('spec-btn').addEventListener('click', () => {
  specMode = !specMode;
  world.specGrid.visible = specMode;
  document.getElementById('spec-btn').classList.toggle('active', specMode);
  specPinEls.forEach(p => {
    p.el.style.display = specMode ? 'block' : 'none';
  });
});

document.getElementById('heat-btn').addEventListener('click', () => {
  heatMode = !heatMode;
  world.heatGroup.visible = heatMode;
  document.getElementById('heat-btn').classList.toggle('active', heatMode);
  document.getElementById('heat-legend').classList.toggle('show', heatMode);
  showToast(heatMode ? 'Retail Footfall Heatmap ON' : 'Retail Footfall Heatmap OFF');
});

document.getElementById('mission-toggle').addEventListener('click', () => {
  document.getElementById('mission-card').classList.toggle('collapsed');
});

function createFloorRing(x, z, col = 0xd4a853) {
  const r = new THREE.Mesh(
    new THREE.RingGeometry(0.66, 0.80, 28),
    new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.82 })
  );
  r.rotation.x = -Math.PI / 2;
  r.position.set(x, 0.03, z);
  scene.add(r);
  return r;
}

const checkoutRing = createFloorRing(5.5, -8.2, 0x34d399);
checkoutRing.visible = false;

function startMission(idx) {
  activeTargets.forEach(t => scene.remove(t.ring));
  if (goldenPick) scene.remove(goldenPick.ring);

  const basket = charSys.getPlayerBasket();
  if (basket) {
    while (basket.children.length > 1) basket.remove(basket.children[1]);
  }

  const m = MISSIONS[idx % MISSIONS.length];
  document.getElementById('mission-label').textContent = `VIP RUN #${idx + 1}`;
  document.getElementById('mission-title').textContent = m.title;

  activeTargets = m.items.map(id => {
    const item = CATALOG.find(c => c.id === id);
    return { item, done: false, ring: createFloorRing(item.x, item.z, item.color) };
  });

  const others = CATALOG.filter(c => !m.items.includes(c.id));
  const gItem = others[Math.floor(Math.random() * others.length)];
  goldenPick = { item: gItem, taken: false, ring: createFloorRing(gItem.x, gItem.z, 0xfde047) };

  readyToCheckout = false;
  checkoutRing.visible = false;
  renderMissionUI();
  updateScoreUI();
}

function renderMissionUI() {
  const ul = document.getElementById('mission-list');
  ul.innerHTML = '';
  activeTargets.forEach(t => {
    const hex = '#' + t.item.color.toString(16).padStart(6, '0');
    const li = document.createElement('li');
    li.className = 'mission-item' + (t.done ? ' done' : '');
    li.innerHTML = `
      <span class="item-dot" style="background:${t.done ? '#34d399' : hex}"></span>
      <span>${t.item.name}</span>
      <span class="item-zone">${t.item.zone}</span>`;
    ul.appendChild(li);
  });

  if (readyToCheckout) {
    const li = document.createElement('li');
    li.className = 'mission-item';
    li.style.color = '#34d399';
    li.style.fontWeight = '700';
    li.innerHTML = `
      <span class="item-dot" style="background:#34d399"></span>
      <span>Checkout at A1 POS</span>
      <span class="item-zone">A1</span>`;
    ul.appendChild(li);
  }
}

function pickItem(target, isGold = false) {
  combo = Math.min(8, combo + 1);
  comboTimer = COMBO_MAX;
  const pts = (isGold ? 450 : 150) * combo;
  score += pts;

  audio.playPickup(combo, isGold);
  spawnFloat(isGold ? `★ GOLDEN PICK +${pts}` : `+${pts} PTS (x${combo})`, isGold);
  if (target.item.bk) addToCart(target.item.bk, target.item.zone);

  const fly = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.28, 0.28),
    new THREE.MeshBasicMaterial({ color: isGold ? 0xfde047 : target.item.color })
  );
  fly.position.set(target.item.x, target.item.y, target.item.z);
  scene.add(fly);
  flyingItems.push({ mesh: fly, t: 0, start: fly.position.clone(), color: target.item.color });

  if (isGold) {
    target.taken = true;
    target.ring.visible = false;
  } else {
    target.done = true;
    target.ring.visible = false;
    if (activeTargets.every(t => t.done)) {
      readyToCheckout = true;
      checkoutRing.visible = true;
      showToast('Basket full — head to A1 Billing POS!');
    }
  }
  renderMissionUI();
  updateScoreUI();
}

function completeCheckout() {
  const bonus = 400 * combo;
  score += bonus;
  comboTimer = COMBO_MAX;
  audio.playCheckout();
  spawnFloat(`CHECKOUT +${bonus}`, true);
  showToast(`VIP Run #${missionIdx + 1} Complete!`);
  updateScoreUI();
  missionIdx++;
  startMission(missionIdx);
}

// =========================================================================
// 6. CAMERAS, GSAP RETAIL TOUR, RAYCASTER & CONTROLS
// =========================================================================
const player = { x: 17, y: 0, z: -2.8, vy: 0, yaw: 0, pitch: -0.05, onGround: true, stepTimer: 0 };
const smoothCamPos = new THREE.Vector3(38, 36, 18);
const smoothLookAt = new THREE.Vector3(15, 2, -19);
const projVec = new THREE.Vector3();
const tempVec = new THREE.Vector3();
const tempCamTarget = new THREE.Vector3();
const tempLookTarget = new THREE.Vector3();

let camMode = 'drone';
let droneAngle = 0.56;
let droneDist = 48;
let gameStarted = false;
let tourActive = false;
let isDragging = false;
let lastMX = 0;
let lastMY = 0;
let pointerDownPos = { x: 0, y: 0 };
let hoveredSKU = null;

function setCameraMode(mode) {
  tourActive = false;
  camMode = mode;
  document.querySelectorAll('.tour-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.cam-btn').forEach(b => b.classList.toggle('active', b.dataset.cam === mode));
  world.ceilingGroup.visible = mode !== 'drone';
  document.getElementById('crosshair').classList.toggle('show', mode === '1st' && gameStarted);
}

document.querySelectorAll('.cam-btn').forEach(b => {
  b.addEventListener('click', () => setCameraMode(b.dataset.cam));
});

document.querySelectorAll('.tour-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const stop = TOUR_STOPS[btn.dataset.tour];
    if (!stop) return;
    document.querySelectorAll('.tour-btn').forEach(b => b.classList.toggle('active', b === btn));
    if (btn.dataset.tour === 'overview') {
      tourActive = false;
      setCameraMode('drone');
      showToast(stop.toast);
      return;
    }
    tourActive = true;
    world.ceilingGroup.visible = true;
    document.querySelectorAll('.cam-btn').forEach(b => b.classList.remove('active'));
    showToast(stop.toast);

    if (window.gsap) {
      window.gsap.killTweensOf(smoothCamPos);
      window.gsap.killTweensOf(smoothLookAt);
      window.gsap.to(smoothCamPos, { x: stop.pos[0], y: stop.pos[1], z: stop.pos[2], duration: 1.35, ease: 'power3.inOut' });
      window.gsap.to(smoothLookAt, { x: stop.look[0], y: stop.look[1], z: stop.look[2], duration: 1.35, ease: 'power3.inOut' });
    } else {
      smoothCamPos.set(...stop.pos);
      smoothLookAt.set(...stop.look);
    }
  });
});

const keys = {};
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Escape') {
    productSys.closeInspector();
    document.getElementById('cart-drawer').classList.remove('open');
    return;
  }
  if (!gameStarted || productSys.isInspectorOpen()) return;
  if (e.code === 'Digit1') setCameraMode('1st');
  if (e.code === 'Digit2') setCameraMode('3rd');
  if (e.code === 'Digit3') setCameraMode('drone');
  if (e.code === 'Space' && player.onGround) {
    player.vy = 12.2;
    player.onGround = false;
    audio.playJump();
  }
  if (e.code === 'KeyE') tryInteract();
});
window.addEventListener('keyup', e => {
  keys[e.code] = false;
});

const raycaster = new THREE.Raycaster();
const mouseNDC = new THREE.Vector2();
const hoverTooltip = document.getElementById('hover-tooltip');

function raycastSKU(clientX, clientY) {
  mouseNDC.x = (clientX / window.innerWidth) * 2 - 1;
  mouseNDC.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouseNDC, camera);
  const hits = raycaster.intersectObjects(productSys.interactiveProducts, false);
  if (hits.length > 0 && hits[0].distance < 48) {
    const hit = hits[0];
    if (hit.instanceId !== undefined && hit.object.userData.instanceSKUs) {
      return hit.object.userData.instanceSKUs[hit.instanceId] || hit.object.userData.sku || null;
    }
    return hit.object.userData.sku || null;
  }
  return null;
}

canvas.addEventListener('mousedown', e => {
  if (!gameStarted || productSys.isInspectorOpen()) return;
  isDragging = true;
  lastMX = e.clientX;
  lastMY = e.clientY;
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

window.addEventListener('mouseup', e => {
  if (isDragging && gameStarted && !productSys.isInspectorOpen()) {
    const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    if (moved < 6) {
      const clickedSKU = hoveredSKU || raycastSKU(e.clientX, e.clientY);
      if (clickedSKU) productSys.openInspector(clickedSKU);
    }
  }
  isDragging = false;
});

window.addEventListener('mousemove', e => {
  if (!gameStarted || productSys.isInspectorOpen()) return;
  if (isDragging) {
    const dx = e.clientX - lastMX;
    const dy = e.clientY - lastMY;
    lastMX = e.clientX;
    lastMY = e.clientY;
    if (tourActive) {
      tourActive = false;
      setCameraMode('3rd');
    }
    if (camMode === 'drone') {
      droneAngle -= dx * 0.0055;
    } else {
      player.yaw -= dx * 0.005;
      player.pitch = Math.max(-0.6, Math.min(0.5, player.pitch - dy * 0.0038));
    }
    hoverTooltip.classList.remove('show');
    return;
  }

  const sku = raycastSKU(e.clientX, e.clientY);
  if (sku) {
    hoveredSKU = sku;
    const b = BRANDS[sku.brandKey] || BRANDS.mohalla;
    document.getElementById('ht-brand').textContent = b.pl ? `★ ${b.name}` : b.name;
    document.getElementById('ht-name').textContent = b.sub;
    document.getElementById('ht-mrp').textContent = `₹${b.price} · ${b.margin}% margin`;
    document.getElementById('ht-zone').textContent = sku.zoneName.split('·')[0];
    hoverTooltip.style.left = Math.min(e.clientX, window.innerWidth - 220) + 'px';
    hoverTooltip.style.top = Math.max(80, e.clientY) + 'px';
    hoverTooltip.classList.add('show');
    canvas.classList.add('hovering-sku');
    document.getElementById('crosshair').classList.add('active');
  } else {
    hoveredSKU = null;
    hoverTooltip.classList.remove('show');
    canvas.classList.remove('hovering-sku');
    document.getElementById('crosshair').classList.remove('active');
  }
});

canvas.addEventListener(
  'wheel',
  e => {
    if (camMode === 'drone' && gameStarted && !productSys.isInspectorOpen()) {
      droneDist = Math.max(22, Math.min(72, droneDist + e.deltaY * 0.028));
    }
  },
  { passive: true }
);

document.getElementById('action-prompt').addEventListener('click', () => {
  if (gameStarted) tryInteract();
});

// Mobile Touch Controls + Tap-to-Inspect SKU
const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
let joyX = 0;
let joyY = 0;

if (isTouch) {
  document.getElementById('touch-controls').classList.add('enabled');
  const jz = document.getElementById('joy-zone');
  const jk = document.getElementById('joy-knob');
  let ja = false;

  const updateJoy = t => {
    const r = jz.getBoundingClientRect();
    let dx = t.clientX - (r.left + r.width / 2);
    let dy = t.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    const mr = r.width / 2 - 20;
    if (d > mr) {
      dx = (dx / d) * mr;
      dy = (dy / d) * mr;
    }
    jk.style.transform = `translate(${dx}px,${dy}px)`;
    joyX = dx / mr;
    joyY = dy / mr;
  };

  jz.addEventListener('touchstart', e => { ja = true; updateJoy(e.touches[0]); }, { passive: true });
  jz.addEventListener('touchmove', e => { if (ja) updateJoy(e.touches[0]); }, { passive: true });
  jz.addEventListener('touchend', () => { ja = false; joyX = 0; joyY = 0; jk.style.transform = ''; });

  document.getElementById('t-jump').addEventListener('touchstart', () => {
    if (player.onGround) {
      player.vy = 12.2;
      player.onGround = false;
      audio.playJump();
    }
  }, { passive: true });

  document.getElementById('t-grab').addEventListener('touchstart', () => tryInteract(), { passive: true });

  canvas.addEventListener('touchend', e => {
    if (!gameStarted || productSys.isInspectorOpen() || !e.changedTouches.length) return;
    const t = e.changedTouches[0];
    const tappedSKU = raycastSKU(t.clientX, t.clientY);
    if (tappedSKU) productSys.openInspector(tappedSKU);
  }, { passive: true });
}

function enterStore(mode) {
  audio.init();
  if (audio.ctx?.state === 'suspended') audio.ctx.resume();
  gameStarted = true;
  document.getElementById('start-overlay').classList.add('hidden');
  document.getElementById('hud').classList.add('visible');
  setCameraMode(mode);
  startMission(0);
}

document.getElementById('enter-drone-btn').addEventListener('click', () => enterStore('drone'));
document.getElementById('enter-store-btn').addEventListener('click', () => enterStore('3rd'));
document.getElementById('audio-btn').addEventListener('click', () => {
  audio.init();
  document.getElementById('audio-btn').textContent = audio.toggleMute() ? '🔇' : '🔊';
});

let nearestAction = null;
function checkNearbyInteractables() {
  nearestAction = null;
  for (const t of activeTargets) {
    if (!t.done && Math.hypot(player.x - t.item.x, player.z - t.item.z) < 4.2) {
      nearestAction = { type: 'item', target: t, label: `Grab ${t.item.name} · ${t.item.zone}` };
      break;
    }
  }
  if (!nearestAction && goldenPick && !goldenPick.taken && Math.hypot(player.x - goldenPick.item.x, player.z - goldenPick.item.z) < 4.2) {
    nearestAction = { type: 'gold', target: goldenPick, label: `★ Golden Pick: ${goldenPick.item.name}` };
  }
  if (!nearestAction && readyToCheckout && Math.hypot(player.x - 5.5, player.z - -8.2) < 4.6) {
    nearestAction = { type: 'checkout', label: 'Scan & Checkout · A1 POS' };
  }

  const promptEl = document.getElementById('action-prompt');
  if (nearestAction) {
    document.getElementById('action-text').textContent = nearestAction.label;
    promptEl.classList.add('show');
  } else {
    promptEl.classList.remove('show');
  }
}

function tryInteract() {
  if (!nearestAction) return;
  if (nearestAction.type === 'item') pickItem(nearestAction.target, false);
  else if (nearestAction.type === 'gold') pickItem(nearestAction.target, true);
  else if (nearestAction.type === 'checkout') completeCheckout();
}

// =========================================================================
// 7. COLLISIONS & MAIN RENDER LOOP
// =========================================================================
function resolveCollisions(nx, nz, radius = 0.65) {
  let x = Math.max(-22, Math.min(52, nx));
  let z = Math.max(-47, Math.min(39, nz));

  for (let iter = 0; iter < 4; iter++) {
    for (const c of world.colliders) {
      if (x + radius > c.minX && x - radius < c.maxX && z + radius > c.minZ && z - radius < c.maxZ) {
        const dl = Math.abs(x + radius - c.minX);
        const dr = Math.abs(c.maxX - (x - radius));
        const df = Math.abs(z + radius - c.minZ);
        const db = Math.abs(c.maxZ - (z - radius));
        const m = Math.min(dl, dr, df, db);
        if (m === dl) x = c.minX - radius;
        else if (m === dr) x = c.maxX + radius;
        else if (m === df) z = c.minZ - radius;
        else z = c.maxZ + radius;
      }
    }

    for (const n of charSys.npcs) {
      const dx = x - n.x;
      const dz = z - n.z;
      const d = Math.hypot(dx, dz);
      const sep = radius + 0.85;
      if (d < sep && d > 0.001) {
        x += (dx / d) * (sep - d);
        z += (dz / d) * (sep - d);
      }
    }

    for (const v of world.vehicles) {
      const vx = v.mesh.position.x;
      const vz = v.z;
      if (x + radius > vx - v.halfLen && x - radius < vx + v.halfLen && z + radius > vz - v.halfWid && z - radius < vz + v.halfWid) {
        z = Math.abs(z + radius - (vz - v.halfWid)) < Math.abs(vz + v.halfWid - (z - radius))
          ? vz - v.halfWid - radius
          : vz + v.halfWid + radius;
      }
    }
  }
  return { x, z };
}

const clock = new THREE.Clock();

function renderFrame() {
  if (bloomEnabled && composer) composer.render();
  else renderer.render(scene, camera);
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  productSys.renderInspector(dt);

  // Moving 2-lane street traffic & open chiller mist
  world.vehicles.forEach(v => {
    v.mesh.position.x += v.dir * v.speed * dt;
    v.wheels.forEach(w => { w.rotation.y += v.dir * v.speed * dt * 0.8; });
    if (v.dir > 0 && v.mesh.position.x > 115) v.mesh.position.x = -85;
    if (v.dir < 0 && v.mesh.position.x < -85) v.mesh.position.x = 115;
  });
  world.mistParticles.forEach(mp => {
    mp.mesh.position.y = mp.baseY - ((t * 0.5 + mp.phase) % 1.3);
  });

  // Flying picked items arcing into the player's basket
  for (let i = flyingItems.length - 1; i >= 0; i--) {
    const f = flyingItems[i];
    f.t += dt * 3.4;
    tempVec.set(player.x, player.y + 2.6, player.z);
    f.mesh.position.lerpVectors(f.start, tempVec, Math.min(1, f.t));
    f.mesh.position.y += Math.sin(Math.min(1, f.t) * Math.PI) * 1.4;
    if (f.t >= 1) {
      const basket = charSys.getPlayerBasket();
      if (basket) {
        const idx = basket.children.length - 1;
        const mini = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 0.2, 0.2),
          new THREE.MeshStandardMaterial({ color: f.color, roughness: 0.6 })
        );
        mini.position.set(-0.14 + (idx % 2) * 0.28, 0.24, -0.18 + Math.floor(idx / 2) * 0.28);
        basket.add(mini);
      }
      scene.remove(f.mesh);
      flyingItems.splice(i, 1);
    }
  }

  // Proximity-hinged cooler glass doors
  world.fridgeDoors.forEach(fd => {
    const near = gameStarted && Math.hypot(player.x - fd.cx, player.z - fd.cz) < 4.8;
    fd.angle += ((near ? -1.2 : 0) - fd.angle) * Math.min(1, dt * 6);
    fd.pivot.rotation.y = fd.angle;
    if (near && !fd.wasOpen) audio.playFridgeDoor();
    fd.wasOpen = near;
  });

  // 3D-to-2D MBA SPEC pin projection
  if (specMode) {
    specPinEls.forEach(p => {
      projVec.set(p.x, p.y, p.z).project(camera);
      if (projVec.z < 1) {
        p.el.style.display = 'block';
        p.el.style.left = ((projVec.x * 0.5 + 0.5) * window.innerWidth) + 'px';
        p.el.style.top = ((-projVec.y * 0.5 + 0.5) * window.innerHeight) + 'px';
      } else {
        p.el.style.display = 'none';
      }
    });
  }

  // Opening title screen orbit
  if (!gameStarted) {
    charSys.updateCharacters(dt, player, false, false, 'drone', false);
    world.ceilingGroup.visible = false;
    const a = 0.55 + Math.sin(t * 0.14) * 0.35;
    camera.position.set(15 + Math.sin(a) * 38, 36, -19 + Math.cos(a) * 38);
    camera.lookAt(15, 1.5, -19);
    renderFrame();
    return;
  }

  // Combo decay
  if (combo > 1) {
    comboTimer -= dt;
    if (comboTimer <= 0) {
      combo = 1;
      comboTimer = 0;
      updateScoreUI();
    }
  }
  document.getElementById('combo-bar').style.width =
    (combo > 1 ? (comboTimer / COMBO_MAX) * 100 : 0) + '%';

  // Player movement
  let moveF = 0;
  let moveR = 0;
  if (!productSys.isInspectorOpen()) {
    if (keys['KeyW'] || keys['ArrowUp']) moveF += 1;
    if (keys['KeyS'] || keys['ArrowDown']) moveF -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) moveR += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) moveR -= 1;
    if (isTouch) {
      moveF -= joyY;
      moveR += joyX;
    }
  }

  const sprinting = !!(keys['ShiftLeft'] || keys['ShiftRight']);
  const speed = sprinting ? 12.6 : 7.8;
  const len = Math.hypot(moveF, moveR);
  const moving = len > 0.05;

  if (moving) {
    if (tourActive) {
      tourActive = false;
      setCameraMode('3rd');
    }
    moveF /= Math.max(1, len);
    moveR /= Math.max(1, len);
    const refYaw = camMode === 'drone' ? droneAngle : player.yaw;
    const dx = (-Math.sin(refYaw) * moveF + Math.cos(refYaw) * moveR) * speed * dt;
    const dz = (-Math.cos(refYaw) * moveF - Math.sin(refYaw) * moveR) * speed * dt;
    if (camMode === 'drone') player.yaw = Math.atan2(-dx, -dz);

    const steps = sprinting ? 2 : 1;
    for (let s = 0; s < steps; s++) {
      const r = resolveCollisions(player.x + dx / steps, player.z + dz / steps);
      player.x = r.x;
      player.z = r.z;
    }

    if (player.onGround) {
      player.stepTimer -= dt * (sprinting ? 1.45 : 1);
      if (player.stepTimer <= 0) {
        audio.playStep();
        player.stepTimer = 0.36;
      }
    }
  }

  player.vy -= 32 * dt;
  player.y += player.vy * dt;
  if (player.y <= 0) {
    player.y = 0;
    player.vy = 0;
    player.onGround = true;
  }

  // Update rigged characters + proximity NPC subtitles
  const closestNPC = charSys.updateCharacters(
    dt,
    player,
    moving && player.onGround,
    sprinting,
    camMode,
    gameStarted
  );
  const subPill = document.getElementById('subtitle-pill');
  if (closestNPC && camMode !== 'drone' && !tourActive) {
    document.getElementById('sub-speaker').textContent = closestNPC.name;
    document.getElementById('sub-line').textContent =
      `"${closestNPC.lines[Math.floor(t / 7) % closestNPC.lines.length]}"`;
    subPill.classList.add('show');
  } else {
    subPill.classList.remove('show');
  }

  // Camera modes
  if (tourActive) {
    camera.position.copy(smoothCamPos);
    camera.lookAt(smoothLookAt);
  } else if (camMode === '1st') {
    const bob = moving && player.onGround ? Math.sin(t * (sprinting ? 13 : 9)) * 0.08 : 0;
    camera.position.set(player.x, player.y + 5.28 + bob, player.z);
    camera.lookAt(
      player.x - Math.sin(player.yaw) * 10,
      player.y + 5.28 + Math.sin(player.pitch) * 10,
      player.z - Math.cos(player.yaw) * 10
    );
  } else if (camMode === '3rd') {
    tempCamTarget.set(
      player.x + Math.sin(player.yaw) * 7.4,
      player.y + 6 - player.pitch * 2,
      player.z + Math.cos(player.yaw) * 7.4
    );
    tempLookTarget.set(
      player.x - Math.sin(player.yaw) * 4,
      player.y + 3.8,
      player.z - Math.cos(player.yaw) * 4
    );
    smoothCamPos.lerp(tempCamTarget, Math.min(1, dt * 7.5));
    smoothLookAt.lerp(tempLookTarget, Math.min(1, dt * 9));
    camera.position.copy(smoothCamPos);
    camera.lookAt(smoothLookAt);
  } else {
    tempCamTarget.set(
      15 + Math.sin(droneAngle) * droneDist * 0.78,
      droneDist * 0.82,
      -19 + Math.cos(droneAngle) * droneDist * 0.78
    );
    tempLookTarget.set(15, 1.5, -19);
    smoothCamPos.lerp(tempCamTarget, Math.min(1, dt * 5));
    smoothLookAt.lerp(tempLookTarget, Math.min(1, dt * 6));
    camera.position.copy(smoothCamPos);
    camera.lookAt(smoothLookAt);
  }

  checkNearbyInteractables();
  renderFrame();
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (composer) composer.setSize(window.innerWidth, window.innerHeight);
});

animate();
