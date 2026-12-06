import * as THREE from 'three';
import {
  BIOMES,
  POWERUPS,
  BOSSES,
  WEATHERS,
  getSpecies,
  getTrail,
  getBoard,
  rollWild,
  stageForXp,
  elementEdge,
} from './catalog.js';
import { buildPuffle, disposePuffle, animatePuffle } from './puffle.js';
import { softCircleTexture } from './shapes.js';
import { LANE_W } from './world.js';

/* Temple Run tuning: one jump, snappy lanes, speed that creeps up with distance. */
const GRAVITY = 27;
const BASE_SPEED = 10.4;
const MAX_SPEED = 22;
const JUMP_V = 9.3;
const SPRING_V = 12.8;
const START_HEARTS = 3;

export class Game {
  constructor(env) {
    Object.assign(this, env);
    this.state = 'title';
    this.input = { left: false, right: false };
    this.jumpQueued = false;
    this.jumpHeld = false;
    this.slideQueued = false;
    this.diveQueued = false;
    this.dragSteer = 0;
    this.steer = 0;
    this.knockT = 0;
    this.knockX = 0;
    this.onPath = true;
    this.lean = 0;
    this.squash = 1;
    this.tilt = 0;
    this.shake = 0;
    this.padCd = 0;
    this.time = 0;
    this.trailT = 0;
    this.petalT = 0;
    this.sparkleT = 0;
    this.missionTick = 0;
    this.yaw = 0;
    this.biome = 0;
    this.puffle = null;
    this.turnArmed = 0;
    this.turnArmedT = 0;
    this.chaseGap = 10.5;
    this.mode = 'run';
    this.zipOff = false;
    this.cartLean = 0;

    this.camPos = new THREE.Vector3(0, 2.4, 5.4);
    this.camLook = new THREE.Vector3(0, 1.0, 0);

    this.setSpecies(this.save.d.selectedSpecies);
    this.buildPets();
    this.buildChaser();
    this.buildRide();
    this.resetRun();
    this.ui.setWallet(this.save.d);
    this.ui.setBest(this.save.d.best, this.save.d.bestScore);
    this.ui.hideHud();
    this.ui.hideOver();
    this.ui.hidePause();
    this.ui.showTitle(this.titleState());
    this.snapCamera();
    this.bindVisibility();
    // Keyboard exists only for the ?desktop=1 preview hatch (see main.js).
    if (this.keyboard) this.bindKeyboard();
  }

  titleState() {
    return {
      speciesName: getSpecies(this.save.d.selectedSpecies).name,
      species: getSpecies(this.save.d.selectedSpecies),
      best: this.save.d.best,
      bestScore: this.save.d.bestScore,
      coins: this.save.d.coins,
      blossoms: this.save.d.blossoms,
      keys: this.save.d.keys,
      gift: this.save.giftAvailable(),
      season: this.save.seasonAvailable(),
    };
  }

  /* ── character ─────────────────────────────────────────────── */

  setSpecies(id) {
    const species = getSpecies(id);
    if (this.puffle && this.puffle.speciesId === species.id) return;
    if (this.shadow) {
      this.scene.remove(this.shadow);
      this.shadow.material.map?.dispose?.();
      this.shadow.material.dispose();
      this.shadow.geometry.dispose();
      this.shadow = null;
    }
    if (this.puffle) disposePuffle(this.puffle);
    this.puffle = buildPuffle(species);
    this.scene.add(this.puffle.pivot);
    this.puffle.pivot.position.set(this.player?.x || 0, this.player?.y || 0, this.player?.z || 0);

    // ground shadow lives in world space so it stays put while jumping
    this.shadow = this.puffle.shadow;
    this.puffle.pivot.remove(this.shadow);
    this.scene.add(this.shadow);

    this.mountBoard();
  }

