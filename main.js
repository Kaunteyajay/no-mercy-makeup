import * as THREE from 'three';
import { TEX_W, TEX_H, ROUND_SECONDS, LEFT_EYE_UV, RIGHT_EYE_UV, uvToPx, createAudio } from './config.js';
import { createGameScene } from './scene3d.js';
import { calculateScore, build3DLeakCard } from './leakCard.js';

const $ = (id) => document.getElementById(id);
const sceneCanvas = $('sceneCanvas');
const cardCanvas = $('cardCanvas');
const startScreen = $('startScreen');
const endModal = $('endModal');
const timerBox = $('timerBox');
const gasFill = $('gasFill');
const gasPct = $('gasPct');
const windowBtn = $('windowBtn');
const micBtn = $('micBtn');
const muteBtn = $('muteBtn');
const toastEl = $('toast');
const alertChip = $('alertChip');
const sabotageBar = $('sabotageBar');
const missionText = $('missionText');
const btnDupatta = $('btnDupatta');
const tEyeliner = $('tEyeliner');
const tLipstick = $('tLipstick');
const capA = $('capA');
const capB = $('capB');

const audio = createAudio();
const G = createGameScene(sceneCanvas);
window.__GAME_BOOTED__ = true;

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2(0, 0);
const cursorWorld = new THREE.Vector3(0.7, -0.3, 1.35);

let mode2p = false, running = false, drawing = false;
let timeLeft = ROUND_SECONDS, roadSpeed = 14, autoBumpTimer = 2.1;
let windowOpen = false, dupattaUp = false, gas = 10, gasDripTimer = 1.6;
let currentTool = 'eyeliner', fakeGlueId = 'glueB', sabotageCD = 0;
let lastUV = null, jerkU = 0, jerkV = 0, expectedURL = '';
let redSchedule = [42, 19], redTriggered = [false, false], redPhase = 'green', redTimer = 0, redCaught = false;
let flashIntensity = 0, toastTimer = 0, blinkTimer = 3.0, blinkProg = 0;

let micOn = false, micStream = null, analyser = null, micData = null, micCooldown = 0;
let stats = {}, jugaad = {};

const facePhys = {
  x: 0, y: 0.18, vx: 0, vy: 0,
  rx: 0, ry: 0, rz: 0, vrx: 0, vry: 0, vrz: 0,
  exp: 'normal', expTimer: 0, sealed: null, sealTimer: 0,
  jhumkaAngle: 0, jhumkaVel: 0
};

function showToast(msg, dur = 1.8) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  toastTimer = dur;
}

function syncToolModel() {
  Object.values(G.toolModels).forEach(m => { m.visible = false; });
  if (currentTool === 'eyeliner') G.toolModels[jugaad.marker ? 'marker' : 'eyeliner'].visible = true;
  else if (currentTool === 'lipstick') G.toolModels[jugaad.ketchup ? 'ketchup' : 'lipstick'].visible = true;
  else if (currentTool === 'bindi') G.toolModels.bindi.visible = true;
  else if (currentTool === 'glueA' || currentTool === 'glueB') {
    G.toolModels[currentTool === fakeGlueId ? 'glueFake' : 'glueSafe'].visible = true;
  }
}

function selectTool(id) {
  currentTool = id;
  document.querySelectorAll('.tool-btn').forEach(b => b.classList.toggle('selected', b.dataset.tool === id));
  syncToolModel();
}

function resetStats() {
  stats = {
    fevikwik: false, markerUsed: false, ketchupUsed: false,
    gasBlasts: 0, mudHits: 0, caughtByAunty: 0, laughJerks: 0,
    bindiPlaced: false, lashesPlaced: false, bumpsHit: 0
  };
  jugaad = { marker: false, ketchup: false };
  tEyeliner.classList.remove('jugaad');
  tEyeliner.innerHTML = '<span class="ico">🖊️</span><span>Eyeliner</span>';
  tLipstick.classList.remove('jugaad');
  tLipstick.innerHTML = '<span class="ico">💄</span><span>Lipstick</span>';
}

