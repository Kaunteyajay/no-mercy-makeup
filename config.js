export const TEX_W = 1024;
export const TEX_H = 512;
export const ROUND_SECONDS = 60;

export const LEFT_EYE_UV  = { u: 0.435, v: 0.550 };
export const RIGHT_EYE_UV = { u: 0.565, v: 0.550 };
export const BINDI_UV     = { u: 0.500, v: 0.622 };
export const LIPS_UV      = { u: 0.500, v: 0.395 };

export function uvToPx(u, v) {
  return { x: u * TEX_W, y: (1 - v) * TEX_H };
}

export function distSeg(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  const t = lenSq ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq)) : 0;
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export function createAudio() {
  let audioCtx = null;
  let muted = false;

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function tone(f0, f1, dur, type = 'triangle', vol = 0.13) {
    if (muted || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    ensureAudio,
    toggleMute: () => { muted = !muted; return muted; },
    tone,
    sfxBump: () => { tone(125, 38, 0.24, 'sawtooth', 0.2); tone(280, 140, 0.12, 'triangle', 0.08); },
    sfxGlueBad: () => tone(680, 110, 0.48, 'square', 0.16),
    sfxShutter: () => {
      tone(1350, 260, 0.08, 'square', 0.16);
      setTimeout(() => tone(920, 180, 0.07, 'triangle', 0.13), 75);
    },
    sfxBlast: () => tone(160, 48, 0.58, 'sawtooth', 0.24),
    sfxLaugh: () => tone(360, 820, 0.16, 'triangle', 0.13),
    sfxEnd: (score) => {
      if (score < 50) {
        tone(240, 220, 0.24, 'sawtooth', 0.12);
        setTimeout(() => tone(210, 180, 0.26, 'sawtooth', 0.12), 230);
        setTimeout(() => tone(175, 105, 0.55, 'sawtooth', 0.15), 480);
      } else {
        tone(440, 587, 0.14, 'triangle', 0.12);
        setTimeout(() => tone(587, 880, 0.28, 'triangle', 0.14), 140);
      }
    }
  };
}