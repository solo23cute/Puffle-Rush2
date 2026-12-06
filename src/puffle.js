import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BLOSSOM_GEO, BLOSSOM_CORE_GEO, PETAL_GEO, softCircleTexture } from './shapes.js';

/**
 * A Sprite Hollow puffle: a soft pastel spirit ball with a fluffy silhouette,
 * big glossy eyes, blush, a forehead crystal and a species headpiece.
 * The root origin sits at its feet, so squash scales toward the ground.
 */

const BODY_R = 0.52;
const BODY_Y = 0.56;

let blobShadowTex = null;
const softMat = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0, ...extra });

function displace(geo) {
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const d = v.length();
    const n = 1 + 0.035 * Math.sin(v.y * 9 + v.x * 6) + 0.028 * Math.sin(v.z * 11 - v.y * 5);
    v.multiplyScalar((BODY_R * n) / d);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
}

function gradientBody(species) {
  const geo = new THREE.IcosahedronGeometry(BODY_R, 5);
  displace(geo);

  const top = new THREE.Color(species.body[0]);
  const bottom = new THREE.Color(species.body[1]);
  const colors = [];
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const t = THREE.MathUtils.clamp((v.y + BODY_R) / (BODY_R * 2), 0, 1);
    if (species.rainbow) {
      const hue = (Math.atan2(v.z, v.x) / (Math.PI * 2) + 1.6) % 1;
      c.setHSL(hue, 0.68, 0.6 + t * 0.16);
    } else {
      c.copy(bottom).lerp(top, Math.pow(t, 1.15));
    }
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geo;
}

function faceSurfaceSampler(bodyGeo, innerOffsetY) {
  bodyGeo.computeBoundingBox();
  const sample = new THREE.Mesh(bodyGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  sample.position.y = BODY_Y - innerOffsetY;
  sample.updateMatrixWorld(true);
  const raycaster = new THREE.Raycaster();
  const direction = new THREE.Vector3(0, 0, -1);
  const bounds = bodyGeo.boundingBox;
  return {
    bounds,
    frontZ(x, y) {
      raycaster.set(new THREE.Vector3(x, y, bounds.max.z + 1), direction);
      const hit = raycaster.intersectObject(sample, false)[0];
      return hit ? hit.point.z : bounds.max.z;
    },
    dispose() {
      sample.material.dispose();
    },
  };
}

function eye(species, side, parent, surface) {
  const width = surface.bounds.max.x - surface.bounds.min.x;
  const height = surface.bounds.max.y - surface.bounds.min.y;
  const centerY = BODY_Y - parent.position.y;
  const x = side * width * 0.16;
  const y = centerY + height * 0.12;
  const r = width * 0.145;
  // Set the eye stack from the measured front intersection; the rear of each eye
  // embeds in the body while the pupil and glints remain proud of the fur.
  const z = surface.frontZ(x, y) - r * 0.5;

  // All eye parts live in one group centred on the eye, so an animation can
  // close the whole eye (blink) by scaling that group.
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  const place = (mesh, dx, dy, dz) => {
    mesh.position.set(dx, dy, dz);
    group.add(mesh);
  };

  const rim = new THREE.Mesh(
    new THREE.SphereGeometry(r, 18, 16),
    new THREE.MeshStandardMaterial({ color: 0x2c2444, roughness: 0.45 })
  );
  place(rim, 0, 0, -r * 0.08);

  const sclera = new THREE.Mesh(
    new THREE.SphereGeometry(r * 0.95, 20, 18),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.14 })
  );
  place(sclera, 0, 0, r * 0.08);

  const iris = new THREE.Mesh(
    new THREE.SphereGeometry(r * 0.71, 18, 16),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(species.iris).lerp(new THREE.Color(0x2c3a8c), 0.4),
      roughness: 0.12,
      emissive: new THREE.Color(species.iris).multiplyScalar(0.3),
    })
  );
  place(iris, 0, -r * 0.03, r * 0.38);

  const pupil = new THREE.Mesh(
    new THREE.SphereGeometry(r * 0.46, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0x17122a, roughness: 0.2 })
  );
  place(pupil, 0, 0, r * 0.66);

  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const shine = new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 10, 8), shineMat);
  place(shine, r * 0.21, r * 0.28, r * 0.84);
  const shine2 = new THREE.Mesh(new THREE.SphereGeometry(r * 0.105, 8, 6), shineMat);
  place(shine2, -r * 0.24, -r * 0.25, r * 0.84);

  return group;
}