function addSoftMascaraSmudge() {
  const eu = Math.random() < 0.5 ? LEFT_EYE_UV : RIGHT_EYE_UV;
  const p = uvToPx(eu.u + (Math.random() - 0.5) * 0.025, eu.v - 0.028);
  const len = 34 + Math.random() * 44;
  const drift = (Math.random() - 0.5) * 18;
  const tg = G.mctx.createLinearGradient(p.x, p.y, p.x + drift, p.y + len);
  tg.addColorStop(0, 'rgba(18, 12, 22, 0.72)');
  tg.addColorStop(0.55, 'rgba(38, 22, 30, 0.42)');
  tg.addColorStop(1, 'rgba(20, 12, 20, 0.08)');
  G.mctx.strokeStyle = tg; G.mctx.lineWidth = 4 + Math.random() * 4.5; G.mctx.lineCap = 'round';
  G.mctx.beginPath(); G.mctx.moveTo(p.x, p.y);
  G.mctx.bezierCurveTo(p.x - drift * 0.4, p.y + len * 0.35, p.x + drift * 0.7, p.y + len * 0.65, p.x + drift, p.y + len);
  G.mctx.stroke();
  G.makeupTex.needsUpdate = true;
}

function addOrganicMudSplatter() {
  for (let i = 0; i < 11; i++) {
    const p = uvToPx(0.36 + Math.random() * 0.28, 0.33 + Math.random() * 0.35);
    const r = 4 + Math.random() * 14;
    const gr = G.mctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, r);
    gr.addColorStop(0, `rgba(${72 + Math.floor(Math.random() * 28)}, ${42 + Math.floor(Math.random() * 22)}, 18, 0.92)`);
    gr.addColorStop(0.75, 'rgba(92, 54, 22, 0.7)');
    gr.addColorStop(1, 'rgba(92, 54, 22, 0)');
    G.mctx.fillStyle = gr;
    G.mctx.beginPath();
    G.mctx.ellipse(p.x, p.y, r * (0.8 + Math.random() * 0.5), r * (0.6 + Math.random() * 0.5), Math.random() * Math.PI, 0, Math.PI * 2);
    G.mctx.fill();
  }
  G.makeupTex.needsUpdate = true;
}

function triggerBump(strength = 1, kind = 'bump') {
  stats.bumpsHit++;
  audio.sfxBump();
  const dir = Math.random() < 0.5 ? -1 : 1;
  facePhys.vy += (2.8 + 1.4 * Math.random()) * strength;
  facePhys.vx += dir * (1.1 + 0.9 * Math.random()) * strength;
  facePhys.vrx -= (2.8 + 1.5 * Math.random()) * strength;
  facePhys.vrz += dir * (2.6 + 1.5 * Math.random()) * strength;
  facePhys.jhumkaVel += dir * 8.5 * strength;
  facePhys.exp = 'scream'; facePhys.expTimer = 0.55;
  jerkU += dir * 0.025 * strength; jerkV += 0.032 * strength;

  if (kind === 'bump' && strength >= 1 && Math.random() < 0.30) {
    if (!jugaad.marker && currentTool === 'eyeliner') {
      jugaad.marker = true; stats.markerUsed = true;
      tEyeliner.classList.add('jugaad');
      tEyeliner.innerHTML = '<span class="ico">🖍️</span><span>Marker!</span>';
      syncToolModel();
      showToast('Eyeliner udd gayi! PERMANENT MARKER ON! 😱', 2.4);
    } else if (!jugaad.ketchup && currentTool === 'lipstick') {
      jugaad.ketchup = true; stats.ketchupUsed = true;
      tLipstick.classList.add('jugaad');
      tLipstick.innerHTML = '<span class="ico">🥫</span><span>Ketchup!</span>';
      syncToolModel();
      showToast('Lipstick gir gayi! KETCHUP PACKET USE KARO! 🍅', 2.4);
    }
  }
  if (kind === 'mud') {
    if (windowOpen) { addOrganicMudSplatter(); stats.mudHits++; showToast('KHIDKI KHULI THI — KICHAD FACIAL! 💩', 2.0); }
    else showToast('Saved! Band khidki ne kichad bacha liya!');
  }
  if (kind === 'swerve') {
    facePhys.vx += dir * 2.1; facePhys.vry += dir * 4.2;
    showToast('SHARP CUT! Jhumka hawa mein! 🌀', 1.3);
  }
}

