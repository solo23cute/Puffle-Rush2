import * as THREE from 'three';
import { BIOMES } from './catalog.js';
import { BLOSSOM_GEO, BLOSSOM_CORE_GEO } from './shapes.js';
import { cosmosPowerUpForWorld } from './armyverse-cosmos.js';

/**
 * Temple Trail — a lane-based endless causeway in the style of Temple Run.
 *
 * The path is a chain of straight pieces and 90° corner arcs. Everything is
 * addressed by arc length `s` (metres travelled), so the runner only needs to
 * track `s`, a lane and a jump height. Three lanes sit at -LANE_W, 0, +LANE_W.
 */

export const LANE_W = 2.35;
export const TRACK_HALF = 3.6;
const CORNER_R = 5.4;
const QUARTER = Math.PI / 2;
const GEN_AHEAD = 245;
const KEEP_BEHIND = 36;

const fwdOf = (yaw) => [Math.sin(yaw), -Math.cos(yaw)];
const rightOf = (yaw) => [Math.cos(yaw), Math.sin(yaw)];
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[(Math.random() * list.length) | 0];
const WHITE = new THREE.Color(0xffffff);

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 40);
const icoGeo = new THREE.IcosahedronGeometry(0.5, 1);
const coneGeo = new THREE.ConeGeometry(0.5, 1, 7);
const gemGeo = new THREE.OctahedronGeometry(0.34, 0);
const ringGeo = new THREE.TorusGeometry(0.5, 0.05, 8, 20);
const lampGeo = new THREE.SphereGeometry(0.2, 10, 8);
const arrowGeo = (() => {
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, 0, -0.8, -0.62, 0, 0.42, 0.62, 0, 0.42], 3)
  );
  g.computeVertexNormals();
  return g;
})();

const std = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.04, ...extra });

const M = {
  floor: std(0xe6d9c4),
  floorAlt: std(0xd9cbb4),
  base: std(0x8f7f6a),
  rail: std(0xc7b69c),
  rim: std(0xfff0d6, { emissive: 0x2a1a10, emissiveIntensity: 0.15 }),
  seam: std(0xb3a189),
  lane: std(0xfff6e6),
  leaf: std(0x5fbe4c),
  leafDark: std(0x3f9a3c),
  trunk: std(0x8f6547),
  rock: std(0xa8998a),
  statue: std(0xc4b8a4),
  statueDark: std(0x8f8170),
  wood: std(0xb98a68),
  woodDark: std(0x7e583c),
  gold: std(0xffcf45, { metalness: 0.5, roughness: 0.3, emissive: 0x7a4a00, emissiveIntensity: 0.4 }),
  gem: std(0xffb8dc, { emissive: 0xff4f96, emissiveIntensity: 0.5, roughness: 0.25, metalness: 0.1 }),
  spike: std(0xf0e6d2),
  fire: new THREE.MeshBasicMaterial({ color: 0xff8a2a }),
  flame: new THREE.MeshBasicMaterial({ color: 0xffd36e, transparent: true, opacity: 0.92 }),
  crystal: std(0x8ff0ff, { emissive: 0x2fb6c9, emissiveIntensity: 0.9, roughness: 0.3 }),
  rune: new THREE.MeshBasicMaterial({ color: 0xffd6f0 }),
  arrow: new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.85 }),
  pit: new THREE.MeshBasicMaterial({ color: 0x1b1424 }),
  pitRim: std(0x6f5a7a, { emissive: 0x2a1a3a, emissiveIntensity: 0.4 }),
  boulder: std(0xa89ab0, { roughness: 0.9 }),
  metal: std(0x9aa6b8, { metalness: 0.65, roughness: 0.32 }),
  rope: std(0x6f5a44, { roughness: 0.85 }),
  water: new THREE.MeshStandardMaterial({
    color: 0x5fd8e8,
    transparent: true,
    opacity: 0.82,
    roughness: 0.2,
    metalness: 0.1,
    emissive: 0x1f7a92,
    emissiveIntensity: 0.35,
  }),
  foam: new THREE.MeshBasicMaterial({ color: 0xd8fbff, transparent: true, opacity: 0.65 }),
};

const POWER_KINDS = [
  'magnet',
  'shield',
  'boost',
  'freeze',
  'spring',
  'glide',
  'dash',
  'collector',
  'rainbowDash',
  'crystalBooster',
  'doubleRewards',
  'luckyStar',
  'tripleXp',
  'rocket',
  'warp',
  'infiniteJump',
  'invisible',
  'megaCoin',
];

const POWER_COLORS = {
  magnet: 0xff7fbf,
  shield: 0x7ee6ff,
  boost: 0xffd34a,
  freeze: 0x8fd8ff,
  spring: 0x8ff0a8,
  glide: 0xbfa8ff,
  dash: 0xff7a4a,
  collector: 0xc6a8ff,
  rainbowDash: 0xff8fc2,
  crystalBooster: 0x8ff0ff,
  doubleRewards: 0xffd34a,
  luckyStar: 0xfff3a8,
  tripleXp: 0xbfa8ff,
  rocket: 0xff7a4a,
  warp: 0xa89aff,
  infiniteJump: 0xc6ffd6,
  invisible: 0xd8c8ff,
  megaCoin: 0xffd34a,
};

