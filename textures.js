import * as THREE from 'three';
import { TEX_W, TEX_H, LEFT_EYE_UV, RIGHT_EYE_UV, BINDI_UV, LIPS_UV, uvToPx } from './config.js';

export function makeLeatherTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#4a1423';
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#290711';
  g.lineWidth = 5;
  for (let i = -512; i < 1024; i += 64) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 512, 512); g.stroke();
    g.beginPath(); g.moveTo(i + 512, 0); g.lineTo(i, 512); g.stroke();
  }
  g.strokeStyle = 'rgba(255, 190, 120, 0.16)';
  g.lineWidth = 1.5;
  g.setLineDash([6, 6]);
  for (let i = -512; i < 1024; i += 64) {
    g.beginPath(); g.moveTo(i + 3, 0); g.lineTo(i + 515, 512); g.stroke();
  }
  for (let i = 0; i < 3200; i++) {
    g.fillStyle = `rgba(0,0,0,${Math.random() * 0.11})`;
    g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

export function makeBuildingTexture(hueBase) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = `hsl(${hueBase}, 28%, 10%)`;
  g.fillRect(0, 0, 256, 512);
  for (let y = 20; y < 490; y += 36) {
    for (let x = 18; x < 238; x += 38) {
      if (Math.random() < 0.5) {
        g.fillStyle = Math.random() < 0.25 ? '#ff55a3' : (Math.random() < 0.5 ? '#fde047' : '#38bdf8');
        g.globalAlpha = 0.28 + Math.random() * 0.45;
        g.fillRect(x, y, 18, 16);
      } else {
        g.fillStyle = '#07040e';
        g.globalAlpha = 0.85;
        g.fillRect(x, y, 18, 16);
      }
    }
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeNeonSignTexture(text, color) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#0d0718';
  g.fillRect(0, 0, 256, 96);
  g.strokeStyle = color;
  g.lineWidth = 8;
  g.strokeRect(8, 8, 240, 80);
  g.shadowColor = color;
  g.shadowBlur = 14;
  g.fillStyle = '#fff';
  g.font = '900 44px system-ui';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 128, 50);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeHairTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#1b1113';
  g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 512;
    const shade = 20 + Math.floor(Math.random() * 34);
    g.strokeStyle = `rgba(${shade + 12}, ${shade + 2}, ${shade}, ${0.35 + Math.random() * 0.4})`;
    g.lineWidth = 1 + Math.random() * 2;
    g.beginPath();
    g.moveTo(x, 0);
    g.bezierCurveTo(x + (Math.random() - 0.5) * 14, 85, x + (Math.random() - 0.5) * 14, 170, x + (Math.random() - 0.5) * 8, 256);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 1);
  return t;
}