function paintAtUV(u, v, isStart) {
  if (!running || dupattaUp) return;
  const su = Math.max(0.26, Math.min(0.74, u + jerkU));
  const sv = Math.max(0.26, Math.min(0.74, v + jerkV));
  const p = uvToPx(su, sv);

  if (currentTool === 'bindi' && isStart) {
    G.mctx.fillStyle = '#e11d48';
    G.mctx.beginPath(); G.mctx.ellipse(p.x, p.y, 8, 6.6, 0, 0, Math.PI * 2); G.mctx.fill();
    G.mctx.strokeStyle = '#fde047'; G.mctx.lineWidth = 1.6; G.mctx.stroke();
    G.makeupTex.needsUpdate = true;
    stats.bindiPlaced = true;
    audio.tone(680, 420, 0.08, 'sine', 0.12);
    return;
  }

  if (currentTool === 'glueA' || currentTool === 'glueB') {
    const dL = Math.hypot(su - LEFT_EYE_UV.u, (sv - LEFT_EYE_UV.v) * 0.8);
    const dR = Math.hypot(su - RIGHT_EYE_UV.u, (sv - RIGHT_EYE_UV.v) * 0.8);
    if (dL < 0.068 || dR < 0.068) {
      const side = dL <= dR ? 'left' : 'right';
      if (currentTool === fakeGlueId) {
        stats.fevikwik = true;
        facePhys.sealed = side; facePhys.sealTimer = 4.5;
        facePhys.exp = 'scream'; facePhys.expTimer = 1.5;
        audio.sfxGlueBad();
        showToast('OH NO! FEVIKWIK!! AANKH 4.5s SEAL! 👁️🔒', 2.8);
      } else {
        stats.lashesPlaced = true;
        G.eyes[side].falseLashGroup.visible = true;
        audio.tone(520, 920, 0.16, 'triangle', 0.12);
        showToast('Slay! 3D False lashes chipak gayi ✨', 1.4);
      }
      selectTool('eyeliner');
    }
    return;
  }

  let color = '#120d16', lw = 5.2;
  if (currentTool === 'eyeliner') { color = jugaad.marker ? '#09090b' : '#120d16'; lw = jugaad.marker ? 13 : 5.2; }
  else if (currentTool === 'lipstick') { color = jugaad.ketchup ? 'rgba(218,42,18,0.85)' : '#c81448'; lw = jugaad.ketchup ? 15 : 9.5; }
  else return;

  G.mctx.strokeStyle = color; G.mctx.lineWidth = lw; G.mctx.lineCap = 'round'; G.mctx.lineJoin = 'round';
  G.mctx.beginPath();
  if (isStart || !lastUV) { G.mctx.moveTo(p.x, p.y); G.mctx.lineTo(p.x + 0.5, p.y + 0.5); }
  else { G.mctx.moveTo(lastUV.x, lastUV.y); G.mctx.lineTo(p.x, p.y); }
  G.mctx.stroke();
  lastUV = p;
  G.makeupTex.needsUpdate = true;
}

function updatePointerNDC(e) {
  const r = sceneCanvas.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - r.top) / r.height) * 2 + 1;
}
function raycastFace() {
  raycaster.setFromCamera(pointerNDC, G.camera);
  const hits = raycaster.intersectObject(G.makeupMesh, false);
  return hits.length > 0 ? hits[0] : null;
}

sceneCanvas.addEventListener('pointerdown', (e) => {
  if (!running) return;
  audio.ensureAudio();
  try { sceneCanvas.setPointerCapture(e.pointerId); } catch {}
  updatePointerNDC(e); drawing = true; lastUV = null;
  const hit = raycastFace();
  if (hit && hit.uv) paintAtUV(hit.uv.x, hit.uv.y, true);
});
sceneCanvas.addEventListener('pointermove', (e) => {
  updatePointerNDC(e);
  if (!running || !drawing) return;
  const hit = raycastFace();
  if (hit && hit.uv) paintAtUV(hit.uv.x, hit.uv.y, false);
  else lastUV = null;
});
function stopDraw() { drawing = false; lastUV = null; }
sceneCanvas.addEventListener('pointerup', stopDraw);
sceneCanvas.addEventListener('pointercancel', stopDraw);