  mountBoard() {
    const colors = getBoard(this.save.d.selectedBoard);
    if (this.boardMesh) {
      this.boardMesh.parent?.remove(this.boardMesh);
      this.boardMesh.traverse((o) => o.geometry?.dispose?.());
    }
    const group = new THREE.Group();
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.09, 0.62),
      new THREE.MeshStandardMaterial({ color: colors.deck, roughness: 0.35, metalness: 0.15 })
    );
    deck.position.y = 0.04;
    group.add(deck);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.6, 0.045, 6, 20),
      new THREE.MeshStandardMaterial({
        color: colors.rim,
        emissive: colors.glow,
        emissiveIntensity: 0.9,
        roughness: 0.3,
      })
    );
    rim.rotation.x = -Math.PI / 2;
    rim.scale.set(1.05, 0.52, 1);
    rim.position.y = 0.07;
    group.add(rim);
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: softCircleTexture(128, 0.45),
        color: colors.glow,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.scale.set(1.6, 0.6, 1);
    glow.position.y = 0.1;
    group.add(glow);
    group.visible = false;
    this.puffle.pivot.add(group);
    this.boardMesh = group;
  }

  /** The temple guardian that gives chase — Temple Run always has something behind you. */
  buildChaser() {
    const group = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.95, 1),
      new THREE.MeshStandardMaterial({
        color: 0x241a33,
        emissive: 0x5a2b6e,
        emissiveIntensity: 0.5,
        roughness: 0.8,
      })
    );
    body.scale.set(1, 0.95, 1.05);
    body.position.y = 0.95;
    group.add(body);

    const mane = new THREE.Mesh(
      new THREE.ConeGeometry(0.5, 0.9, 6),
      new THREE.MeshStandardMaterial({ color: 0x140d20, roughness: 0.9 })
    );
    mane.position.y = 1.95;
    group.add(mane);

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xff7fbf })
      );
      eye.position.set(side * 0.28, 1.15, -0.8);
      group.add(eye);
      const horn = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 0.5, 5),
        new THREE.MeshStandardMaterial({ color: 0x3a2450, roughness: 0.6 })
      );
      horn.position.set(side * 0.42, 1.75, 0.2);
      horn.rotation.z = side * 0.4;
      group.add(horn);
    }

    const aura = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: softCircleTexture(128, 0.35),
        color: 0x8f4fd6,
        transparent: true,
        opacity: 0.4,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    aura.scale.setScalar(4);
    aura.position.y = 1.1;
    group.add(aura);

    group.visible = false;
    this.scene.add(group);
    this.chaser = group;
  }

  /** Mine cart, river raft and zip trapeze that appear during set pieces. */
  buildRide() {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xb98a68, roughness: 0.7 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x6f4a33, roughness: 0.8 });
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0xaab3c2,
      roughness: 0.35,
      metalness: 0.65,
    });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xffd36e,
      emissive: 0xffa02f,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    });

    const cart = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.66, 2.4), woodMat);
    body.position.y = 0.36;
    cart.add(body);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.1, 2.48), darkMat);
    rim.position.y = 0.7;
    cart.add(rim);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 12), metalMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(sx * 0.82, 0.24, sz * 0.78);
        cart.add(wheel);
      }
    }
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), glowMat);
    lamp.position.set(0, 0.85, -1.05);
    cart.add(lamp);
    cart.visible = false;
    this.scene.add(cart);
    this.cart = cart;

    const raft = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2.9, 8), woodMat);
      log.rotation.x = Math.PI / 2;
      log.position.set((i - 2) * 0.42, 0.12, 0);
      raft.add(log);
    }
    for (const z of [-0.9, 0.9]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 0.1), darkMat);
      strap.position.set(0, 0.3, z);
      raft.add(strap);
    }
    raft.visible = false;
    this.scene.add(raft);
    this.raft = raft;

    const bar = new THREE.Group();
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6), darkMat);
    cable.position.y = 0.35;
    bar.add(cable);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), metalMat);
    handle.rotation.z = Math.PI / 2;
    bar.add(handle);
    for (const sx of [-0.28, 0.28]) {
      const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 6), darkMat);
      strap.position.set(sx, -0.25, 0);
      bar.add(strap);
    }
    bar.visible = false;
    this.scene.add(bar);
    this.zipBar = bar;
  }

  /* ── run lifecycle ─────────────────────────────────────────── */

  resetRun() {
    this.world.reset();
    this.player = {
      s: 0,
      x: 0,
      y: 0,
      z: 0,
      faceYaw: 0,
      speed: BASE_SPEED,
      grounded: true,
      jumps: 0,
      invuln: 0,
      slide: 0,
      dive: 0,
      lane: 0,
      lanePos: 0,
      vy: 0,
    };
    this.hearts = START_HEARTS;
    this.coins = 0;
    this.blossoms = 0;
    this.banked = { coins: 0, blossoms: 0, gates: 0, shards: 0, dist: 0 };
    this.pickupPoints = 0;
    this.score = 0;
    this.distance = 0;
    this.combo = 0;
    this.comboT = 0;
    this.mult = 1;
    this.power = Object.fromEntries(Object.keys(POWERUPS).map((k) => [k, 0]));
    this.shards = 0;
    this.specialCd = 0;
    this.magnetised = !!getSpecies(this.save.d.selectedSpecies).magnetised;
    this.bossCount = 0;
    this.wildCount = 0;
    this.realm = Math.min(BIOMES.length - 1, this.save.d.realm || 0);
    this.weather = null;
    this.weatherT = 0;
    this.wildT = 200;
    this.skill = getSpecies(this.save.d.selectedSpecies).skill || 'Double Jump';
    this.teamed = (this.save.d.team || []).slice(0, 5);
    this.board = { active: false, t: 0, used: false };
    this.gateCount = 0;
    this.biome = 0;
    this.revived = false;
    this.runTime = 0;
    this.timeCredited = 0;
    this.input.left = false;
    this.input.right = false;
    this.slowT = 0;
    this.steer = 0;
    this.lean = 0;
    this.squash = 1;
    this.tilt = 0;
    this.shake = 0;
    this.padCd = 0;
    this.knockT = 0;
    this.knockX = 0;
    this.onPath = true;
    this.jumpQueued = false;
    this.jumpHeld = false;
    this.slideQueued = false;
    this.diveQueued = false;
    this.dragSteer = 0;
    this.newBest = false;
    this.overShown = false;
    this.deadT = 0;
    this.deathReason = '';
    this.turnArmed = 0;
    this.turnArmedT = 0;
    this.laneLean = 0;
    this.chaseGap = 10.5;
    this.turnFlash = 0;
    this.mode = 'run';
    this.zipOff = false;
    this.cartLean = 0;
    if (this.cart) this.cart.visible = false;
    if (this.raft) this.raft.visible = false;
    if (this.zipBar) this.zipBar.visible = false;

    const startRealm = Math.min(this.save.d.startRealm || 0, BIOMES.length - 1);
    this.biome = startRealm;
    this.save.visitRealm(startRealm);
    this.world.setBiome(startRealm);
    this.onBiome?.(BIOMES[startRealm], true);

    if (this.puffle) {
      this.puffle.pivot.position.set(0, 0, 0);
      this.puffle.root.rotation.set(0, 0, 0);
      this.puffle.root.scale.set(1, 1, 1);
      this.puffle.inner.rotation.set(0, 0, 0);
      this.puffle.pivot.visible = true;
      this.yaw = 0;
    }
    if (this.boardMesh) this.boardMesh.visible = false;
    this.syncPlayer();
    this.ui.resetCounters();
    this.ui.setPowers(this.power);
    this.ui.setHud({
      hearts: this.hearts,
      coins: 0,
      blossoms: 0,
      score: 0,
      mult: 1,
      dist: 0,
      board: 'ready',
    });
    this.showTurnHint(null);
  }

  start() {
    this.audio.init();
    this.audio.resume();
    this.resetRun();
    this.state = 'playing';
    this.ui.hideTitle();
    this.ui.hideOver();
    this.ui.hidePause();
    this.ui.closePanel();
    this.ui.showHud();
    this.jumpQueued = false;
    this.slideQueued = false;
    this.snapCamera();
  }

  home() {
    this.bankRun();
    this.state = 'title';
    this.resetRun();
    this.ui.hideOver();
    this.ui.hidePause();
    this.ui.closePanel();
    this.ui.hideHud();
    this.ui.showTitle(this.titleState());
    this.snapCamera();
  }

  quitRun() {
    this.creditPlayTime();
    this.home();
  }

  creditPlayTime() {
    const elapsed = Math.floor((this.runTime || 0) - (this.timeCredited || 0));
    if (elapsed < 1) return 0;
    this.timeCredited = this.runTime;
    this.save.addPlayTime(elapsed);
    this.save.persist();
    return elapsed;
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.showTurnHint(null);
      this.ui.showPause();
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.ui.hidePause();
    }
  }

  die(reason) {
    if (this.state !== 'playing') return;
    this.state = 'dead';
    this.deathReason = reason;
    this.deadT = 0;
    this.overShown = false;
    this.showTurnHint(null);

    const dist = Math.floor(this.distance);
    this.newBest = dist > this.save.d.best;
    this.save.d.best = Math.max(this.save.d.best, dist);
    this.save.d.bestScore = Math.max(this.save.d.bestScore, this.score);
    this.save.d.runs += 1;
    this.save.d.totalDistance = (this.save.d.totalDistance || 0) + dist;
    this.creditPlayTime();
    this.save.visitRealm(this.biome);
    this.bankRun();
    this.save.recordRun({
      species: this.save.d.selectedSpecies,
      distance: this.distance,
      score: this.score,
      coins: this.coins,
      gates: this.gateCount,
    });
    this.save.persist();
    const newAch = this.save.checkAchievements();
    for (const a of newAch) this.ui.toast(`ACHIEVEMENT · ${a.label.toUpperCase()}`, 'good');
    for (const m of this.save.checkMilestones()) {
      this.ui.toast(`COLLECTION MILESTONE · ${m.label.toUpperCase()} · +${m.reward.coins} STARS`, 'good');
    }
    this.ui.setBest(this.save.d.best, this.save.d.bestScore);
    this.ui.setWallet(this.save.d);
  }

  bankRun() {
    if (!this.banked) return;
    const d = this.save.d;
    d.coins += this.coins - this.banked.coins;
    d.blossoms += this.blossoms - this.banked.blossoms;
    d.gates += this.gateCount - this.banked.gates;
    d.shards = (d.shards || 0) + (this.shards - this.banked.shards);
    d.totalCoins = (d.totalCoins || 0) + (this.coins - this.banked.coins);
    if (this.distance > 20) {
      for (const id of this.teamed) {
        this.save.addPetXp(id, Math.floor((this.distance - (this.banked.dist || 0)) / 5));
      }
      this.banked.dist = this.distance;
    }
    this.banked = {
      coins: this.coins,
      blossoms: this.blossoms,
      gates: this.gateCount,
      shards: this.shards,
      dist: this.banked.dist || 0,
    };
    this.save.persist();
    this.ui.refreshWallet(d);
  }

  revive() {
    if (this.state !== 'dead' || this.revived) return;
    if (!this.save.spend(1, 'keys')) return;
    this.revived = true;
    this.particles.clear();

    const p = this.player;
    p.s += 4;
    p.lane = 0;
    p.lanePos = 0;
    p.y = 0;
    p.vy = 0;
    p.grounded = true;
    p.slide = 0;
    p.dive = 0;
    this.world.update(p.s);
    this.world.clearAhead(p.s - 2, 16);
    this.syncPlayer();
    this.hearts = 2;
    p.invuln = 2.6;
    this.chaseGap = 8;
    this.state = 'playing';
    this.overShown = false;
    this.ui.hideOver();
    this.ui.showHud();
    this.ui.setHud({
      hearts: this.hearts,
      coins: this.coins,
      blossoms: this.blossoms,
      score: this.score,
      mult: this.mult,
      dist: Math.floor(this.distance),
      board: this.board.active ? 'active' : this.board.used ? 'used' : 'ready',
    });
    this.ui.toast('SPIRIT REVIVED', 'good');
    this.particles.burst(p.x, p.y + 0.7, p.z, 40, {
      colors: [0xffffff, 0xffb3e0, 0xbfa8ff, 0x8ff0ff],
      speed: 5,
      size: 1.1,
      life: 1.1,
      gravity: -1,
    });
    this.audio.play('coin', { rate: 0.8, gain: 1 });
  }

  /* ── input ─────────────────────────────────────────────────── */

  requestJump() {
    if (this.state === 'playing') this.jumpQueued = true;
  }

  /* held jump button / touch: drives the Hover Jetpack thrust */
  setJumpHeld(on) {
    this.jumpHeld = !!on && this.state === 'playing';
  }

  requestSlide() {
    if (this.state === 'playing') this.slideQueued = true;
  }

  requestDive() {
    if (this.state === 'playing') this.diveQueued = true;
  }

  setDragSteer() {
    /* Temple Run uses discrete swipes; kept for API compatibility. */
  }

  /** One swipe: x = lane/turn direction, y = -1 jump, +1 slide. */
  swipe(x, y) {
    if (this.state !== 'playing') return;
    if (x) this.changeLane(x);
    if (y < 0) this.requestJump();
    else if (y > 0) this.requestSlide();
  }

  changeLane(dir) {
    if (this.state !== 'playing' || !dir) return;
    const p = this.player;
    this.signalTurn(dir);
    if (this.mode === 'zip' && !this.zipOff) return;
    if (this.mode === 'cart') {
      this.cartLean = dir;
      return;
    }
    const next = THREE.MathUtils.clamp(p.lane + dir, -1, 1);
    if (next === p.lane) return;
    p.lane = next;
    this.laneLean = dir;
    this.audio.play('jump', { rate: 1.7, gain: 0.22 });
    this.particles.burst(p.x, p.y + 0.2, p.z, 6, {
      colors: [0xffffff, 0xffd6ee],
      speed: 1.5,
      size: 0.4,
      life: 0.32,
      gravity: -1,
    });
  }

  /** Arm a corner swipe if a matching corner is coming up. */
  signalTurn(dir) {
    if (this.state !== 'playing') return;
    const up = this.world.upcomingTurn(this.player.s);
    if (!up || up.dir !== dir) return;
    if (up.dist < -1 || up.dist > 23) return;
    this.turnArmed = dir;
    this.turnArmedT = Math.max(0.5, Math.min(1.6, (up.dist + 8) / Math.max(4, this.player.speed)));
  }

  setSteer(dir, on) {
    if (dir === 'left') this.input.left = on;
    if (dir === 'right') this.input.right = on;
    if (on) this.changeLane(dir === 'left' ? -1 : 1);
  }

  deployBoard() {
    if (this.state !== 'playing' || this.board.active || this.board.used) return;
    this.board.active = true;
    this.board.t = 12;
    this.board.used = true;
    if (this.boardMesh) this.boardMesh.visible = true;
    this.ui.toast('PETAL BOARD', 'good');
    this.ui.setHud({
      hearts: this.hearts,
      coins: this.coins,
      blossoms: this.blossoms,
      score: this.score,
      mult: this.mult,
      dist: Math.floor(this.distance),
      board: 'active',
    });
    this.audio.play('jump', { rate: 0.9, gain: 0.8 });
    this.particles.burst(this.player.x, this.player.y + 0.2, this.player.z, 18, {
      colors: [0xffb3d4, 0xffffff, 0xffd36e],
      speed: 3,
      size: 0.8,
      life: 0.7,
      gravity: -2,
    });
    this.announceMissions(this.save.missionProgress('board', 1));
  }

  /**
   * Desktop-preview controls. Never bound in the shipped mobile build, where
   * steering, jump, slide and the special live on the touch controls.
   */
  bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') {
        e.preventDefault();
        if (!e.repeat) this.changeLane(-1);
      } else if (k === 'arrowright' || k === 'd') {
        e.preventDefault();
        if (!e.repeat) this.changeLane(1);
      } else if (k === ' ' || k === 'arrowup' || k === 'w') {
        e.preventDefault();
        if (e.repeat) return;
        if (this.state === 'playing') this.requestJump();
        else if (this.state === 'title') this.start();
        else if (this.state === 'dead' && this.overShown) this.start();
      } else if (k === 'arrowdown' || k === 's' || k === 'shift') {
        e.preventDefault();
        if (!e.repeat) this.requestSlide();
      } else if (k === 'b') {
        this.deployBoard();
      } else if (k === 'f') {
        this.useSpecial();
      } else if (k === 'escape' || k === 'p') {
        this.togglePause();
      } else if (k === 'enter') {
        if (this.state === 'title') this.start();
        else if (this.state === 'dead' && this.overShown) this.start();
      }
    });

    window.addEventListener('blur', () => {
      this.input.left = false;
      this.input.right = false;
    });
  }

  bindVisibility() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'playing') this.togglePause();
    });
  }

  /* ── update ────────────────────────────────────────────────── */

  update(dt) {
    this.time += dt;

    if (this.state === 'playing') this.step(dt);
    else if (this.state === 'title') this.stepTitle(dt);
    else if (this.state === 'dead') this.stepDead(dt);

    this.world.update(this.player.s);
    this.world.animate(dt, this.time);
    this.applyVisual(dt);
    this.updateShadow();
    this.updateChaser(dt);
    this.updateCamera(dt);
    this.particles.update(dt);

    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 1.8);
    if (this.padCd > 0) this.padCd = Math.max(0, this.padCd - dt);
  }

  syncPlayer() {
    const p = this.player;
    const f = this.world.frameAt(p.s);
    p.faceYaw = f.yaw;
    p.x = f.x + f.right[0] * p.lanePos;
    p.z = f.z + f.right[1] * p.lanePos;
  }

  stepTitle(dt) {
    const p = this.player;
    p.s = 0;
    p.lane = 0;
    p.lanePos = 0;
    p.y = 0;
    p.vy = 0;
    p.grounded = true;
    p.speed = BASE_SPEED;
    this.distance = 0;
    this.syncPlayer();
    this.yaw = Math.sin(this.time * 0.5) * 0.16;
    this.lean = Math.sin(this.time * 1.3) * 0.03;
    this.squash = 1 + Math.sin(this.time * 2.1) * 0.02;
    this.sparkleT -= dt;
    if (this.sparkleT <= 0) {
      this.sparkleT = 0.18;
      const side = Math.random() < 0.5 ? -1 : 1;
      this.particles.spawn(
        p.x + side * (0.7 + Math.random() * 1.0),
        0.2 + Math.random() * 1.4,
        p.z + 0.3 + Math.random() * 0.5,
        0,
        0.3,
        0.08,
        Math.random() < 0.5 ? 0xffd6ee : 0xfff0b8,
        0.2 + Math.random() * 0.2,
        1.2,
        0.6,
        1.0
      );
    }
  }

  step(dt) {
    const p = this.player;
    this.runTime += dt;

    for (const k of Object.keys(this.power)) {
      if (this.power[k] > 0) this.power[k] = Math.max(0, this.power[k] - dt);
    }
    if (this.power.freeze > 0) this.slowT = Math.max(this.slowT, 0.05);
    if (this.power.invisible > 0) p.invuln = Math.max(p.invuln, 0.15);
    if (this.power.radio > 0) this.world.clearAhead(p.s - 1, 8);
    if (this.power.rocket > 0) {
      this.world.clearAhead(p.s - 1, 4);
      p.invuln = Math.max(p.invuln, 0.1);
    }
    if (this.board.active) {
      this.board.t -= dt;
      if (this.board.t <= 0) {
        this.board.active = false;
        if (this.boardMesh) this.boardMesh.visible = false;
      }
    }

    let speed = BASE_SPEED + Math.min(MAX_SPEED - BASE_SPEED, this.distance / 185);
    if (this.skill === 'Speed Dash') speed *= 1.05;
    if (this.power.boost > 0) speed *= 1.2;
    if (this.power.rainbowDash > 0) speed *= 1.22;
    if (this.power.dash > 0) speed *= 1.1;
    if (this.power.rocket > 0) speed *= 1.5;
    if (this.power.freeze > 0) speed *= 0.6;
    if (this.mode === 'zip' && !this.zipOff) speed *= 1.5;
    else if (this.mode === 'cart') speed *= 1.18;
    else if (this.mode === 'water') speed *= 1.06;
    if (this.slowT > 0) {
      this.slowT -= dt;
      speed *= 0.66;
    }
    p.speed = speed;

    const prevS = p.s;
    p.s += speed * dt;
    this.distance = p.s;

    const nextMode = this.world.modeAt(p.s);
    if (nextMode !== this.mode) this.enterMode(nextMode);

    // lane slide — snappy so it feels like Temple Run
    p.lanePos = THREE.MathUtils.damp(p.lanePos, p.lane * LANE_W, 24, dt);
    this.steer = THREE.MathUtils.damp(this.steer, (p.lanePos - p.lane * LANE_W) * 2.4, 12, dt);

    // corners
    const crossed = this.world.crossedCorner(prevS, p.s);
    if (crossed) {
      if (this.turnArmed === crossed.turn) {
        this.turnArmed = 0;
        this.turnArmedT = 0;
        this.turnFlash = 0.5;
      } else {
        this.missTurn(crossed);
      }
    }
    if (this.turnArmedT > 0) {
      this.turnArmedT -= dt;
      if (this.turnArmedT <= 0) this.turnArmed = 0;
    }
    this.showTurnHint(this.world.upcomingTurn(p.s));

    // vertical
    const zipRiding = this.mode === 'zip' && !this.zipOff;
    const gliding = this.power.glide > 0;
    const jetting = this.power.jetpack > 0 && this.jumpHeld && !zipRiding;
    if (zipRiding) {
      p.y = THREE.MathUtils.damp(p.y, 2.55, 10, dt);
      p.vy = 0;
      p.grounded = false;
      p.jumps = 0;
      this.slideQueued = false;
      if (this.jumpQueued) {
        this.jumpQueued = false;
        this.zipOff = true;
        this.ui.toast('DROP!', 'good');
        this.particles.burst(p.x, p.y + 0.2, p.z, 14, {
          colors: [0xffe9a8, 0xffffff, 0xffb3e0],
          speed: 3,
          size: 0.7,
          life: 0.6,
          gravity: -2,
        });
      }
    } else {
      if (this.jumpQueued) {
        this.jumpQueued = false;
        if (gliding) {
          p.vy = Math.max(p.vy, 4.5);
        } else if (p.grounded || p.jumps < this.maxJumps()) {
          p.vy = this.power.spring > 0 ? SPRING_V : JUMP_V;
          p.grounded = false;
          p.jumps += 1;
          p.slide = Math.min(p.slide, 0.1);
          this.squash = 1.14;
          this.audio.play('jump', { rate: 1 + Math.random() * 0.08, gain: 0.7 });
          this.particles.burst(p.x, p.y + 0.1, p.z, 7, {
            colors: [0xffffff, 0xffd6ee],
            speed: 1.7,
            size: 0.5,
            life: 0.42,
            gravity: -1,
          });
        }
      }

      if (gliding) {
        p.y = THREE.MathUtils.damp(p.y, 2.4, 6, dt);
        p.vy = 0;
        p.grounded = false;
        p.jumps = 1;
      } else if (jetting) {
        // Hover Jetpack: hold to thrust up, capped so the Puffle stays in the sky lane
        p.vy = Math.min(9.5, p.vy + GRAVITY * 1.7 * dt);
        p.y = Math.min(5.2, p.y + p.vy * dt);
        p.grounded = false;
        p.jumps = 0;
        if (Math.random() < dt * 40) {
          this.particles.burst(p.x, p.y + 0.1, p.z, 2, {
            colors: [0xff9f4a, 0xffe2a8],
            speed: 1.2,
            size: 0.4,
            life: 0.35,
            gravity: -2,
          });
        }
      } else if (!p.grounded) {
        p.vy -= GRAVITY * dt;
        p.y += p.vy * dt;
        if (p.y <= 0) {
          p.y = 0;
          p.grounded = true;
          p.jumps = 0;
          this.land();
        }
      } else {
        p.y = 0;
      }
    }

    // slide / dive under branches
    if (this.slideQueued) {
      this.slideQueued = false;
      if (p.grounded && p.slide <= 0 && !gliding) {
        p.slide = 0.55;
        this.squash = 0.72;
        this.particles.burst(p.x, p.y + 0.15, p.z, 8, {
          colors: [0xffffff, 0xffd6ee],
          speed: 1.8,
          size: 0.45,
          life: 0.4,
          gravity: -1,
        });
      }
    }
    if (this.diveQueued) {
      this.diveQueued = false;
      if (p.grounded && p.slide <= 0) {
        p.slide = 0.5;
        p.dive = 0.5;
      }
    }
    if (p.slide > 0) p.slide = Math.max(0, p.slide - dt);
    if (p.dive > 0) p.dive = Math.max(0, p.dive - dt);

    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);

    // combo decay
    if (this.comboT > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) {
        this.combo = 0;
        this.mult = 1;
      }
    }

    this.syncPlayer();
    this.collide();
    this.collectPickups();
    this.collectGates();
    this.emitTrail(dt);
    this.emitPetals(dt);

    const pitFloor = -6;
    if (p.y < pitFloor) {
      this.die('fall');
      return;
    }

    if (this.specialCd > 0) this.specialCd = Math.max(0, this.specialCd - dt);

    this.wildT -= dt;
    if (this.wildT <= 0) {
      this.wildT = 210 + Math.random() * 90;
      this.catchWild();
    }

    if (this.skill === 'Frost Shield' && this.runTime < 3 && this.power.shield <= 0) {
      this.power.shield = 4;
      this.ui.setPowers(this.power);
    }

    this.score =
      Math.floor(this.distance) * 4 + this.pickupPoints + this.gateCount * 250 + this.shards * 400;
    this.ui.setHud({
      hearts: this.hearts,
      coins: this.coins,
      blossoms: this.blossoms,
      score: this.score,
      mult: this.mult,
      dist: Math.floor(this.distance),
      board: this.board.active ? 'active' : this.board.used ? 'used' : 'ready',
      powers: this.power,
    });

    this.missionTick += dt;
    if (this.missionTick > 2) {
      this.missionTick = 0;
      this.announceMissions(
        this.save.missionProgress('distance', Math.floor(this.distance), { max: true })
      );
    }
  }

  maxJumps() {
    if (this.power.infiniteJump > 0) return 999;
    return this.skill === 'Double Jump' || this.skill === 'Celestial Flight' ? 2 : 1;
  }

  /** Swap between running, zip line, mine cart and rapids. */
  enterMode(next) {
    const prev = this.mode;
    if (next === prev) return;
    this.mode = next;
    const p = this.player;
    if (next === 'zip') {
      this.zipOff = false;
      p.lane = 0;
      p.lanePos = 0;
      p.grounded = false;
      p.vy = 0;
      this.ui.toast('ZIP LINE · SWIPE UP TO DROP', 'good');
      this.audio.play('coin', { rate: 1.4, gain: 0.6 });
    } else if (next === 'cart') {
      p.lane = 0;
      p.lanePos = 0;
      this.ui.toast('MINE CART · HOLD ON', 'good');
      this.shake = Math.max(this.shake, 0.35);
      this.audio.play('jump', { rate: 0.8, gain: 0.7 });
    } else if (next === 'water') {
      this.ui.toast('RAPIDS · STEER!', 'good');
      this.audio.play('jump', { rate: 1.2, gain: 0.5 });
      this.particles.burst(p.x, 0.2, p.z, 18, {
        colors: [0x8ff0ff, 0xffffff, 0x5fd8e8],
        speed: 3.4,
        size: 0.7,
        life: 0.7,
        gravity: -3,
      });
    } else if (prev === 'zip') {
      this.zipOff = false;
      p.grounded = false;
      p.vy = 0;
    }
  }

  land() {
    const p = this.player;
    const impact = Math.min(1, Math.abs(p.vy) / 12);
    p.vy = 0;
    this.squash = 1 - impact * 0.24;
    if (impact > 0.35) {
      this.particles.burst(p.x, 0.08, p.z, 8, {
        colors: [0xffffff, 0xd9f7e4],
        speed: 1.8,
        size: 0.55,
        life: 0.45,
        gravity: -1.5,
      });
    }
  }

  missTurn() {
    const p = this.player;
    this.hearts = Math.max(0, this.hearts - 1);
    p.invuln = Math.max(p.invuln, 1.6);
    this.slowT = Math.max(this.slowT, 0.65);
    this.shake = 0.9;
    this.squash = 0.8;
    this.combo = 0;
    this.comboT = 0;
    this.mult = 1;
    this.chaseGap = Math.max(2.6, this.chaseGap - 2.4);
    this.ui.flashDamage();
    this.ui.toast(this.hearts > 0 ? 'MISSED THE TURN · -1 ♥' : 'MISSED THE TURN', 'bad');
    this.audio.play('jump', { rate: 0.45, gain: 0.95 });
    this.particles.burst(p.x, p.y + 0.7, p.z, 26, {
      colors: [0xff5f8f, 0xffffff, 0xffb0c4],
      speed: 4.4,
      size: 0.8,
      life: 0.8,
      gravity: -4,
    });
    if (this.hearts <= 0) this.die('hit');
  }

  showTurnHint(up) {
    if (!this.turnEl) this.turnEl = document.getElementById('turnHint');
    const el = this.turnEl;
    if (!el) return;
    if (!up || this.state !== 'playing') {
      el.classList.add('hidden');
      return;
    }
    el.classList.remove('hidden');
    el.classList.toggle('left', up.dir < 0);
    el.classList.toggle('right', up.dir > 0);
    el.classList.toggle('near', up.dist < 9);
    el.classList.toggle('armed', this.turnArmed === up.dir);
    const label = el.querySelector('b');
    if (label) label.textContent = up.dir < 0 ? 'TURN LEFT' : 'TURN RIGHT';
  }

  collide() {
    const p = this.player;
    if (this.mode === 'zip' && !this.zipOff) return;
    if (p.invuln > 0) return;
    for (const o of this.world.obstacles) {
      if (o.cleared) continue;
      const ds = o.s - p.s;
      if (ds > 0.85 || ds < -1.3) continue;
      if (o.lane !== null && Math.abs(o.lane * LANE_W - p.lanePos) > LANE_W * 0.52) continue;

      if (o.kind !== 'pit' && (this.board.active || this.power.rocket > 0)) {
        this.smash(o);
        continue;
      }

      if (o.kind === 'pit') {
        if (p.y < 0.6) {
          this.fallOff(o);
          return;
        }
        continue;
      }

      const bodyTop = p.y + (p.slide > 0 ? 0.6 : 1.1);
      if (o.kind === 'branch') {
        if (bodyTop > 1.05 && p.y < 2.4) {
          this.damage(o);
          return;
        }
        continue;
      }
      if (o.kind === 'block' || o.kind === 'boulder') {
        if (p.y < 1.75) {
          this.damage(o);
          return;
        }
        this.checkCloseCall(o, ds, p.y - 1.75);
        continue;
      }
      if (p.y < o.height + 0.12) {
        this.damage(o);
        return;
      }
      this.checkCloseCall(o, ds, p.y - (o.height + 0.12));
    }
  }

  /* Close Call: clearing a hazard with barely any height to spare pays a bonus */
  checkCloseCall(o, ds, clearance) {
    if (o.nearMissed || o.kind === 'pit' || o.kind === 'branch') return;
    if (ds > 0.05 || ds < -0.5) return;
    if (clearance < 0 || clearance > 0.45) return;
    o.nearMissed = true;
    this.closeCalls = (this.closeCalls || 0) + 1;
    this.pickupPoints += 40 * this.mult;
    this.addCombo();
    this.shake = Math.max(this.shake, 0.2);
    this.audio.play('coin', { rate: 1.6, gain: 0.6 });
    this.ui.toast(`CLOSE CALL · +${40 * this.mult}`, 'good');
    const at = this.world.pointAt(o.s, o.lane ?? 0, 0.8);
    this.particles.burst(at.x, at.y, at.z, 12, {
      colors: [0xffffff, 0xffd34a],
      speed: 3.2,
      size: 0.6,
      life: 0.5,
      gravity: -2,
    });
  }

  smash(o) {
    o.cleared = true;
    o.mesh.visible = false;
    const at = this.world.pointAt(o.s, o.lane ?? 0, 0.8);
    this.particles.burst(at.x, at.y, at.z, 18, {
      colors: [0xffd34a, 0xffffff, 0xff9ecf],
      speed: 4.6,
      size: 0.85,
      life: 0.65,
      gravity: -3,
    });
    this.audio.play('coin', { rate: 0.8, gain: 0.8 });
    this.pickupPoints += 25;
    this.shake = Math.max(this.shake, 0.25);
  }

  fallOff() {
    if (this.state !== 'playing') return;
    const p = this.player;
    this.particles.burst(p.x, p.y + 0.3, p.z, 34, {
      colors: [this.world.biome?.crystal || 0x8ff0ff, 0xffffff, 0x8f7ad6],
      speed: 5.5,
      size: 1.0,
      life: 0.9,
      gravity: -3,
    });
    this.die('fall');
  }

  /* Double tap / F: rainbow shockwave that vacuums nearby loot. */
  useSpecial() {
    if (this.state !== 'playing' || this.specialCd > 0) return false;
    const p = this.player;
    this.specialCd = 5;
    p.vy = JUMP_V * 1.15;
    p.grounded = false;
    p.jumps = Math.max(p.jumps, 1);
    this.squash = 1.22;
    let got = 0;
    for (const pk of this.world.pickups) {
      if (pk.taken) continue;
      if (pk.s < p.s - 7 || pk.s > p.s + 10) continue;
      if (pk.kind === 'power') continue;
      this.collect(pk);
      got += 1;
    }
    this.ui.toast(`RAINBOW BOUNCE${got ? ' · +' + got : ''}`, 'good');
    this.audio.play('coin', { rate: 0.72, gain: 1 });
    this.particles.burst(p.x, p.y + 0.5, p.z, 44, {
      colors: [0xff8fc2, 0xffe27a, 0x8ff0ff, 0x8ff0a8, 0xc6a8ff],
      speed: 6.5,
      size: 1.05,
      life: 1.15,
      gravity: -1.2,
    });
    return true;
  }

  collectPickups() {
    const p = this.player;
    const magnet = this.power.magnet > 0 || this.magnetised;
    const reachS = magnet ? 2.4 : 0.95;
    const reachX = magnet ? 2.3 : 0.9;
    const reachY = magnet ? 2.3 : 1.25;
    for (const pk of this.world.pickups) {
      if (pk.taken) continue;
      if (Math.abs(pk.s - p.s) > reachS) continue;
      if (Math.abs(pk.lane * LANE_W - p.lanePos) > reachX) continue;
      if (Math.abs(pk.y - (p.y + 0.6)) > reachY) continue;
      this.collect(pk);
    }
  }

  collect(pk) {
    pk.taken = true;
    pk.mesh.visible = false;
    const at = pk.mesh.position;

    if (pk.kind === 'gem') {
      this.blossoms += this.power.crystalBooster > 0 ? 2 : 1;
      if (this.power.collector > 0) {
        this.save.d.crystals = (this.save.d.crystals || 0) + 1;
        this.ui.refreshWallet(this.save.d);
      }
      this.addCombo();
      this.pickupPoints += 20 * this.mult;
      this.audio.play('coin', { rate: 0.98 + Math.random() * 0.12, gain: 0.8 });
      this.particles.burst(at.x, at.y, at.z, 12, {
        colors: [0xffb3d4, 0xffe0ef, 0xffd36e],
        speed: 2.6,
        size: 0.65,
        life: 0.6,
        gravity: -2,
      });
      this.announceMissions(this.save.missionProgress('blossoms', 1));
      this.save.missionProgress('pickups', 1);
    } else if (pk.kind === 'coin') {
      const bonus = 1 + this.teamed.length * 0.06;
      const wide = (this.power.doubleRewards > 0 ? 2 : 1) * (this.power.luckyStar > 0 ? 1.5 : 1);
      const mega = this.power.megaCoin > 0 ? 5 : 1;
      this.coins += Math.max(
        1,
        Math.round(bonus * wide * mega * (this.skill === 'Coin Burst' ? 1.15 : 1))
      );
      if (mega > 1) {
        this.particles.burst(at.x, at.y, at.z, 14, {
          colors: [0xffd34a, 0xfff3b0, 0xffffff],
          speed: 3.4,
          size: 0.9,
          life: 0.6,
          gravity: -2,
        });
      }
      if (this.power.tripleXp > 0) this.save.addPetXp(this.save.d.selectedSpecies, 3);
      this.addCombo();
      this.pickupPoints += 10 * this.mult;
      this.audio.play('coin', { rate: 1.06 + Math.random() * 0.1, gain: 0.7 });
      this.particles.burst(at.x, at.y, at.z, 8, {
        colors: [0xffd84a, 0xffffff, 0xfff3b0],
        speed: 2.4,
        size: 0.6,
        life: 0.5,
        gravity: -2,
      });
      this.announceMissions(this.save.missionProgress('coins', 1));
      this.save.missionProgress('pickups', 1);
    } else if (pk.kind === 'power') {
      this.applyPower(pk.powerKind, pk);
    }
  }

  addCombo() {
    this.combo += 1;
    this.comboT = 3.2;
    this.mult = Math.min(8, 1 + Math.floor(this.combo / 10));
  }

  applyPower(kind, pk) {
    const def = POWERUPS[kind];
    if (!def) return;
    const at = pk.mesh.position;
    this.particles.burst(at.x, at.y, at.z, 22, {
      colors: [def.color, 0xffffff],
      speed: 3.6,
      size: 0.9,
      life: 0.8,
      gravity: -1,
    });
    this.audio.play('coin', { rate: 0.8, gain: 1 });

    if (kind === 'warp') {
      this.power.warp = def.duration;
      const p = this.player;
      p.s += 55;
      this.distance = p.s;
      p.invuln = Math.max(p.invuln, 1.2);
      this.world.update(p.s);
      this.world.clearAhead(p.s - 4, 10);
      this.syncPlayer();
      this.ui.toast('GALAXY WARP · +55m', 'good');
      this.particles.burst(p.x, p.y + 0.7, p.z, 34, {
        colors: [0xa89aff, 0xffffff, 0xffd6ff],
        speed: 6,
        size: 1,
        life: 1,
        gravity: -1,
      });
    } else if (kind === 'rocket') {
      this.power.rocket = def.duration;
      this.player.invuln = Math.max(this.player.invuln, def.duration);
      this.player.vy = JUMP_V * 1.15;
      this.player.grounded = false;
      this.ui.toast(def.name.toUpperCase(), 'good');
    } else if (kind === 'berry') {
      const p = this.player;
      let cleared = 0;
      for (const o of this.world.obstacles) {
        if (o.cleared || o.s < p.s - 2 || o.s > p.s + 26) continue;
        this.smash(o);
        cleared += 1;
      }
      this.shake = Math.max(this.shake, 0.5);
      this.ui.toast(cleared ? `BOOMBERRY · ${cleared} CLEARED` : 'BOOMBERRY · BOOM!', 'good');
    } else if (kind === 'freeze') {
      this.power.freeze = def.duration;
      this.slowT = Math.max(this.slowT, def.duration);
      this.ui.toast(def.name.toUpperCase(), 'good');
    } else if (kind === 'dash') {
      this.power.dash = def.duration;
      this.power.boost = Math.max(this.power.boost, def.duration);
      this.player.invuln = Math.max(this.player.invuln || 0, 1.2);
      this.ui.toast(def.name.toUpperCase(), 'good');
    } else {
      this.power[kind] = def.duration;
      this.ui.toast(def.name.toUpperCase(), 'good');
    }
    this.ui.setPowers(this.power);
  }

  damage(o) {
    const p = this.player;
    if (p.invuln > 0) return;
    const at = this.world.pointAt(o.s, o.lane ?? 0, 0.7);

    if (this.power.shield > 0) {
      this.power.shield = 0;
      p.invuln = 1.4;
      this.shake = 0.7;
      this.ui.setPowers(this.power);
      this.ui.toast('SHIELD BLOCKED', 'good');
      this.particles.burst(at.x, at.y, at.z, 24, {
        colors: [0x7ee6ff, 0xffffff],
        speed: 4.4,
        size: 0.9,
        life: 0.8,
        gravity: -3,
      });
      this.audio.play('jump', { rate: 1.2, gain: 0.8 });
      return;
    }

    if (this.board.active) {
      this.board.active = false;
      this.board.t = 0;
      this.board.used = true;
      if (this.boardMesh) this.boardMesh.visible = false;
      p.invuln = 1.6;
      this.shake = 0.8;
      this.ui.toast('BOARD CRACKED', 'bad');
      this.particles.burst(at.x, at.y, at.z, 26, {
        colors: [0xffb3d4, 0xffffff, 0xff6fa8],
        speed: 4.6,
        size: 0.9,
        life: 0.8,
        gravity: -3,
      });
      this.audio.play('jump', { rate: 0.6, gain: 0.9 });
      return;
    }

    p.invuln = 1.6;
    this.slowT = Math.max(this.slowT, 0.55);
    this.shake = 0.95;
    this.squash = 0.84;
    this.combo = 0;
    this.comboT = 0;
    this.mult = 1;
    this.chaseGap = Math.max(2.4, this.chaseGap - 2.1);
    this.hearts = Math.max(0, this.hearts - 1);
    this.ui.flashDamage();
    this.ui.toast('-1 ♥', 'bad');
    this.audio.play('jump', { rate: 0.5, gain: 0.85 });
    this.particles.burst(at.x, at.y, at.z, 20, {
      colors: [0xff5f8f, 0xffffff, 0xffb0c4],
      speed: 4,
      size: 0.7,
      life: 0.7,
      gravity: -5,
    });
    if (this.hearts <= 0) this.die('hit');
  }

  collectGates() {
    const p = this.player;
    for (const g of this.world.gates) {
      if (g.passed || p.s < g.s) continue;
      g.passed = true;
      this.gateCount += 1;
      this.hearts = Math.min(START_HEARTS, this.hearts + 1);
      this.blossoms += 3;
      this.biome = (this.biome + 1) % BIOMES.length;
      this.save.visitRealm(this.biome);
      const biome = this.world.setBiome(this.biome);
      this.onBiome?.(biome, false);
      this.ui.realmShift?.(this.biome, biome);
      const cleared = (this.save.d.mastery && this.save.d.mastery[biome.id]) || 0;
      const boss = BOSSES[cleared > 0 && biome.bossAlt ? biome.bossAlt : biome.boss];
      if (boss) {
        this.save.d.mastery = this.save.d.mastery || {};
        this.save.d.mastery[biome.id] = cleared + 1;
        const mine = getSpecies(this.save.d.selectedSpecies).element;
        const edge = elementEdge(mine, boss.element);
        const gain = edge > 0 ? 2 : 1;
        this.shards += gain;
        this.bossCount += 1;
        this.save.d.bosses = (this.save.d.bosses || 0) + 1;
        this.save.d.crystals = (this.save.d.crystals || 0) + (edge > 0 ? 2 : 1);
        this.ui.refreshWallet(this.save.d);
        const tag =
          edge > 0 ? 'WEAK POINT · +2 SHARDS' : edge < 0 ? 'RESISTED · +1 SHARD' : '+1 SHARD';
        this.ui.toast(`${boss.name.toUpperCase()} · PHASE ${boss.phases} · ${tag}`, 'good');
        this.announceMissions(this.save.missionProgress('boss', 1));
      } else {
        this.ui.toast(`${biome.name.toUpperCase()} · +3`, 'good');
      }
      this.save.d.realm = Math.max(this.save.d.realm || 0, this.biome);
      this.weather = null;
      this.weatherT = 0;
      this.audio.play('coin', { rate: 0.7, gain: 1 });
      this.shake = 0.4;
      this.particles.burst(p.x, p.y + 1.2, p.z - 1, 46, {
        colors: [0xffb3e0, 0xffffff, 0xffd36e, 0xbfa8ff],
        speed: 6,
        size: 1.1,
        life: 1.2,
        gravity: -1.5,
      });
      this.announceMissions(this.save.missionProgress('gates', 1));
      this.ui.setPowers(this.power);
    }
  }

  announceMissions(list) {
    for (const m of list || []) {
      const parts = [];
      if (m.reward.coins) parts.push(`${m.reward.coins} stars`);
      if (m.reward.blossoms) parts.push(`${m.reward.blossoms} gems`);
      if (m.reward.keys) parts.push(`${m.reward.keys} token`);
      if (m.reward.shards) parts.push(`${m.reward.shards} shards`);
      if (m.reward.dust) parts.push(`${m.reward.dust} dust`);
      this.ui.toast(`MISSION · ${parts.join(' + ')}`, 'good');
      this.ui.refreshWallet(this.save.d);
      this.ui.setMissions(this.save.d.missions);
    }
  }

  emitTrail(dt) {
    const p = this.player;
    this.trailT -= dt;
    if (this.trailT > 0) return;
    this.trailT = 0.03;
    const trail = getTrail(this.save.d.selectedTrail);
    const color = trail.colors[(Math.random() * trail.colors.length) | 0];
    this.particles.spawn(
      p.x + (Math.random() - 0.5) * 0.5,
      p.y + 0.1 + Math.random() * 0.22,
      p.z + 0.4 + Math.random() * 0.4,
      (Math.random() - 0.5) * 0.5,
      0.25 + Math.random() * 0.45,
      0.6 + Math.random() * 0.6,
      color,
      0.14 + Math.random() * 0.12,
      0.62,
      -0.4,
      2.2
    );
  }

  emitPetals(dt) {
    this.petalT -= dt;
    if (this.petalT > 0) return;
    const w = this.weatherDef();
    this.petalT = 0.11 / Math.max(0.4, w.density || 1);
    const p = this.player;
    const c1 = parseInt(w.color.slice(1), 16);
    const c2 = parseInt(w.accent.slice(1), 16);
    this.particles.spawn(
      p.x + (Math.random() - 0.5) * 16,
      p.y + Math.random() * 5 - 0.5,
      p.z - 4 - Math.random() * 22,
      (Math.random() - 0.5) * 0.8,
      -0.35 - Math.random() * 0.5,
      0.4,
      Math.random() < 0.6 ? c1 : c2,
      0.15 + Math.random() * 0.12,
      3.2,
      0,
      0.2
    );
  }

  stepDead(dt) {
    this.deadT += dt;
    const p = this.player;
    if (this.deathReason === 'fall') {
      p.vy -= GRAVITY * 0.7 * dt;
      p.y = Math.max(-40, p.y + p.vy * dt);
    } else {
      p.speed = Math.max(0, p.speed - dt * 10);
      p.s += p.speed * dt * 0.35;
    }
    this.syncPlayer();
    if (!this.overShown && this.deadT > 0.9) {
      this.overShown = true;
      this.ui.showOver({
        distance: Math.floor(this.distance),
        blossoms: this.blossoms,
        coins: this.coins,
        score: this.score,
        gates: this.gateCount,
        newBest: this.newBest,
        revive: this.deathReason !== 'fall' && !this.revived && this.save.d.keys > 0,
        keys: this.save.d.keys,
        missions: this.save.d.missions,
        deathReason: this.deathReason,
      });
      this.ui.refreshWallet(this.save.d);
    }
    if (this.deathReason === 'fall' && this.deadT >= 5.1) this.home();
  }

  /* ── realms, weather, pets, wild hunts ─────────────────────── */

  tickRealm(dt) {
    const realm = BIOMES[this.biome % BIOMES.length];
    if (!this.weather) {
      this.weather = realm.weather[0];
      this.weatherT = 0;
    }
    this.weatherT += dt;
    if (this.weatherT > 28) {
      this.weatherT = 0;
      const list = realm.weather;
      this.weather = list[(list.indexOf(this.weather) + 1) % list.length];
      this.ui.toast(`WEATHER · ${this.weather.toUpperCase()}`, 'good');
    }
  }

  weatherDef() {
    return (
      WEATHERS[this.weather] || {
        color: '#ffd6ee',
        accent: '#ffffff',
        speed: 6,
        density: 1,
        icon: '✦',
      }
    );
  }

  catchWild() {
    const luck = 1 + this.realm * 0.18 + (this.power.luckyStar > 0 ? 1.8 : 0);
    const wild = rollWild(this.biome, Math.random, luck);
    const fresh = this.save.catchPuffle(wild.id);
    this.wildCount += 1;
    this.pickupPoints += 150;
    this.ui.toast(`${wild.name.toUpperCase()} ${fresh ? 'JOINED THE HOLLOW' : 'SPOTTED'}`, 'good');
    this.audio.play('coin', { rate: 1.32, gain: 1 });
    const p = this.player;
    this.particles.burst(p.x, p.y + 1.2, p.z - 2, 32, {
      colors: [0xffffff, 0xffd6ee, 0xbfa8ff, 0x8ff0ff],
      speed: 4.6,
      size: 1.05,
      life: 1.15,
      gravity: -1,
    });
    this.announceMissions(this.save.missionProgress('wild', 1));
  }

  buildPets() {
    if (this.pets) {
      for (const pet of this.pets) {
        this.scene.remove(pet.pivot);
        disposePuffle(pet);
      }
    }
    this.pets = [];
    this.teamed = (this.save.d.team || []).slice(0, 5);
    for (const id of this.teamed) {
      const pet = buildPuffle(getSpecies(id));
      pet.root.scale.setScalar(0.38);
      pet.pivot.visible = false;
      this.scene.add(pet.pivot);
      this.pets.push(pet);
    }
  }

  petBonus(id) {
    const stage = stageForXp(this.save.petXp(id));
    return 1 + (this.save.petXp(id) / 400) * 0.1 * stage.aura;
  }

  /* ── visuals ───────────────────────────────────────────────── */

  applyVisual(dt) {
    const p = this.player;
    if (this.pets) {
      for (let i = 0; i < this.pets.length; i++) {
        const pet = this.pets[i];
        if (this.state !== 'playing') {
          pet.pivot.visible = false;
          continue;
        }
        const a = this.time * 0.9 + i * 1.35;
        const side = i % 2 === 0 ? -1 : 1;
        const ring = 1.25 + Math.floor(i / 2) * 0.4;
        pet.pivot.visible = true;
        pet.pivot.position.set(
          p.x + side * ring + Math.cos(a) * 0.25,
          p.y + 1.35 + Math.sin(a * 1.6) * 0.16,
          p.z - 0.55 - Math.abs(Math.cos(a)) * 0.55
        );
        pet.root.rotation.y = -a * 0.6;
        pet.root.rotation.z = Math.sin(a * 2) * 0.1;
        animatePuffle(pet, dt, this.time + i * 1.7);
      }
    }
    if (!this.puffle) return;
    const bob = this.state === 'title' ? Math.sin(this.time * 2.1) * 0.035 : 0;

    const rideLift = this.mode === 'water' ? 0.3 : 0;
    this.puffle.pivot.position.set(p.x, p.y + bob + rideLift, p.z);
    // the model's face points +Z, so add a half turn to look down the track
    this.puffle.pivot.rotation.y = Math.PI - p.faceYaw;

    const cartOn = this.mode === 'cart';
    this.cart.visible = cartOn;
    if (cartOn) {
      this.cart.position.set(p.x, p.y, p.z);
      this.cart.rotation.y = Math.PI - p.faceYaw;
      this.cart.rotation.z = this.cartLean * 0.06;
    }
    const raftOn = this.mode === 'water';
    this.raft.visible = raftOn;
    if (raftOn) {
      this.raft.position.set(p.x, 0.06, p.z);
      this.raft.rotation.y = Math.PI - p.faceYaw;
    }
    const zipOn = this.mode === 'zip' && !this.zipOff;
    this.zipBar.visible = zipOn;
    if (zipOn) {
      this.zipBar.position.set(p.x, p.y + 1.0, p.z);
      this.zipBar.rotation.y = Math.PI - p.faceYaw;
    }
    this.cartLean = THREE.MathUtils.damp(this.cartLean, 0, 9, dt);

    const running = this.state === 'playing' && p.grounded && p.slide <= 0;
    animatePuffle(this.puffle, dt, this.time, {
      moving: running ? (p.speed || 0) * 0.75 : 0,
      airborne: this.state === 'playing' && !p.grounded,
    });

    const sliding = p.slide > 0;
    const targetLean = -this.steer * 0.06 + (sliding ? 0.25 : 0);
    this.lean = THREE.MathUtils.damp(this.lean, targetLean, 10, dt);
    this.puffle.root.rotation.z = this.lean;

    const targetTilt = this.power.glide > 0 ? -0.18 : p.grounded ? 0 : -0.12;
    this.tilt = THREE.MathUtils.damp(this.tilt, targetTilt, 8, dt);
    this.puffle.root.rotation.x = this.tilt;

    this.puffle.inner.rotation.y = this.yaw;

    const slidingSquash = sliding ? 0.62 : p.dive > 0 ? 0.72 : 1;
    this.squash = THREE.MathUtils.damp(this.squash, slidingSquash, 14, dt);
    const wide = 1 / Math.sqrt(this.squash);
    const size = this.power.giant > 0 ? 1.45 : 1;
    this.puffle.root.scale.set(wide * size, this.squash * size, wide * size);
    if (this.power.rainbowDash > 0 && this.state === 'playing') {
      this.rainbowT = (this.rainbowT || 0) - dt;
      if (this.rainbowT <= 0) {
        this.rainbowT = 0.09;
        this.particles.burst(p.x, p.y + 0.35, p.z + 0.45, 3, {
          colors: [0xff6fb0, 0xffd34a, 0x6fe0a8, 0x6fc8ff, 0xc6a8ff],
          speed: 1.2,
          size: 0.5,
          life: 0.45,
          gravity: 0.6,
        });
      }
    }

    const auraPulse = 0.3 + Math.sin(this.time * 3) * 0.06 + (this.power.boost > 0 ? 0.2 : 0);
    this.puffle.aura.material.opacity = auraPulse;
    this.puffle.aura.scale.setScalar(2.0 + Math.sin(this.time * 2.4) * 0.08);

    const orbit = this.puffle.orbit;
    for (let i = 0; i < orbit.children.length; i++) {
      const a = this.time * 1.6 + (i / orbit.children.length) * Math.PI * 2;
      orbit.children[i].position.set(Math.cos(a) * 0.72, Math.sin(a * 2) * 0.1, Math.sin(a) * 0.72);
      orbit.children[i].rotation.set(0.4, -a, 0.2);
    }

    const blink = p.invuln > 0 && this.state === 'playing';
    this.puffle.pivot.visible = !blink || Math.floor(this.time * 16) % 2 === 0;
    this.puffle.crystal.rotation.y += dt * 1.2;

    if (this.boardMesh) {
      this.boardMesh.visible = this.board.active;
      if (this.board.active) {
        this.boardMesh.position.y = 0.02 + Math.sin(this.time * 6) * 0.02;
        this.boardMesh.rotation.z = -this.steer * 0.04;
      }
    }
  }

  updateShadow() {
    if (!this.shadow) return;
    const p = this.player;
    const air = Math.max(0, p.y);
    const k = THREE.MathUtils.clamp(1 - air / 5, 0.15, 1);
    this.shadow.position.set(p.x, 0.02, p.z);
    this.shadow.scale.setScalar(0.9 + k * 0.35);
    this.shadow.material.opacity = 0.22 * k;
    this.shadow.visible = this.state !== 'dead' || this.deathReason !== 'fall';
  }

  /** The guardian lives behind the camera during the run and lunges in when it catches you. */
  updateChaser(dt) {
    if (!this.chaser) return;
    const show = this.state === 'dead' && this.deathReason !== 'fall';
    this.chaser.visible = show;
    if (!show) return;
    const p = this.player;
    const gap = Math.max(1.1, this.chaseGap - this.deadT * 9);
    const f = this.world.frameAt(Math.max(0, p.s - gap));
    const wobble = Math.sin(this.time * 8) * 0.09;
    this.chaser.position.set(f.x, 0.55 + wobble, f.z);
    this.chaser.rotation.y = -f.yaw;
    this.chaser.scale.setScalar(1 + Math.sin(this.time * 5) * 0.03);
  }

  snapCamera() {
    const t = this.cameraTargets();
    this.camPos.copy(t.pos);
    this.camLook.copy(t.look);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  cameraTargets() {
    const p = this.player;
    const f = this.world.frameAt(p.s);
    if (this.state === 'title') {
      const swing = Math.sin(this.time * 0.26) * 0.8;
      return {
        pos: new THREE.Vector3(
          p.x - f.fwd[0] * 4.6 + f.right[0] * (2.1 + swing),
          2.4,
          p.z - f.fwd[1] * 4.6 + f.right[1] * (2.1 + swing)
        ),
        look: new THREE.Vector3(p.x, 0.85, p.z),
      };
    }
    const zip = this.mode === 'zip' && !this.zipOff;
    const back = zip ? 8.8 : 7.4;
    const up = zip ? 3.1 : 3.5;
    const ahead = 11;
    return {
      pos: new THREE.Vector3(
        p.x - f.fwd[0] * back + f.right[0] * 0.35,
        up + p.y * (zip ? 0.8 : 0.22),
        p.z - f.fwd[1] * back + f.right[1] * 0.35
      ),
      look: new THREE.Vector3(
        p.x + f.fwd[0] * ahead,
        1.15 + p.y * (zip ? 0.45 : 0.3),
        p.z + f.fwd[1] * ahead
      ),
    };
  }

  updateCamera(dt) {
    const t = this.cameraTargets();
    const smooth = 1 - Math.exp(-dt * 7);
    this.camPos.lerp(t.pos, smooth);
    this.camLook.lerp(t.look, 1 - Math.exp(-dt * 9));
    this.camera.position.copy(this.camPos);

    if (this.shake > 0.001) {
      const s = this.shake * this.shake * 0.55;
      this.camera.position.x += (Math.random() - 0.5) * s;
      this.camera.position.y += (Math.random() - 0.5) * s;
    }
    this.camera.lookAt(this.camLook);
  }
}