function noseAndSmile(parent, surface) {
  const width = surface.bounds.max.x - surface.bounds.min.x;
  const height = surface.bounds.max.y - surface.bounds.min.y;
  const centerY = BODY_Y - parent.position.y;
  const noseY = centerY + height * 0.037;
  const noseR = width * 0.0326;
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(noseR, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xff93b4, roughness: 0.45 })
  );
  nose.position.set(0, noseY, surface.frontZ(0, noseY) - noseR * 0.32);
  nose.scale.set(1.3, 0.9, 0.7);
  parent.add(nose);

  const smileY = centerY + height * 0.012;
  const smileR = width * 0.043;
  const geo = new THREE.TorusGeometry(smileR, width * 0.0082, 6, 12, Math.PI);
  const smile = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x8c3556 }));
  smile.position.set(0, smileY, surface.frontZ(0, smileY) + width * 0.004);
  smile.rotation.set(0, 0, Math.PI);
  parent.add(smile);
}

function smile(parent, color) {
  const geo = new THREE.TorusGeometry(0.045, 0.011, 6, 10, Math.PI);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color }));
  m.position.set(0, 0.545, 0.487);
  m.rotation.set(0, 0, Math.PI);
  parent.add(m);
}

/**
 * Fine fur: many small lobes merged into one draw call. Each lobe takes the body
 * gradient colour at its own height, so the fringe softens the silhouette instead
 * of reading as a ring of beads.
 */
function furFringe(species, parent) {
  const top = new THREE.Color(species.body[0]);
  const bottom = new THREE.Color(species.body[1]);
  const fluff = new THREE.Color(species.fluff);
  const col = new THREE.Color();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  const base = new THREE.SphereGeometry(0.026, 6, 4);
  const parts = [];
  const dir = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const count = 1150;
  for (let i = 0; i < count; i++) {
    const yy = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - yy * yy));
    const theta = i * 2.399963;
    dir.set(Math.cos(theta) * r, yy, Math.sin(theta) * r).normalize();
    // leave the face clear so the eyes keep their edge
    if (dir.z > 0.34 && dir.y > -0.5 && dir.y < 0.76) continue;
    const wob = 1 + 0.006 * Math.sin(i * 1.7);
    pos.copy(dir).multiplyScalar(BODY_R * 0.982 * wob);
    pos.y += BODY_Y;

    const t = THREE.MathUtils.clamp((pos.y - BODY_Y + BODY_R) / (BODY_R * 2), 0, 1);
    col.copy(bottom).lerp(top, Math.pow(t, 1.15)).lerp(fluff, 0.2);

    const g = base.clone();
    g.translate(pos.x, pos.y, pos.z);
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) col.toArray(arr, k * 3);
    g.setAttribute('color', new THREE.Float32BufferAttribute(arr, 3));
    parts.push(g);
  }
  const merged = mergeGeometries(parts);
  for (const g of parts) g.dispose();
  base.dispose();
  if (!merged) return;
  const mesh = new THREE.Mesh(merged, mat);
  mesh.castShadow = true;
  parent.add(mesh);
}

function shard(color, x, y, z, ry, rz, s = 1) {
  const m = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.11, 0),
    new THREE.MeshStandardMaterial({
      color,
      emissive: new THREE.Color(color).multiplyScalar(0.55),
      roughness: 0.2,
      metalness: 0.1,
    })
  );
  m.scale.set(0.7 * s, 1.7 * s, 0.7 * s);
  m.position.set(x, y, z);
  m.rotation.set(0, ry, rz);
  return m;
}