async function toggleMic() {
  const ac = audio.ensureAudio();
  if (micOn) {
    micOn = false;
    if (micStream) micStream.getTracks().forEach(t => t.stop());
    micStream = null; analyser = null;
    micBtn.textContent = '🎤 OFF'; micBtn.classList.remove('active', 'mic-pulse');
    showToast('Mic Laugh Trap OFF'); return;
  }
  if (!ac || !navigator.mediaDevices?.getUserMedia) {
    showToast('Mic needs http://localhost:3000!'); return;
  }
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const src = ac.createMediaStreamSource(micStream);
    analyser = ac.createAnalyser(); analyser.fftSize = 256;
    micData = new Uint8Array(analyser.frequencyBinCount);
    src.connect(analyser);
    micOn = true; micBtn.textContent = '🎤 ON'; micBtn.classList.add('active');
    showToast('Hanse to 3D haath khisk jayega! 🤭', 2.2);
  } catch {
    showToast('Mic blocked — permission allow karo');
  }
}

document.querySelectorAll('.tool-btn').forEach(btn => {
  btn.addEventListener('click', () => { audio.ensureAudio(); selectTool(btn.dataset.tool); });
});
windowBtn.addEventListener('click', () => {
  audio.ensureAudio();
  windowOpen = !windowOpen;
  windowBtn.textContent = windowOpen ? '🪟 OPEN' : '🪟 SHUT';
  windowBtn.classList.toggle('active', windowOpen);
  G.leftGlass.visible = !windowOpen; G.rightGlass.visible = !windowOpen;
  G.windGroup.visible = windowOpen;
  showToast(windowOpen ? 'Khidki khuli! Gas nikal rahi hai... kichad se bacho!' : 'Khidki band! Momos gas jama hogi!', 1.5);
});
micBtn.addEventListener('click', toggleMic);
muteBtn.addEventListener('click', () => { muteBtn.textContent = audio.toggleMute() ? '🔇' : '🔊'; });

function setDupatta(v) { dupattaUp = v; btnDupatta.classList.toggle('holding', v); if (v) stopDraw(); }
btnDupatta.addEventListener('pointerdown', (e) => { e.preventDefault(); audio.ensureAudio(); setDupatta(true); });
btnDupatta.addEventListener('pointerup', () => setDupatta(false));
btnDupatta.addEventListener('pointercancel', () => setDupatta(false));
btnDupatta.addEventListener('pointerleave', () => setDupatta(false));

function doSabotage(kind) {
  if (!running || sabotageCD > 0) return;
  sabotageCD = 1.6;
  if (kind === 'bump') triggerBump(1.25, 'bump');
  if (kind === 'mud') triggerBump(0.85, 'mud');
  if (kind === 'swerve') triggerBump(1.1, 'swerve');
}
$('btnBump').addEventListener('click', () => doSabotage('bump'));
$('btnMud').addEventListener('click', () => doSabotage('mud'));
$('btnSwerve').addEventListener('click', () => doSabotage('swerve'));

window.addEventListener('keydown', (e) => {
  if (!running) return;
  if (e.code === 'Space') { e.preventDefault(); setDupatta(true); }
  if (mode2p) {
    if (e.key === 'a' || e.key === 'A' || e.code === 'ArrowLeft') doSabotage('bump');
    if (e.key === 's' || e.key === 'S' || e.code === 'ArrowDown') doSabotage('mud');
    if (e.key === 'd' || e.key === 'D' || e.code === 'ArrowRight') doSabotage('swerve');
  }
});
window.addEventListener('keyup', (e) => { if (e.code === 'Space') setDupatta(false); });

