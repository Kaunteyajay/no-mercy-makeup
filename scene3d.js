import * as THREE from 'three';
import { TEX_W, TEX_H, LEFT_EYE_UV, RIGHT_EYE_UV, LIPS_UV } from './config.js';
import {
  makeLeatherTexture, makeBuildingTexture, makeNeonSignTexture,
  makeHairTexture, makeSareeTexture, makeAuntyFaceTexture,
  makeDupattaTexture, makeGasSpriteTexture, makeBaseSkinTexture,
  makeEyeballTexture, makeGuideTexture, makeIdealMakeupTexture
} from './textures.js';

function place(obj, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  obj.position.set(x, y, z);
  obj.rotation.set(rx, ry, rz);
  return obj;
}

function evalHeadPos(u, v, offset = 0) {
  const phi = u * Math.PI * 2;
  const theta = (1 - v) * Math.PI;
  const sinT = Math.sin(theta);
  const ux = -Math.sin(phi) * sinT;
  const uy = Math.cos(theta);
  const uz = -Math.cos(phi) * sinT;

  let x = ux * 0.88;
  let y = uy * 1.08;
  let z = uz * 0.88;

  // Softer rounded oval-heart face shape (less pinched chin)
  if (uy < 0) {
    const t = -uy;
    x *= (1 - 0.19 * Math.pow(t, 1.9));
    if (uz > 0) z += 0.045 * Math.sin(t * Math.PI) * uz * uz;
    if (t > 0.88) y += (t - 0.88) * 0.12;
  } else if (uz > 0) {
    z += 0.024 * Math.sin(uy * Math.PI) * uz;
  }

  // Soft cheeks
  if (uz > 0.2) {
    const cm = Math.exp(-Math.pow((uy + 0.06) / 0.26, 2))
             * Math.exp(-Math.pow((Math.abs(ux) - 0.46) / 0.26, 2));
    z += 0.048 * cm * uz;
    x += Math.sign(ux) * 0.028 * cm;
  }

  // Gentle nose relief
  if (uz > 0.5) {
    const bridge = Math.exp(-Math.pow(ux / 0.08, 2)) * Math.exp(-Math.pow((uy - 0.01) / 0.18, 2));
    const tip    = Math.exp(-Math.pow(ux / 0.09, 2)) * Math.exp(-Math.pow((uy + 0.12) / 0.075, 2));
    z += (0.06 * bridge + 0.11 * tip);
    y -= 0.012 * tip;
  }

  // Mild eye socket hollow (avoids harsh black caves)
  if (uz > 0.4) {
    [LEFT_EYE_UV, RIGHT_EYE_UV].forEach(eu => {
      const ep = eu.u * Math.PI * 2;
      const et = (1 - eu.v) * Math.PI;
      const ex = -Math.sin(ep) * Math.sin(et);
      const ey = Math.cos(et);
      const d = Math.hypot((ux - ex) / 0.145, (uy - ey) / 0.095);
      if (d < 1.25) z -= 0.032 * Math.exp(-d * d * 1.6);
    });
  }

  const len = Math.hypot(x, y, z) || 1;
  return new THREE.Vector3(
    x + (x / len) * offset,
    y + (y / len) * offset,
    z + (z / len) * offset
  );
}

