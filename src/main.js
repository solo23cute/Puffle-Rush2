import './style.css';
import * as THREE from 'three';
import { World } from './world.js';
import { Particles } from './particles.js';
import { Game } from './game.js';
import { UI } from './ui.js';
import { AudioEngine } from './audio.js';
import { Save, currentSeason } from './save.js';
import { softCircleTexture } from './shapes.js';
import { getSpecies, getTrail, getBoard, BIOMES } from './catalog.js';
import { cosmosGalaxyBiome, COSMOS_COUNTS, cosmosWorld, cosmosDish } from './armyverse-cosmos.js';

// Each of the 100 Armyverse galaxies is a playable realm; each owns 100 generated worlds.
export const ARMYVERSE_GALAXY_REALMS = Array.from({ length: COSMOS_COUNTS.galaxies }, (_, i) => cosmosGalaxyBiome(i + 1));
BIOMES.push(...ARMYVERSE_GALAXY_REALMS);

/* ── mobile only ──────────────────────────────────────────────── */
// This game ships as a phone/tablet experience. A browser with a fine
// pointer (mouse/trackpad) and no touch gets a notice instead of the game,
// and the module stops here so nothing is downloaded, rendered or saved.
const isMobile =
  window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
// Preview escape hatch: ?desktop=1 loads the game in a desktop browser.
const desktopPreview = new URLSearchParams(window.location.search).get('desktop') === '1';

if (!isMobile && !desktopPreview) {
  document.getElementById('app').innerHTML = `
    <div class="mobile-only">
      <div class="mobile-only-card">
        <div class="mobile-only-kicker">Mobile only</div>
        <h1>Sprite Hollows<span>Puffles Rush</span></h1>
        <p>This game is made for phones and tablets. Open it on a mobile device, or install the Android app.</p>
      </div>
    </div>`;
  await new Promise(() => {}); // suspend the module: never boot the game
}

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
// Neutral tone mapping rolls off hot highlights on bright pastel scenes
// without shifting hues, which keeps the look clean instead of blown-out.
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(BIOMES[0].fog, 62, 185);
scene.background = new THREE.Color(0xffd6ea);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 900);

/* ── textures ─────────────────────────────────────────────────── */
const texLoader = new THREE.TextureLoader();
const [skyTex, coinTex, sparkleTex] = await Promise.all([
  texLoader.loadAsync('/assets/sky-islands.webp'),
  texLoader.loadAsync('/assets/star-coin.webp'),
  texLoader.loadAsync('/assets/sparkle.webp'),
]);
for (const tex of [skyTex, coinTex, sparkleTex]) tex.colorSpace = THREE.SRGBColorSpace;

/* ── sky dome ─────────────────────────────────────────────────── */
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(420, 48, 32),
  // the sky is painted art: keep it out of tone mapping so it stays true to the texture
  new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })
);
scene.add(sky);

/* ── lights ───────────────────────────────────────────────────── */
scene.add(new THREE.HemisphereLight(0xffffff, 0xa9b0d8, 1.9));
scene.add(new THREE.AmbientLight(0xfff4fb, 0.34));

const sun = new THREE.DirectionalLight(0xfff6e8, 2.15);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -16;
sun.shadow.camera.right = 16;
sun.shadow.camera.top = 16;
sun.shadow.camera.bottom = -16;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 60;
sun.shadow.bias = -0.0009;
sun.shadow.normalBias = 0.03;
scene.add(sun);
scene.add(sun.target);

/* ── systems ──────────────────────────────────────────────────── */
const save = new Save();
save.recordDayPlayed();
const ui = new UI();
ui.setSave(save);

const dotTex = softCircleTexture(128, 0.82);
const world = new World(scene, {
  sky: skyTex,
  coin: coinTex,
  sparkle: sparkleTex,
  dot: dotTex,
  camera,
});
const particles = new Particles(scene, dotTex, 1200);
const audio = new AudioEngine();

const setBiomeTheme = (biome) => {
  sky.material.color.set(biome.sky);
  scene.fog.color.set(biome.fog);
};

/** Apply time-of-day lighting. */
const applyTimeOfDay = (tod) => {
  if (tod === 'sunset') {
    sun.color.set(0xffa060);
    sun.intensity = 1.6;
    scene.fog.color.set(0xffd0a0);
    sky.material.color.set(0xffb080);
  } else if (tod === 'night') {
    sun.color.set(0x8090ff);
    sun.intensity = 0.6;
    scene.fog.color.set(0x1a1a3a);
    sky.material.color.set(0x1a1a3a);
    scene.background.set(0x0a0a2a);
  } else {
    sun.color.set(0xfff6e8);
    sun.intensity = 2.15;
  }
};

// apply seasonal theme to the sky on boot
const season = currentSeason();
if (season) {
  sky.material.color.set(season.sky);
  scene.fog.color.set(season.fog);
}