$('modeSolo').addEventListener('click', () => { mode2p = false; $('modeSolo').classList.add('active'); $('mode2p').classList.remove('active'); });
$('mode2p').addEventListener('click', () => { mode2p = true; $('mode2p').classList.add('active'); $('modeSolo').classList.remove('active'); });
$('startBtn').addEventListener('click', startGame);
$('retryBtn').addEventListener('click', startGame);
$('downloadBtn').addEventListener('click', () => {
  const a = document.createElement('a');
  a.download = 'shut-up-eyeliner-3d-leak.png';
  a.href = cardCanvas.toDataURL('image/png');
  a.click();
});

function captureExpected() {
  G.guideMesh.visible = false; G.makeupMesh.visible = false; G.idealMesh.visible = true; G.toolCursor.visible = false;
  G.headGroup.position.set(0, 0.18, 0); G.headGroup.rotation.set(0, 0, 0);
  G.dupattaMesh.position.y = -4; G.auntyGroup.position.x = -3.6;
  G.eyes.left.falseLashGroup.visible = true; G.eyes.right.falseLashGroup.visible = true;
  G.renderer.render(G.scene, G.camera);
  expectedURL = G.renderer.domElement.toDataURL('image/png');
  G.eyes.left.falseLashGroup.visible = false; G.eyes.right.falseLashGroup.visible = false;
  G.idealMesh.visible = false; G.guideMesh.visible = true; G.makeupMesh.visible = true;
}

function startGame() {
  audio.ensureAudio();
  resetStats();
  G.mctx.clearRect(0, 0, TEX_W, TEX_H); G.makeupTex.needsUpdate = true;
  G.eyes.left.falseLashGroup.visible = false; G.eyes.right.falseLashGroup.visible = false;
  G.eyes.left.glueGob.visible = false; G.eyes.right.glueGob.visible = false;

  timeLeft = ROUND_SECONDS; gas = 10; gasDripTimer = 1.6;
  windowOpen = false; G.leftGlass.visible = true; G.rightGlass.visible = true; G.windGroup.visible = false;
  windowBtn.textContent = '🪟 SHUT'; windowBtn.classList.remove('active');
  setDupatta(false);
  redTriggered = [false, false]; redPhase = 'green'; redTimer = 0; redCaught = false;
  autoBumpTimer = 2.1; sabotageCD = 0; flashIntensity = 0; jerkU = 0; jerkV = 0;
  Object.assign(facePhys, { x: 0, y: 0.18, vx: 0, vy: 0, rx: 0, ry: 0, rz: 0, vrx: 0, vry: 0, vrz: 0, exp: 'normal', expTimer: 0, sealed: null, sealTimer: 0, jhumkaAngle: 0, jhumkaVel: 0 });

  fakeGlueId = Math.random() < 0.5 ? 'glueA' : 'glueB';
  capA.className = 'cap-badge ' + (fakeGlueId === 'glueA' ? 'cap-sus' : 'cap-safe');
  capB.className = 'cap-badge ' + (fakeGlueId === 'glueB' ? 'cap-sus' : 'cap-safe');
  selectTool('eyeliner');

  sabotageBar.style.display = mode2p ? 'flex' : 'none';
  if (mode2p) {
    const ms = ['Kichad jab khidki khuli ho!', 'Eyeliner par 3 bump maaro!', 'Red light pe sharp cut maaro!'];
    missionText.textContent = 'Mission: ' + ms[Math.floor(Math.random() * ms.length)];
  }

  captureExpected();
  startScreen.classList.add('hidden'); endModal.classList.add('hidden');
  document.body.classList.remove('ui-mode');
  running = true;
  showToast('GO! Toxic Ex ki baraat gate pe hai! 💍', 2.1);
}

function endGame() {
  running = false; stopDraw(); setDupatta(false);
  document.body.classList.add('ui-mode');
  G.guideMesh.visible = false; G.toolCursor.visible = false; G.dupattaMesh.position.y = -4;
  G.headGroup.position.set(0, 0.18, 0); G.headGroup.rotation.set(0, 0, 0);
  G.renderer.render(G.scene, G.camera);
  const actualURL = G.renderer.domElement.toDataURL('image/png');
  G.guideMesh.visible = true;

  const score = calculateScore(G.mctx, stats);
  audio.sfxEnd(score);
  build3DLeakCard(cardCanvas, score, expectedURL, actualURL, stats);
  endModal.classList.remove('hidden');
}