export function makeSareeTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 256, 256);
  gr.addColorStop(0, '#9d174d');
  gr.addColorStop(0.5, '#be123c');
  gr.addColorStop(1, '#881337');
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  // Gold zari border & dots
  g.fillStyle = '#facc15';
  g.fillRect(0, 0, 256, 22);
  g.fillRect(0, 234, 256, 22);
  g.fillStyle = 'rgba(253, 224, 71, 0.5)';
  for (let y = 48; y < 220; y += 36) {
    for (let x = 24; x < 248; x += 36) {
      g.beginPath();
      g.arc(x + ((y / 36) % 2 ? 12 : 0), y, 4.5, 0, Math.PI * 2);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function makeAuntyFaceTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  // Warm base skin
  g.fillStyle = '#d9986f';
  g.fillRect(0, 0, 512, 256);

  // Subtle blush cheeks
  [212, 300].forEach(cx => {
    const bg = g.createRadialGradient(cx, 146, 3, cx, 146, 24);
    bg.addColorStop(0, 'rgba(225, 82, 102, 0.48)');
    bg.addColorStop(1, 'rgba(225, 82, 102, 0)');
    g.fillStyle = bg;
    g.beginPath(); g.arc(cx, 146, 24, 0, Math.PI * 2); g.fill();
  });

  // Big maroon round bindi
  g.fillStyle = '#881337';
  g.beginPath(); g.arc(256, 94, 7.5, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#fde047'; g.lineWidth = 1.5; g.stroke();

  // Dramatic arched judgmental eyebrows
  g.strokeStyle = '#1f1414';
  g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(212, 108); g.quadraticCurveTo(228, 92, 244, 104); g.stroke();
  g.beginPath(); g.moveTo(268, 104); g.quadraticCurveTo(286, 86, 302, 106); g.stroke();

  // Side-eye spying eyes peeking over specs
  [230, 282].forEach(ex => {
    g.fillStyle = '#fff9f2';
    g.beginPath(); g.ellipse(ex, 118, 12, 7.5, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#1f1414'; g.lineWidth = 2; g.stroke();
    // Iris shifted toward the girl (right side!)
    g.fillStyle = '#2d160c';
    g.beginPath(); g.arc(ex + 4, 118, 5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(ex + 2.5, 116, 1.8, 0, Math.PI * 2); g.fill();
  });

  // Soft nose contour + curve
  g.strokeStyle = 'rgba(120, 58, 32, 0.55)';
  g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(256, 124); g.lineTo(251, 142); g.quadraticCurveTo(256, 148, 262, 143); g.stroke();

  // Gossipy smug lipstick smirk
  g.strokeStyle = '#9f1239';
  g.lineWidth = 4.5; g.lineCap = 'round';
  g.beginPath();
  g.moveTo(234, 160);
  g.quadraticCurveTo(256, 174, 282, 155);
  g.stroke();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeDupattaTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#9d174d');
  grad.addColorStop(0.5, '#db2777');
  grad.addColorStop(1, '#831843');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#facc15';
  g.lineWidth = 18;
  g.strokeRect(14, 14, 484, 484);
  g.lineWidth = 4;
  g.setLineDash([12, 8]);
  g.strokeRect(36, 36, 440, 440);
  g.setLineDash([]);
  g.fillStyle = 'rgba(254, 240, 138, 0.45)';
  for (let y = 80; y < 440; y += 52) {
    for (let x = 80; x < 440; x += 52) {
      g.beginPath();
      g.arc(x + (y % 104 === 0 ? 0 : 20), y, 6, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.fillStyle = '#fff';
  g.font = '900 42px system-ui';
  g.textAlign = 'center';
  g.fillText('🙈 NO PEEKING!', 256, 265);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeGasSpriteTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 60);
  gr.addColorStop(0, 'rgba(134, 239, 75, 0.65)');
  gr.addColorStop(0.5, 'rgba(77, 160, 26, 0.30)');
  gr.addColorStop(1, 'rgba(40, 90, 10, 0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function makeBaseSkinTexture() {
  const c = document.createElement('canvas');
  c.width = TEX_W; c.height = TEX_H;
  const g = c.getContext('2d');

  // Smooth warm glowing skin base
  const skinGrad = g.createLinearGradient(0, 0, 0, TEX_H);
  skinGrad.addColorStop(0.0, '#e3ad86');
  skinGrad.addColorStop(0.38, '#f0c19d');
  skinGrad.addColorStop(0.62, '#edb993');
  skinGrad.addColorStop(1.0, '#d2936c');
  g.fillStyle = skinGrad;
  g.fillRect(0, 0, TEX_W, TEX_H);

  // Soft jaw & temple framing warmth
  [0.34, 0.66].forEach(su => {
    const p = uvToPx(su, 0.45);
    const sg = g.createRadialGradient(p.x, p.y, 10, p.x, p.y, 85);
    sg.addColorStop(0, 'rgba(168, 96, 62, 0.24)');
    sg.addColorStop(1, 'rgba(168, 96, 62, 0)');
    g.fillStyle = sg;
    g.fillRect(p.x - 90, p.y - 90, 180, 180);
  });

  // Cute peach-rose blush cheeks
  [0.402, 0.598].forEach(bu => {
    const p = uvToPx(bu, 0.482);
    const bg = g.createRadialGradient(p.x, p.y, 4, p.x, p.y, 50);
    bg.addColorStop(0, 'rgba(244, 104, 126, 0.46)');
    bg.addColorStop(0.6, 'rgba(244, 104, 126, 0.16)');
    bg.addColorStop(1, 'rgba(244, 104, 126, 0)');
    g.fillStyle = bg;
    g.beginPath(); g.ellipse(p.x, p.y, 50, 32, 0, 0, Math.PI * 2); g.fill();
  });

  // Subtle forehead warm highlight (clean canvas for bindi!)
  const fh = uvToPx(0.5, 0.65);
  const fg = g.createRadialGradient(fh.x, fh.y, 8, fh.x, fh.y, 68);
  fg.addColorStop(0, 'rgba(255, 240, 224, 0.30)');
  fg.addColorStop(1, 'rgba(255, 240, 224, 0)');
  g.fillStyle = fg;
  g.fillRect(fh.x - 70, fh.y - 70, 140, 140);

  // Soft contoured nose (NO harsh white stripe!)
  const nMid = uvToPx(0.5, 0.51);
  const nTip = uvToPx(0.5, 0.462);
  [-1, 1].forEach(side => {
    const ng = g.createRadialGradient(nMid.x + side * 14, nMid.y + 4, 2, nMid.x + side * 16, nMid.y + 4, 24);
    ng.addColorStop(0, 'rgba(155, 88, 56, 0.24)');
    ng.addColorStop(1, 'rgba(155, 88, 56, 0)');
    g.fillStyle = ng;
    g.beginPath(); g.ellipse(nMid.x + side * 14, nMid.y + 2, 16, 28, 0, 0, Math.PI * 2); g.fill();
  });
  // Soft rounded nose tip blush & tiny dot highlight
  const nt = g.createRadialGradient(nTip.x, nTip.y, 2, nTip.x, nTip.y, 16);
  nt.addColorStop(0, 'rgba(255, 232, 214, 0.52)');
  nt.addColorStop(1, 'rgba(255, 232, 214, 0)');
  g.fillStyle = nt;
  g.beginPath(); g.arc(nTip.x, nTip.y, 16, 0, Math.PI * 2); g.fill();

  // Gentle curved nostrils
  g.strokeStyle = 'rgba(130, 62, 42, 0.45)';
  g.lineWidth = 2.6; g.lineCap = 'round';
  g.beginPath(); g.arc(nTip.x - 10, nTip.y + 5, 4.5, 0.2, Math.PI - 0.15); g.stroke();
  g.beginPath(); g.arc(nTip.x + 10, nTip.y + 5, 4.5, 0.15, Math.PI - 0.2); g.stroke();
  g.beginPath(); g.moveTo(nTip.x - 17, nTip.y + 2); g.quadraticCurveTo(nTip.x - 20, nTip.y - 3, nTip.x - 16, nTip.y - 6); g.stroke();
  g.beginPath(); g.moveTo(nTip.x + 17, nTip.y + 2); g.quadraticCurveTo(nTip.x + 20, nTip.y - 3, nTip.x + 16, nTip.y - 6); g.stroke();

  // Soft warm eyeshadow crease above eyes
  [LEFT_EYE_UV, RIGHT_EYE_UV].forEach(eu => {
    const pe = uvToPx(eu.u, eu.v);
    const eg = g.createRadialGradient(pe.x, pe.y - 4, 12, pe.x, pe.y - 4, 42);
    eg.addColorStop(0, 'rgba(182, 102, 102, 0.30)');
    eg.addColorStop(1, 'rgba(182, 102, 102, 0)');
    g.fillStyle = eg;
    g.beginPath(); g.ellipse(pe.x, pe.y - 6, 44, 24, 0, 0, Math.PI * 2); g.fill();
  });

  // Soft cute tinted Cupid's bow lips
  const lp = uvToPx(LIPS_UV.u, LIPS_UV.v);
  const lg = g.createLinearGradient(lp.x, lp.y - 12, lp.x, lp.y + 15);
  lg.addColorStop(0, '#c65c6b');
  lg.addColorStop(0.5, '#d66d7c');
  lg.addColorStop(1, '#ba5262');
  g.fillStyle = lg;
  g.beginPath();
  g.moveTo(lp.x - 36, lp.y + 1);
  g.quadraticCurveTo(lp.x - 16, lp.y - 13, lp.x, lp.y - 6);
  g.quadraticCurveTo(lp.x + 16, lp.y - 13, lp.x + 36, lp.y + 1);
  g.quadraticCurveTo(lp.x + 14, lp.y + 15, lp.x, lp.y + 14);
  g.quadraticCurveTo(lp.x - 14, lp.y + 15, lp.x - 36, lp.y + 1);
  g.fill();
  g.strokeStyle = 'rgba(110, 38, 48, 0.65)';
  g.lineWidth = 2.1;
  g.beginPath(); g.moveTo(lp.x - 34, lp.y + 1); g.quadraticCurveTo(lp.x, lp.y + 4, lp.x + 34, lp.y + 1); g.stroke();
  g.fillStyle = 'rgba(255, 226, 234, 0.42)';
  g.beginPath(); g.ellipse(lp.x, lp.y + 6.5, 13, 3.2, 0, 0, Math.PI * 2); g.fill();

  // Tiny beauty mole
  const bm = uvToPx(0.542, 0.356);
  g.fillStyle = 'rgba(48, 22, 16, 0.85)';
  g.beginPath(); g.arc(bm.x, bm.y, 2.5, 0, Math.PI * 2); g.fill();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function makeEyeballTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  // Clean bright warm white sclera
  g.fillStyle = '#fffcf7';
  g.fillRect(0, 0, 256, 256);

  // Subtle shading rim around eyeball edge
  const edge = g.createRadialGradient(128, 128, 60, 128, 128, 128);
  edge.addColorStop(0, 'rgba(255,255,255,0)');
  edge.addColorStop(1, 'rgba(205, 175, 175, 0.42)');
  g.fillStyle = edge;
  g.fillRect(0, 0, 256, 256);

  // Large cute rich dark brown-hazel iris
  const ig = g.createRadialGradient(128, 128, 10, 128, 128, 52);
  ig.addColorStop(0, '#0a0605');
  ig.addColorStop(0.36, '#1f100a');
  ig.addColorStop(0.68, '#6a381d');
  ig.addColorStop(0.90, '#36190c');
  ig.addColorStop(1, '#140804');
  g.fillStyle = ig;
  g.beginPath(); g.arc(128, 128, 52, 0, Math.PI * 2); g.fill();

  // Warm lower iris crescent glow
  g.fillStyle = 'rgba(218, 146, 86, 0.28)';
  g.beginPath(); g.arc(128, 142, 26, 0, Math.PI); g.fill();

  // Crisp pupil + double glossy catchlights
  g.fillStyle = '#050404';
  g.beginPath(); g.arc(128, 128, 24, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff';
  g.beginPath(); g.arc(112, 108, 11.5, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(144, 140, 4.8, 0, Math.PI * 2); g.fill();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeGuideTexture() {
  const c = document.createElement('canvas');
  c.width = TEX_W; c.height = TEX_H;
  const g = c.getContext('2d');
  g.setLineDash([7, 6]);
  g.lineWidth = 3.2;
  g.strokeStyle = 'rgba(255, 240, 120, 0.9)';

  const le = uvToPx(LEFT_EYE_UV.u, LEFT_EYE_UV.v);
  g.beginPath();
  g.moveTo(le.x - 46, le.y - 10); g.lineTo(le.x - 24, le.y + 1);
  g.quadraticCurveTo(le.x, le.y - 17, le.x + 25, le.y + 2);
  g.stroke();

  const re = uvToPx(RIGHT_EYE_UV.u, RIGHT_EYE_UV.v);
  g.beginPath();
  g.moveTo(re.x - 25, re.y + 2);
  g.quadraticCurveTo(re.x, re.y - 17, re.x + 24, re.y + 1);
  g.lineTo(re.x + 46, re.y - 10);
  g.stroke();

  const bd = uvToPx(BINDI_UV.u, BINDI_UV.v);
  g.strokeStyle = 'rgba(255, 95, 165, 0.95)';
  g.beginPath(); g.arc(bd.x, bd.y, 11, 0, Math.PI * 2); g.stroke();

  const lp = uvToPx(LIPS_UV.u, LIPS_UV.v);
  g.beginPath(); g.ellipse(lp.x, lp.y + 1, 36, 12, 0, 0, Math.PI * 2); g.stroke();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeIdealMakeupTexture() {
  const c = document.createElement('canvas');
  c.width = TEX_W; c.height = TEX_H;
  const g = c.getContext('2d');
  g.strokeStyle = '#09070c';
  g.lineWidth = 5.5; g.lineCap = 'round'; g.lineJoin = 'round';

  const le = uvToPx(LEFT_EYE_UV.u, LEFT_EYE_UV.v);
  g.beginPath();
  g.moveTo(le.x - 45, le.y - 11); g.lineTo(le.x - 24, le.y + 1);
  g.quadraticCurveTo(le.x, le.y - 18, le.x + 24, le.y + 2);
  g.stroke();

  const re = uvToPx(RIGHT_EYE_UV.u, RIGHT_EYE_UV.v);
  g.beginPath();
  g.moveTo(re.x - 24, re.y + 2);
  g.quadraticCurveTo(re.x, re.y - 18, re.x + 24, re.y + 1);
  g.lineTo(re.x + 45, re.y - 11);
  g.stroke();

  const bd = uvToPx(BINDI_UV.u, BINDI_UV.v);
  g.fillStyle = '#dc143c';
  g.beginPath(); g.ellipse(bd.x, bd.y, 7.5, 6.2, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#fde047'; g.lineWidth = 1.5; g.stroke();

  const lp = uvToPx(LIPS_UV.u, LIPS_UV.v);
  g.fillStyle = '#c81448';
  g.beginPath();
  g.moveTo(lp.x - 36, lp.y + 1);
  g.quadraticCurveTo(lp.x - 16, lp.y - 13, lp.x, lp.y - 7);
  g.quadraticCurveTo(lp.x + 16, lp.y - 13, lp.x + 36, lp.y + 1);
  g.quadraticCurveTo(lp.x, lp.y + 15, lp.x - 36, lp.y + 1);
  g.fill();
  g.fillStyle = 'rgba(255,210,225,0.45)';
  g.beginPath(); g.ellipse(lp.x, lp.y + 6, 12, 3, 0, 0, Math.PI * 2); g.fill();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}