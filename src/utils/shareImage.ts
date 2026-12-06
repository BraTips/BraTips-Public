/** Draws a board-style pick card (1080×1350, fits WhatsApp status, Instagram and X) and shares or downloads it. */
export type ShareCard = { home: string; away: string; league?: string; kickoff?: string | Date; prediction: string; odds?: number; status?: string; ai?: boolean };

const W = 1080, H = 1350;

async function fonts() {
  try { await Promise.all([document.fonts.load('800 120px "Big Shoulders Display"'), document.fonts.load('600 40px Onest'), document.fonts.load('400 30px Onest')]); } catch { /* fall back to system fonts */ }
}

function fit(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, start: number, weight = 800, family = '"Big Shoulders Display", "Arial Narrow", sans-serif') {
  let size = start;
  do { ctx.font = `${weight} ${size}px ${family}`; size -= 4; } while (ctx.measureText(text).width > maxWidth && size > 40);
  return ctx.font;
}

export async function drawShareCard(card: ShareCard) {
  await fonts();
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0b1527'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.035)'; ctx.lineWidth = 2;
  for (let y = 96; y < H; y += 96) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // brand
  ctx.fillStyle = '#e8245c'; ctx.beginPath(); ctx.arc(110, 120, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '700 44px Onest, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText('BraTipsters', 152, 122);
  if (card.ai) { ctx.font = '600 28px Onest, sans-serif'; const t = 'AI pick'; const w = ctx.measureText(t).width + 40; ctx.fillStyle = '#fff'; roundRect(ctx, W - 80 - w, 96, w, 52, 26); ctx.fill(); ctx.fillStyle = '#0b1527'; ctx.fillText(t, W - 60 - w, 123); }
  // meta
  const ko = card.kickoff ? new Date(card.kickoff) : null;
  const meta = [card.league, ko && !Number.isNaN(ko.getTime()) ? ko.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''].filter(Boolean).join('   ');
  ctx.fillStyle = '#93a1b8'; ctx.font = '400 32px Onest, sans-serif'; ctx.textBaseline = 'alphabetic'; ctx.fillText(meta, 80, 300);
  // teams
  ctx.fillStyle = '#fff';
  ctx.font = fit(ctx, card.home.toUpperCase(), W - 160, 130); ctx.fillText(card.home.toUpperCase(), 80, 440);
  ctx.fillStyle = '#7f8ca3'; ctx.font = '600 40px Onest, sans-serif'; ctx.fillText('v', 80, 510);
  ctx.fillStyle = '#fff'; ctx.font = fit(ctx, card.away.toUpperCase(), W - 160, 130); ctx.fillText(card.away.toUpperCase(), 80, 630);
  // pick panel
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; roundRect(ctx, 80, 720, W - 160, 300, 28); ctx.fill();
  ctx.fillStyle = '#93a1b8'; ctx.font = '400 32px Onest, sans-serif'; ctx.fillText('Our pick', 124, 790);
  ctx.fillStyle = '#ff9fbb'; ctx.font = fit(ctx, card.prediction, W - 520, 64, 600, 'Onest, sans-serif'); ctx.fillText(card.prediction, 124, 880);
  if (card.odds) { ctx.fillStyle = '#93a1b8'; ctx.font = '400 32px Onest, sans-serif'; ctx.textAlign = 'right'; ctx.fillText('Odds', W - 124, 790); ctx.fillStyle = '#fff'; ctx.font = '800 150px "Big Shoulders Display", sans-serif'; ctx.fillText(Number(card.odds).toFixed(2), W - 124, 950); ctx.textAlign = 'left'; }
  // result stamp
  if (card.status === 'won' || card.status === 'lost') {
    const won = card.status === 'won';
    ctx.save(); ctx.translate(W - 250, 1120); ctx.rotate(-0.12);
    ctx.strokeStyle = won ? '#35c48c' : '#ff6b81'; ctx.lineWidth = 8; roundRect(ctx, -170, -70, 340, 140, 18); ctx.stroke();
    ctx.fillStyle = won ? '#35c48c' : '#ff6b81'; ctx.font = '800 96px "Big Shoulders Display", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(won ? 'WON' : 'LOST', 0, 6);
    ctx.restore(); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
  // footer
  ctx.fillStyle = '#c3cddd'; ctx.font = '600 36px Onest, sans-serif'; ctx.fillText(location.host || 'bratipsters.com', 80, H - 120);
  ctx.fillStyle = '#7f8ca3'; ctx.font = '400 28px Onest, sans-serif'; ctx.fillText('18+ only. No pick is guaranteed. Bet responsibly.', 80, H - 72);
  return c;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

async function shareCanvas(canvas: HTMLCanvasElement, base: string, title: string, text?: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const blob: Blob = await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Image failed'))), 'image/png'));
  const name = base.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60) + '.png';
  const file = new File([blob], name, { type: 'image/png' });
  const nav: any = navigator;
  if (nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file], title, text }); return 'shared'; }
    catch (e: any) { if (e?.name === 'AbortError') return 'cancelled'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'downloaded';
}