export class World {
  constructor(scene, textures) {
    this.scene = scene;
    this.tex = textures;
    this.camera = textures.camera || null;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.pieces = [];
    this.obstacles = [];
    this.pickups = [];
    this.gates = [];
    this.biomeIndex = 0;
    this.biome = BIOMES[0];
    this.cosmosWorldId = 0;
    this.time = 0;
    this.playerS = 0;
    this.coinMat = new THREE.SpriteMaterial({
      map: textures.coin,
      transparent: true,
      depthWrite: false,
    });
    this.setBiome(0);
    this.reset();
  }

  /* ── lifecycle ─────────────────────────────────────────────── */

  reset() {
    for (const p of this.pieces) this.root.remove(p.group);
    for (const o of this.obstacles) this.root.remove(o.mesh);
    for (const pk of this.pickups) this.root.remove(pk.mesh);
    for (const g of this.gates) this.root.remove(g.mesh);
    this.pieces = [];
    this.obstacles = [];
    this.pickups = [];
    this.gates = [];
    this.total = 0;
    this.cursor = { x: 0, z: 0 };
    this.yaw = 0;
    this.playerS = 0;
    this.serial = 1;
    this.nextPower = 260;
    this.nextGate = 560;
    this.nextSpecial = 420;
    this.specialIdx = 0;
    this.specialCycle = ['zip', 'cart', 'water'];
    this.straightsUntilCorner = 3;
    this.nextTurnDir = Math.random() < 0.5 ? -1 : 1;
    this.addStraight(64, true);
    while (this.total < GEN_AHEAD) this.grow();
  }

  setBiome(index) {
    const b = BIOMES[index % BIOMES.length];
    this.biome = b;
    this.biomeIndex = index;
    this.cosmosWorldId = b.worldId || b.worldStart || 0;
    M.floor.color.set(b.rock).lerp(WHITE, 0.66);
    M.floorAlt.color.set(b.rock).lerp(WHITE, 0.56);
    M.base.color.set(b.rockDark).multiplyScalar(0.72);
    M.rail.color.set(b.rock).lerp(WHITE, 0.4);
    M.seam.color.set(b.rockDark).lerp(WHITE, 0.15);
    M.rim.color.set(b.crystal).lerp(WHITE, 0.55);
    M.lane.color.set(b.crystal).lerp(WHITE, 0.7);
    M.leaf.color.set(b.leaf);
    M.leafDark.color.set(b.leafDark);
    M.crystal.color.set(b.crystal);
    M.crystal.emissive.set(new THREE.Color(b.crystal).multiplyScalar(0.45));
    M.statue.color.set(b.rock).lerp(WHITE, 0.35);
    M.rock.color.set(b.rockDark).lerp(WHITE, 0.2);
    M.water.color.set(b.crystal).lerp(new THREE.Color(0x38c6e0), 0.5);
    M.water.emissive.set(new THREE.Color(b.crystal).multiplyScalar(0.25));
    return b;
  }

  /* ── path maths ────────────────────────────────────────────── */

  frameAt(s) {
    const p = this.pieceAt(s);
    let x = 0;
    let z = 0;
    let yaw = 0;
    if (p) {
      if (p.type === 'straight') {
        const t = THREE.MathUtils.clamp(s - p.s0, 0, p.len);
        const f = fwdOf(p.yaw0);
        x = p.start.x + f[0] * t;
        z = p.start.z + f[1] * t;
        yaw = p.yaw0;
      } else {
        const phi = THREE.MathUtils.clamp((s - p.s0) / p.R, 0, QUARTER);
        yaw = p.yaw0 + p.turn * phi;
        const r = rightOf(yaw);
        x = p.center.x - r[0] * p.R * p.turn;
        z = p.center.z - r[1] * p.R * p.turn;
      }
    }
    return { x, z, yaw, right: rightOf(yaw), fwd: fwdOf(yaw) };
  }

  pieceAt(s) {
    for (let i = this.pieces.length - 1; i >= 0; i--) {
      const p = this.pieces[i];
      if (s >= p.s0 && s <= p.s1) return p;
    }
    if (!this.pieces.length) return null;
    if (s < this.pieces[0].s0) return this.pieces[0];
    return this.pieces[this.pieces.length - 1];
  }

  /** Which set piece ("run", "zip", "cart", "water") the path is in at s. */
  modeAt(s) {
    const p = this.pieceAt(s);
    return (p && p.mode) || 'run';
  }

  pointAt(s, lane = 0, y = 0) {
    const f = this.frameAt(s);
    return new THREE.Vector3(
      f.x + f.right[0] * lane * LANE_W,
      y,
      f.z + f.right[1] * lane * LANE_W
    );
  }

