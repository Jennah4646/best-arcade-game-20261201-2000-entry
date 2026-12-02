// FLIPSHOT — hud.js — the heads-up display. One job: the HUD.
// The HUD never flips with gravity: score top-center, hearts top-right,
// wave top-left, burst meter bottom-center, relic icons bottom-left.
// Big, high-contrast, readable at 128 px thumbnail scale.
import { VIEW_W, VIEW_H, PALETTE, RELIC_LABELS, BURST_COST } from './config.js';

function shadowText(ctx, text, x, y, font, color, align = 'center') {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.shadowColor = PALETTE.hudShadow;
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
}

export function drawHUD(ctx, sim) {
  // Score — top-center, big.
  shadowText(ctx, String(sim.score).toLocaleString('en-US'), VIEW_W / 2, 52, 'bold 44px sans-serif', PALETTE.hudText);
  // Wave — top-left.
  shadowText(ctx, `WAVE ${Math.max(1, sim.wave)}`, 24, 46, 'bold 30px sans-serif', PALETTE.horizon, 'left');
  // Lives — hearts, top-right corner.
  const hearts = Math.max(0, sim.lives);
  for (let i = 0; i < hearts; i++) {
    const cx = VIEW_W - 30 - i * 38;
    const cy = 34;
    ctx.fillStyle = PALETTE.heart;
    ctx.beginPath();
    ctx.arc(cx - 7, cy - 4, 8, 0, Math.PI * 2);
    ctx.arc(cx + 7, cy - 4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy - 2);
    ctx.lineTo(cx + 14, cy - 2);
    ctx.lineTo(cx, cy + 13);
    ctx.closePath();
    ctx.fill();
  }
  // Combo badge under the score when hot.
  if (sim.combo >= 2) {
    shadowText(ctx, `COMBO x${sim.combo}`, VIEW_W / 2, 92, 'bold 24px sans-serif', PALETTE.horizon);
  }
  // Burst meter — bottom-center.
  const bw = 260;
  const bh = 16;
  const bx = (VIEW_W - bw) / 2;
  const by = VIEW_H - 34;
  const frac = Math.min(1, sim.starsCollected / BURST_COST);
  ctx.fillStyle = 'rgba(17, 20, 42, 0.65)';
  ctx.beginPath();
  ctx.roundRect(bx - 4, by - 4, bw + 8, bh + 8, 8);
  ctx.fill();
  ctx.fillStyle = '#3A3F6E';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 6);
  ctx.fill();
  ctx.fillStyle = sim.burstReady ? PALETTE.star : '#FF9F1C';
  ctx.beginPath();
  ctx.roundRect(bx, by, Math.max(6, bw * frac), bh, 6);
  ctx.fill();
  shadowText(
    ctx,
    sim.burstReady ? 'FLIP BURST READY — press B!' : `BURST ${sim.starsCollected}/${BURST_COST}`,
    VIEW_W / 2, by - 10, 'bold 18px sans-serif', sim.burstReady ? PALETTE.star : '#FFFFFF',
  );
  // Relic icons — bottom-left.
  sim.relics.forEach((r, i) => {
    const x = 24 + i * 118;
    ctx.fillStyle = 'rgba(17, 20, 42, 0.65)';
    ctx.beginPath();
    ctx.roundRect(x, VIEW_H - 46, 108, 30, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.horizon;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`★ ${RELIC_LABELS[r] || r}`, x + 8, VIEW_H - 25);
  });
  // Boss HP is drawn by the boss itself; wave banner for boss waves.
  if (sim.boss) {
    shadowText(ctx, 'BOSS WAVE — SLAM TO CRACK!', VIEW_W / 2, 168, 'bold 26px sans-serif', '#FF2E63');
  }
}
