import { TEX_W, TEX_H, LEFT_EYE_UV, RIGHT_EYE_UV, BINDI_UV, LIPS_UV, uvToPx, distSeg } from './config.js';

export function calculateScore(mctx, stats) {
  const img = mctx.getImageData(0, 0, TEX_W, TEX_H).data;
  const le = uvToPx(LEFT_EYE_UV.u, LEFT_EYE_UV.v);
  const re = uvToPx(RIGHT_EYE_UV.u, RIGHT_EYE_UV.v);
  const lp = uvToPx(LIPS_UV.u, LIPS_UV.v);
  const bd = uvToPx(BINDI_UV.u, BINDI_UV.v);

  const segs = [
    [le.x - 46, le.y - 10, le.x - 24, le.y + 1],
    [le.x - 24, le.y + 1, le.x, le.y - 9],
    [le.x, le.y - 9, le.x + 25, le.y + 2],
    [re.x - 25, re.y + 2, re.x, re.y - 9],
    [re.x, re.y - 9, re.x + 24, re.y + 1],
    [re.x + 24, re.y + 1, re.x + 46, re.y - 10]
  ];

  let gDark = 0, bDark = 0, gRed = 0, bRed = 0;
  for (let y = 0; y < TEX_H; y += 2) {
    for (let x = 0; x < TEX_W; x += 2) {
      const i = (y * TEX_W + x) * 4;
      const r = img[i], g = img[i + 1], b = img[i + 2], a = img[i + 3];
      if (a < 100) continue;
      if (r < 68 && g < 68 && b < 68) {
        if (segs.some(s => distSeg(x, y, s[0], s[1], s[2], s[3]) <= 13)) gDark++;
        else bDark++;
      } else if (r > 140 && g < 95 && b < 110) {
        const inLip = (((x - lp.x) / 42) ** 2 + ((y - lp.y) / 18) ** 2) <= 1;
        const inBindi = Math.hypot(x - bd.x, y - bd.y) <= 15;
        if (inLip || inBindi) gRed++;
        else bRed++;
      }
    }
  }

  let score = Math.min(1, gDark / 120) * 45 + Math.min(1, gRed / 135) * 35
    + (stats.bindiPlaced ? 10 : 0) + (stats.lashesPlaced ? 10 : 0);
  score -= Math.min(48, bDark * 0.065 + bRed * 0.06);
  if (stats.fevikwik) score -= 18;
  score -= stats.caughtByAunty * 14 + stats.gasBlasts * 10 + stats.mudHits * 6;
  return Math.max(1, Math.min(100, Math.round(score)));
}

function cropCenter(ctx, imgEl, dx, dy, dw, dh) {
  const sw = imgEl.width, sh = imgEl.height;
  const side = Math.min(sw, sh) * 0.72;
  ctx.drawImage(imgEl, (sw - side) / 2, (sh - side) * 0.44, side, side, dx, dy, dw, dh);
}

export function build3DLeakCard(cardCanvas, score, expectedURL, actualURL, stats) {
  const ctx = cardCanvas.getContext('2d');
  const expImg = new Image();
  const actImg = new Image();
  let loaded = 0;

  const render = () => {
    if (++loaded < 2) return;
    ctx.fillStyle = '#fff5db';
    ctx.fillRect(0, 0, 760, 920);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 0, 760, 118);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.font = '900 30px system-ui';
    ctx.fillText('🚨 FAMILY GROUP EXCLUSIVE LEAK', 380, 50);
    ctx.fillStyle = '#fff';
    ctx.font = '800 19px system-ui';
    ctx.fillText('Toxic Ex ki Shaadi — Live 3D Auto Selfie', 380, 88);

    ctx.save();
    ctx.beginPath(); ctx.roundRect(42, 146, 322, 336, 20); ctx.clip();
    cropCenter(ctx, expImg, 42, 146, 322, 336);
    ctx.restore();
    ctx.strokeStyle = '#16a34a'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(42, 146, 322, 336, 20); ctx.stroke();

    ctx.save();
    ctx.beginPath(); ctx.roundRect(396, 146, 322, 336, 20); ctx.clip();
    cropCenter(ctx, actImg, 396, 146, 322, 336);
    ctx.restore();
    ctx.strokeStyle = '#e11d48'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(396, 146, 322, 336, 20); ctx.stroke();

    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.beginPath(); ctx.roundRect(122, 158, 162, 32, 8); ctx.fill();
    ctx.beginPath(); ctx.roundRect(476, 158, 162, 32, 8); ctx.fill();
    ctx.font = '900 18px system-ui';
    ctx.fillStyle = '#4ade80'; ctx.fillText('EXPECTED', 203, 180);
    ctx.fillStyle = '#fb7185'; ctx.fillText('ACTUAL 3D', 557, 180);

    ctx.fillStyle = score >= 70 ? '#0d6e3f' : score >= 40 ? '#b45309' : '#991b1b';
    ctx.beginPath(); ctx.roundRect(220, 506, 320, 76, 18); ctx.fill();
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '900 40px system-ui';
    ctx.fillText(`${score} / 100`, 380, 558);

    let verdict = 'Dulha mandap se bhaag gaya. Police bulao.';
    if (score >= 82) verdict = 'SLAYED! Ex ne mandap mein palti maari!';
    else if (score >= 60) verdict = 'Chalega! Dim lights mein survive hoga.';
    else if (stats.fevikwik) verdict = '1 aankh Fevikwik se lock — Joker pass!';
    else if (score >= 35) verdict = 'Haunted Panda vibes. Filter bhi fail!';
    ctx.fillStyle = '#1f1629'; ctx.font = '900 25px system-ui';
    ctx.fillText(verdict, 380, 628);

    const tags = [];
    if (stats.fevikwik) tags.push('👁️ Fevikwik Eye Sealed');
    if (stats.markerUsed) tags.push('🖍️ Permanent Marker Jugaad');
    if (stats.ketchupUsed) tags.push('🥫 Ketchup Lipstick');
    if (stats.caughtByAunty > 0) tags.push(`📸 Sharma Aunty Leak x${stats.caughtByAunty}`);
    if (stats.gasBlasts > 0) tags.push(`💨 Momos Gas Blast x${stats.gasBlasts}`);
    if (stats.mudHits > 0) tags.push(`💩 Kichad Facial x${stats.mudHits}`);
    if (stats.laughJerks > 0) tags.push(`🤭 Hasi Se Haath Khiska x${stats.laughJerks}`);
    if (!tags.length) tags.push('🧼 Zero Scandals (Somehow!)');

    ctx.font = '800 18px system-ui';
    let ty = 678;
    tags.slice(0, 6).forEach(t => {
      ctx.fillStyle = '#2d1b3d';
      ctx.beginPath(); ctx.roundRect(120, ty - 24, 520, 34, 10); ctx.fill();
      ctx.fillStyle = '#fde047'; ctx.fillText(t, 380, ty - 1);
      ty += 42;
    });

    ctx.fillStyle = '#6b21a8'; ctx.font = '900 18px system-ui';
    ctx.fillText('SHUT UP & EYELINER 3D  •  Bestie ko challenge bhejo!', 380, 892);
  };

  expImg.onload = render;
  actImg.onload = render;
  expImg.src = expectedURL;
  actImg.src = actualURL;
}