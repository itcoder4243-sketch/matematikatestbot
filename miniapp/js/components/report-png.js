// Hisobotni rasmiy jadval ko'rinishidagi PNG rasmga chizish (canvas, tashqi kutubxonasiz).
export function reportCanvas({ title, period, columns, rows, footer = 'PRESIDENT SCHOOL MATHEMATICS' }) {
  const S = 2; // retina sifati
  const pad = 36, rowH = 40, headH = 46, topH = 124, footH = 54;
  const font = (w, px) => `${w} ${px}px Nunito, "Segoe UI", Roboto, Arial, sans-serif`;
  const meas = document.createElement('canvas').getContext('2d');
  // Ustun kengliklari: matn uzunligiga qarab
  const widths = columns.map((c, i) => {
    meas.font = font(800, 13);
    let w = meas.measureText(String(c).toUpperCase()).width;
    meas.font = font(600, 15);
    for (const r of rows.slice(0, 300)) w = Math.max(w, meas.measureText(String(r[i] ?? '')).width);
    return Math.min(360, Math.ceil(w) + 28);
  });
  const tableW = widths.reduce((a, b) => a + b, 0);
  const W = Math.max(720, tableW + pad * 2);
  const H = topH + headH + Math.max(1, rows.length) * rowH + footH + pad;
  const c = document.createElement('canvas');
  c.width = W * S; c.height = H * S;
  const g = c.getContext('2d');
  g.scale(S, S);
  // fon
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
  const grad = g.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, '#2f5bea'); grad.addColorStop(1, '#7b5cf0');
  g.fillStyle = grad; g.fillRect(0, 0, W, 96);
  // logo
  g.fillStyle = '#ffc93c'; roundRect(g, pad, 24, 48, 48, 12); g.fill();
  g.fillStyle = '#14213d'; g.font = 'bold 32px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('π', pad + 24, 49);
  g.textAlign = 'left'; g.fillStyle = '#fff';
  g.font = font(900, 22); g.fillText(title, pad + 64, 40);
  g.font = font(700, 14); g.globalAlpha = .9; g.fillText(`${period}  ·  ${new Date().toLocaleDateString('uz-UZ', { timeZone: 'Asia/Tashkent' })}`, pad + 64, 66); g.globalAlpha = 1;
  // jadval sarlavhasi
  let y = topH - 8;
  const x0 = (W - tableW) / 2;
  g.fillStyle = '#eef2fb'; roundRect(g, x0, y, tableW, headH, 10); g.fill();
  g.fillStyle = '#4b587a'; g.font = font(800, 13);
  let x = x0;
  columns.forEach((col, i) => { g.fillText(String(col).toUpperCase(), x + 14, y + headH / 2 + 1); x += widths[i]; });
  y += headH;
  // qatorlar
  if (!rows.length) { g.fillStyle = '#6b7690'; g.font = font(700, 15); g.fillText("Bu davrda ma'lumot yo'q", x0 + 14, y + rowH / 2); }
  rows.forEach((r, ri) => {
    if (ri % 2) { g.fillStyle = '#f8faff'; g.fillRect(x0, y, tableW, rowH); }
    if (ri < 3 && /^\d+$/.test(String(r[0]))) { g.fillStyle = ['#fff4cc', '#eef1f6', '#fde8d8'][ri]; g.fillRect(x0, y, tableW, rowH); }
    x = x0;
    r.forEach((v, i) => {
      g.fillStyle = '#1b2540'; g.font = font(i === 1 ? 800 : 600, 15);
      g.fillText(clip(g, String(v ?? ''), widths[i] - 20), x + 14, y + rowH / 2 + 1);
      x += widths[i];
    });
    g.strokeStyle = '#e8ecf5'; g.beginPath(); g.moveTo(x0, y + rowH); g.lineTo(x0 + tableW, y + rowH); g.stroke();
    y += rowH;
  });
  // pastki qism
  g.fillStyle = '#8a94ad'; g.font = font(800, 12);
  g.fillText(footer, x0, H - pad + 6);
  g.textAlign = 'right'; g.fillText('Prezident maktabiga tayyorgarlik', x0 + tableW, H - pad + 6);
  return c;
}

function clip(g, s, max) {
  if (g.measureText(s).width <= max) return s;
  while (s.length > 1 && g.measureText(s + '…').width > max) s = s.slice(0, -1);
  return s + '…';
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

export const canvasBlob = (c) => new Promise((ok) => c.toBlob(ok, 'image/png'));