function buildSculptedHeadGeo(offset = 0) {
  const geo = new THREE.SphereGeometry(1, 56, 42);
  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) {
    const p = evalHeadPos(uv.getX(i), uv.getY(i), offset);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createGameScene(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#130b24');
  const baseFogColor = new THREE.Color('#1b1035');
  const gasFogColor = new THREE.Color('#396317');
  scene.fog = new THREE.FogExp2(baseFogColor.getHex(), 0.032);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 120);
  let camBaseZ = 5.05, camBaseY = 0.05, visibleHalfW = 3.0;

  function updateCameraFit() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h);
    const aspect = w / h;
    camera.aspect = aspect;
    if (aspect < 0.65) { camera.fov = 52; camBaseZ = 5.6; camBaseY = 0.0; }
    else if (aspect < 1.05) { camera.fov = 46; camBaseZ = 5.3; camBaseY = 0.04; }
    else { camera.fov = 42; camBaseZ = 5.05; camBaseY = 0.05; }
    camera.position.set(0, camBaseY, camBaseZ);
    camera.lookAt(0, -0.06, 0);
    camera.updateProjectionMatrix();
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camBaseZ;
    visibleHalfW = halfH * aspect;
  }
  updateCameraFit();
  window.addEventListener('resize', updateCameraFit);

  // Soft balanced portrait lighting (no harsh laser glare on hair)
  scene.add(new THREE.HemisphereLight('#fde68a', '#3b1d5e', 1.05));
  const keyLight = new THREE.DirectionalLight('#fff4e4', 1.35);
  keyLight.position.set(1.6, 2.8, 5.2);
  keyLight.castShadow = true;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight('#f9a8d4', 0.45);
  fillLight.position.set(-2.5, 0.6, 3.0);
  scene.add(fillLight);

  const domeLight = new THREE.PointLight('#ffdf9e', 3.4, 10, 1.5);
  domeLight.position.set(0, 1.9, 1.0); scene.add(domeLight);
  const neonLeft = new THREE.PointLight('#ff2e97', 3.2, 12, 1.6);
  neonLeft.position.set(-3.4, 0.7, -1.2); scene.add(neonLeft);
  const neonRight = new THREE.PointLight('#22d3ee', 3.2, 12, 1.6);
  neonRight.position.set(3.4, 0.8, -1.2); scene.add(neonRight);
  const redStopLight = new THREE.PointLight('#ef4444', 0, 12, 1.3);
  redStopLight.position.set(-2.8, 1.4, 1.0); scene.add(redStopLight);

  // Passing Night City
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 90),
    new THREE.MeshStandardMaterial({ color: '#14111e', roughness: 0.35, metalness: 0.3 })
  );
  place(road, 0, -1.75, -36, -Math.PI / 2);
  worldGroup.add(road);

  const scrollProps = [];
  const dashMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
  for (let i = 0; i < 16; i++) {
    const dash = place(new THREE.Mesh(new THREE.PlaneGeometry(0.22, 2.0), dashMat), 0, -1.73, -i * 5.2, -Math.PI / 2);
    worldGroup.add(dash);
    scrollProps.push({ mesh: dash, len: 83.2 });
  }

  const poleMat = new THREE.MeshStandardMaterial({ color: '#1f2937', metalness: 0.7, roughness: 0.4 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });
  const bTexA = makeBuildingTexture(265), bTexB = makeBuildingTexture(295);
  const signTexts = [['CHAI', '#facc15'], ['MOMO', '#ff2e97'], ['SHAADI', '#22d3ee'], ['DJ', '#a855f7']];

  for (let i = 0; i < 12; i++) {
    const z = -i * 6.5 - 3;
    [-1, 1].forEach(side => {
      // Taller streetlights pushed outward so bulbs don't float near ears
      const lampG = new THREE.Group();
      lampG.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.2, 8), poleMat), 0, 0.8));
      lampG.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), poleMat), -side * 0.4, 3.35));
      lampG.add(place(new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), bulbMat), -side * 0.75, 3.25));
      lampG.position.set(side * 5.4, -1.75, z);
      worldGroup.add(lampG);
      scrollProps.push({ mesh: lampG, len: 78 });

      const h = 6 + Math.random() * 7;
      const bld = new THREE.Mesh(
        new THREE.BoxGeometry(3.2 + Math.random() * 2.2, h, 4.2),
        new THREE.MeshStandardMaterial({
          map: Math.random() < 0.5 ? bTexA : bTexB,
          roughness: 0.72, emissive: '#1e1b4b', emissiveIntensity: 0.3
        })
      );
      bld.position.set(side * (7.8 + Math.random() * 2.2), h / 2 - 2.0, z - 1.5);
      worldGroup.add(bld);
      scrollProps.push({ mesh: bld, len: 78 });

      if (i % 3 === 0) {
        const [st, sc] = signTexts[(i + (side > 0 ? 1 : 0)) % signTexts.length];
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(2.6, 0.95),
          new THREE.MeshBasicMaterial({ map: makeNeonSignTexture(st, sc) })
        );
        place(sign, side * 5.6, 1.8 + (i % 2) * 0.9, z, 0, -side * 0.25);
        worldGroup.add(sign);
        scrollProps.push({ mesh: sign, len: 78 });
      }
    });
  }

  // Auto Cabin
  const cabinGroup = new THREE.Group();
  scene.add(cabinGroup);
  const yellowMetal = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.36, metalness: 0.45 });
  const greenMetal = new THREE.MeshStandardMaterial({ color: '#0b6639', roughness: 0.42, metalness: 0.35 });
  const leatherMat = new THREE.MeshStandardMaterial({ map: makeLeatherTexture(), roughness: 0.62, metalness: 0.05 });

  cabinGroup.add(place(new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.6, 0.36), leatherMat), 0, -0.82, -1.18));
  cabinGroup.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4.2, 16), leatherMat), 0, -0.02, -1.14, 0, 0, Math.PI / 2));
  cabinGroup.add(place(new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.36, 1.4), leatherMat), 0, -1.55, -0.6));
  [-2.15, 2.15].forEach(px => {
    cabinGroup.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 3.8, 12), yellowMetal), px, 0.2, -0.5));
    cabinGroup.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.5, 3.8), greenMetal), px * 1.02, -1.0, 0.2));
    cabinGroup.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 3.8), yellowMetal), px * 1.02, -0.22, 0.2));
  });
  cabinGroup.add(place(new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.22, 4.0), greenMetal), 0, 2.08, 0.2));
  cabinGroup.add(place(new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.12, 0.2), yellowMetal), 0, 1.94, -1.55));

  // Cute festive marigold + fairy string across back roof
  const marigoldMat = new THREE.MeshStandardMaterial({ color: '#f97316', emissive: '#9a3412', emissiveIntensity: 0.3, roughness: 0.65 });
  const bulbGlowMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  for (let i = -6; i <= 6; i++) {
    const t = i / 6;
    const gx = t * 2.0;
    const gy = 1.65 - (1 - t * t) * 0.22;
    cabinGroup.add(place(new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), i % 2 === 0 ? marigoldMat : bulbGlowMat), gx, gy, -1.05));
  }

  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#a5f3fc', transparent: true, opacity: 0.12, roughness: 0.08 });
  const leftGlass = place(new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.15), glassMat), -2.2, 0.85, 0.1, 0, Math.PI / 2);
  const rightGlass = place(new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.15), glassMat), 2.2, 0.85, 0.1, 0, -Math.PI / 2);
  cabinGroup.add(leftGlass, rightGlass);

  // Nimbu-Mirchi charm
  const charmPivot = place(new THREE.Group(), -1.78, 1.88, -0.45);
  charmPivot.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.42, 6), new THREE.MeshBasicMaterial({ color: '#f8fafc' })), 0, -0.21));
  charmPivot.add(place(new THREE.Mesh(new THREE.SphereGeometry(0.10, 14, 14), new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.45 })), 0, -0.44));
  for (let i = 0; i < 3; i++) {
    const ch = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.18, 8), new THREE.MeshStandardMaterial({ color: i === 1 ? '#dc2626' : '#16a34a', roughness: 0.35 }));
    place(ch, (i - 1) * 0.04, -0.60, 0, 0, 0, Math.PI + (i - 1) * 0.22);
    charmPivot.add(ch);
  }
  cabinGroup.add(charmPivot);

  // Wind & Gas Sprites
  const windGroup = new THREE.Group();
  const windMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.35 });
  const windBars = [];
  for (let i = 0; i < 10; i++) {
    const wb = place(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 1.4 + Math.random()), windMat),
      (Math.random() < 0.5 ? -1 : 1) * (1.4 + Math.random() * 0.5), -0.4 + Math.random() * 1.9, -Math.random() * 3.5);
    windGroup.add(wb); windBars.push(wb);
  }
  windGroup.visible = false;
  cabinGroup.add(windGroup);

  const gasTex = makeGasSpriteTexture();
  const gasSprites = [];
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: gasTex, transparent: true, opacity: 0, depthWrite: false }));
    sp.position.set((Math.random() - 0.5) * 3.2, -1.2 + Math.random() * 2.2, 0.1 + Math.random() * 1.1);
    const s = 1.2 + Math.random() * 1.4;
    sp.scale.set(s, s, 1);
    sp.userData = { baseY: sp.position.y, phase: Math.random() * Math.PI * 2, speed: 0.8 + Math.random() };
    cabinGroup.add(sp); gasSprites.push(sp);
  }

  // Makeup layer canvas
  const makeupCanvas = document.createElement('canvas');
  makeupCanvas.width = TEX_W; makeupCanvas.height = TEX_H;
  const mctx = makeupCanvas.getContext('2d', { willReadFrequently: true });
  const makeupTex = new THREE.CanvasTexture(makeupCanvas);
  makeupTex.colorSpace = THREE.SRGBColorSpace;
  makeupTex.anisotropy = 4;

  // Sculpted 3D Head
  const headGroup = place(new THREE.Group(), 0, 0.18, 0);
  scene.add(headGroup);

  const headMesh = new THREE.Mesh(
    buildSculptedHeadGeo(0),
    new THREE.MeshPhysicalMaterial({
      map: makeBaseSkinTexture(), roughness: 0.54, clearcoat: 0.08, clearcoatRoughness: 0.7,
      sheen: 0.35, sheenColor: new THREE.Color('#ff8aa8'), sheenRoughness: 0.75
    })
  );
  headMesh.castShadow = true; headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  const guideMesh = new THREE.Mesh(
    buildSculptedHeadGeo(0.010),
    new THREE.MeshBasicMaterial({ map: makeGuideTexture(), transparent: true, depthWrite: false, opacity: 0.92 })
  );
  guideMesh.renderOrder = 2; headGroup.add(guideMesh);

  const makeupMesh = new THREE.Mesh(
    buildSculptedHeadGeo(0.016),
    new THREE.MeshStandardMaterial({ map: makeupTex, transparent: true, depthWrite: false, roughness: 0.42 })
  );
  makeupMesh.renderOrder = 3; headGroup.add(makeupMesh);

  const idealMesh = new THREE.Mesh(
    buildSculptedHeadGeo(0.018),
    new THREE.MeshStandardMaterial({ map: makeIdealMakeupTexture(), transparent: true, depthWrite: false, roughness: 0.3 })
  );
  idealMesh.visible = false; headGroup.add(idealMesh);

  // Bright Expressive Eyes, Smooth Lids, Lashes & Exposed Brows
  const eyeTex = makeEyeballTexture();
  const skinMat = new THREE.MeshStandardMaterial({ color: '#e8b38c', roughness: 0.54 });
  const glueMat = new THREE.MeshPhysicalMaterial({ color: '#f8fafc', roughness: 0.12, transmission: 0.5, clearcoat: 1, transparent: true, opacity: 0.92 });
  const darkHairMat = new THREE.MeshStandardMaterial({ color: '#201315', roughness: 0.65 });
  const eyes = {};

  [{ id: 'left', uv: LEFT_EYE_UV, dir: -1 }, { id: 'right', uv: RIGHT_EYE_UV, dir: 1 }].forEach(cfg => {
    const socket = new THREE.Group();
    socket.position.copy(evalHeadPos(cfg.uv.u, cfg.uv.v, -0.055));
    headGroup.add(socket);

    const bGeo = new THREE.SphereGeometry(0.148, 24, 24);
    bGeo.rotateY(-Math.PI / 2);
    const eyeball = new THREE.Mesh(bGeo, new THREE.MeshPhysicalMaterial({ map: eyeTex, roughness: 0.08, clearcoat: 0.9 }));
    socket.add(eyeball);

    // Shallower smooth lid dome so eyes stay wide, bright & cute
    const lidPivot = new THREE.Group();
    lidPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.158, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.46), skinMat));
    lidPivot.add(place(new THREE.Mesh(new THREE.TorusGeometry(0.159, 0.008, 8, 24, Math.PI), darkHairMat), 0, 0.015, 0, Math.PI / 2));
    lidPivot.rotation.x = -0.68;
    socket.add(lidPivot);

    const glueGob = place(new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), glueMat), 0, -0.01, 0.135);
    glueGob.scale.set(1.55, 0.48, 0.65); glueGob.visible = false;
    socket.add(glueGob);

    const falseLashGroup = new THREE.Group();
    for (let i = -3; i <= 3; i++) {
      const st = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.11 + Math.abs(i) * 0.012, 6), darkHairMat);
      place(st, i * 0.036, 0.118, 0.125, 0.42, 0, -i * 0.14 - cfg.dir * 0.12);
      falseLashGroup.add(st);
    }
    falseLashGroup.visible = false; socket.add(falseLashGroup);

    // Clean arched eyebrows sitting on the exposed forehead!
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-cfg.dir * 0.145, 0.215, 0.095),
      new THREE.Vector3(0, 0.275, 0.125),
      new THREE.Vector3(cfg.dir * 0.17, 0.205, 0.065)
    ]);
    const brow = place(new THREE.Mesh(new THREE.TubeGeometry(bCurve, 14, 0.019, 8, false), darkHairMat), 0, 0.02);
    socket.add(brow);
    eyes[cfg.id] = { eyeball, lidPivot, glueGob, falseLashGroup, brow };
  });

  // Scream mouth
  const screamMouth = new THREE.Group();
  screamMouth.position.copy(evalHeadPos(LIPS_UV.u, LIPS_UV.v, 0.03));
  const mCav = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), new THREE.MeshBasicMaterial({ color: '#450a0a' }));
  mCav.scale.set(1.1, 1.0, 0.42); screamMouth.add(mCav);
  const mRing = place(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.032, 10, 24), new THREE.MeshStandardMaterial({ color: '#be123c', roughness: 0.3 })), 0, 0, 0.045);
  mRing.scale.set(1.1, 1.0, 0.55); screamMouth.add(mRing);
  const tongue = place(new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.4 })), 0, -0.09, 0.04);
  tongue.scale.set(1.1, 0.55, 0.45); screamMouth.add(tongue);
  screamMouth.visible = false; headGroup.add(screamMouth);

  // Silky Center-Parted Hair (forehead, bindi & eyebrows 100% VISIBLE!)
  const hairTex = makeHairTexture();
  const hairMat = new THREE.MeshPhysicalMaterial({
    map: hairTex, color: '#24161a', roughness: 0.68, metalness: 0.04,
    clearcoat: 0.14, clearcoatRoughness: 0.72, sheen: 0.45, sheenColor: new THREE.Color('#6b3b4e')
  });

  // Crown positioned backward so front hairline sits cleanly at y ≈ +0.76
  const hTop = place(new THREE.Mesh(new THREE.SphereGeometry(0.96, 36, 28, 0, Math.PI * 2, 0, Math.PI * 0.49), hairMat), 0, 0.16, -0.14, -0.60);
  hTop.scale.set(1.03, 1.15, 1.04); headGroup.add(hTop);

  // Volume behind skull
  const hBack = place(new THREE.Mesh(new THREE.SphereGeometry(0.95, 28, 22), hairMat), 0, -0.06, -0.34);
  hBack.scale.set(1.03, 1.06, 0.80); headGroup.add(hBack);

  // Center-parted face-framing curtains wrapping OUTSIDE cheeks/ears
  [-1, 1].forEach(side => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.86, 0.56),
      new THREE.Vector3(side * 0.46, 0.76, 0.58),
      new THREE.Vector3(side * 0.86, 0.36, 0.30),
      new THREE.Vector3(side * 0.94, -0.18, -0.05),
      new THREE.Vector3(side * 0.90, -0.82, -0.22)
    ]);
    const lock = new THREE.Mesh(new THREE.TubeGeometry(c, 24, 0.155, 12, false), hairMat);
    lock.scale.set(1, 1, 0.76); headGroup.add(lock);
  });

  // Bridal low bun + jasmine gajra
  headGroup.add(place(new THREE.Mesh(new THREE.SphereGeometry(0.45, 22, 18), hairMat), 0, 0.78, -0.84));
  const gajraMat = new THREE.MeshStandardMaterial({ color: '#fefce8', roughness: 0.55 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    headGroup.add(place(new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), gajraMat), Math.cos(a) * 0.43, 0.78 + Math.sin(a) * 0.38, -0.60));
  }

  // Ears & Gold Jhumkas (clearly visible!)
  const goldMat = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.85, roughness: 0.22 });
  const pearlMat = new THREE.MeshPhysicalMaterial({ color: '#fefce8', roughness: 0.14, clearcoat: 0.8 });
  const jhumkaPivots = [];
  [-1, 1].forEach(side => {
    const ear = place(new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), skinMat), side * 0.88, -0.02, 0.02);
    ear.scale.set(0.55, 1.3, 0.78); headGroup.add(ear);
    const jp = place(new THREE.Group(), side * 0.91, -0.22, 0.06);
    jp.add(new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), goldMat));
    jp.add(place(new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.22, 16), goldMat), 0, -0.16));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      jp.add(place(new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), pearlMat), Math.cos(a) * 0.095, -0.27, Math.sin(a) * 0.095));
    }
    headGroup.add(jp); jhumkaPivots.push(jp);
  });

  // Neck, Gold Choker & Maroon Bridal Blouse
  headGroup.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.72, 22), skinMat), 0, -1.10, -0.04));
  headGroup.add(place(new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.044, 12, 28), goldMat), 0, -1.16, 0.02, Math.PI / 2 - 0.12));
  headGroup.add(place(new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), new THREE.MeshPhysicalMaterial({ color: '#e11d48', roughness: 0.12, clearcoat: 1 })), 0, -1.22, 0.35));
  const shoulders = place(new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.42, 14, 24), new THREE.MeshPhysicalMaterial({ color: '#9f1239', roughness: 0.48, sheen: 0.65, sheenColor: new THREE.Color('#fda4af') })), 0, -1.56, -0.08, 0, 0, Math.PI / 2);
  shoulders.scale.set(0.95, 1.0, 0.72); headGroup.add(shoulders);
  headGroup.add(place(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.032, 10, 28, Math.PI), goldMat), 0, -1.28, 0.06, Math.PI * 0.42, 0, Math.PI));

  // Redesigned Gossipy Sharma Aunty (hair, bun, painted face, cat-eye specs, saree pallu, smartphone)
  const auntyGroup = place(new THREE.Group(), -4.0, -0.05, -0.22);
  auntyGroup.scale.setScalar(0.88);
  scene.add(auntyGroup);

  const aHeadGeo = new THREE.SphereGeometry(0.42, 28, 24);
  aHeadGeo.rotateY(-Math.PI / 2);
  auntyGroup.add(place(new THREE.Mesh(aHeadGeo, new THREE.MeshStandardMaterial({ map: makeAuntyFaceTexture(), roughness: 0.55 })), 0, 0.44));

  // Aunty hair cap & salt-and-pepper side bun
  const aHairMat = new THREE.MeshStandardMaterial({ color: '#272024', roughness: 0.78 });
  auntyGroup.add(place(new THREE.Mesh(new THREE.SphereGeometry(0.44, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.52), aHairMat), 0, 0.48, -0.05, -0.58));
  auntyGroup.add(place(new THREE.Mesh(new THREE.SphereGeometry(0.43, 20, 16), aHairMat), 0, 0.42, -0.14));
  auntyGroup.add(place(new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), aHairMat), -0.24, 0.62, -0.24));
  auntyGroup.add(place(new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), new THREE.MeshStandardMaterial({ color: '#f43f5e' })), -0.14, 0.68, -0.10));

  // Gold-rimmed cat-eye glasses sitting slightly low so judging eyes peek over!
  const frameMat = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.85, roughness: 0.22 });
  const lensMat = new THREE.MeshPhysicalMaterial({ color: '#fef9c3', transparent: true, opacity: 0.26, roughness: 0.08, clearcoat: 1 });
  [-0.125, 0.125].forEach(sx => {
    auntyGroup.add(place(new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.011, 8, 22), frameMat), sx, 0.415, 0.40));
    auntyGroup.add(place(new THREE.Mesh(new THREE.CircleGeometry(0.080, 18), lensMat), sx, 0.415, 0.398));
  });
  auntyGroup.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 6), frameMat), 0, 0.42, 0.40, 0, 0, Math.PI / 2));

  // Neck, pearl necklace & bright Banarasi saree + diagonal pallu
  const sareeMat = new THREE.MeshStandardMaterial({ map: makeSareeTexture(), roughness: 0.52 });
  auntyGroup.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.28, 16), new THREE.MeshStandardMaterial({ color: '#d9986f', roughness: 0.55 })), 0, 0.02));
  auntyGroup.add(place(new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.026, 8, 20), pearlMat), 0, -0.04, 0.02, Math.PI / 2 - 0.1));
  auntyGroup.add(place(new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.48, 12, 18), sareeMat), 0, -0.28, 0, 0, 0, Math.PI / 2));
  auntyGroup.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 1.05, 18), sareeMat), 0, -0.82));
  auntyGroup.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.05, 0.18), sareeMat), -0.08, -0.45, 0.25, 0, 0, -0.58));

  // Arm + Smartphone with camera lenses & flash bulb
  const armG = place(new THREE.Group(), 0.46, 0.08, 0.32, 0, 0.45, -0.14);
  armG.add(place(new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.35, 8, 12), new THREE.MeshStandardMaterial({ color: '#d9986f', roughness: 0.55 })), -0.08, -0.12, -0.08, 0.35, 0, 0.42));
  armG.add(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.50, 0.045), new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.78, roughness: 0.24 })));
  armG.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.46, 0.01), new THREE.MeshBasicMaterial({ color: '#38bdf8' })), 0, 0, 0.025));
  armG.add(place(new THREE.Mesh(new THREE.CircleGeometry(0.032, 12), new THREE.MeshBasicMaterial({ color: '#ef4444' })), 0, 0.16, 0.032));
  const flashBulb = place(new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), new THREE.MeshBasicMaterial({ color: '#333333' })), 0.09, 0.18, 0.04);
  armG.add(flashBulb);
  auntyGroup.add(armG);

  // Rippling 3D Dupatta
  const dupattaGeo = new THREE.PlaneGeometry(3.9, 3.2, 18, 14);
  const dupattaMesh = place(
    new THREE.Mesh(dupattaGeo, new THREE.MeshPhysicalMaterial({ map: makeDupattaTexture(), roughness: 0.48, sheen: 0.85, sheenColor: new THREE.Color('#fbcfe8'), side: THREE.DoubleSide })),
    0, -3.8, 1.65
  );
  scene.add(dupattaMesh);

  // 3D Hand & Active Tool Cursor
  const toolCursor = new THREE.Group();
  scene.add(toolCursor);
  toolCursor.add(place(new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 8, 12), new THREE.MeshStandardMaterial({ color: '#e8b38c', roughness: 0.5 })), 0.16, -0.22, 0.16, 0.45, 0, -0.5));
  toolCursor.add(place(new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.022, 8, 16), goldMat), 0.24, -0.34, 0.22, 1.1, 0.4));

  const toolModels = {};
  const mk = () => { const g = place(new THREE.Group(), 0, 0, 0, 0.35, 0, -0.62); toolCursor.add(g); return g; };

  toolModels.eyeliner = mk();
  toolModels.eyeliner.add(place(new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.15, 10), new THREE.MeshBasicMaterial({ color: '#09090b' })), 0, 0.075, 0, Math.PI));
  toolModels.eyeliner.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.65, 12), new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.7, roughness: 0.2 })), 0, 0.46));

  toolModels.marker = mk();
  toolModels.marker.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.12, 0.045), new THREE.MeshBasicMaterial({ color: '#09090b' })), 0, 0.06));
  toolModels.marker.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.62, 12), new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.35 })), 0, 0.42));

  toolModels.lipstick = mk();
  toolModels.lipstick.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.18, 12), new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.2 })), 0, 0.09));
  toolModels.lipstick.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.42, 14), goldMat), 0, 0.38));

  toolModels.ketchup = mk();
  toolModels.ketchup.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.055), new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.3 })), 0, 0.2));
  toolModels.ketchup.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.06), new THREE.MeshBasicMaterial({ color: '#facc15' })), 0, 0.36));

  toolModels.bindi = mk();
  toolModels.bindi.add(new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), new THREE.MeshBasicMaterial({ color: '#e11d48' })));
  toolModels.bindi.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.5, 8), new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.9, roughness: 0.2 })), 0, 0.28));

  toolModels.glueSafe = mk();
  toolModels.glueSafe.add(place(new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.12, 10), new THREE.MeshBasicMaterial({ color: '#ffffff' })), 0, 0.06, 0, Math.PI));
  toolModels.glueSafe.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.46, 12), new THREE.MeshStandardMaterial({ color: '#fce7f3', roughness: 0.3 })), 0, 0.34));

  toolModels.glueFake = mk();
  toolModels.glueFake.add(place(new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.12, 10), new THREE.MeshBasicMaterial({ color: '#ef4444' })), 0, 0.06, 0, Math.PI));
  toolModels.glueFake.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.46, 12), new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.3 })), 0, 0.34));

  return {
    renderer, scene, camera, baseFogColor, gasFogColor,
    getCamMetrics: () => ({ z: camBaseZ, y: camBaseY, halfW: visibleHalfW }),
    lights: { domeLight, neonLeft, neonRight, redStopLight },
    scrollProps, cabinGroup, leftGlass, rightGlass, windGroup, windBars, gasSprites, charmPivot,
    headGroup, guideMesh, makeupMesh, idealMesh, makeupCanvas, mctx, makeupTex,
    eyes, screamMouth, jhumkaPivots, auntyGroup, flashBulb,
    dupattaGeo, dupattaMesh, toolCursor, toolModels
  };
}