  /** The next corner within reach of the runner, if any. */
  upcomingTurn(s) {
    for (const p of this.pieces) {
      if (p.type !== 'corner') continue;
      const dist = p.s0 - s;
      if (dist >= -0.8 && dist < 24) return { dir: p.turn, dist, s: p.s0 };
      if (dist >= 24) break;
    }
    return null;
  }

  crossedCorner(prevS, s) {
    for (const p of this.pieces) {
      if (p.type !== 'corner') continue;
      if (prevS < p.s0 && s >= p.s0) return p;
      if (p.s0 > s) break;
    }
    return null;
  }

  /** Reveal the path ahead and drop everything the runner has left behind. */
  update(s) {
    this.playerS = s;
    let guard = 0;
    while (this.total < s + GEN_AHEAD && guard++ < 12) this.grow();

    while (this.pieces.length > 3 && this.pieces[0].s1 < s - KEEP_BEHIND) {
      const p = this.pieces.shift();
      this.root.remove(p.group);
    }
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      if (o.s < s - KEEP_BEHIND) {
        this.root.remove(o.mesh);
        this.obstacles.splice(i, 1);
      }
    }
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      if (pk.s < s - KEEP_BEHIND || (pk.taken && pk.s < s - 8)) {
        this.root.remove(pk.mesh);
        this.pickups.splice(i, 1);
      }
    }
    for (let i = this.gates.length - 1; i >= 0; i--) {
      const g = this.gates[i];
      if (g.s < s - 60) {
        this.root.remove(g.mesh);
        this.gates.splice(i, 1);
      }
    }
  }

  clearAhead(s, dist) {
    for (const o of this.obstacles) {
      if (o.s > s && o.s < s + dist) {
        o.cleared = true;
        o.mesh.visible = false;
      }
    }
  }

  /* ── generation ────────────────────────────────────────────── */

  grow() {
    // Temple Run 2 set pieces: zip line, mine cart, then rapids, on rotation.
    if (this.total >= this.nextSpecial) {
      const mode = this.specialCycle[this.specialIdx++ % this.specialCycle.length];
      this.addStraight(rand(46, 58), false, mode);
      this.nextSpecial = this.total + 680 + rand(0, 420);
      this.straightsUntilCorner = 2;
      return;
    }
    if (this.straightsUntilCorner <= 0) {
      this.addCorner(this.nextTurnDir);
      this.nextTurnDir = Math.random() < 0.5 ? -1 : 1;
      this.straightsUntilCorner = Math.random() < 0.45 ? 2 : 1;
    } else {
      this.addStraight(rand(28, 44));
      this.straightsUntilCorner -= 1;
    }
  }

  addStraight(len, safe = false, mode = 'run') {
    const start = { ...this.cursor };
    const yaw = this.yaw;
    const s0 = this.total;
    const s1 = s0 + len;
    const group = new THREE.Group();
    const f = fwdOf(yaw);
    group.position.set(start.x + f[0] * len * 0.5, 0, start.z + f[1] * len * 0.5);
    group.rotation.y = -yaw;
    this.root.add(group);

    const floor = new THREE.Mesh(boxGeo, Math.random() < 0.5 ? M.floor : M.floorAlt);
    floor.scale.set(TRACK_HALF * 2, 0.5, len);
    floor.position.y = -0.25;
    floor.receiveShadow = true;
    group.add(floor);

    const base = new THREE.Mesh(boxGeo, M.base);
    base.scale.set(TRACK_HALF * 2 + 0.9, 5.2, len + 0.4);
    base.position.y = -3;
    group.add(base);

    // glowing edge trim
    for (const side of [-1, 1]) {
      const trim = new THREE.Mesh(boxGeo, M.rim);
      trim.scale.set(0.34, 0.16, len);
      trim.position.set(side * (TRACK_HALF - 0.1), 0.02, 0);
      group.add(trim);

      const rail = new THREE.Mesh(boxGeo, M.rail);
      rail.scale.set(0.36, 0.2, len);
      rail.position.set(side * (TRACK_HALF + 0.18), 1.02, 0);
      group.add(rail);
    }

    // lane guides — three clear running lanes
    for (const laneEdge of [-LANE_W / 2, LANE_W / 2]) {
      const line = new THREE.Mesh(boxGeo, M.lane);
      line.scale.set(0.05, 0.02, len - 0.6);
      line.position.set(laneEdge, 0.012, 0);
      group.add(line);
    }

    // balustrade posts
    const step = 8.5;
    for (let z = -len / 2 + 2; z < len / 2 - 1; z += step) {
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(boxGeo, M.rail);
        post.scale.set(0.5, 1.05, 0.5);
        post.position.set(side * (TRACK_HALF + 0.18), 0.5, z);
        post.castShadow = true;
        group.add(post);
        const cap = new THREE.Mesh(boxGeo, M.rim);
        cap.scale.set(0.62, 0.1, 0.62);
        cap.position.set(side * (TRACK_HALF + 0.18), 1.08, z);
        group.add(cap);
      }
    }

    // stone seams
    for (let z = -len / 2 + 3; z < len / 2 - 2; z += 5.2) {
      const seam = new THREE.Mesh(boxGeo, M.seam);
      seam.scale.set(TRACK_HALF * 2 - 1.2, 0.02, 0.07);
      seam.position.set(0, 0.008, z);
      group.add(seam);
    }

    // braziers
    for (let z = -len / 2 + 6; z < len / 2 - 4; z += 18) {
      for (const side of [-1, 1]) {
        if (Math.random() < 0.35) continue;
        const post = new THREE.Mesh(cylGeo, M.statueDark);
        post.scale.set(0.22, 1.35, 0.22);
        post.position.set(side * (TRACK_HALF - 0.42), 0.67, z);
        group.add(post);
        const bowl = new THREE.Mesh(cylGeo, M.rail);
        bowl.scale.set(0.34, 0.16, 0.34);
        bowl.position.set(side * (TRACK_HALF - 0.42), 1.4, z);
        group.add(bowl);
        const flame = new THREE.Mesh(coneGeo, M.flame);
        flame.scale.set(0.3, 0.5, 0.3);
        flame.position.set(side * (TRACK_HALF - 0.42), 1.68, z);
        group.add(flame);
        const lamp = new THREE.Mesh(lampGeo, M.fire);
        lamp.position.set(side * (TRACK_HALF - 0.42), 1.52, z);
        group.add(lamp);
      }
    }

    // jungle beyond the rails
    for (let z = -len / 2 + 3; z < len / 2 - 2; z += rand(9, 14)) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const x = side * (TRACK_HALF + rand(1.4, 4.6));
      const rock = new THREE.Mesh(icoGeo, M.rock);
      rock.scale.set(rand(1.2, 2.2), rand(0.8, 1.6), rand(1.2, 2.2));
      rock.position.set(x, rand(-2.6, -1.4), z);
      rock.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
      group.add(rock);
      if (Math.random() < 0.7) {
        const trunk = new THREE.Mesh(cylGeo, M.trunk);
        trunk.scale.set(0.16, rand(1.4, 2.4), 0.16);
        trunk.position.set(x, rock.position.y + 1.1, z);
        group.add(trunk);
        const crown = new THREE.Mesh(icoGeo, Math.random() < 0.5 ? M.leaf : M.leafDark);
        crown.scale.set(rand(1.2, 1.9), rand(0.9, 1.4), rand(1.2, 1.9));
        crown.position.set(x, rock.position.y + rand(2.2, 3), z);
        crown.castShadow = true;
        group.add(crown);
      }
    }

    if (mode === 'zip') {
      const rope = new THREE.Mesh(cylGeo, M.rope);
      rope.scale.set(0.06, len, 0.06);
      rope.rotation.x = Math.PI / 2;
      rope.position.y = 3.85;
      group.add(rope);
      for (const z of [-len / 2 + 0.6, len / 2 - 0.6]) {
        for (const side of [-1, 1]) {
          const post = new THREE.Mesh(boxGeo, M.woodDark);
          post.scale.set(0.3, 4.5, 0.3);
          post.position.set(side * (TRACK_HALF - 0.15), 2.25, z);
          group.add(post);
        }
        const bar = new THREE.Mesh(boxGeo, M.woodDark);
        bar.scale.set(TRACK_HALF * 2 - 0.1, 0.26, 0.32);
        bar.position.set(0, 4.4, z);
        group.add(bar);
        const brace = new THREE.Mesh(boxGeo, M.rope);
        brace.scale.set(0.1, 1.6, 0.1);
        brace.position.set(0, 3.7, z);
        group.add(brace);
      }
      for (let z = -len / 2 + 8; z < len / 2 - 6; z += 14) {
        const hanger = new THREE.Mesh(boxGeo, M.rope);
        hanger.scale.set(0.05, 0.45, 0.05);
        hanger.position.set(0, 3.6, z);
        group.add(hanger);
        const handle = new THREE.Mesh(boxGeo, M.gold);
        handle.scale.set(0.7, 0.07, 0.07);
        handle.position.set(0, 3.36, z);
        group.add(handle);
      }
    }

    if (mode === 'cart') {
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(boxGeo, M.metal);
        rail.scale.set(0.12, 0.14, len);
        rail.position.set(side * 0.72, 0.16, 0);
        group.add(rail);
      }
      for (let z = -len / 2 + 0.8; z < len / 2 - 0.6; z += 1.4) {
        const sleeper = new THREE.Mesh(boxGeo, M.woodDark);
        sleeper.scale.set(2.0, 0.1, 0.24);
        sleeper.position.set(0, 0.07, z);
        group.add(sleeper);
      }
      for (const z of [-len / 2 + 0.4, len / 2 - 0.4]) {
        for (const side of [-1, 1]) {
          const post = new THREE.Mesh(boxGeo, M.woodDark);
          post.scale.set(0.32, 3.4, 0.32);
          post.position.set(side * (TRACK_HALF - 0.2), 1.7, z);
          group.add(post);
        }
        const beam = new THREE.Mesh(boxGeo, M.wood);
        beam.scale.set(TRACK_HALF * 2, 0.3, 0.36);
        beam.position.set(0, 3.5, z);
        group.add(beam);
      }
    }

    if (mode === 'water') {
      const water = new THREE.Mesh(boxGeo, M.water);
      water.scale.set(TRACK_HALF * 2 - 0.2, 0.14, len - 0.3);
      water.position.y = 0.06;
      group.add(water);
      for (let z = -len / 2 + 3; z < len / 2 - 3; z += 5.5) {
        for (const side of [-1, 1]) {
          const foam = new THREE.Mesh(boxGeo, M.foam);
          foam.scale.set(0.4, 0.02, 1.4);
          foam.position.set(side * rand(0.8, 2.7), 0.14, z + rand(-1.4, 1.4));
          group.add(foam);
        }
      }
      for (const side of [-1, 1]) {
        const bank = new THREE.Mesh(boxGeo, M.rock);
        bank.scale.set(0.8, 1.0, len);
        bank.position.set(side * (TRACK_HALF + 0.3), 0.5, 0);
        group.add(bank);
      }
    }

    const piece = {
      id: this.serial++,
      type: 'straight',
      s0,
      s1,
      len,
      mode,
      start,
      yaw0: yaw,
      turn: 0,
      group,
    };
    this.pieces.push(piece);

    this.total = s1;
    this.cursor = { x: start.x + f[0] * len, z: start.z + f[1] * len };
    this.yaw = yaw;

    if (!safe) this.populateStraight(piece);
  }

  addCorner(dir) {
    const R = CORNER_R;
    const s0 = this.total;
    const len = R * QUARTER;
    const r = rightOf(this.yaw);
    const center = {
      x: this.cursor.x + r[0] * R * dir,
      z: this.cursor.z + r[1] * R * dir,
    };
    const yaw1 = this.yaw + dir * QUARTER;

    const group = new THREE.Group();
    this.root.add(group);

    const plate = new THREE.Mesh(cylGeo, M.floor);
    plate.scale.set(R + TRACK_HALF + 0.9, 0.5, R + TRACK_HALF + 0.9);
    plate.position.set(center.x, -0.26, center.z);
    plate.receiveShadow = true;
    group.add(plate);

    const base = new THREE.Mesh(cylGeo, M.base);
    base.scale.set(R + TRACK_HALF + 0.4, 5.2, R + TRACK_HALF + 0.4);
    base.position.set(center.x, -3.05, center.z);
    group.add(base);

    const ring = new THREE.Mesh(new THREE.RingGeometry(R + TRACK_HALF + 0.3, R + TRACK_HALF + 0.95, 48), M.rim);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(center.x, 0.005, center.z);
    group.add(ring);

    // pillars around the plaza edge
    for (let i = 0; i < 3; i++) {
      const a = this.yaw + dir * (0.35 + i * 0.75);
      const px = center.x + Math.cos(a) * (R + TRACK_HALF + 0.2);
      const pz = center.z - Math.sin(a) * (R + TRACK_HALF + 0.2);
      const post = new THREE.Mesh(boxGeo, M.rail);
      post.scale.set(0.75, 2.4, 0.75);
      post.position.set(px, 1.2, pz);
      post.castShadow = true;
      group.add(post);
      const cap = new THREE.Mesh(boxGeo, M.rim);
      cap.scale.set(0.95, 0.16, 0.95);
      cap.position.set(px, 2.45, pz);
      group.add(cap);
    }

    const piece = {
      id: this.serial++,
      type: 'corner',
      s0,
      s1: s0 + len,
      len,
      R,
      turn: dir,
      center,
      yaw0: this.yaw,
      group,
    };
    this.pieces.push(piece);

    // floor chevrons pointing into the turn
    for (let i = 0; i < 2; i++) {
      const at = s0 + 0.9 + i * 1.8;
      const f = this.frameAt(at);
      const arrow = new THREE.Mesh(arrowGeo, M.arrow);
      arrow.position.set(f.x, 0.03, f.z);
      arrow.rotation.y = -yaw1;
      arrow.scale.setScalar(1.15);
      group.add(arrow);
    }

    this.total = s0 + len;
    this.yaw = yaw1;
    const endRight = rightOf(yaw1);
    this.cursor = {
      x: center.x - endRight[0] * R * dir,
      z: center.z - endRight[1] * R * dir,
    };

    if (Math.random() < 0.55) {
      for (let i = 0; i < 5; i++) {
        const at = s0 + (len * (i + 0.5)) / 5;
        this.addPickup('coin', at, 0, 0.8);
      }
    }
  }

  populateStraight(p) {
    const difficulty = Math.min(1, p.s0 / 1500);
    const usableStart = p.s0 + 13;
    const usableEnd = p.s1 - 11;
    if (usableEnd - usableStart < 5) return;

    if (p.mode === 'zip') {
      const count = Math.floor((p.len - 9) / 2.2);
      for (let i = 0; i < count; i++) this.addPickup('coin', p.s0 + 5 + i * 2.2, 0, 2.6);
      return;
    }

    if (p.mode === 'cart') {
      this.addObstacle('pit', p.s0 + p.len * 0.42, null);
      if (Math.random() < 0.6) this.addObstacle('branch', p.s0 + p.len * 0.72, null);
      for (let i = 0; i < 5; i++) this.addPickup('coin', p.s0 + 9 + i * 2, 0, 0.8);
      return;
    }

    if (p.mode === 'water') {
      const lanes = [-1, 0, 1].sort(() => Math.random() - 0.5).slice(0, 2);
      for (const lane of lanes) this.addObstacle('boulder', p.s0 + p.len * 0.55, lane);
      const lane = pick([-1, 0, 1]);
      for (let i = 0; i < 7; i++) this.addPickup('coin', p.s0 + 8 + i * 2.2, lane, 0.8);
      return;
    }

    if (p.s0 > 110 && Math.random() < 0.62 + difficulty * 0.33) {
      const kind = pick([
        'hurdle',
        'hurdle',
        'branch',
        'branch',
        'block',
        'block',
        'fire',
        'pit',
        'boulder',
        'spikes',
      ]);
      this.addObstacleGroup(kind, rand(usableStart + 2, usableEnd - 2));
    }

    if (p.s0 > 700 && Math.random() < 0.4) {
      const at = rand(usableStart, usableEnd);
      this.addObstacleGroup(pick(['hurdle', 'branch', 'block', 'fire']), at);
    }

    // coin run
    if (Math.random() < 0.8) {
      const lane = pick([-1, 0, 1]);
      const count = 5 + ((Math.random() * 4) | 0);
      const gap = 1.85;
      const startS = rand(usableStart, Math.max(usableStart, usableEnd - count * gap));
      const arc = Math.random() < 0.3;
      for (let i = 0; i < count; i++) {
        const y = arc ? 0.75 + Math.sin((i / (count - 1)) * Math.PI) * 1.55 : 0.8;
        this.addPickup('coin', startS + i * gap, lane, y);
      }
    }

    // crystal cluster
    if (Math.random() < 0.34) {
      const lane = pick([-1, 0, 1]);
      const startS = rand(usableStart, usableEnd - 6);
      for (let i = 0; i < 3; i++) this.addPickup('gem', startS + i * 2.1, lane, 0.95);
    }

    // A milestone that lands on a corner rolls forward to the next straight
    // instead of waiting forever for a piece that contains it.
    if (this.nextPower < p.s1) {
      const at = Math.max(this.nextPower, p.s0 + 8);
      if (at < p.s1 - 5) {
        const worldId = this.cosmosWorldId ? ((this.cosmosWorldId - 1 + Math.floor(at / 300)) % 10000) + 1 : ((Math.floor(at / 300) % 10000) + 1);
        const dishPower = cosmosPowerUpForWorld(worldId);
        this.addPickup('power', at, pick([-1, 0, 1]), 1.15, dishPower.effect, dishPower.id);
        this.nextPower = at + rand(300, 480);
      }
    }

    if (this.nextGate < p.s1) {
      const at = Math.max(this.nextGate, p.s0 + 8);
      if (at < p.s1 - 6) {
        this.addGate(at);
        this.nextGate = at + 520;
      }
    }
  }

  addObstacleGroup(kind, at) {
    if (kind === 'branch') {
      this.addObstacle('branch', at, null);
      return;
    }
    if (kind === 'pit') {
      this.addObstacle('pit', at, null);
      return;
    }
    if (kind === 'hurdle' || kind === 'fire' || kind === 'spikes') {
      if (Math.random() < 0.55) {
        this.addObstacle(kind, at, pick([-1, 0, 1]));
      } else {
        if (kind === 'hurdle') this.addObstacle('hurdle', at, null);
        else {
          for (const lane of [-1, 0, 1]) this.addObstacle(kind, at, lane);
        }
      }
      return;
    }
    // tall blockers: one or two lanes, never all three
    const lanes = [-1, 0, 1].sort(() => Math.random() - 0.5);
    const count = Math.random() < 0.35 + Math.min(0.25, at / 3000) ? 2 : 1;
    for (let i = 0; i < count; i++) this.addObstacle(kind, at, lanes[i]);
  }

  addObstacle(kind, s, lane) {
    const g = new THREE.Group();
    const full = lane === null;
    const width = full ? TRACK_HALF * 2 - 0.3 : LANE_W - 0.15;
    let height = 0.8;

    if (kind === 'hurdle') {
      height = 0.82;
      for (const px of [-width / 2 + 0.16, width / 2 - 0.16]) {
        const post = new THREE.Mesh(boxGeo, M.woodDark);
        post.scale.set(0.14, 0.95, 0.16);
        post.position.set(px, 0.48, 0);
        g.add(post);
      }
      const bar = new THREE.Mesh(boxGeo, M.wood);
      bar.scale.set(width, 0.32, 0.2);
      bar.position.y = 0.66;
      bar.castShadow = true;
      g.add(bar);
      const stripe = new THREE.Mesh(boxGeo, M.rim);
      stripe.scale.set(width - 0.1, 0.09, 0.22);
      stripe.position.y = 0.66;
      g.add(stripe);
    } else if (kind === 'branch') {
      height = 0.4;
      const span = TRACK_HALF * 2 + 0.3;
      const log = new THREE.Mesh(cylGeo, M.trunk);
      log.scale.set(0.26, span, 0.26);
      log.rotation.z = Math.PI / 2;
      log.position.y = 1.32;
      log.castShadow = true;
      g.add(log);
      for (let i = 0; i < 5; i++) {
        const vine = new THREE.Mesh(coneGeo, i % 2 ? M.leaf : M.leafDark);
        vine.scale.set(0.2, rand(0.5, 0.95), 0.2);
        vine.position.set(rand(-span / 2 + 0.4, span / 2 - 0.4), 1.12, rand(-0.1, 0.1));
        vine.rotation.x = Math.PI;
        g.add(vine);
      }
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(cylGeo, M.woodDark);
        post.scale.set(0.16, 1.3, 0.16);
        post.position.set(side * (span / 2 - 0.2), 0.65, 0);
        g.add(post);
      }
    } else if (kind === 'block') {
      height = 2.05;
      const body = new THREE.Mesh(boxGeo, M.statue);
      body.scale.set(Math.min(width, 1.85), 1.75, 0.85);
      body.position.y = 0.87;
      body.castShadow = true;
      g.add(body);
      const head = new THREE.Mesh(icoGeo, M.statue);
      head.scale.set(1.15, 1.05, 1.05);
      head.position.y = 1.95;
      g.add(head);
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(boxGeo, M.rune);
        eye.scale.set(0.18, 0.1, 0.08);
        eye.position.set(side * 0.26, 2, 0.47);
        g.add(eye);
      }
      const plinth = new THREE.Mesh(boxGeo, M.statueDark);
      plinth.scale.set(Math.min(width, 1.95) + 0.15, 0.2, 1);
      plinth.position.y = 0.1;
      g.add(plinth);
    } else if (kind === 'pit') {
      height = 0;
      const hole = new THREE.Mesh(boxGeo, M.pit);
      hole.scale.set(width, 0.16, 2.8);
      hole.position.y = -0.06;
      g.add(hole);
      for (const side of [-1, 1]) {
        const rim = new THREE.Mesh(boxGeo, M.pitRim);
        rim.scale.set(width, 0.2, 0.22);
        rim.position.set(0, 0.04, side * 1.4);
        g.add(rim);
      }
      for (let i = 0; i < 4; i++) {
        const spark = new THREE.Mesh(coneGeo, M.crystal);
        spark.scale.set(0.16, 0.6, 0.16);
        spark.position.set(rand(-width / 2 + 0.4, width / 2 - 0.4), 0.3, rand(-1.1, 1.1));
        spark.rotation.x = Math.PI;
        g.add(spark);
      }
    } else if (kind === 'fire') {
      height = 1.05;
      for (let i = 0; i < 3; i++) {
        const flame = new THREE.Mesh(coneGeo, M.fire);
        flame.scale.set(0.34, rand(0.9, 1.35), 0.34);
        flame.position.set((i - 1) * (width / 3), 0.55, 0);
        g.add(flame);
        const core = new THREE.Mesh(coneGeo, M.flame);
        core.scale.set(0.19, 0.75, 0.19);
        core.position.set((i - 1) * (width / 3), 0.5, 0);
        g.add(core);
      }
      const grate = new THREE.Mesh(boxGeo, M.statueDark);
      grate.scale.set(width, 0.18, 0.5);
      grate.position.y = 0.09;
      g.add(grate);
    } else if (kind === 'spikes') {
      height = 1.0;
      for (let i = 0; i < 4; i++) {
        const spike = new THREE.Mesh(coneGeo, M.spike);
        spike.scale.set(0.22, rand(0.85, 1.15), 0.22);
        spike.position.set(-width / 2 + 0.28 + (i * (width - 0.56)) / 3, 0.5, rand(-0.18, 0.18));
        g.add(spike);
      }
      const basePlate = new THREE.Mesh(boxGeo, M.statueDark);
      basePlate.scale.set(width, 0.14, 0.8);
      basePlate.position.y = 0.07;
      g.add(basePlate);
    } else {
      // rolling boulder
      height = 2.0;
      const ball = new THREE.Mesh(icoGeo, M.boulder);
      ball.scale.setScalar(1.75);
      ball.position.y = 0.88;
      ball.castShadow = true;
      g.add(ball);
      for (let i = 0; i < 3; i++) {
        const crack = new THREE.Mesh(boxGeo, M.seam);
        crack.scale.set(0.5, 0.06, 0.06);
        crack.position.set(rand(-0.4, 0.4), 0.9 + i * 0.32, 0.1);
        g.add(crack);
      }
    }

    const pos = this.pointAt(s, lane ?? 0, 0);
    g.position.set(pos.x, 0, pos.z);
    g.rotation.y = -this.frameAt(s).yaw;
    this.root.add(g);
    this.obstacles.push({ kind, s, lane, width, height, mesh: g, cleared: false, spin: 0 });
  }

  addPickup(kind, s, lane, y, powerKind = 'magnet', dishId = 0) {
    let mesh;
    let baseY = y;
    if (kind === 'coin') {
      mesh = new THREE.Sprite(this.coinMat);
      mesh.scale.set(0.95, 0.95, 1);
    } else if (kind === 'gem') {
      mesh = new THREE.Group();
      const bloom = new THREE.Mesh(BLOSSOM_GEO, M.gem);
      bloom.scale.setScalar(1.35);
      mesh.add(bloom);
      const core = new THREE.Mesh(BLOSSOM_CORE_GEO, M.gold);
      core.scale.setScalar(1.5);
      core.position.z = 0.1;
      mesh.add(core);
    } else {
      const color = POWER_COLORS[powerKind] || 0xffffff;
      mesh = new THREE.Group();
      const orb = new THREE.Mesh(
        icoGeo,
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.8,
          roughness: 0.25,
        })
      );
      orb.scale.setScalar(0.9);
      mesh.add(orb);
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: color,
          emissiveIntensity: 1.2,
          roughness: 0.2,
        })
      );
      ring.rotation.x = Math.PI / 2;
      mesh.add(ring);
      if (this.tex.sparkle) {
        const glow = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.tex.sparkle,
            color,
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        glow.scale.setScalar(2.1);
        mesh.add(glow);
      }
    }

    const pos = this.pointAt(s, lane, baseY);
    mesh.position.copy(pos);
    this.root.add(mesh);
    this.pickups.push({
      kind,
      powerKind,
      dishId,
      s,
      lane,
      y: baseY,
      baseY,
      mesh,
      taken: false,
      phase: Math.random() * Math.PI * 2,
    });
  }

  addGate(s) {
    const g = new THREE.Group();
    const span = TRACK_HALF * 2 + 1.2;
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(boxGeo, M.statue);
      post.scale.set(0.55, 4.4, 0.55);
      post.position.set(side * (TRACK_HALF + 0.1), 2.2, 0);
      post.castShadow = true;
      g.add(post);
      const rune = new THREE.Mesh(boxGeo, M.rune);
      rune.scale.set(0.12, 1.6, 0.08);
      rune.position.set(side * (TRACK_HALF - 0.12), 2.3, 0.3);
      g.add(rune);
    }
    const beam = new THREE.Mesh(boxGeo, M.statue);
    beam.scale.set(span, 0.7, 0.7);
    beam.position.y = 4.5;
    beam.castShadow = true;
    g.add(beam);
    const crest = new THREE.Mesh(icoGeo, M.crystal);
    crest.scale.setScalar(1.1);
    crest.position.y = 5.05;
    g.add(crest);

    const pos = this.pointAt(s, 0, 0);
    g.position.set(pos.x, 0, pos.z);
    g.rotation.y = -this.frameAt(s).yaw;
    this.root.add(g);
    this.gates.push({ s, mesh: g, passed: false });
  }

  /* ── animation ─────────────────────────────────────────────── */

  animate(dt, t) {
    this.time = t;
    const near = this.playerS;

    for (const pk of this.pickups) {
      if (pk.taken) {
        pk.mesh.visible = false;
        continue;
      }
      const visible = pk.s > near - 12 && pk.s < near + 150;
      pk.mesh.visible = visible;
      if (!visible) continue;
      const base = pk.mesh.position;
      if (pk.kind === 'coin') {
        const pulse = 0.78 + Math.abs(Math.cos(t * 2.6 + pk.phase)) * 0.28;
        pk.mesh.scale.set(0.95 * pulse, 0.95, 1);
        base.y = pk.baseY + Math.sin(t * 2.4 + pk.phase) * 0.1;
      } else if (pk.kind === 'gem') {
        pk.mesh.rotation.y += dt * 1.9;
        pk.mesh.rotation.z = Math.sin(t * 2 + pk.phase) * 0.2;
        base.y = pk.baseY + Math.sin(t * 2.2 + pk.phase) * 0.12;
      } else {
        pk.mesh.rotation.y += dt * 1.6;
        pk.mesh.position.y = pk.baseY + Math.sin(t * 2.6 + pk.phase) * 0.14;
      }
    }

    for (const o of this.obstacles) {
      if (o.cleared) {
        o.mesh.visible = false;
        continue;
      }
      const visible = o.s > near - 16 && o.s < near + 150;
      o.mesh.visible = visible;
      if (!visible) continue;
      if (o.kind === 'boulder') {
        o.spin += dt * 3.4;
        o.mesh.children[0].rotation.x = o.spin;
        o.mesh.children[0].rotation.z = o.spin * 0.7;
      } else if (o.kind === 'fire') {
        const flick = 0.9 + Math.sin(t * 17 + o.s) * 0.12;
        o.mesh.children[0].scale.y = 1.1 * flick;
        o.mesh.children[2].scale.y = 1.05 * (2 - flick);
      }
    }

    for (const gate of this.gates) {
      gate.mesh.visible = gate.s > near - 40 && gate.s < near + 150;
    }
  }
}