export function headpiece(type, species) {
  const g = new THREE.Group();
  const top = BODY_Y + 0.5;

  if (type === 'leaf') {
    for (const side of [-1, 1]) {
      const leaf = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.42, 5),
        new THREE.MeshStandardMaterial({ color: 0x74d24a, roughness: 0.5 })
      );
      leaf.scale.set(1, 1, 0.32);
      leaf.position.set(side * 0.23, top + 0.02, 0.02);
      leaf.rotation.z = side * -0.62;
      g.add(leaf);
    }
    const flower = new THREE.Mesh(
      BLOSSOM_GEO,
      new THREE.MeshStandardMaterial({
        color: 0xffcf4a,
        emissive: 0xd88a12,
        emissiveIntensity: 0.25,
        roughness: 0.35,
      })
    );
    flower.scale.setScalar(0.62);
    flower.position.set(0, top + 0.06, 0.04);
    flower.rotation.x = 0.45;
    g.add(flower);
    const core = new THREE.Mesh(
      BLOSSOM_CORE_GEO,
      new THREE.MeshStandardMaterial({ color: 0xffe27a, emissive: 0xffb01f, emissiveIntensity: 0.5 })
    );
    core.scale.setScalar(0.7);
    core.position.set(0, top + 0.075, 0.11);
    g.add(core);
  } else if (type === 'petal' || type === 'prime') {
    const flower = new THREE.Mesh(
      BLOSSOM_GEO,
      new THREE.MeshStandardMaterial({
        color: species.id === 'special.sprinklepuff' ? 0xffcf4a : 0xffb3d9,
        emissive: species.id === 'special.sprinklepuff' ? 0xd88a12 : 0x8a3c66,
        emissiveIntensity: 0.25,
        roughness: 0.4,
      })
    );
    flower.scale.setScalar(0.95);
    flower.position.set(0, top + 0.06, 0.04);
    flower.rotation.x = 0.45;
    g.add(flower);
    const core = new THREE.Mesh(BLOSSOM_CORE_GEO, softMat(0xffe27a));
    core.position.set(0, top + 0.09, 0.14);
    g.add(core);
  } else if (type === 'cloud') {
    const mat = softMat(0xffffff);
    for (const [x, y, z, s] of [
      [0, top + 0.04, 0, 0.2],
      [-0.16, top - 0.02, 0.02, 0.15],
      [0.16, top - 0.02, 0.02, 0.15],
    ]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(s, 8, 6), mat);
      puff.position.set(x, y, z);
      puff.scale.set(1, 0.8, 0.9);
      g.add(puff);
    }
  } else if (type === 'ice') {
    g.add(shard('#bff2ff', -0.2, top + 0.02, 0.02, 0.2, 0.5, 1));
    g.add(shard('#e6ffff', 0.02, top + 0.1, 0.02, 0, 0, 1.15));
    g.add(shard('#aee8ff', 0.22, top - 0.02, 0.02, -0.2, -0.55, 0.9));
  } else if (type === 'crown') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      g.add(
        shard(
          i % 2 ? '#d9c6ff' : species.crystal,
          Math.sin(a) * 0.22,
          top + 0.02 + Math.cos(a) * 0.03,
          Math.cos(a) * 0.18,
          0,
          Math.sin(a) * 0.5,
          0.85
        )
      );
    }
  } else if (type === 'star') {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? 0.18 : 0.08;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    const star = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }),
      new THREE.MeshStandardMaterial({
        color: 0xfff0a8,
        emissive: 0xffd34a,
        emissiveIntensity: 0.9,
        roughness: 0.25,
      })
    );
    star.position.set(0, top + 0.16, 0.02);
    g.add(star);
  } else if (type === 'halo') {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.032, 8, 22),
      new THREE.MeshStandardMaterial({
        color: 0xffe27a,
        emissive: 0xffb01f,
        emissiveIntensity: 1.1,
        roughness: 0.2,
      })
    );
    halo.position.set(0, top + 0.26, 0);
    halo.rotation.x = Math.PI / 2;
    g.add(halo);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.42, 4),
        new THREE.MeshStandardMaterial({
          color: 0xfff6cc,
          emissive: 0xffd36e,
          emissiveIntensity: 0.35,
          roughness: 0.35,
        })
      );
      wing.scale.set(1, 1, 0.25);
      wing.position.set(side * 0.44, BODY_Y + 0.18, -0.1);
      wing.rotation.z = side * 1.25;
      g.add(wing);
    }
  } else if (type === 'crescent') {
    const moon = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.045, 8, 18, Math.PI * 1.25),
      new THREE.MeshStandardMaterial({
        color: 0xffd98a,
        emissive: 0xffae3c,
        emissiveIntensity: 0.9,
        roughness: 0.25,
      })
    );
    moon.position.set(0, top + 0.14, 0.05);
    moon.rotation.z = Math.PI * 0.35;
    g.add(moon);
  } else if (type === 'antler') {
    const mat = softMat(0xd9c6ff);
    for (const side of [-1, 1]) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.3, 5), mat);
      base.position.set(side * 0.19, top + 0.12, 0);
      base.rotation.z = side * 0.3;
      g.add(base);
      for (let i = 0; i < 2; i++) {
        const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 0.18, 5), mat);
        branch.position.set(side * (0.24 + i * 0.05), top + 0.24 + i * 0.08, 0);
        branch.rotation.z = side * (0.9 + i * 0.25);
        g.add(branch);
      }
    }
  } else if (type === 'fin') {
    // Shark: a dorsal fin on the crown plus a pair of small side fins.
    const finMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(species.body[1]).lerp(new THREE.Color(0x2f7fb8), 0.45),
      roughness: 0.5,
      side: THREE.DoubleSide,
    });
    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.44, 4), finMat);
    dorsal.scale.set(1, 1, 0.3);
    dorsal.position.set(0, top - 0.01, -0.08);
    dorsal.rotation.x = -0.34;
    dorsal.rotation.y = Math.PI / 4;
    g.add(dorsal);
    for (const side of [-1, 1]) {
      const sideFin = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 4), finMat);
      sideFin.scale.set(1, 1, 0.3);
      sideFin.position.set(side * 0.46, BODY_Y - 0.06, 0.02);
      sideFin.rotation.z = side * 1.15;
      sideFin.rotation.y = Math.PI / 4;
      g.add(sideFin);
    }
  } else if (type === 'wing') {
    // Pigeon: feathery wings on the back and a soft crest on the crown.
    const wingMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(species.body[0]).lerp(new THREE.Color(0xffffff), 0.35),
      roughness: 0.7,
      side: THREE.DoubleSide,
    });
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const feather = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.42 - i * 0.06, 4), wingMat);
        feather.scale.set(1, 1, 0.22);
        feather.position.set(side * (0.42 + i * 0.035), BODY_Y + 0.14 - i * 0.07, -0.14);
        feather.rotation.z = side * (1.18 + i * 0.14);
        g.add(feather);
      }
    }
    for (let i = -1; i <= 1; i++) {
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 4), wingMat);
      crest.position.set(i * 0.07, top + 0.06, 0.02);
      crest.rotation.z = -i * 0.5;
      crest.rotation.x = -0.2;
      g.add(crest);
    }
  } else if (type === 'collar') {
    // Dog: a snug collar with a round tag at the front.
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.055, 8, 26),
      new THREE.MeshStandardMaterial({ color: 0xff6f8f, roughness: 0.45 })
    );
    collar.position.set(0, BODY_Y - 0.2, 0);
    collar.rotation.x = Math.PI / 2 - 0.12;
    g.add(collar);
    const tag = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.03, 14),
      new THREE.MeshStandardMaterial({
        color: 0xffd34a,
        emissive: 0x8a5f10,
        emissiveIntensity: 0.3,
        metalness: 0.35,
        roughness: 0.3,
      })
    );
    tag.position.set(0, BODY_Y - 0.34, 0.44);
    tag.rotation.x = Math.PI / 2;
    g.add(tag);
  } else if (type === 'horn') {
    // Unicorn: a tapered spiral horn above the forehead.
    const hornMat = new THREE.MeshStandardMaterial({
      color: 0xffe6a8,
      emissive: 0xffb84a,
      emissiveIntensity: 0.45,
      metalness: 0.25,
      roughness: 0.3,
    });
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.46, 8), hornMat);
    horn.position.set(0, top + 0.2, 0.04);
    horn.rotation.x = -0.12;
    g.add(horn);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055 - i * 0.014, 0.012, 6, 14), hornMat);
      ring.position.set(0, top + 0.08 + i * 0.12, 0.04);
      ring.rotation.x = Math.PI / 2 - 0.12;
      g.add(ring);
    }
  } else if (type === 'skull') {
    // Sugar skull: a little painted skull perched on the crown.
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xfff8f2, roughness: 0.55 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), boneMat);
    head.position.set(0, top + 0.1, 0.06);
    head.scale.set(1, 1, 0.78);
    g.add(head);
    const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), boneMat);
    jaw.position.set(0, top + 0.015, 0.11);
    jaw.scale.set(1, 0.7, 0.8);
    g.add(jaw);
    const socketMat = new THREE.MeshStandardMaterial({ color: 0x3a1a2a, roughness: 0.8 });
    for (const side of [-1, 1]) {
      const socket = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), socketMat);
      socket.position.set(side * 0.052, top + 0.115, 0.16);
      g.add(socket);
    }
    for (const [x, color] of [[-0.11, 0xff6fae], [0.11, 0x5fffd0]]) {
      const flower = new THREE.Mesh(
        new THREE.SphereGeometry(0.026, 8, 6),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.5 })
      );
      flower.position.set(x, top + 0.16, 0.11);
      g.add(flower);
    }
  }

  return g;
}