/** Shares the image through the phone's share sheet when supported, otherwise downloads it. */
export async function shareCardImage(card: ShareCard, link?: string) {
  return shareCanvas(await drawShareCard(card), `bratipsters-${card.home}-${card.away}`, `${card.home} v ${card.away}`, link ? `My pick from BraTipsters: ${link}` : undefined);
}

export type AccaLeg = { home: string; away: string; prediction: string; odds: number };
/** Accumulator card: up to 8 legs listed, with the combined odds as the headline. */
export async function drawAccaCard(legs: AccaLeg[], combined: number) {
  await fonts();
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0b1527'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e8245c'; ctx.beginPath(); ctx.arc(110, 120, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '700 44px Onest, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText('BraTipsters', 152, 122);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#93a1b8'; ctx.font = '400 32px Onest, sans-serif'; ctx.fillText(`${legs.length}-fold accumulator`, 80, 250);
  ctx.fillStyle = '#fff'; ctx.font = '800 190px "Big Shoulders Display", sans-serif'; ctx.fillText(combined.toFixed(2), 72, 420);
  const shown = legs.slice(0, 8), rowH = Math.min(96, 640 / Math.max(shown.length, 1));
  shown.forEach((l, i) => {
    const y = 500 + i * rowH;
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; roundRect(ctx, 80, y, W - 160, rowH - 12, 18); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = fit(ctx, `${l.home} v ${l.away}`, W - 420, 34, 600, 'Onest, sans-serif'); ctx.fillText(`${l.home} v ${l.away}`, 110, y + rowH / 2 - 8);
    ctx.fillStyle = '#ff9fbb'; ctx.font = '500 28px Onest, sans-serif'; ctx.fillText(l.prediction, 110, y + rowH / 2 + 26);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.font = '800 56px "Big Shoulders Display", sans-serif'; ctx.fillText(Number(l.odds).toFixed(2), W - 110, y + rowH / 2 + 18); ctx.textAlign = 'left';
  });
  if (legs.length > 8) { ctx.fillStyle = '#93a1b8'; ctx.font = '400 28px Onest, sans-serif'; ctx.fillText(`+ ${legs.length - 8} more`, 80, 500 + 8 * rowH + 24); }
  ctx.fillStyle = '#c3cddd'; ctx.font = '600 36px Onest, sans-serif'; ctx.fillText(location.host || 'bratipsters.com', 80, H - 120);
  ctx.fillStyle = '#7f8ca3'; ctx.font = '400 28px Onest, sans-serif'; ctx.fillText('18+ only. No pick is guaranteed. Bet responsibly.', 80, H - 72);
  return c;
}

export async function shareAccaImage(legs: AccaLeg[], combined: number) {
  return shareCanvas(await drawAccaCard(legs, combined), `bratipsters-acca-${legs.length}-fold`, `My ${legs.length}-fold from BraTipsters`, `${legs.length}-fold at ${combined.toFixed(2)} from BraTipsters`);
}