// apply time of day
applyTimeOfDay(save.d.timeOfDay || 'day');

/* ── control style ────────────────────────────────────────────── */
let tiltListener = null;
let tiltSign = 0;
const stopTilt = () => {
  if (tiltListener) window.removeEventListener('deviceorientation', tiltListener);
  tiltListener = null;
  tiltSign = 0;
};

// Tilt is discrete like a swipe: crossing the dead zone shifts one lane.
const startTilt = () => {
  stopTilt();
  const onTilt = (e) => {
    if (game.state !== 'playing') {
      tiltSign = 0;
      return;
    }
    const gamma = e.gamma || 0;
    const sign = Math.abs(gamma) < 11 ? 0 : gamma < 0 ? -1 : 1;
    if (sign === tiltSign) return;
    tiltSign = sign;
    if (sign) game.changeLane(sign);
  };
  tiltListener = onTilt;
  window.addEventListener('deviceorientation', onTilt);
};

const applyControlMode = (mode = save.d.controlMode || 'drag') => {
  ui.el.hud.dataset.control = mode;
  if (mode === 'tilt') {
    startTilt();
  } else {
    stopTilt();
    game.setSteer('left', false);
    game.setSteer('right', false);
  }
};

const game = new Game({
  scene,
  camera,
  renderer,
  world,
  particles,
  audio,
  ui,
  save,
  onBiome: setBiomeTheme,
  keyboard: desktopPreview,
});

applyControlMode(save.d.controlMode || 'drag');

/* ── wiring ───────────────────────────────────────────────────── */
ui.handlers.play = () => game.start();
ui.handlers.again = () => game.start();
ui.handlers.home = () => game.home();
ui.handlers.revive = () => game.revive();
ui.handlers.resume = () => game.togglePause();
ui.handlers.quit = () => game.quitRun();
ui.handlers.jump = () => {
  audio.init();
  game.requestJump();
};
ui.handlers.slide = () => {
  audio.init();
  game.requestSlide();
};
ui.handlers.dive = () => {
  audio.init();
  game.requestSlide();
};
ui.handlers.board = () => {
  audio.init();
  game.deployBoard();
};
ui.handlers.left = (on) => game.setSteer('left', on);
ui.handlers.right = (on) => game.setSteer('right', on);

ui.handlers.openPanel = (tab = 'characters') => {
  audio.init();
  ui.detail = null;
  ui.openPanel(tab);
};
ui.handlers.closePanel = () => {
  ui.closePanel();
  ui.showTitle(game.titleState());
};

ui.handlers.team = (id) => {
  const ok = save.toggleTeam(id);
  if (ok) game.buildPets();
  return ok;
};

ui.handlers.startRealm = (i) => {
  save.d.startRealm = i;
  const realm = BIOMES[i];
  if (realm?.galaxyId) {
    save.d.cosmosGalaxyId = realm.galaxyId;
    save.d.startWorldId = realm.worldStart;
    save.d.cosmosDishId = cosmosWorld(realm.worldStart).dishId;
  }
  save.persist();
  ui.toast('PORTAL ALIGNED', 'good');
  ui.showTitle(game.titleState());
};

ui.handlers.cosmosBloodline = (bloodlineId) => {
  const id = `cosmos.${bloodlineId}`;
  const item = getSpecies(id);
  if (!save.d.species.includes(id)) save.d.species.push(id);
  save.d.selectedSpecies = id;
  save.persist();
  game.setSpecies(id);
  game.buildPets();
  ui.closePanel();
  ui.showTitle(game.titleState());
  ui.toast(`${item.name.toUpperCase()} DISCOVERED`, 'good');
};

ui.handlers.featured = (id) => {
  const item = getSpecies(id);
  if (save.owns('species', id)) {
    save.select('species', id);
  } else if (save.buy('species', item)) {
    audio.init();
    audio.play('coin', 1.15, 1);
    ui.toast(`${item.name.toUpperCase()} EQUIPPED`, 'good');
  } else {
    ui.detail = id;
    ui.openPanel('characters');
    return;
  }
  ui.featuredSpecies = item;
  game.setSpecies(id);
  game.buildPets();
  ui.refreshWallet(save.d);
  ui.showTitle(game.titleState());
};

ui.handlers.gift = () => {
  const reward = save.claimGift();
  if (!reward) return;
  audio.init();
  audio.play('coin', 1.15, 1);
  ui.toast('DAILY GIFT · 100 COINS + 5 BLOSSOMS + 1 KEY', 'good');
  ui.refreshWallet(save.d);
  ui.showTitle(game.titleState());
};

ui.handlers.season = () => {
  const season = save.claimSeason();
  if (!season) return;
  audio.init();
  audio.play('coin', 1.15, 1);
  ui.toast(`${season.emoji} ${season.name.toUpperCase()} · ${season.reward.coins} COINS + ${season.reward.blossoms} BLOSSOMS + ${season.reward.keys} KEY`, 'good');
  ui.refreshWallet(save.d);
  ui.showTitle(game.titleState());
};