let lastT = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;

  G.lights.neonLeft.intensity = 5.5 + Math.sin(now * 0.008) * 2.2;
  G.lights.neonRight.intensity = 5.5 + Math.cos(now * 0.009) * 2.2;
  G.lights.domeLight.intensity = 4.2 + Math.sin(now * 0.021) * 0.35;

  const targetSpeed = (running && redPhase === 'red') ? 0 : 18;
  roadSpeed += (targetSpeed - roadSpeed) * Math.min(1, dt * 4);
  G.scrollProps.forEach(p => { p.mesh.position.z += roadSpeed * dt; if (p.mesh.position.z > 6) p.mesh.position.z -= p.len; });
  if (windowOpen) G.windBars.forEach(wb => { wb.position.z += 24 * dt; if (wb.position.z > 2.5) wb.position.z = -3.8 - Math.random(); });

  const cam = G.getCamMetrics();

  if (running) {
    timeLeft -= dt;
    if (timeLeft <= 0) { timeLeft = 0; timerBox.textContent = '0s'; endGame(); return; }
    timerBox.textContent = `${Math.ceil(timeLeft)}s`;

    redSchedule.forEach((t, i) => {
      if (!redTriggered[i] && timeLeft <= t) {
        redTriggered[i] = true; redPhase = 'warn'; redTimer = 2.0; redCaught = false;
        showToast('🚦 RED LIGHT IN 2s! DUPATTA HOLD KARO!', 2.0);
      }
    });
    if (redPhase === 'warn') { redTimer -= dt; if (redTimer <= 0) { redPhase = 'red'; redTimer = 3.2; } }
    else if (redPhase === 'red') {
      redTimer -= dt;
      if (!dupattaUp && !redCaught && redTimer < 2.3) {
        redCaught = true; stats.caughtByAunty++; flashIntensity = 12; audio.sfxShutter();
        showToast('📸 SHARMA AUNTY NE 3D PHOTO LE LI!!', 2.4);
      }
      if (redTimer <= 0) redPhase = 'green';
    }

    const peekX = -Math.min(1.52, cam.halfW * 0.72);
    const targetAX = redPhase === 'green' ? -(cam.halfW + 1.5) : (redPhase === 'warn' ? peekX - 0.55 : peekX);
    G.auntyGroup.position.x += (targetAX - G.auntyGroup.position.x) * Math.min(1, dt * 6);
    G.auntyGroup.rotation.y = 0.55 + Math.sin(now * 0.01) * 0.08;
    G.lights.redStopLight.intensity = redPhase === 'red' ? 7 + Math.sin(now * 0.02) * 3 : (redPhase === 'warn' ? 3 : 0);

    if (sabotageCD > 0) sabotageCD -= dt;
    document.querySelectorAll('#sabotageBar button').forEach(b => { b.disabled = sabotageCD > 0; });

    autoBumpTimer -= dt;
    if (autoBumpTimer <= 0 && redPhase !== 'red') {
      autoBumpTimer = (mode2p ? 4.4 : 2.3) + Math.random() * 1.4;
      const r = Math.random();
      if (r < 0.25 && windowOpen) triggerBump(0.85, 'mud');
      else if (r < 0.42) triggerBump(1.0, 'swerve');
      else triggerBump(0.95 + Math.random() * 0.4, 'bump');
    }

    if (windowOpen) { gas = Math.max(0, gas - 18 * dt); if (Math.random() < 0.04) jerkU += (Math.random() - 0.5) * 0.012; }
    else {
      gas = Math.min(100, gas + 6.0 * dt);
      if (gas > 70) {
        gasDripTimer -= dt;
        if (gasDripTimer <= 0) { gasDripTimer = 2.0; addSoftMascaraSmudge(); showToast('Green fog se aankh watery — mascara beh gaya! 🤢', 1.5); }
      }
      if (gas >= 100) {
        gas = 32; stats.gasBlasts++; audio.sfxBlast();
        addSoftMascaraSmudge(); addSoftMascaraSmudge(); triggerBump(1.35, 'bump');
        showToast('💨 BLAST!! Band auto mein momos gas phat gayi!', 2.4);
      }
    }
    gasFill.style.width = `${Math.round(gas)}%`; gasPct.textContent = `${Math.round(gas)}%`;

    const fogBlend = windowOpen ? 0 : Math.max(0, (gas - 35) / 65);
    G.scene.fog.color.copy(G.baseFogColor).lerp(G.gasFogColor, fogBlend * 0.85);
    G.scene.fog.density = 0.032 + fogBlend * 0.045;
    G.gasSprites.forEach(sp => {
      sp.material.opacity = fogBlend * 0.55;
      sp.position.y = sp.userData.baseY + Math.sin(now * 0.002 * sp.userData.speed + sp.userData.phase) * 0.25;
    });

    if (micOn && analyser && micData) {
      if (micCooldown > 0) micCooldown -= dt;
      analyser.getByteTimeDomainData(micData);
      let sum = 0; for (let i = 0; i < micData.length; i++) { const v = (micData[i] - 128) / 128; sum += v * v; }
      const rms = Math.sqrt(sum / micData.length);
      micBtn.classList.toggle('mic-pulse', rms > 0.14);
      if (rms > 0.17 && micCooldown <= 0) {
        micCooldown = 1.05; stats.laughJerks++; audio.sfxLaugh();
        jerkU += (Math.random() - 0.5) * 0.095; jerkV += (Math.random() - 0.5) * 0.075;
        facePhys.vrz += (Math.random() - 0.5) * 3.5;
        showToast('🤭 HASI SUN LI! HAATH KHISK GAYA!', 1.35);
      }
    }

    if (facePhys.sealed) { alertChip.style.display = 'block'; alertChip.textContent = `👁️ FEVIKWIK EYE SEALED — ${facePhys.sealTimer.toFixed(1)}s`; }
    else if (redPhase !== 'green') { alertChip.style.display = 'block'; alertChip.textContent = dupattaUp ? '🙈 HIDDEN SAFE!' : '🚨 HOLD DUPATTA NOW!'; }
    else alertChip.style.display = 'none';
  } else {
    G.gasSprites.forEach(sp => { sp.material.opacity = 0; });
    G.scene.fog.color.copy(G.baseFogColor); G.scene.fog.density = 0.032;
    alertChip.style.display = 'none';
  }

  // Head Spring Physics
  const k = 115, damp = 10;
  facePhys.vx += ((0 - facePhys.x) * k - facePhys.vx * damp) * dt;
  facePhys.vy += ((0.18 - facePhys.y) * k - facePhys.vy * damp) * dt;
  facePhys.x += facePhys.vx * dt; facePhys.y += facePhys.vy * dt;
  facePhys.vrx += ((0 - facePhys.rx) * 90 - facePhys.vrx * 9) * dt;
  facePhys.vry += ((0 - facePhys.ry) * 90 - facePhys.vry * 9) * dt;
  facePhys.vrz += ((0 - facePhys.rz) * 90 - facePhys.vrz * 9) * dt;
  facePhys.rx += facePhys.vrx * dt; facePhys.ry += facePhys.vry * dt; facePhys.rz += facePhys.vrz * dt;

  const vib = (running && redPhase === 'red') ? 0.003 : 0.016;
  G.headGroup.position.set(facePhys.x + Math.sin(now * 0.013) * vib, facePhys.y + Math.cos(now * 0.016) * vib + Math.sin(now * 0.0022) * 0.025, 0);
  G.headGroup.rotation.set(facePhys.rx + Math.sin(now * 0.002) * 0.025, facePhys.ry + Math.sin(now * 0.0014) * 0.06, facePhys.rz + Math.cos(now * 0.0018) * 0.03);

  G.cabinGroup.position.y = Math.sin(now * 0.018) * (roadSpeed > 2 ? 0.018 : 0.003) + (facePhys.y - 0.18) * 0.18;
  G.charmPivot.rotation.z = Math.sin(now * 0.006) * 0.14 - facePhys.rz * 1.4;
  facePhys.jhumkaVel += (-facePhys.jhumkaAngle * 42 - facePhys.jhumkaVel * 4.2) * dt;
  facePhys.jhumkaAngle += facePhys.jhumkaVel * dt;
  G.jhumkaPivots.forEach(jp => { jp.rotation.z = facePhys.jhumkaAngle + Math.sin(now * 0.008) * 0.07 - facePhys.rz * 1.3; });

  const shake = Math.min(0.12, Math.abs(facePhys.vy) * 0.015);
  G.camera.position.set((Math.random() - 0.5) * shake, cam.y + (Math.random() - 0.5) * shake, cam.z);
  if (flashIntensity > 0) {
    flashIntensity = Math.max(0, flashIntensity - dt * 32);
    G.lights.domeLight.intensity += flashIntensity;
    G.flashBulb.material.color.setHex(flashIntensity > 1 ? 0xffffff : 0x333333);
  }

  blinkTimer -= dt; if (blinkTimer <= 0) { blinkProg = 0.16; blinkTimer = 2.6 + Math.random() * 2.8; } if (blinkProg > 0) blinkProg -= dt;
  ['left', 'right'].forEach(side => {
    const e = G.eyes[side];
    e.eyeball.rotation.y = THREE.MathUtils.clamp(pointerNDC.x * 0.34, -0.35, 0.35);
    e.eyeball.rotation.x = THREE.MathUtils.clamp(-pointerNDC.y * 0.24, -0.25, 0.25);
    const isSealed = facePhys.sealed === side;
    e.glueGob.visible = isSealed;
    const tLid = isSealed ? 0.48 : (blinkProg > 0 ? 0.48 : (facePhys.exp === 'scream' ? -1.02 : -0.68));
    e.lidPivot.rotation.x += (tLid - e.lidPivot.rotation.x) * Math.min(1, dt * 22);
    const tBrow = facePhys.exp === 'scream' ? 0.075 : (gas > 70 && !windowOpen ? -0.025 : 0.02);
    e.brow.position.y += (tBrow - e.brow.position.y) * Math.min(1, dt * 12);
  });
  G.screamMouth.visible = (facePhys.exp === 'scream');

  const tDupY = dupattaUp ? 0.1 : -3.6;
  G.dupattaMesh.position.y += (tDupY - G.dupattaMesh.position.y) * Math.min(1, dt * 16);
  if (G.dupattaMesh.position.y > -2.5) {
    const dp = G.dupattaGeo.getAttribute('position');
    for (let i = 0; i < dp.count; i++) dp.setZ(i, Math.sin(dp.getX(i) * 2.2 + now * 0.012) * 0.08 + Math.cos(dp.getY(i) * 2.0 + now * 0.009) * 0.05);
    dp.needsUpdate = true;
  }

  G.toolCursor.visible = running && !dupattaUp;
  if (G.toolCursor.visible) {
    const hit = raycastFace();
    if (hit) {
      const n = hit.face ? hit.face.normal.clone().transformDirection(G.makeupMesh.matrixWorld) : new THREE.Vector3(0, 0, 1);
      cursorWorld.copy(hit.point).addScaledVector(n, drawing ? 0.02 : 0.24);
    } else {
      const v = new THREE.Vector3(pointerNDC.x, pointerNDC.y, 0.5).unproject(G.camera);
      const dir = v.sub(G.camera.position).normalize();
      const t = (1.3 - G.camera.position.z) / (dir.z || -1);
      cursorWorld.copy(G.camera.position).addScaledVector(dir, Math.max(1.2, Math.min(4.2, t)));
    }
    G.toolCursor.position.lerp(cursorWorld, Math.min(1, dt * 24));
    G.toolCursor.rotation.z = Math.sin(now * 0.02) * 0.03 + jerkU * 5.0;
  }

  jerkU *= Math.pow(0.05, dt); jerkV *= Math.pow(0.05, dt);
  if (facePhys.expTimer > 0) { facePhys.expTimer -= dt; if (facePhys.expTimer <= 0) facePhys.exp = 'normal'; }
  if (facePhys.sealTimer > 0) { facePhys.sealTimer -= dt; if (facePhys.sealTimer <= 0) facePhys.sealed = null; }
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) toastEl.classList.remove('show'); }

  G.renderer.render(G.scene, G.camera);
}

syncToolModel();
requestAnimationFrame(animate);