export function buildPuffle(species) {
  const pivot = new THREE.Group();
  const root = new THREE.Group();
  const inner = new THREE.Group();
  pivot.add(root);
  root.add(inner);
  inner.position.y = 0.02;

  // body + cartoon outline
  const bodyGeo = gradientBody(species);
  const body = new THREE.Mesh(
    bodyGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0 })
  );
  body.position.y = BODY_Y;
  body.castShadow = true;
  bodyGeo.computeBoundingBox();
  inner.add(body);
  const faceSurface = faceSurfaceSampler(bodyGeo, inner.position.y);

  const outline = new THREE.Mesh(
    bodyGeo,
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(species.body[1]).lerp(new THREE.Color(0xffffff), 0.2).multiplyScalar(0.88),
      side: THREE.BackSide,
    })
  );
  outline.position.y = BODY_Y;
  outline.scale.setScalar(1.035);
  inner.add(outline);

  // rig parts the animation drives
  const eyes = [];
  const paws = [];
  const feet = [];

  // belly, paws, feet
  const belly = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 14, 10),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(species.belly).lerp(new THREE.Color(0xffffff), 0.15),
      roughness: 0.85,
    })
  );
  belly.scale.set(1, 0.55, 0.24);
  belly.position.set(0, 0.235, 0.44);
  inner.add(belly);

  for (const side of [-1, 1]) {
    const paw = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 10, 8),
      softMat(species.fluff)
    );
    paw.position.set(side * 0.34, 0.24, 0.33);
    paw.scale.set(1, 0.85, 0.9);
    paw.userData.rest = paw.position.clone();
    inner.add(paw);
    paws.push(paw);

    const foot = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xffb3c9, roughness: 0.6 })
    );
    foot.position.set(side * 0.17, 0.07, 0.26);
    foot.scale.set(1.1, 0.55, 1.35);
    foot.userData.rest = foot.position.clone();
    inner.add(foot);
    feet.push(foot);

    const width = faceSurface.bounds.max.x - faceSurface.bounds.min.x;
    const height = faceSurface.bounds.max.y - faceSurface.bounds.min.y;
    const cheekX = side * width * 0.30;
    const cheekY = BODY_Y - inner.position.y - height * 0.029;
    const cheek = new THREE.Mesh(
      new THREE.SphereGeometry(width * 0.072, 10, 8),
      new THREE.MeshStandardMaterial({ color: species.cheek, roughness: 0.8 })
    );
    cheek.position.set(cheekX, cheekY, faceSurface.frontZ(cheekX, cheekY));
    cheek.scale.set(1, 0.62, 0.35);
    inner.add(cheek);

    eyes.push(eye(species, side, inner, faceSurface));
  }

  noseAndSmile(inner, faceSurface);
  faceSurface.dispose();
  furFringe(species, inner);
  inner.add(headpiece(species.accessory, species));

  // forehead crystal + glow
  const crystal = shard(species.crystal, 0, BODY_Y + 0.4, 0.31, 0, 0, 1.05);
  crystal.rotation.x = -0.35;
  inner.add(crystal);

  const glowTex = softCircleTexture(128, 0.5);
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: species.aura,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  glow.scale.setScalar(0.5);
  glow.position.set(0, BODY_Y + 0.38, 0.33);
  inner.add(glow);

  // aura halo around the whole spirit
  const aura = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: species.aura,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  aura.scale.setScalar(2.1);
  aura.position.set(0, BODY_Y + 0.08, -0.1);
  inner.add(aura);

  // orbiting petals
  const orbit = new THREE.Group();
  const petalMat = new THREE.MeshStandardMaterial({
    color: species.aura,
    emissive: new THREE.Color(species.aura).multiplyScalar(0.6),
    roughness: 0.4,
  });
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(PETAL_GEO, petalMat);
    p.scale.setScalar(0.7 + i * 0.08);
    orbit.add(p);
  }
  orbit.position.y = BODY_Y + 0.05;
  inner.add(orbit);

  // soft ground shadow so the spirit reads as floating just above the grass
  if (!blobShadowTex) blobShadowTex = softCircleTexture(128, 0.35);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05, 1.05),
    new THREE.MeshBasicMaterial({
      map: blobShadowTex,
      color: 0x4a2b52,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.01;
  pivot.add(shadow);

  return {
    pivot,
    root,
    inner,
    aura,
    orbit,
    crystal,
    glow,
    shadow,
    speciesId: species.id,
    rig: { eyes, paws, feet },
    anim: { blinkT: 0, nextBlink: 1.5 + Math.random() * 2.5 },
  };
}

const BLINK_TIME = 0.17;

/**
 * Per-frame life for a Rollo: blinking, idle breathing, a running step,
 * a tucked-up pose in the air, a happy hop after a pickup and a shake
 * when hurt. Options (all optional):
 *   moving   stride speed in rad/s while running on the ground (0 = idle)
 *   airborne true while in the air (paws up, body stretched)
 *   cheer    seconds since a pickup celebration started (0 = none)
 *   hurt     seconds of hurt-shake remaining
 */
export function animatePuffle(handle, dt, t, opts = {}) {
  const { moving = 0, airborne = false, cheer = -1, hurt = 0 } = opts;
  const anim = handle.anim;

  // blink: one quick lid-close, then a random pause
  if (anim.blinkT > 0) anim.blinkT = Math.max(0, anim.blinkT - dt);
  else {
    anim.nextBlink -= dt;
    if (anim.nextBlink <= 0) {
      anim.blinkT = BLINK_TIME;
      anim.nextBlink = 2.2 + Math.random() * 3;
    }
  }
  const lid = anim.blinkT > 0 ? 1 - Math.sin((1 - anim.blinkT / BLINK_TIME) * Math.PI) * 0.92 : 1;
  for (const e of handle.rig.eyes) e.scale.y = lid;

  // breathing, plus a stretch while airborne
  const breath = Math.sin(t * 2.6);
  const air = airborne ? 1 : 0;
  handle.inner.scale.set(
    (1 - breath * 0.009) * (1 - air * 0.03),
    (1 + breath * 0.018) * (1 + air * 0.07),
    (1 - breath * 0.009) * (1 - air * 0.03)
  );

  // running: a bounce per stride, feet alternating, arms swinging
  const stride = !airborne && moving > 0 ? 1 : 0;
  const phase = t * moving;
  let bounce = stride ? Math.abs(Math.sin(phase)) * 0.05 : 0;

  // landing-hop celebration after a pickup
  if (cheer >= 0 && cheer < 0.4) bounce += Math.sin((cheer / 0.4) * Math.PI) * 0.14;

  handle.inner.position.y = 0.02 + bounce;
  handle.inner.rotation.z = hurt > 0 ? Math.sin(hurt * 42) * hurt * 0.45 : 0;

  handle.rig.feet.forEach((foot, i) => {
    const f = Math.sin(phase + i * Math.PI) * stride;
    foot.position.copy(foot.userData.rest);
    foot.position.z += f * 0.06;
    foot.position.y += Math.max(0, f) * 0.035;
  });
  handle.rig.paws.forEach((paw, i) => {
    paw.position.copy(paw.userData.rest);
    if (airborne) {
      paw.rotation.x = -0.9;
      paw.position.y += 0.04;
    } else {
      paw.rotation.x = Math.sin(phase + i * Math.PI) * 0.45 * stride;
    }
  });
}

export function disposePuffle(handle) {
  handle.pivot.parent?.remove(handle.pivot);
  handle.pivot.traverse((o) => {
    if (!o.isMesh || o.isSprite) return;
    if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) m?.dispose?.();
  });
}