ui.handlers.tod = () => {
  const tod = save.cycleTimeOfDay();
  applyTimeOfDay(tod);
  audio.init();
  ui.toast(`TIME OF DAY · ${tod.toUpperCase()}`, 'good');
  ui.showTitle(game.titleState());
};

ui.handlers.control = (mode) => {
  const DOE = window.DeviceOrientationEvent;
  if (mode === 'tilt') {
    if (!DOE) {
      ui.toast('TILT NOT SUPPORTED HERE — USE DRAG', 'bad');
      return;
    }
    if (typeof DOE.requestPermission === 'function') {
      DOE.requestPermission()
        .then((res) => {
          if (res !== 'granted') {
            ui.toast('TILT BLOCKED — USE DRAG', 'bad');
            return;
          }
          save.setControl('tilt');
          applyControlMode('tilt');
          ui.renderPanel();
        })
        .catch(() => ui.toast('TILT BLOCKED — USE DRAG', 'bad'));
      return;
    }
  }
  save.setControl(mode);
  applyControlMode(mode);
  audio.init();
  ui.toast(`CONTROLS · ${mode.toUpperCase()}`, 'good');
};

ui.handlers.plinko = () => {
  audio.init();
  const result = save.plinkoDrop();
  if (!result) return;
  const name = getSpecies(result.id)?.name || result.id;
  if (result.isNew) {
    ui.toast(`PLINKO · NEW! ${name.toUpperCase()}`, 'good');
  } else {
    ui.toast(`PLINKO · ${name.toUpperCase()} (already owned)`, 'good');
  }
  ui.refreshWallet(save.d);
  ui.showTitle(game.titleState());
};

ui.handlers.buy = (kind, id) => {
  const item = kind === 'species' ? getSpecies(id) : kind === 'trail' ? getTrail(id) : getBoard(id);
  const owned = save.owns(kind, id);

  if (!owned) {
    if (!save.buy(kind, item)) {
      ui.toast('NOT ENOUGH PETALS', 'bad');
      return;
    }
    audio.init();
    audio.play('coin', 1.25, 1);
    ui.toast(`${item.name.toUpperCase()} UNLOCKED`, 'good');
  } else {
    save.select(kind, id);
  }

  if (kind === 'species') {
    game.setSpecies(id);
    game.buildPets();
    ui.featuredSpecies = item;
  }
  if (kind === 'board') game.mountBoard();

  ui.refreshWallet(save.d);
  ui.showTitle(game.titleState());
  ui.renderPanel();
};

/* Temple Run gestures: swipe left/right to switch lane (and turn at a corner),
   swipe up to jump, swipe down to slide, tap to jump. */
let touchStart = null;
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (game.state !== 'playing') return;
  audio.init();
  touchStart = { x: e.clientX, y: e.clientY, moved: false };
  canvas.setPointerCapture?.(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!touchStart || game.state !== 'playing') return;
  if ((save.d.controlMode || 'drag') !== 'drag') return;
  const dx = e.clientX - touchStart.x;
  const dy = e.clientY - touchStart.y;
  if (touchStart.moved) return;
  if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy)) {
    touchStart.moved = true;
    game.swipe(Math.sign(dx), 0);
  } else if (Math.abs(dy) > 30) {
    touchStart.moved = true;
    game.swipe(0, dy > 0 ? 1 : -1);
  }
});
const finishPointer = (e) => {
  if (!touchStart) return;
  const dx = e.clientX - touchStart.x;
  const dy = e.clientY - touchStart.y;
  const already = touchStart.moved;
  touchStart = null;
  if (game.state !== 'playing' || already) return;
  if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy)) {
    game.swipe(Math.sign(dx), 0);
  } else if (Math.abs(dy) > 30) {
    game.swipe(0, dy > 0 ? 1 : -1);
  } else {
    game.requestJump();
  }
};
canvas.addEventListener('pointerup', finishPointer);
canvas.addEventListener('pointercancel', () => {
  touchStart = null;
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* ── loop ─────────────────────────────────────────────────────── */
const timer = new THREE.Timer();

function frame(timestamp) {
  requestAnimationFrame(frame);
  timer.update(timestamp);
  let remaining = Math.min(timer.getDelta(), 0.25);
  while (remaining > 0) {
    const step = Math.min(remaining, 1 / 60);
    game.update(step);
    remaining -= step;
  }

  sky.position.copy(camera.position);

  const p = game.player;
  sun.position.set(p.x + 8, p.y + 16, p.z + 10);
  sun.target.position.set(p.x, p.y, p.z - 6);
  sun.target.updateMatrixWorld();

  renderer.render(scene, camera);
}

// handy for poking at a run from the console
window.__sprite = { game, world, save, ui, camera };

ui.hideLoading();
requestAnimationFrame(frame);
