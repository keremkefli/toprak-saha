// Toprak Saha — sahne çizimleri (canvas): kademeli stadyum, eklemli oyuncu figürü, hava katmanı.
// Görsel dil: düz dolgu, blok şekiller, kulüp renkleri. Arka plan her zaman koyu ve soluk kalır; top ve oyuncu önde.

export const hs = s => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function srand(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rgb = c => { const h = (c || '#888').replace('#', ''), n = parseInt(h.length === 3 ? h.replace(/./g, x => x + x) : h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export const lum = c => { const [r, g, b] = rgb(c); return r * .299 + g * .587 + b * .114; };
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }

// Grafik ayarları: low düşük ayrıntı, calm hareketi azalt. Arayüz doldurur.
export const GFX = { low: false, calm: false };

// ---------- top ----------
// Klasik beşgen-altıgen top: gölgeli küre, ortada beşgen, çevresinde beş beşgen ve dikiş çizgileri.
// rot: dönüş (yuvarlanan topta konuma bağlı verilir). Küçük boyda sade çizilir.
const pent = (cx, cy, s, a) => { const v = []; for (let i = 0; i < 5; i++) { const t = a + i * 1.2566; v.push([cx + Math.cos(t) * s, cy + Math.sin(t) * s]); } return v; };
const poly = (g, v) => { g.beginPath(); v.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
// hv: karda turuncu kış topu
export function ball(g, x, y, r = 6, rot = 0, hv = false) {
  g.save(); g.translate(x, y);
  if (r < 3.6) {
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = hv ? '#ff8a2a' : '#f7f5ef'; g.fill(); g.lineWidth = .9; g.strokeStyle = '#151515'; g.stroke();
    g.beginPath(); g.arc(r * .18, r * .12, r * .42, 0, 7); g.fillStyle = '#222'; g.fill(); g.restore(); return;
  }
  let gr = g.createRadialGradient(-r * .38, -r * .42, r * .08, 0, 0, r * 1.02);
  if (hv) { gr.addColorStop(0, '#ffe0c2'); gr.addColorStop(.55, '#ff8a2a'); gr.addColorStop(1, '#a8501a'); } else { gr.addColorStop(0, '#ffffff'); gr.addColorStop(.55, '#efede6'); gr.addColorStop(1, '#9d9a92'); }
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = gr; g.fill();
  g.save(); g.clip();
  const ox = Math.sin(rot * .9) * r * .22, oy = Math.cos(rot * .7) * r * .16, a0 = rot * .6 - Math.PI / 2, s = r * .33;
  const c = pent(ox, oy, s, a0), out = c.map((_, i) => { const a = a0 + i * 1.2566, d = s * 2 + r * .3; return pent(ox + Math.cos(a) * d, oy + Math.sin(a) * d, s, a + Math.PI); });
  g.fillStyle = '#1c1c1f'; poly(g, c); g.fill(); out.forEach(v => { poly(g, v); g.fill(); });
  g.strokeStyle = 'rgba(28,28,30,.55)'; g.lineWidth = Math.max(.6, r * .05); g.beginPath();
  for (let i = 0; i < 5; i++) { const o = out[i], n = out[(i + 1) % 5]; g.moveTo(c[i][0], c[i][1]); g.lineTo(o[0][0], o[0][1]); g.moveTo(o[4][0], o[4][1]); g.lineTo(n[1][0], n[1][1]); }
  g.stroke();
  gr = g.createRadialGradient(-r * .2, -r * .25, r * .45, 0, 0, r); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.32)'); g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2);
  gr = g.createRadialGradient(-r * .4, -r * .45, 0, -r * .4, -r * .45, r * .42); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2);
  g.restore();
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.lineWidth = Math.max(1, r * .07); g.strokeStyle = 'rgba(10,10,10,.7)'; g.stroke();
  g.restore();
}

// ---------- çim dokusu ----------
// Küçük bir gürültü karesi bir kez üretilir, zemine desen olarak serilir: tek renk düz yeşil yerine çim lifi görünür.
let GRASS = null;
const GPAT = new WeakMap();
function grassTile() {
  if (GRASS) return GRASS;
  const c = document.createElement('canvas'); c.width = c.height = 96; const q = c.getContext('2d'), R = srand(77);
  for (let i = 0; i < 900; i++) { const x = R() * 96, y = R() * 96, l = 1 + R() * 2.6; q.strokeStyle = R() < .5 ? `rgba(255,255,255,${.03 + R() * .06})` : `rgba(0,0,0,${.04 + R() * .08})`; q.lineWidth = .7; q.beginPath(); q.moveTo(x, y); q.lineTo(x + (R() - .5) * .8, y - l); q.stroke(); }
  for (let i = 0; i < 14; i++) { q.fillStyle = `rgba(0,0,0,${.025 + R() * .03})`; q.beginPath(); q.ellipse(R() * 96, R() * 96, 6 + R() * 12, 3 + R() * 6, R() * 3, 0, 7); q.fill(); }
  return (GRASS = c);
}
export function grass(g, x, y, w, h, a = 1) {
  if (GFX.low) return;
  let p = GPAT.get(g); if (!p) { p = g.createPattern(grassTile(), 'repeat'); GPAT.set(g, p); }
  g.save(); g.globalAlpha = a; g.fillStyle = p; g.fillRect(x, y, w, h); g.restore();
}

// Forma deseni iki renkten türetilir: iç saha ve deplasman formasında aynı desen
export const KITP = ['duz', 'cubuk', 'yatay', 'yarim', 'capraz'];
export const kitPat = (c1, c2) => KITP[hs([c1, c2].sort().join('')) % 5];

// ---------- stadyum arka planı ----------
// E: { tier 1-5, tod 'gun'|'aksam'|'gece', wx, fill 0-1, c1, c2 (ev sahibinin renkleri), derby, eu, flash 0-1, banner, boo }
export const ENV0 = { tier: 3, tod: 'gece', wx: 'acik', fill: .6, c1: '#ff6a2b', c2: '#f2f2f2', derby: false, eu: null, flash: 0, banner: '', boo: false };
const SKY = { gun: ['#35566f', '#7fa0b3'], aksam: ['#241f3a', '#b0562f'], gece: ['#0b0f16', '#1b2430'] };
const EUC = { cl: '#3d7bff', el: '#ff8a1f', ko: '#2fbf71' };
// tribün sıraları: [üst, alt, sıra sayısı] (yüksekliğin kesri)
const BANDS = { 1: [[.6, .7, 1]], 2: [[.5, .68, 3]], 3: [[.33, .67, 6]], 4: [[.13, .36, 5], [.43, .69, 6]], 5: [[.06, .21, 4], [.27, .44, 5], [.5, .7, 6]] };
const SKC = ['#f3cfa6', '#e0ac7e', '#c08a5c', '#8d5a3b'];   // seyirci ten renkleri
const BLD = ['#7a7066', '#8c8172', '#66707a', '#806b58'];   // mahalle apartmanları
const aisle = (T, x) => T >= 2 && ((x + 18) % 72 + 72) % 72 < 7;   // merdiven boşlukları: koltuk yok
const SEATS = new Map();
// Koltuklar: her sıra bir öncekinden biraz büyük (alt sıralar kameraya yakın). z ölçek, k ten rengi.
function seats(tier, w, h) {
  const key = tier + '|' + w + '|' + h; let a = SEATS.get(key); if (a) return a;
  a = []; const R = srand(tier * 977 + w * 13 + h), B = BANDS[tier] || BANDS[3];
  B.forEach(([y0, y1, rows], bi) => {
    for (let r = 0; r < rows; r++) {
      const yy = (y0 + (y1 - y0) * (r + .5) / rows) * h, z = (.8 + .3 * (r + .5) / rows) * (.84 + .16 * bi / Math.max(1, B.length - 1)), sp = 6.2 * z;
      for (let x = (r % 2) * sp / 2; x < w; x += sp) { const sx = x + R() * 1.2; if (aisle(tier, sx) || aisle(tier, sx + 4.4 * z)) { R(); R(); R(); R(); continue; } a.push({ x: sx, y: yy, s: R(), p: R() * 6.283, c: Math.floor(R() * 6), b: bi, z, k: Math.floor(R() * 4) }); }
    }
  });
  SEATS.set(key, a); return a;
}
const TOWN = new Map();
function town(w, n, seed) { const k = w + '|' + n + '|' + seed; let a = TOWN.get(k); if (!a) { const R = srand(seed); a = Array.from({ length: n }, (_, i) => ({ x: i * w / n + R() * 6 - 3, w: w / n * (.7 + R() * .5), h: .3 + R() * .7, win: R() })); TOWN.set(k, a); } return a; }

// Işık direği: direk ve projektör başlığı (n sütun lamba)
function lampHead(g, x, y, n, night) {
  const bw = n * 4 + 3;
  g.fillStyle = night ? '#0c0a09' : '#2a2622'; g.fillRect(x - bw / 2, y, bw, 9);
  for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { g.fillStyle = night ? '#fff6d8' : '#9a958a'; g.fillRect(x - bw / 2 + 2 + i * 4, y + 1.5 + j * 4, 3, 3); }
}
function lampPost(g, x, top, bot, night, n) { g.fillStyle = night ? '#0f0d0b' : '#2a2622'; g.fillRect(x - 1.2, top + 8, 2.4, bot - top - 8); g.strokeStyle = g.fillStyle; g.lineWidth = .8; g.beginPath(); for (let y = top + 12; y < bot; y += 8) { g.moveTo(x - 1.2, y); g.lineTo(x + 1.2, y + 6); } g.stroke(); lampHead(g, x, top, n, night); }
// Gece projektör parıltısı
function glow(g, px, py, h, a = .46) { const gr = g.createRadialGradient(px, py, 2, px, py, h * .62); gr.addColorStop(0, `rgba(255,244,200,${a})`); gr.addColorStop(1, 'rgba(255,244,200,0)'); g.fillStyle = gr; g.fillRect(px - h * .62, py - h * .62, h * 1.24, h * 1.24); }

// Projektör konumları (parıltı ve ışıkta görünen yağmur/kar için)
const lampsOf = (T, w, h) => T === 2 ? [[w * .03, h * .14], [w * .97, h * .14]] : T === 3 ? [[w * .05, h * .04], [w * .95, h * .04]] : T >= 4 ? [w * .12, w * .38, w * .62, w * .88].map(x => [x, 4]) : [];
// Saha kenarı görevlisi: sırtı sahaya dönük, fosforlu yelek ve yansıtıcı şerit
function steward(g, x, y, i) {
  g.fillStyle = '#1c1d22'; g.fillRect(x - 2.6, y - 6, 2.2, 6); g.fillRect(x + .4, y - 6, 2.2, 6);
  g.fillStyle = '#2a2b30'; g.fillRect(x - 4.7, y - 12.6, 1.3, 5.4); g.fillRect(x + 3.4, y - 12.6, 1.3, 5.4);
  g.fillStyle = i % 3 === 2 ? '#ff7a2b' : '#d4f53c'; rr(g, x - 3.6, y - 13.2, 7.2, 7.8, 1.2); g.fill();
  g.fillStyle = 'rgba(232,238,242,.9)'; g.fillRect(x - 3.6, y - 9.6, 7.2, .9); g.fillRect(x - 3.6, y - 7.8, 7.2, .9);
  g.fillStyle = SKC[(i * 3) % 4]; g.beginPath(); g.arc(x, y - 15.4, 2.4, 0, 7); g.fill();
  g.fillStyle = '#1b1612'; g.beginPath(); g.arc(x, y - 15.6, 2.45, Math.PI * .85, Math.PI * 2.15); g.fill();
}
// Direk ve dalgalanan bayrak: rüzgâr yoksa sarkar, rüzgârda yatay açılır ve hızlı dalgalanır
function flagPole(g, x, yb, ph, c1, c2, t, wind) {
  const top = yb - ph, fw = ph * .62, fh = ph * .36, n = 6, P = [];
  g.fillStyle = '#c9c4ba'; g.fillRect(x - .6, top, 1.2, ph); g.beginPath(); g.arc(x, top, 1.3, 0, 7); g.fill();
  for (let i = 0; i <= n; i++) { const u = i / n; P.push([x + .6 + u * fw * (.55 + wind * .45), top + 1 + Math.sin(t * (3 + wind * 5) - u * 5) * u * fh * (.08 + wind * .2) + u * u * fh * (1 - wind) * 1.1]); }
  for (let i = 0; i < n; i++) {
    const [ax, ay] = P[i], [bx, by] = P[i + 1], q = (v0, v1) => { g.beginPath(); g.moveTo(ax, ay + fh * v0); g.lineTo(bx + .3, by + fh * v0); g.lineTo(bx + .3, by + fh * v1); g.lineTo(ax, ay + fh * v1); g.fill(); };
    g.fillStyle = c1; q(0, .5); g.fillStyle = c2; q(.5, 1);
    g.fillStyle = by > ay ? 'rgba(0,0,0,.2)' : 'rgba(255,255,255,.12)'; q(0, 1);   // kumaş kıvrımında ışık-gölge
  }
}

// Arka katman: gökyüzü, şehir, tribün gövdesi, boş koltuklar, çatı, direkler. Bir kez çizilir, önbellekte kalır.
function drawBack(g, E, T, w, h, night, bad) {
  const R = srand(T * 131 + 7), snow = E.wx === 'kar', SNW = night ? '#c9d2da' : '#eef3f6';
  let S = SKY[E.tod] || SKY.gece; if (bad && E.tod === 'gun') S = ['#3a4048', '#6a727b'];
  let gr = g.createLinearGradient(0, 0, 0, h * .75); gr.addColorStop(0, S[0]); gr.addColorStop(1, S[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (E.tod === 'gece' && !bad) for (let i = 0; i < 70; i++) { const s = R() < .1 ? 1.6 : .9; g.fillStyle = `rgba(255,255,255,${.15 + R() * .55})`; g.fillRect(R() * w, R() * h * .45, s, s); }
  if (E.tod !== 'gece' || bad) for (let i = 0; i < (bad ? 9 : 5); i++) { const cx = R() * w, cy = h * (.04 + R() * .24), cw = 30 + R() * 50; g.fillStyle = bad ? 'rgba(30,34,40,.32)' : E.tod === 'aksam' ? 'rgba(255,190,150,.16)' : 'rgba(255,255,255,.16)'; for (let j = 0; j < 4; j++) { g.beginPath(); g.ellipse(cx + (j - 1.5) * cw * .3, cy + (j % 2) * 3, cw * .32, cw * .14, 0, 0, 7); g.fill(); } }
  if (E.tod === 'aksam' && !bad) { gr = g.createLinearGradient(0, h * .25, 0, h * .7); gr.addColorStop(0, 'rgba(255,140,60,0)'); gr.addColorStop(1, 'rgba(255,140,60,.28)'); g.fillStyle = gr; g.fillRect(0, h * .25, w, h * .45); }
  if (T <= 3 && !bad) {
    const sx = E.tod === 'gece' ? w * .16 : w * .82, sy = h * (E.tod === 'aksam' ? .42 : .14), sr = E.tod === 'gece' ? 7 : 11, col = E.tod === 'gece' ? '#e9e2d3' : E.tod === 'aksam' ? '#ffb347' : '#f3e2a0';
    gr = g.createRadialGradient(sx, sy, sr * .5, sx, sy, sr * 4); gr.addColorStop(0, col + '55'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.fillRect(sx - sr * 4, sy - sr * 4, sr * 8, sr * 8);
    g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.fillStyle = col; g.fill();
    if (E.tod === 'gece') { g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.arc(sx - 2, sy + 1.5, 2, 0, 7); g.arc(sx + 2.5, sy - 2, 1.4, 0, 7); g.fill(); }
  }
  const dark = night ? '#15120f' : '#2a2622', mid = night ? '#1f1b17' : '#3a3530', lite = night ? '#2a2520' : '#4a4640';
  if (T <= 2) {   // şehir: apartmanlar ve ağaçlar
    const base = h * (T === 1 ? .62 : .46);
    for (const b of town(w, T === 1 ? 9 : 7, 31 + T)) {
      const bh = h * (T === 1 ? .2 + b.h * .28 : .12 + b.h * .14), by = base - bh, tone = BLD[Math.floor(b.win * 4)];
      g.fillStyle = night ? mix(tone, '#0b0f16', .72) : tone; g.fillRect(b.x, by, b.w, bh + 4);
      g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(b.x + b.w * .72, by, b.w * .28, bh + 4);
      g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(b.x, by, b.w, 1.5);
      for (let wy = by + 5, fl = 0; wy < by + bh - 5; wy += 9, fl++) {
        if (fl % 2) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(b.x + 1, wy + 6.3, b.w - 2, 1.3); }
        for (let wx = b.x + 4; wx < b.x + b.w - 5; wx += 8) { const on = hs(wx * 7 + wy * 3 + T) % 5; g.fillStyle = night ? (on < 2 ? 'rgba(255,214,120,.8)' : 'rgba(8,10,16,.75)') : (on < 2 ? 'rgba(205,225,240,.5)' : 'rgba(20,24,30,.5)'); g.fillRect(wx, wy, 3.6, 4.6); }
      }
      const rx = b.x + b.w * (.25 + b.win * .4), rt = Math.floor(b.h * 30) % 3; g.fillStyle = g.strokeStyle = night ? '#16130f' : '#3c3833'; g.lineWidth = 1;
      if (rt === 0) { g.fillRect(rx, by - 6, 8, 5); g.fillRect(rx + 1, by - 1, 1, 1); g.fillRect(rx + 6, by - 1, 1, 1); }
      else if (rt === 1) { g.beginPath(); g.moveTo(rx, by); g.lineTo(rx, by - 10); g.moveTo(rx - 4, by - 7); g.lineTo(rx + 4, by - 7); g.moveTo(rx - 3, by - 4); g.lineTo(rx + 3, by - 4); g.stroke(); }
      else { g.fillRect(rx - .5, by - 3, 1, 3); g.beginPath(); g.arc(rx, by - 4, 3, Math.PI * .9, Math.PI * 1.9); g.fill(); }
      if (snow) { g.fillStyle = SNW; g.fillRect(b.x - 1, by - 2.2, b.w + 2, 2.6); for (let wy = by + 14; wy < by + bh - 5; wy += 18) g.fillRect(b.x + 1, wy + 6, b.w - 2, .9); }   // çatıda ve pencere önlerinde kar
    }
    for (let i = 0; i < 9; i++) {
      const tx = (i * 47 + 20) % w, ty = h * (T === 1 ? .6 : .46), r = 9 + (i % 3) * 4;
      g.fillStyle = night ? '#120d0a' : '#4a3424'; g.fillRect(tx - 1.2, ty, 2.4, 10);
      g.fillStyle = night ? '#0d1912' : '#22402a'; g.beginPath(); g.arc(tx, ty, r, 0, 7); g.fill();
      g.fillStyle = night ? '#132218' : '#2d5234'; g.beginPath(); g.arc(tx - r * .22, ty - r * .28, r * .74, 0, 7); g.fill();
      g.fillStyle = night ? '#192c20' : '#3b6a42'; g.beginPath(); g.arc(tx - r * .4, ty - r * .5, r * .38, 0, 7); g.fill();
      if (snow) { g.fillStyle = SNW; g.beginPath(); g.ellipse(tx - r * .3, ty - r * .78, r * .5, r * .2, 0, 0, 7); g.ellipse(tx + r * .4, ty - r * .42, r * .38, r * .15, 0, 0, 7); g.fill(); }
    }
  } else if (T === 3) {   // uzakta şehir silueti
    g.fillStyle = mix(S[1], '#000', .4); g.globalAlpha = .55; for (const b of town(w, 14, 91)) g.fillRect(b.x, h * (.22 - b.h * .1), b.w, h * .12); g.globalAlpha = 1;
  }
  const sc = mix(E.c1, night ? '#0e0c0a' : '#26221e', night ? .58 : .42), scT = snow ? SNW : mix(sc, '#ffffff', .14);   // karda boş koltukların üstü beyaz
  const seatRows = () => {
    for (const [y0, y1, rows] of BANDS[T]) {
      for (let r = 0; r < rows; r++) { const yy = (y0 + (y1 - y0) * (r + 1) / rows) * h; g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, yy - 1.4, w, 1.4); g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, yy, w, .8); }
      if (T >= 2) for (let ax = -18; ax < w; ax += 72) { g.fillStyle = night ? '#2c2722' : '#57514a'; g.fillRect(ax, h * y0, 7, h * (y1 - y0)); g.fillStyle = 'rgba(0,0,0,.25)'; for (let r = 1; r <= rows * 2; r++) g.fillRect(ax, h * (y0 + (y1 - y0) * r / (rows * 2)) - .6, 7, .8); }
    }
    for (const s of seats(T, w, h)) { const z = s.z; g.fillStyle = sc; g.fillRect(s.x, s.y - 3.8 * z, 4.4 * z, 2.6 * z); g.fillStyle = scT; g.fillRect(s.x - .2, s.y - 1.3 * z, 4.8 * z, 1.3 * z); }
  };
  if (T === 1) {
    g.fillStyle = night ? '#2a2018' : '#5b4630'; g.fillRect(0, h * .7, w, h * .3);
  } else if (T === 2) {   // tek beton tribün, sundurma, iki ışık direği
    g.fillStyle = mid; g.beginPath(); g.moveTo(w * .06, h * .47); g.lineTo(w * .94, h * .47); g.lineTo(w, h * .72); g.lineTo(0, h * .72); g.fill();
    seatRows();
    gr = g.createLinearGradient(0, h * .435, 0, h * .54); gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(w * .06, h * .435, w * .88, h * .1);
    g.fillStyle = dark; g.fillRect(w * .1, h * .4, w * .8, h * .035); g.fillStyle = mix(E.c1, '#111', .25); g.fillRect(w * .1, h * .4, w * .8, 2); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(w * .1, h * .435 - 1, w * .8, 1); if (snow) { g.fillStyle = SNW; g.fillRect(w * .1 - 1, h * .4 - 2.4, w * .8 + 2, 2.6); }
    for (const px of [w * .12, w * .5 - 1.5, w * .88 - 3]) { g.fillStyle = dark; g.fillRect(px, h * .4, 3, h * .1); }
    lampPost(g, w * .03, h * .12, h * .64, night, 2); lampPost(g, w * .97, h * .12, h * .64, night, 2);
    g.fillStyle = lite; g.fillRect(0, h * .7, w, h * .3);
  } else {
    // tribün blokları ve koltuklar
    for (const [y0, y1] of BANDS[T]) { gr = g.createLinearGradient(0, h * (y0 - .02), 0, h * (y1 + .02)); gr.addColorStop(0, dark); gr.addColorStop(.25, mid); gr.addColorStop(1, mid); g.fillStyle = gr; g.fillRect(0, h * (y0 - .02), w, h * (y1 - y0 + .04)); }
    seatRows();
    // katlar arası: LED şeridin yuvası ve loca camları
    if (T >= 4) for (let i = 0; i < BANDS[T].length - 1; i++) {
      const a = BANDS[T][i][1], b = BANDS[T][i + 1][0]; g.fillStyle = '#0c0a09'; g.fillRect(0, h * (a + .02), w, h * (b - a - .04));
      const wy = h * (a + .052), wh = Math.max(2, h * (b - a - .085)); for (let x = 4; x < w; x += 15) { g.fillStyle = night ? (hs(x + i) % 4 ? 'rgba(255,220,150,.55)' : 'rgba(40,50,60,.8)') : 'rgba(120,150,170,.45)'; g.fillRect(x, wy, 12, wh); }
    }
    // çatı
    if (T >= 4) {
      const y0 = h * (T === 5 ? 0 : .05), yc = h * (T === 5 ? .075 : .1);
      g.fillStyle = dark; g.beginPath(); g.moveTo(0, y0); g.quadraticCurveTo(w / 2, yc, w, y0); g.lineTo(w, 0); g.lineTo(0, 0); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i <= 16; i++) { const u = i / 16, yy = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * yc + u * u * y0; g.moveTo(u * w, yy); g.lineTo(u * w + 8, 0); } g.stroke();
      for (let i = 1; i < 30; i++) { const u = i / 30, yy = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * yc + u * u * y0; g.fillStyle = night ? '#fff3cf' : '#8d877c'; g.fillRect(u * w - 2, yy - 2.2, 4, 1.8); }
      gr = g.createLinearGradient(0, yc, 0, yc + h * .1); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, y0, w, h * .14);
      // skor tabelası
      const bx = w * .78, by = h * (T === 5 ? .12 : .15), bw = w * .16, bh = h * .13;
      g.fillStyle = '#0c0a09'; g.fillRect(bx - 2, by - 2, bw + 4, bh + 4); g.fillStyle = '#05070a'; g.fillRect(bx, by, bw, bh);
      gr = g.createLinearGradient(bx, by, bx + bw, by); gr.addColorStop(0, E.c1); gr.addColorStop(1, mix(E.c1, '#000', .5)); g.fillStyle = gr; g.globalAlpha = .75; g.fillRect(bx + 1.5, by + 1.5, bw - 3, bh * .45); g.globalAlpha = 1;
      g.fillStyle = E.c2; g.fillRect(bx + bw * .44, by + 1.5, bw * .12, bh * .45);
      g.fillStyle = '#ffd23f'; for (let i = 0; i < 3; i++) g.fillRect(bx + 4 + i * (bw - 8) / 3, by + bh * .62, (bw - 8) / 3 - 3, bh * .26);
    } else {
      g.fillStyle = dark; g.fillRect(w * .04, h * .22, w * .92, h * .05); if (snow) { g.fillStyle = SNW; g.fillRect(w * .04 - 1, h * .22 - 2.4, w * .92 + 2, 2.6); }
      g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i <= 10; i++) { g.moveTo(w * (.04 + i * .092), h * .22); g.lineTo(w * (.04 + (i + .5) * .092), h * .27); g.lineTo(w * (.04 + (i + 1) * .092), h * .22); } g.stroke();
      g.fillStyle = mix(E.c1, '#111', .3); g.fillRect(w * .04, h * .27 - 2, w * .92, 2);
      gr = g.createLinearGradient(0, h * .27, 0, h * .4); gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, h * .27, w, h * .13);
      for (const px of [w * .05, w * .95]) lampPost(g, px, 0, h * .34, night, 3);
    }
    g.fillStyle = dark; g.fillRect(0, h * .7, w, h * .3);
  }
}
// Ön katman: seyircinin önündeki duvar, tel örgü, gündüz çatı gölgesi, görevliler, gece projektör parıltısı
function drawFront(g, E, T, w, h, night, bad) {
  const snow = E.wx === 'kar', SNW = night ? '#c9d2da' : '#eef3f6';
  if (T === 1) {
    g.fillStyle = night ? '#3a2a22' : '#8a5a40'; g.fillRect(0, h * .68, w, h * .03);
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = .8; g.beginPath(); for (let r = 0; r < 2; r++) { const yy = h * .68 + r * h * .015; g.moveTo(0, yy); g.lineTo(w, yy); for (let x = (r % 2) * 6; x < w; x += 12) { g.moveTo(x, yy); g.lineTo(x, yy + h * .015); } } g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = .8; g.beginPath(); for (let i = -h; i < w + h; i += 8) { g.moveTo(i, h * .5); g.lineTo(i + h * .18, h * .68); g.moveTo(i + h * .18, h * .5); g.lineTo(i, h * .68); } g.stroke();
    g.fillStyle = night ? '#2a2622' : '#4a4640'; for (let px = 12; px < w; px += 56) g.fillRect(px, h * .48, 3, h * .22); g.fillRect(0, h * .495, w, 2);
    if (snow) { g.fillStyle = SNW; g.fillRect(0, h * .68 - 2, w, 2.4); g.fillRect(0, h * .495 - 1.6, w, 1.6); }
    return;
  }
  // gündüz: çatının gölgesi üst sıraların üstüne eğik düşer
  if (T >= 3 && E.tod === 'gun' && !bad) { const [a, b] = BANDS[T][0], top = T === 3 ? .27 : a - .03; g.fillStyle = 'rgba(12,18,34,.3)'; g.beginPath(); g.moveTo(0, h * top); g.lineTo(w, h * top); g.lineTo(w, h * (a + (b - a) * .72)); g.lineTo(0, h * (a + (b - a) * .34)); g.fill(); }
  const y1 = BANDS[T][BANDS[T].length - 1][1];
  g.fillStyle = night ? '#141210' : '#2f2b27'; g.fillRect(0, h * y1, w, h * (.72 - y1)); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, h * y1, w, 1);
  if (snow) { g.fillStyle = SNW; g.fillRect(0, h * y1 - 1.6, w, 2); }
  if (night) for (const [px, py] of lampsOf(T, w, h)) glow(g, px, py, h, T === 2 ? .34 : .46);
}
const LAY = new Map();
function layer(k, E, T, w, h, night, bad, f) {
  const key = [k, T, E.tod, E.wx, bad, w, h, E.c1, E.c2].join('|'); let c = LAY.get(key); if (c) return c;
  if (LAY.size > 30) LAY.clear();
  c = document.createElement('canvas'); c.width = Math.ceil(w * 2); c.height = Math.ceil(h * 2); const q = c.getContext('2d'); q.scale(2, 2); f(q, E, T, w, h, night, bad);
  LAY.set(key, c); return c;
}

export function backdrop(g, x, y, w, h, E0, t = 0) {
  const E = { ...ENV0, ...(E0 || {}) }, T = clamp(E.tier | 0, 1, 5), night = E.tod !== 'gun', bad = E.wx === 'yagmur' || E.wx === 'kar' || E.wx === 'camur';
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y);
  g.drawImage(layer('b', E, T, w, h, night, bad, drawBack), 0, 0, w, h);
  // LED şeritler: renk dalgası akar
  if (T >= 4) { const led = E.eu ? EUC[E.eu] : E.c1; for (let i = 0; i < BANDS[T].length - 1; i++) { const yy = h * (BANDS[T][i][1] + .025), lh = h * .022; g.fillStyle = led; g.globalAlpha = .6; g.fillRect(0, yy, w, lh); if (!GFX.calm) { g.fillStyle = E.c2; g.globalAlpha = .45; const o = (t * 40) % 90; for (let px = o - 90; px < w; px += 90) g.fillRect(px, yy, 30, lh); } g.globalAlpha = 1; } }
  // seyirci: gövde, baş; gol anında kollar havada. Koreografide kartonlar kaldırılır.
  // Hava: yağmurda şemsiye ve yağmurluk, karda bere, sıcakta şapka ve tişörtsüzler. Tezahüratta atkılar dalga dalga kalkar.
  const st = seats(T, w, h), fl = clamp(E.flash || 0, 0, 1), fill = clamp(E.fill, .03, 1) * (T === 1 ? .45 : 1), pal = [E.c1, E.c1, E.c2, '#e9e2d3', '#2b2a28', '#c9a07a'], tifo = (E.derby || E.eu) && T >= 3, step = GFX.low ? 2 : 1, bob = GFX.calm ? 0 : 1, last = BANDS[T].length - 1;
  const wet = E.wx === 'yagmur' || E.wx === 'camur', snow = E.wx === 'kar', hot = E.wx === 'sicak' && E.tod !== 'gece', song = fl < .05 && T >= 2 && Math.sin(t * .23 + T) > .25, UMB = ['#1b1b1b', '#2f5f8f', E.c1, '#b8322c', E.c2, '#3a3a3a'];
  g.globalAlpha = night ? .86 : .95;
  for (let i = 0; i < st.length; i += step) {
    const s = st[i]; if (s.s > fill) continue;
    let c = pal[s.c]; const z = s.z, bw = 4.4 * z, bh = 3.8 * z, hz = 2.5 * z, yy = s.y + bob * Math.sin(t * (5 + fl * 6) + s.p) * (1 + fl * 2.6) * z - 1, q = (s.p * 7.31) % 1;
    if (tifo && s.b === last) { g.fillStyle = (Math.floor(s.x / 26) + Math.floor(s.y / 7)) % 2 ? E.c1 : E.c2; g.fillRect(s.x - .4, yy - bh - hz, bw + .8, bh + hz); continue; }
    if (wet && q > .82) c = '#cfd8de'; else if (hot && q < .08) c = SKC[s.k];   // şeffaf yağmurluk / tişörtsüz
    if (fl > 0 && (s.p * 5.3) % 1 < fl * .12 && Math.sin(t * 31 + s.p * 9) > .6) c = '#ffffff';   // flaşlar
    const hx = s.x + (bw - hz) / 2, hy = yy - bh - hz + .4;
    g.fillStyle = c; g.fillRect(s.x, yy - bh, bw, bh);
    g.fillStyle = SKC[s.k]; g.fillRect(hx, hy, hz, hz);
    if (snow && q < .55) { g.fillStyle = s.c % 2 ? E.c1 : E.c2; g.fillRect(hx - .25, hy - .35, hz + .5, hz * .52); if (q < .22) g.fillRect(hx + hz / 2 - .55, hy - 1.2, 1.1, 1.1); g.fillStyle = s.c % 2 ? E.c2 : E.c1; g.fillRect(s.x + .3, yy - bh, bw - .6, .9 * z); }   // bere, ponpon, boyunda atkı
    else if (hot && q > .7) { g.fillStyle = s.c % 2 ? '#f2f2f2' : E.c1; g.fillRect(hx - .25, hy - .35, hz + .5, hz * .42); g.fillRect(hx + hz * .5, hy - .05, hz * .75, .7 * z); }   // şapka ve siperi
    if (wet && q < .2) { const ux = s.x + bw / 2, uy = hy - .8 * z, ur = 4.6 * z; g.fillStyle = UMB[s.c]; g.beginPath(); g.arc(ux, uy, ur, Math.PI, 0); g.fill(); g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(ux, uy - ur); g.lineTo(ux - ur * .45, uy); g.lineTo(ux + ur * .1, uy); g.fill(); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(ux - .3, uy - ur - .9 * z, .6, .9 * z); continue; }   // şemsiye
    if (fl > .2 && (s.p * 3.7) % 1 < fl * .8) { g.fillStyle = SKC[s.k]; g.fillRect(s.x - .3 * z, yy - bh - hz - 2.2 * z, .9 * z, 3.4 * z); g.fillRect(s.x + bw - .6 * z, yy - bh - hz - 2.2 * z, .9 * z, 3.4 * z); }
    else if (song && q > .45 && q < .8 && Math.sin(t * 2.2 - s.x * .03) > -.2) {   // atkı başların üstünde gerili
      const ay = yy - bh - hz - 2.6 * z; g.fillStyle = c; g.fillRect(s.x - .4 * z, ay, .8 * z, bh * .9); g.fillRect(s.x + bw - .4 * z, ay, .8 * z, bh * .9);
      g.fillStyle = E.c1; g.fillRect(s.x - 1.2 * z, ay - .2 * z, bw + 2.4 * z, 1.4 * z); g.fillStyle = E.c2; g.fillRect(s.x + bw * .25, ay - .2 * z, bw * .2, 1.4 * z); g.fillRect(s.x + bw * .65, ay - .2 * z, bw * .2, 1.4 * z);
    }
  }
  g.globalAlpha = 1;
  g.drawImage(layer('f', E, T, w, h, night, bad, drawFront), 0, 0, w, h);
  const wind = E.wx === 'ruzgar' ? 1 : .3, tw = GFX.calm ? 0 : t;
  // bayraklar: T2 sundurmada, T3 çatıda direk; T3+ duvara asılı bezler rüzgârda sallanır
  if (T === 2) for (const px of [w * .1, w * .9]) flagPole(g, px, h * .4, h * .16, E.c1, E.c2, tw + px * .01, wind);
  if (T === 3) for (const px of [w * .3, w * .7]) flagPole(g, px, h * .22, h * .13, E.c1, E.c2, tw + px * .01, wind);
  if (T >= 3) {
    const fh = h * .04, fy = h * BANDS[T][last][1] - fh * .55, fw = 26;
    for (let x = 10, i = 0; x < w - 20; x += 52, i++) {
      if (hs(x * 3 + T) % 3 === 0) continue;
      const dx = Math.sin(tw * (1.6 + wind * 2.4) + i * 1.3) * (1 + wind * 3), q = (u0, u1, v0, v1) => { g.beginPath(); g.moveTo(x + u0 * fw + v0 * dx, fy + v0 * fh); g.lineTo(x + u1 * fw + v0 * dx, fy + v0 * fh); g.lineTo(x + u1 * fw + v1 * dx, fy + v1 * fh); g.lineTo(x + u0 * fw + v1 * dx, fy + v1 * fh); g.fill(); };
      g.fillStyle = i % 2 ? E.c1 : E.c2; q(0, 1, 0, 1); g.fillStyle = i % 2 ? E.c2 : E.c1; q(0, 1, .38, .62); g.fillStyle = 'rgba(0,0,0,.2)'; q(.85, 1, 0, 1);
    }
    for (let x = 46, i = 0; x < w - 10; x += 118, i++) steward(g, x + hs(x + T) % 22, h * .717, i);   // görevliler bezlerin önünde durur
  }
  // gece: projektör ışığında yağmur çizgileri ve kar taneleri parlar
  if (night && (wet || snow) && !GFX.low) for (const [lx, ly] of lampsOf(T, w, h)) {
    g.save(); g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx - h * .6, ly + h * .8); g.lineTo(lx + h * .6, ly + h * .8); g.closePath(); g.clip();
    const lg = g.createRadialGradient(lx, ly, 0, lx, ly, h * .8); lg.addColorStop(0, 'rgba(255,248,222,.75)'); lg.addColorStop(1, 'rgba(255,248,222,0)');
    if (wet) { g.strokeStyle = lg; g.lineWidth = .8; g.beginPath(); for (let i = 0; i < 28; i++) { const p = WXP[i + 40], y = ly + (p.y * h * .8 + t * 620) % (h * .8), x = lx + (p.x - .5) * h * 1.2 - (y - ly) * .2; g.moveTo(x, y); g.lineTo(x - 2.4, y + 11); } g.stroke(); }
    else { g.fillStyle = lg; g.beginPath(); for (let i = 0; i < 28; i++) { const p = WXP[i + 40], y = ly + (p.y * h * .8 + t * 40) % (h * .8), x = lx + (p.x - .5) * h * 1.2 + Math.sin(t + p.p) * 5; g.moveTo(x + 1.4, y); g.arc(x, y, 1.4, 0, 7); } g.fill(); }
    g.restore();
  }
  // pankart
  if (E.banner && T >= 2) { const bw = Math.min(w * .5, 30 + E.banner.length * 6.4), by = h * (BANDS[T][last][0] - .035); g.fillStyle = E.boo ? '#1b1712' : '#f2ecdf'; g.fillRect(w * .5 - bw / 2, by, bw, 13); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(w * .5 - bw / 2, by + 11, bw, 2); g.font = '900 10px "Big Shoulders Display", "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = E.boo ? '#ff4d4d' : '#1b1712'; g.fillText(E.banner, w * .5, by + 7, bw - 8); }
  // derbi: duman ve meşale
  if (E.derby && T >= 2 && !GFX.low) {
    for (let i = 0; i < 5; i++) { const px = ((i * 83 + t * (6 + i)) % (w + 80)) - 40, py = h * (.3 + (i % 3) * .12) + Math.sin(t * .6 + i) * 5; g.beginPath(); g.arc(px, py, 20 + (i % 3) * 8, 0, 7); g.fillStyle = i % 2 ? E.c1 : '#e9e2d3'; g.globalAlpha = .1; g.fill(); }
    g.globalAlpha = 1;
    for (let i = 0; i < 4; i++) { const px = w * (.14 + i * .24), py = h * .62; g.beginPath(); g.arc(px, py, 3 + Math.sin(t * 17 + i * 2) * 1.2, 0, 7); g.fillStyle = '#ff7a2b'; g.fill(); g.beginPath(); g.arc(px, py, 11, 0, 7); g.fillStyle = 'rgba(255,122,43,.18)'; g.fill(); }
  }
  // Avrupa gecesi ışık hüzmeleri
  if (E.eu && T >= 3 && !GFX.low) { g.fillStyle = EUC[E.eu]; for (let i = 0; i < 4; i++) { const px = w * (.14 + i * .24), sw = Math.sin(t * .7 + i * 1.7) * w * .08; g.globalAlpha = .07; g.beginPath(); g.moveTo(px, 0); g.lineTo(px + sw - 26, h * .7); g.lineTo(px + sw + 26, h * .7); g.fill(); } g.globalAlpha = 1; }
  g.restore();
}

// ---------- hava ----------
// Sabit tohumlu parçacıklar: x, y 0-1 arası; z derinlik katmanı (uzak .45, orta .72, yakın 1); p faz; r rastgele
const WXP = [];
{ const R = srand(4242); for (let i = 0; i < 168; i++) WXP.push({ x: R(), y: R(), z: [.45, .72, 1][i % 3], p: R() * 6.283, r: R() }); }
// Hava katmanı: sahnenin üstüne çizilir. o: { tod, gy (zeminin başladığı y: sıçrama ve sıcak dalgası bunun altında), lens (kamera camında damla) }
export function weather(g, w, h, wx, t, o = {}) {
  if (!wx || wx === 'acik') return;
  const low = GFX.low, calm = GFX.calm, night = (o.tod || 'gece') !== 'gun', gy = o.gy ?? h * .45, n = low ? 54 : WXP.length;
  g.save(); let gr;
  if (wx === 'yagmur' || wx === 'camur') {
    const heavy = wx === 'yagmur', sl = heavy ? .2 : .12;
    g.fillStyle = heavy ? 'rgba(28,40,54,.18)' : 'rgba(60,46,30,.14)'; g.fillRect(0, 0, w, h);   // ıslak, soğuk ışık
    gr = g.createLinearGradient(0, 0, 0, h * .5); gr.addColorStop(0, 'rgba(180,195,210,.16)'); gr.addColorStop(1, 'rgba(180,195,210,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h * .5);   // uzakta yağmur perdesi
    // üç derinlikte damla: uzaktakiler ince, yavaş ve soluk; yakındakiler kalın ve hızlı
    for (const z of [.45, .72, 1]) {
      const sp = (380 + z * 520) * (heavy ? 1 : .7), L = (5 + z * 11) * (heavy ? 1 : .7);
      g.strokeStyle = `rgba(205,222,245,${(heavy ? .1 : .08) + z * .16})`; g.lineWidth = .5 + z * .7; g.beginPath();
      for (let i = 0; i < n; i++) { const p = WXP[i]; if (p.z !== z || (!heavy && p.r > .6)) continue; const y = (p.y * (h + 40) + t * sp) % (h + 40) - 20, x = ((p.x * (w + 60) - y * sl) % (w + 60) + w + 60) % (w + 60) - 30; g.moveTo(x, y); g.lineTo(x - L * sl, y + L); }
      g.stroke();
    }
    // zeminde sıçrama halkaları: her döngüde başka yere düşer
    if (!low && gy < h - 6) {
      g.lineWidth = .8;
      for (let i = 0; i < (heavy ? 26 : 12); i++) {
        const p = WXP[i], c = t * 2.4 + p.p, k = c % 1, m = Math.floor(c), x = ((p.x + m * .377) % 1) * w, y = gy + 4 + ((p.r + m * .618) % 1) * (h - gy - 6), r = (1 + k * 4) * (.6 + (y - gy) / (h - gy) * .8);
        g.strokeStyle = `rgba(220,232,250,${(1 - k) * .42})`; g.beginPath(); g.ellipse(x, y, r, r * .3, 0, 0, 7); g.stroke();
        if (k < .25) { g.fillStyle = `rgba(230,240,255,${.5 - k * 2})`; g.fillRect(x - 1.5, y - 2 - k * 10, .8, .8); g.fillRect(x + 1, y - 1.5 - k * 8, .8, .8); }
      }
    }
    // şimşek: arada bir gökyüzü çakar (hareket azaltıldıysa yok)
    if (heavy && !calm) { const ph = (t + 3) % 9.3, a = ph < .07 ? .3 : ph < .13 ? .05 : ph < .2 ? .2 : ph < .5 ? (.5 - ph) * .2 : 0; if (a) { g.fillStyle = `rgba(225,232,255,${a})`; g.fillRect(0, 0, w, h); } }
    // kamera camına düşen damlalar: belirir, aşağı süzülür, kaybolur
    if (o.lens && heavy && !low) for (let i = 0; i < 4; i++) {
      const p = WXP[i * 7 + 3], cyc = 6 + p.r * 5, c = (t + p.p * 3) / cyc, k = c % 1, m = Math.floor(c), x = ((p.x + m * .31) % 1) * w, y = p.y * h * .8 + k * k * 40, r = 4 + p.z * 5;
      g.globalAlpha = Math.min(1, k * 8) * (1 - k);
      gr = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.38)'); gr.addColorStop(.6, 'rgba(200,215,235,.08)'); gr.addColorStop(.88, 'rgba(20,30,40,.24)'); gr.addColorStop(1, 'rgba(20,30,40,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  } else if (wx === 'kar') {
    gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(235,242,250,.2)'); gr.addColorStop(.5, 'rgba(235,242,250,.04)'); gr.addColorStop(1, 'rgba(235,242,250,.1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);   // kar sisi
    // üç boyda yuvarlak tane: sallanarak düşer, yakındakiler iri ve hızlı
    for (const z of [.45, .72, 1]) {
      const r = .7 + z * 1.4, sp = 14 + z * 34; g.fillStyle = `rgba(255,255,255,${.45 + z * .45})`; g.beginPath();
      for (let i = 0; i < n; i++) { const p = WXP[i]; if (p.z !== z) continue; const y = (p.y * (h + 20) + t * sp) % (h + 20) - 10, x = ((p.x * w + Math.sin(t * (.5 + p.r) + p.p) * 9 * z + t * 6 * z) % w + w) % w; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }
      g.fill();
    }
    if (!low) { g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); for (let i = 0; i < 5; i++) { const p = WXP[i * 11], y = (p.y * (h + 60) + t * 70) % (h + 60) - 30, x = ((p.x * w + Math.sin(t * .7 + p.p) * 16) % w + w) % w, r = 3 + p.r * 2.5; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.fill(); }   // kameraya yakın, bulanık iri taneler
  } else if (wx === 'ruzgar') {
    const gust = .55 + .45 * Math.sin(t * .8) * Math.sin(t * .37 + 1);   // esinti dalgalanır
    g.strokeStyle = `rgba(255,255,255,${.06 + gust * .1})`; g.lineWidth = 1.2; g.beginPath();
    for (let i = 0; i < (low ? 5 : 10); i++) { const p = WXP[i], L = 30 + p.r * 50, x = (p.x * (w + 200) + t * (220 + p.z * 160)) % (w + 200) - 100, y = p.y * h; g.moveTo(x, y); g.bezierCurveTo(x + L * .3, y - 6 * p.z, x + L * .6, y + 4, x + L, y - 2); }
    g.stroke();
    if (!low) {
      // uçuşan yapraklar ve kâğıt parçaları: dönerken incelip kalınlaşır
      for (let i = 0; i < 9; i++) {
        const p = WXP[20 + i], x = (p.x * (w + 80) + t * (120 + p.r * 140) * (.6 + gust * .6)) % (w + 80) - 40, y = ((p.y * h + Math.sin(t * (1.4 + p.r) + p.p) * 18 + t * 12) % h + h) % h, a = t * (3 + p.r * 4) + p.p;
        g.save(); g.translate(x, y); g.rotate(a); g.scale(1, .2 + .8 * Math.abs(Math.cos(a * 1.3)));
        if (i % 4 === 0) { g.fillStyle = 'rgba(240,236,226,.85)'; g.fillRect(-3.2, -2.2, 6.4, 4.4); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(-2.4, -1, 4.8, .5); g.fillRect(-2.4, .4, 3.4, .5); }
        else { g.fillStyle = ['#b5702c', '#d49a35', '#7d5a2a', '#8a9a3a'][i % 4]; g.beginPath(); g.ellipse(0, 0, 3.2, 1.6, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(60,30,10,.5)'; g.lineWidth = .4; g.beginPath(); g.moveTo(-3, 0); g.lineTo(3.6, 0); g.stroke(); }
        g.restore();
      }
      gr = g.createLinearGradient(0, h * .6, 0, h); gr.addColorStop(0, 'rgba(200,180,140,0)'); gr.addColorStop(1, `rgba(200,180,140,${.05 + gust * .06})`); g.fillStyle = gr; g.fillRect(0, h * .6, w, h * .4);   // yerden kalkan toz
    }
  } else if (wx === 'sicak') {
    g.fillStyle = night ? 'rgba(255,150,60,.05)' : 'rgba(255,170,70,.09)'; g.fillRect(0, 0, w, h);   // sıcak renk
    if (!night) {
      const sx = w * .86, sy = h * .06; gr = g.createRadialGradient(sx, sy, 2, sx, sy, h * .55); gr.addColorStop(0, 'rgba(255,246,210,.5)'); gr.addColorStop(.15, 'rgba(255,230,170,.18)'); gr.addColorStop(1, 'rgba(255,230,170,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);   // güneş parlaması
      if (!low) { const cx = w / 2, cy = h / 2; for (const [k, r, c] of [[.35, 10, 'rgba(255,200,120,.08)'], [.7, 18, 'rgba(160,220,255,.06)'], [1.25, 7, 'rgba(255,170,90,.1)'], [1.6, 26, 'rgba(255,240,200,.05)']]) { g.fillStyle = c; g.beginPath(); g.arc(sx + (cx - sx) * k, sy + (cy - sy) * k, r, 0, 7); g.fill(); } }   // mercek yansımaları
    }
    if (!night && !low && !calm && gy < h - 10) { g.strokeStyle = 'rgba(255,255,255,.035)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 5; i++) { const y = gy + 8 + i * (h - gy - 10) / 5; for (let x = 0; x <= w; x += 12) { const yy = y + Math.sin(x * .08 + t * 5 + i) * 1.6; if (x) g.lineTo(x, yy); else g.moveTo(x, yy); } } g.stroke(); }   // yerden yükselen sıcak dalgası
  }
  g.restore();
}

// Zemin: kademeye ve havaya göre renk çifti
export function turf(E) {
  const T = clamp((E && E.tier) | 0 || 3, 1, 5), wx = E && E.wx;
  let a = T === 1 ? ['#7a5a38', '#6e5032'] : T === 2 ? ['#3f7a3a', '#39702f'] : T === 3 ? ['#22803f', '#1d7438'] : ['#259048', '#1f7c3d'];
  if (wx === 'kar') a = a.map(c => mix(c, '#e8eef0', .55)); else if (wx === 'camur') a = a.map(c => mix(c, '#5a4226', .4)); else if (wx === 'sicak' && T <= 2) a = a.map(c => mix(c, '#a08a4a', .25));
  return a;
}
// Saha çizgisi: mahallede tebeşir gibi soluk ve kesik, karda maviye boyanmış (beyaz çizgi karda görünmez)
export function lineSet(g, E) {
  const T = clamp((E && E.tier) | 0 || 3, 1, 5), wx = E && E.wx;
  g.strokeStyle = wx === 'kar' ? (T <= 1 ? 'rgba(70,80,96,.3)' : 'rgba(40,86,170,.7)') : T <= 1 ? 'rgba(255,255,255,.34)' : 'rgba(255,255,255,.55)';
  g.setLineDash(T <= 1 ? [16, 3, 7, 2, 11, 4] : []);
}
// Zemin lekeleri: mahallede çim öbekleri, alt liglerde kel bölgeler; yağmurda su birikintisi (gökyüzü yansır, damla halkaları),
// çamurda kayma izleri, karda kenarlarda yığıntı ve ayak izleri. top: kuşbakışı saha (izler her yöne)
export function patches(g, x, y, w, h, E, t = 0, top = false) {
  const T = clamp((E && E.tier) | 0 || 3, 1, 5), wx = E && E.wx; if (T >= 3 && wx !== 'camur' && wx !== 'kar' && wx !== 'yagmur') return;
  const R = srand(T * 7 + w + h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  if (wx !== 'yagmur' || T < 3) {
    const n = wx === 'camur' ? 9 : T === 1 ? 12 : 6, col = wx === 'camur' ? 'rgba(70,50,28,.45)' : wx === 'kar' ? 'rgba(255,255,255,.16)' : T === 1 ? 'rgba(84,120,60,.4)' : 'rgba(120,96,56,.4)';
    g.fillStyle = col; for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(x + R() * w, y + R() * h, 14 + R() * 26, 6 + R() * 12, R() * 3, 0, 7); g.fill(); }
  }
  if (wx === 'yagmur' || wx === 'camur') {   // su birikintileri
    const n = wx === 'camur' ? 3 : T >= 4 ? 3 : 6;
    for (let i = 0; i < n; i++) {
      const px = x + R() * w, py = y + R() * h, rx = 12 + R() * 22, ry = top ? rx * (.4 + R() * .3) : 3 + R() * 5;
      g.fillStyle = wx === 'camur' ? 'rgba(62,48,32,.55)' : 'rgba(48,66,80,.42)'; g.beginPath(); g.ellipse(px, py, rx, ry, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(190,210,230,.16)'; g.beginPath(); g.ellipse(px - rx * .2, py - ry * .2, rx * .55, ry * .35, 0, 0, 7); g.fill();   // gökyüzü yansıması
      if (!GFX.low && wx === 'yagmur') { g.lineWidth = .6; for (let j = 0; j < 2; j++) { const k = (t * 1.6 + i * .37 + j * .5) % 1, ox = Math.sin(i * 3 + j + Math.floor(t * 1.6 + i * .37 + j * .5)) * rx * .5; g.strokeStyle = `rgba(230,240,255,${(1 - k) * .4})`; g.beginPath(); g.ellipse(px + ox, py, 1 + k * rx * .3, (1 + k * rx * .3) * ry / rx, 0, 0, 7); g.stroke(); } }
    }
  }
  if (wx === 'camur') {   // kayma izleri: uzun sürtünme ve kenarında kabarmış çamur
    for (let i = 0; i < 5; i++) { const px = x + R() * w, py = y + R() * h, a = top ? R() * 3 : (R() - .5) * .5, L = 16 + R() * 20; g.save(); g.translate(px, py); g.rotate(a); g.fillStyle = 'rgba(52,36,20,.5)'; g.beginPath(); g.ellipse(0, 0, L, 2.2, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(120,92,58,.35)'; g.fillRect(-L * .8, -3, L * 1.6, .9); g.restore(); }
  }
  if (wx === 'kar') {   // kenarlarda yığıntı ve ayak izleri
    let gr = g.createLinearGradient(0, y + h, 0, y + h - 18); gr.addColorStop(0, 'rgba(250,252,255,.7)'); gr.addColorStop(1, 'rgba(250,252,255,0)'); g.fillStyle = gr; g.fillRect(x, y + h - 18, w, 18);
    if (top) { gr = g.createLinearGradient(0, y, 0, y + 16); gr.addColorStop(0, 'rgba(250,252,255,.6)'); gr.addColorStop(1, 'rgba(250,252,255,0)'); g.fillStyle = gr; g.fillRect(x, y, w, 16); }
    g.fillStyle = 'rgba(80,100,125,.22)';
    for (let k = 0; k < 3; k++) { let px = x + R() * w, py = y + R() * h; const a = R() * 6.283, dx = Math.cos(a), dy = Math.sin(a) * (top ? 1 : .35); for (let j = 0; j < 9; j++) { const sd = j % 2 ? 1.8 : -1.8; g.beginPath(); g.ellipse(px - dy * sd, py + dx * sd * (top ? 1 : .35), 1.6, top ? 1.1 : .7, a, 0, 7); g.fill(); px += dx * 7; py += dy * 7; } }
  }
  g.restore();
}

// ---------- eklemli oyuncu figürü (önden ya da arkadan) ----------
// Açılar radyan: 0 aşağı, artı sağa. ll/rl kalça, lk/rk diz, la/ra omuz, lf/rf dirsek, lean gövde eğimi, up sıçrama, dy çökme
export const POSE = {
  idle: (t = 0, tired = 0) => ({ ll: -.1, rl: .1, lk: 0, rk: 0, la: -.28 + Math.sin(t * 2.2) * .05, ra: .28 - Math.sin(t * 2.2) * .05, lf: .12, rf: -.12, dy: Math.sin(t * (tired ? 5 : 2.2)) * (tired ? 1.4 : .6) + tired * 2 }),
  ready: (t = 0) => ({ ll: -.36, rl: .36, lk: .5, rk: .5, la: -1, ra: 1, lf: -.5, rf: .5, dy: 3 + Math.sin(t * 6) * .8 }),
  run: (t = 0, sp = 1) => { const s = Math.sin(t * 12 * sp); return { ll: s * .55, lk: Math.max(0, -s) * 1.1 + .15, rl: -s * .55, rk: Math.max(0, s) * 1.1 + .15, la: -.25 - s * .6, ra: .25 - s * .6, lf: .7, rf: -.7, dy: -Math.abs(Math.cos(t * 12 * sp)) * 1.5 }; },
  kick: k => (k < .4 ? { ll: -.15, lk: .2, rl: .2 + k * 2.2, rk: 1.3 * (k / .4), la: -1.2, ra: .9, lf: -.3, rf: .4, lean: -.06 } : { ll: -.2, lk: .3, rl: 1.08 - (k - .4) / .6 * 2.2, rk: Math.max(0, 1.3 - (k - .4) * 4), la: -.6, ra: 1.5, lf: .3, rf: .2, lean: .1 * (k - .4), dy: -1 }),
  jump: k => ({ ll: -.2, lk: .9 * k, rl: .25, rk: .6 * k, la: -2.2, ra: 2.2, lf: -.3, rf: .3, up: 14 * Math.sin(Math.min(1, k) * Math.PI) }),
  dive: (dir, k = 1, up = 0) => ({ ll: -.25, rl: .25, lk: .2, rk: .2, la: -2.7, ra: 2.7, lf: 0, rf: 0, lean: dir * k * 1.05, up }),
  cheer: (t = 0) => ({ ll: -.15, rl: .15, lk: 0, rk: 0, la: -2.6 + Math.sin(t * 9) * .25, ra: 2.6 - Math.sin(t * 9 + 1) * .25, lf: 0, rf: 0, up: Math.abs(Math.sin(t * 7)) * 6 }),
  limp: (t = 0) => ({ ll: -.1, rl: .3, lk: 0, rk: .5, la: -.3, ra: .9, lf: .2, rf: -1.2, dy: 1 + Math.sin(t * 3), lean: .08 }),
  card: (t = 0) => ({ ll: -.1, rl: .1, lk: 0, rk: 0, la: -.3, ra: 2.9, lf: .1, rf: .1, dy: 0 }),
  sit: (t = 0, low = 0) => ({ ll: -.55, rl: .55, lk: 1.35, rk: 1.35, la: -.4, ra: .4, lf: .95, rf: -.95, dy: 13 + low * 2 + Math.sin(t * 1.4) * .4 }),
  point: (t = 0) => ({ ll: -.1, rl: .1, lk: 0, rk: 0, la: -2 + Math.sin(t * 3) * .12, ra: .3, lf: -.2, rf: -.1, dy: 0 }),
  lie: () => ({ ll: -.1, rl: .3, lk: 0, rk: .7, la: -2.5, ra: .5, lf: .2, rf: -.6, lean: -1.48 }),
};
function kitPaint(g, x, y, w, h, c1, c2, pat) {
  g.fillStyle = c1; g.fillRect(x, y, w, h); g.fillStyle = c2;
  if (pat === 'cubuk') for (let i = x + w / 5; i < x + w; i += w * 2 / 5) g.fillRect(i, y, w / 5, h);
  else if (pat === 'yatay') for (let j = y + h / 5; j < y + h; j += h * 2 / 5) g.fillRect(x, j, w, h / 5);
  else if (pat === 'yarim') g.fillRect(x + w / 2, y, w / 2, h);
  else if (pat === 'capraz') { g.beginPath(); g.moveTo(x, y + h * .15); g.lineTo(x + w, y + h * .6); g.lineTo(x + w, y + h * .9); g.lineTo(x, y + h * .45); g.fill(); }
}
function kitFill(g, x, y, w, h, r, c1, c2, pat) { g.save(); rr(g, x, y, w, h, r); g.clip(); kitPaint(g, x, y, w, h, c1, c2, pat); g.restore(); }
const OL = 'rgba(14,11,9,.6)';   // çizgi kontur rengi
const pt = (x, y, a, l) => [x + Math.sin(a) * l, y + Math.cos(a) * l];
function ln(g, a, b, w, c) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
// Krampon (yandan): gövde, parlama, yan şerit, taban ve dişler. a bacağın açısı, d burnun yönü (-1 sol, 1 sağ).
export function boot(g, x, y, a, d, col) {
  const acc = lum(col) < 120 ? '#f2f2f2' : '#15120f', sole = lum(col) > 200 ? '#2a2724' : '#f2efe8';
  g.save(); g.translate(x, y); g.rotate(-a); g.scale(d || 1, 1);
  g.beginPath(); g.moveTo(-2.6, -2.6); g.lineTo(2.2, -2.6); g.quadraticCurveTo(2.8, -.2, 5.2, .5); g.quadraticCurveTo(6.6, 1.1, 6, 2.6); g.lineTo(-3.1, 2.6); g.quadraticCurveTo(-3.8, 0, -2.6, -2.6); g.closePath();
  g.fillStyle = col; g.fill(); g.lineWidth = .9; g.strokeStyle = OL; g.stroke();
  g.fillStyle = 'rgba(255,255,255,.24)'; g.beginPath(); g.ellipse(2, .1, 2.4, .85, .3, 0, 7); g.fill();
  g.strokeStyle = acc; g.lineWidth = .95; g.beginPath(); g.moveTo(-1.9, -.5); g.quadraticCurveTo(1, 1.6, 4.5, 1.3); g.stroke();
  g.strokeStyle = acc === '#f2f2f2' ? 'rgba(255,255,255,.7)' : 'rgba(20,18,15,.6)'; g.lineWidth = .45; g.beginPath(); for (const lx of [-.4, .8, 2]) { g.moveTo(lx, -2.3 + lx * .3); g.lineTo(lx + .7, -1.4 + lx * .3); } g.stroke();   // bağcıklar
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-2.6, -2.6, 4.8, .9);
  g.fillStyle = sole; g.fillRect(-3.2, 2.3, 9.2, 1.1);
  g.fillStyle = '#b9b3a6'; for (const sx of [-2.3, .6, 3.5]) g.fillRect(sx, 3.4, 1.1, .9);
  g.restore();
}
// Saç modelleri portredeki sırayla: 0 kısa, 1 çok kısa, 2 yana taranmış, 3 afro, 4 omuza yakın, 5 kel, 6 mohikan, 7 topuz, 8 at kuyruğu, 9 düz uzun, 10 ortadan ayrık, 11 kıvırcık uzun
const HLONG = { 4: -47, 9: -38, 10: -43, 11: -40 };   // uzun saçın arkada indiği yer
const AFRO = [[0, -60.5, 10], [-7, -57, 6.4], [7, -57, 6.4], [-4, -64.5, 6.4], [4, -64.5, 6.4]];
const CURL = [[0, -61, 8.6], [-8, -56, 4.2], [8, -56, 4.2], [-9, -50, 4], [9, -50, 4], [-8.6, -44, 3.8], [8.6, -44, 3.8]];
function blob(g, a, col) { g.beginPath(); for (const [cx, cy, r] of a) { g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, 7); } g.lineWidth = 1.6; g.strokeStyle = OL; g.stroke(); g.fillStyle = col; g.fill(); }   // önce kontur sonra dolgu: yalnız dış çizgi kalır
function shape(g, col, f, a = 1) { g.beginPath(); f(g); g.closePath(); g.globalAlpha = a; g.fillStyle = col; g.fill(); g.lineWidth = .8; g.strokeStyle = OL; if (a > .9) g.stroke(); g.globalAlpha = 1; }
// Önden bakışta başın ve gövdenin arkasında kalan saç
function hairBack(g, hs, hr) {
  if (hs === 3) blob(g, AFRO, hr);
  else if (hs === 11) blob(g, CURL, hr);
  else if (HLONG[hs]) { rr(g, -8.6, -62.5, 17.2, HLONG[hs] + 62.5, 6); g.fillStyle = hr; g.fill(); g.lineWidth = .8; g.strokeStyle = OL; g.stroke(); }
  else if (hs === 8) shape(g, hr, () => { g.moveTo(5, -60); g.quadraticCurveTo(12.4, -58, 10.8, -48.6); g.quadraticCurveTo(9.8, -44.6, 8.2, -45.6); g.quadraticCurveTo(9.2, -52, 4, -56); });
}
const CAP0 = g => { g.moveTo(-7.7, -53.4); g.quadraticCurveTo(-8.8, -64, 0, -63.4); g.quadraticCurveTo(8.8, -64, 7.7, -53.4); g.quadraticCurveTo(7.2, -57.8, 4.6, -58.6); g.quadraticCurveTo(2.6, -57, .2, -58); g.quadraticCurveTo(-2.4, -56.8, -4.6, -58.4); g.quadraticCurveTo(-7, -57.8, -7.7, -53.4); };
const CAP1 = g => { g.moveTo(-7.6, -55); g.quadraticCurveTo(-8.6, -63.6, 0, -63); g.quadraticCurveTo(8.6, -63.6, 7.6, -55); g.quadraticCurveTo(4.4, -60, 0, -59.8); g.quadraticCurveTo(-4.4, -60, -7.6, -55); };
const NAPE = g => { g.moveTo(-7.9, -51.5); g.quadraticCurveTo(-8.8, -64, 0, -63.4); g.quadraticCurveTo(8.8, -64, 7.9, -51.5); g.quadraticCurveTo(7, -48.4, 3.6, -47.8); g.lineTo(-3.6, -47.8); g.quadraticCurveTo(-7, -48.4, -7.9, -51.5); };
// Başın üstündeki saç: önden kâkül ve çizgi, arkadan ense; uzun saçta sırta iner
function hairFront(g, hs, hr, back) {
  if (back) {
    if (hs === 3) blob(g, AFRO, hr);
    else if (hs === 11) blob(g, CURL, hr);
    else if (HLONG[hs]) { const L = HLONG[hs]; shape(g, hr, () => { g.moveTo(-7.9, -54); g.quadraticCurveTo(-8.8, -64.4, 0, -63.8); g.quadraticCurveTo(8.8, -64.4, 7.9, -54); g.lineTo(8.4, L); g.quadraticCurveTo(0, L + 2.4, -8.4, L); }); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = .7; g.beginPath(); for (const sx of [-4, 0, 4]) { g.moveTo(sx * .8, -60); g.quadraticCurveTo(sx, -52, sx * 1.1, L + 1); } g.stroke(); }
    else if (hs === 5) shape(g, hr, NAPE, .2);
    else if (hs === 6) { shape(g, hr, NAPE, .3); rr(g, -2.2, -66, 4.4, 16, 2); g.fillStyle = hr; g.fill(); }
    else { shape(g, hr, NAPE, hs === 1 ? .8 : 1); if (hs === 7) { g.beginPath(); g.arc(0, -63.8, 3.8, 0, 7); g.fillStyle = hr; g.fill(); g.lineWidth = .8; g.strokeStyle = OL; g.stroke(); } if (hs === 8) { shape(g, hr, () => { g.moveTo(-2, -58); g.quadraticCurveTo(-3.6, -50, -.7, -41); g.lineTo(1.3, -41); g.quadraticCurveTo(3.6, -50, 2, -58); }); g.fillStyle = '#f2f2f2'; g.fillRect(-2.2, -57.6, 4.4, 1.3); } }
    return;
  }
  if (hs === 3) shape(g, hr, CAP1);
  else if (hs === 11) blob(g, [[-5.5, -61, 3.4], [0, -62.8, 3.6], [5.5, -61, 3.4], [-7.4, -57.4, 2.6], [7.4, -57.4, 2.6]], hr);
  else if (hs === 1) shape(g, hr, CAP1, .78);
  else if (hs === 2) shape(g, hr, () => { g.moveTo(-7.7, -52.8); g.quadraticCurveTo(-9.2, -64.6, .5, -64); g.quadraticCurveTo(9.4, -63.6, 7.8, -53.6); g.quadraticCurveTo(7, -58.6, 3.6, -59.6); g.quadraticCurveTo(-1.4, -59.4, -4.2, -57.4); g.quadraticCurveTo(-6.6, -56.2, -7.7, -52.8); });
  else if (hs === 4) shape(g, hr, () => { g.moveTo(-7.9, -48); g.quadraticCurveTo(-9.6, -64.5, 0, -63.8); g.quadraticCurveTo(9.6, -64.5, 7.9, -48); g.lineTo(6.4, -48); g.quadraticCurveTo(6.6, -56, 3.2, -58.4); g.quadraticCurveTo(0, -57.2, -3.6, -58.6); g.quadraticCurveTo(-6.6, -56, -6.4, -48); });
  else if (hs === 5) shape(g, hr, CAP1, .2);
  else if (hs === 6) { shape(g, hr, CAP1, .3); shape(g, hr, () => { g.moveTo(-2.2, -58.5); g.lineTo(-2.6, -66); g.quadraticCurveTo(0, -68.6, 2.6, -66); g.lineTo(2.2, -58.5); }); }
  else if (hs === 8) { shape(g, hr, () => { g.moveTo(-7.6, -54); g.quadraticCurveTo(-8.6, -64, 0, -63.6); g.quadraticCurveTo(8.6, -64, 7.6, -54); g.quadraticCurveTo(5, -60.4, 0, -60.6); g.quadraticCurveTo(-5, -60.4, -7.6, -54); }); }
  else if (hs === 9) shape(g, hr, () => { g.moveTo(-8, -46); g.quadraticCurveTo(-9.8, -64.6, 0, -64); g.quadraticCurveTo(9.8, -64.6, 8, -46); g.lineTo(6.6, -46); g.lineTo(6.6, -57.4); g.lineTo(-6.6, -57.4); g.lineTo(-6.6, -46); });
  else if (hs === 10) shape(g, hr, () => { g.moveTo(-8, -47); g.quadraticCurveTo(-9.8, -64.6, 0, -64); g.quadraticCurveTo(9.8, -64.6, 8, -47); g.lineTo(6.4, -47); g.quadraticCurveTo(6.8, -55, 4.6, -58.2); g.quadraticCurveTo(2, -60, 0, -61.4); g.quadraticCurveTo(-2, -60, -4.6, -58.2); g.quadraticCurveTo(-6.8, -55, -6.4, -47); });
  else { shape(g, hr, CAP0); if (hs === 7) { g.beginPath(); g.arc(0, -65.4, 3.4, 0, 7); g.fillStyle = hr; g.fill(); g.lineWidth = .8; g.strokeStyle = OL; g.stroke(); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-1.6, -62.6, 3.2, .8); } }
}
// o: { c1, c2, pat, skin, hair, hs (saç modeli), back, num, gk, pose, me, long, beard, boot, mud, card,
//      night (projektörlerden çoklu gölge), wet (yağmurda ıslak forma ve saç), breath (soğukta nefes buharı), sweat (sıcakta ter), joy (sevinç: ağız açık), t (zaman) }
export function fig(g, x, y, s, o = {}) {
  const P = o.pose || POSE.idle(0), c1 = o.c1 || '#888', c2 = o.c2 || '#f2f2f2', sk = o.skin || '#e0ac7e', hr = o.hair || '#1b1612', back = !!o.back, bt = o.boot || '#15120f';
  const shorts = Math.abs(lum(c2) - lum(c1)) > 60 ? c2 : lum(c1) > 130 ? '#1b1b1b' : '#f2f2f2', pat = o.pat || kitPat(c1, c2), skD = mix(sk, '#000', .16), HS = o.hs ?? (o.long ? 9 : 0), up = P.up || 0, tm = o.t ?? performance.now() / 1000;
  g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round';
  // gölge: gece dört projektörden dört soluk gölge, gündüz tek koyu gölge
  if (o.night) { g.fillStyle = 'rgba(0,0,0,.12)'; for (const a of [-.62, .62, -2.5, 2.5]) { g.beginPath(); g.ellipse(Math.sin(a) * (9 - up * .2), 2 + Math.cos(a) * 1.6, 10 - up * .2, 2.6, Math.atan(Math.cos(a) * 1.6 / (Math.sin(a) * 9)) * .5, 0, 7); g.fill(); } g.fillStyle = 'rgba(0,0,0,.26)'; g.beginPath(); g.ellipse(0, 2, 8 - up * .2, 2.6, 0, 0, 7); g.fill(); }
  else { g.beginPath(); g.ellipse(0, 2, 14 - up * .3, 5 - up * .1, 0, 0, 7); g.fillStyle = 'rgba(0,0,0,.3)'; g.fill(); }
  g.translate(0, (P.dy || 0) - up); g.rotate(P.lean || 0);
  if (!back) hairBack(g, HS, hr);
  // bacaklar: uyluk, diz altı, çorap ve bandı, tekmelik kabarıklığı, krampon
  const leg = (sx, a, k) => {
    const hip = [sx, -24], kn = pt(hip[0], hip[1], a, 12), lo = a - Math.sign(a || sx) * k, ft = pt(kn[0], kn[1], lo, 12), so = pt(kn[0], kn[1], lo, 2.4), sb = pt(kn[0], kn[1], lo, 4.4);
    ln(g, hip, kn, 8.2, OL); ln(g, kn, ft, 7.4, OL);
    ln(g, hip, kn, 6.4, sk); ln(g, kn, so, 5.6, skD);
    g.lineCap = 'butt'; ln(g, so, ft, 5.8, c1);
    const p1 = pt(kn[0], kn[1], lo, 5.2), p2 = pt(kn[0], kn[1], lo, 9.6), ox = Math.cos(lo) * 1.4, oy = -Math.sin(lo) * 1.4;
    ln(g, p1, p2, 6.5, c1); ln(g, [p1[0] - ox, p1[1] - oy], [p2[0] - ox, p2[1] - oy], .9, 'rgba(255,255,255,.22)');
    ln(g, so, sb, 6, c2); g.lineCap = 'round';
    boot(g, ft[0], ft[1] + .6, lo, Math.sign(sx), bt);
  };
  leg(-4.6, P.ll || 0, P.lk || 0); leg(4.6, P.rl || 0, P.rk || 0);
  // şort: bacak ağızları, yan şerit, gölge
  const sp = () => { g.beginPath(); g.moveTo(-10.6, -29.5); g.lineTo(10.6, -29.5); g.lineTo(11.6, -18.8); g.lineTo(1.6, -18.8); g.lineTo(0, -22.6); g.lineTo(-1.6, -18.8); g.lineTo(-11.6, -18.8); g.closePath(); };
  sp(); g.fillStyle = shorts; g.fill(); g.save(); g.clip();
  g.fillStyle = shorts === c2 ? c1 : c2; g.fillRect(-11.8, -29.5, 1.9, 11); g.fillRect(9.9, -29.5, 1.9, 11);
  let gr = g.createLinearGradient(-12, 0, 12, 0); gr.addColorStop(0, 'rgba(255,255,255,.1)'); gr.addColorStop(.45, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.26)'); g.fillStyle = gr; g.fillRect(-12, -30, 24, 12);
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-11, -29.5, 22, 1.4);
  if (o.wet) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(-12, -30, 24, 12); }
  g.restore(); sp(); g.lineWidth = 1.1; g.strokeStyle = OL; g.stroke();
  // kollar: kısa kol ve manşet; kalecide uzun kol ve eldiven
  const arm = (sx, a, f) => {
    const sh = [sx, -42], el = pt(sh[0], sh[1], a, 9), hd = pt(el[0], el[1], a + f, 9);
    ln(g, sh, el, 7.4, OL); ln(g, el, hd, 6.2, OL);
    ln(g, sh, el, 5.6, sk); ln(g, el, hd, 4.6, sk);
    if (o.gk) { ln(g, sh, el, 6, c1); ln(g, el, hd, 5, c1); }
    else { const sl = pt(sh[0], sh[1], a, 5.2), cf = pt(sh[0], sh[1], a, 4.2); ln(g, sh, sl, 6.8, c1); ln(g, cf, sl, 6.8, c2); }
    g.beginPath(); g.arc(hd[0], hd[1], o.gk ? 4.3 : 2.8, 0, 7); g.fillStyle = o.gk ? '#f4f3ee' : sk; g.fill(); g.lineWidth = .9; g.strokeStyle = OL; g.stroke();
    if (o.gk) { g.beginPath(); g.arc(hd[0], hd[1], 4.3, Math.PI * .2, Math.PI * .8); g.fillStyle = '#ff6a2b'; g.fill(); }
    return hd;
  };
  arm(-10, P.la ?? -.28, P.lf || 0); const hand = arm(10, P.ra ?? .28, P.rf || 0);
  // gövde: forma deseni, ışık-gölge, kumaş kıvrımı, yaka, arma
  const tp = () => { g.beginPath(); g.moveTo(-11.6, -43.5); g.quadraticCurveTo(-11.2, -47.2, -7.5, -47.2); g.lineTo(7.5, -47.2); g.quadraticCurveTo(11.2, -47.2, 11.6, -43.5); g.lineTo(10.2, -26.5); g.lineTo(-10.2, -26.5); g.closePath(); };
  g.save(); tp(); g.clip(); kitPaint(g, -12, -48, 24, 22, c1, c2, o.gk ? 'duz' : pat);
  gr = g.createLinearGradient(-12, 0, 12, 0); gr.addColorStop(0, 'rgba(255,255,255,.13)'); gr.addColorStop(.4, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = gr; g.fillRect(-12, -48, 24, 22);
  g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = .8; g.beginPath(); g.moveTo(-5, -38); g.quadraticCurveTo(-3, -33, -5.2, -28); g.moveTo(4, -36.5); g.quadraticCurveTo(6, -31.5, 4.6, -28); g.stroke();
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-12, -28.4, 24, 2);
  if (o.wet) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(-12, -48, 24, 22); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = .8; g.beginPath(); g.moveTo(-8, -44); g.quadraticCurveTo(-6.5, -38, -7.6, -31); g.moveTo(-1.5, -42); g.quadraticCurveTo(0, -37, -1, -33); g.stroke(); }   // ıslak kumaş: koyulaşır, yapışıp parlar
  if (o.sweat && back) { g.fillStyle = 'rgba(0,0,0,.13)'; g.beginPath(); g.ellipse(0, -39, 4.6, 6, 0, 0, 7); g.fill(); }   // sırtta ter lekesi
  g.restore(); tp(); g.lineWidth = 1.3; g.strokeStyle = OL; g.stroke();
  const cc = o.gk ? '#15120f' : Math.abs(lum(c2) - lum(c1)) > 40 ? c2 : mix(c1, '#000', .4);
  g.strokeStyle = cc; g.lineWidth = 1.7; g.beginPath(); if (back) { g.moveTo(-3.6, -47); g.quadraticCurveTo(0, -45.4, 3.6, -47); } else { g.moveTo(-3.6, -47); g.lineTo(0, -43.2); g.lineTo(3.6, -47); } g.stroke();
  if (!back && !o.gk) { g.fillStyle = cc; g.beginPath(); g.moveTo(-6.9, -42.4); g.lineTo(-3.9, -42.4); g.lineTo(-3.9, -40.4); g.quadraticCurveTo(-4.1, -38.9, -5.4, -38.3); g.quadraticCurveTo(-6.7, -38.9, -6.9, -40.4); g.closePath(); g.fill(); g.lineWidth = .6; g.strokeStyle = OL; g.stroke(); }
  if (back && o.num) { g.font = '900 10px "Big Shoulders Display", "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = Math.abs(lum(c2) - lum(c1)) > 60 ? c2 : '#fff'; g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.strokeText(o.num, 0, -35.5); g.fillText(o.num, 0, -35.5); }
  if (o.mud) { g.fillStyle = 'rgba(70,50,28,.75)'; for (const [mx, my] of [[-6, -25], [4, -22], [-3, -38], [6, -8], [-5, -6]]) { g.beginPath(); g.arc(mx, my, 1.8, 0, 7); g.fill(); } }
  // boyun, kulaklar, baş, gölge
  g.fillStyle = sk; g.fillRect(-2.8, -50.5, 5.6, 5); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(-2.8, -47.9, 5.6, 1.6);
  for (const ex of [-7.6, 7.6]) { g.beginPath(); g.ellipse(ex, -53.6, 1.9, 2.5, 0, 0, 7); g.fillStyle = sk; g.fill(); g.lineWidth = .8; g.strokeStyle = OL; g.stroke(); }
  const hd = () => { g.beginPath(); g.ellipse(0, -54.4, 7.4, 8.4, 0, 0, 7); };
  hd(); g.fillStyle = sk; g.fill(); g.lineWidth = 1; g.strokeStyle = OL; g.stroke();
  g.save(); hd(); g.clip(); g.fillStyle = 'rgba(0,0,0,.14)'; g.beginPath(); g.ellipse(5.4, -52, 4.6, 10, 0, 0, 7); g.fill(); g.restore();
  // saç ve parlaması; kelde kafa parlar, ıslakken saç telleri yapışır
  hairFront(g, HS, hr, back);
  if (HS === 5) { g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(-2, -60.4, 3, 1.4, -.2, 0, 7); g.fill(); }
  else if (HS !== 3 && HS !== 11) { g.strokeStyle = `rgba(255,255,255,${o.wet ? .34 : .22})`; g.lineWidth = 1; g.beginPath(); g.moveTo(-4, -61.3); g.quadraticCurveTo(0, -62.7, 3.4, -61.5); g.stroke(); }
  if (o.wet && HS !== 5) { g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = .6; g.beginPath(); for (const sx of [-4.5, -1.5, 1.8, 4.6]) { g.moveTo(sx, -62.5); g.lineTo(sx + .6, back ? -50 : -58.4); } g.stroke(); }
  if (!back) {
    for (const ex of [-2.9, 2.9]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex, -54.2, 1.55, o.joy ? .8 : 1.2, 0, 0, 7); g.fill(); g.fillStyle = '#191512'; g.beginPath(); g.arc(ex + .25, -54.1, o.joy ? .7 : .85, 0, 7); g.fill(); }
    if (HS !== 9) { g.strokeStyle = mix(hr, '#000', .3); g.lineWidth = .95; g.beginPath(); g.moveTo(-4.5, o.joy ? -57.2 : -56.4); g.lineTo(-1.6, -56.9); g.moveTo(1.6, -56.9); g.lineTo(4.5, o.joy ? -57.2 : -56.4); g.stroke(); }
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = .8; g.beginPath(); g.moveTo(.4, -53.4); g.quadraticCurveTo(1.3, -51.5, -.2, -51.1); g.stroke();
    if (o.beard) { g.fillStyle = hr; g.globalAlpha = .85; g.beginPath(); g.moveTo(-7.2, -53); g.quadraticCurveTo(-6.8, -46.2, 0, -45.8); g.quadraticCurveTo(6.8, -46.2, 7.2, -53); g.quadraticCurveTo(5.4, -49.6, 2.8, -49.8); g.quadraticCurveTo(0, -50.8, -2.8, -49.8); g.quadraticCurveTo(-5.4, -49.6, -7.2, -53); g.fill(); g.globalAlpha = 1; }
    if (o.joy) { g.fillStyle = '#4a1a16'; g.beginPath(); g.ellipse(0, -48.9, 2.1, 1.6, 0, 0, 7); g.fill(); g.fillStyle = '#f4f1ea'; g.fillRect(-1.5, -50.4, 3, .8); }   // sevinç: ağız açık, dişler
    else { g.strokeStyle = o.beard ? '#c98a7a' : '#5a2a22'; g.lineWidth = .85; g.beginPath(); g.moveTo(-1.8, -49); g.quadraticCurveTo(0, -48.1, 1.8, -49); g.stroke(); }
    if (o.sweat) { g.fillStyle = 'rgba(220,80,60,.16)'; for (const cx of [-4.6, 4.6]) { g.beginPath(); g.arc(cx, -51.4, 1.7, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(-1.6, -58.4, 2.2, .8, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(215,238,255,.9)'; for (const [dx, dy] of [[5.6, -57.2], [-6, -55]]) { g.beginPath(); g.moveTo(dx, dy - 1.2); g.quadraticCurveTo(dx + .8, dy + .2, dx, dy + .6); g.quadraticCurveTo(dx - .8, dy + .2, dx, dy - 1.2); g.fill(); } }   // kızarık yanak, parlayan alın, ter damlası
  }
  if (o.breath && !GFX.calm) { const k = ((tm * .45 + x * .013) % 1) / .7; if (k < 1) { g.fillStyle = `rgba(240,246,252,${(1 - k) * .42})`; const bx = back ? 6 + k * 5 : 2.4 + k * 7, by = -49 - k * 3.4; g.beginPath(); g.arc(bx, by, 1.3 + k * 3.2, 0, 7); g.arc(bx + 1.8 + k * 2, by - .6, 1 + k * 2.4, 0, 7); g.fill(); } }   // soğukta nefes buharı
  if (o.card) { g.fillStyle = o.card; g.fillRect(hand[0] - 3, hand[1] - 9, 6.5, 9); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1; g.strokeRect(hand[0] - 3, hand[1] - 9, 6.5, 9); }
  g.restore();
  if (o.me) { g.fillStyle = '#ffd23f'; g.beginPath(); const ty = y - (68 + up) * s; g.moveTo(x - 5, ty - 7); g.lineTo(x + 5, ty - 7); g.lineTo(x, ty); g.fill(); }
}
export function topMan(g, x, y, o = {}) {
  const c1 = o.c1 || '#888', c2 = o.c2 || '#f2f2f2', t = o.t || 0, st = GFX.calm ? 0 : Math.sin(t * 11 + (o.ph || 0)) * 3.2, sk = o.skin || '#e0ac7e', bt = o.boot || '#15120f', hr = o.hair || (o.me ? '#1b1612' : '#3a2a1e');
  g.save(); g.translate(x, y); g.scale(o.sx || 1, o.sy || 1);
  if (o.night) { g.fillStyle = 'rgba(0,0,0,.09)'; for (const [dx, dy] of [[-6, -5], [6, -5], [-6, 6], [6, 6]]) { g.beginPath(); g.ellipse(dx, dy, 10, 6.5, Math.atan2(dy, dx), 0, 7); g.fill(); } g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(0, 1, 11, 8, 0, 0, 7); g.fill(); }   // gece dört projektör: dört soluk gölge
  else { g.beginPath(); g.ellipse(1.5, 4.5, 13, 9, 0, 0, 7); g.fillStyle = 'rgba(0,0,0,.28)'; g.fill(); }
  // kramponlar: adımla öne arkaya
  for (const [bx, by] of [[-4.2, st + 1], [4.2, -st + 1]]) { g.beginPath(); g.ellipse(bx, by, 2.8, 4.4, 0, 0, 7); g.fillStyle = bt; g.fill(); g.lineWidth = .8; g.strokeStyle = OL; g.stroke(); g.fillStyle = lum(bt) < 120 ? 'rgba(255,255,255,.6)' : 'rgba(0,0,0,.4)'; g.fillRect(bx - .5, by - 2.8, 1, 3.6); }
  // kollar: koşuda bacaklara ters sallanır; omuzdan çıkan kol ve el
  for (const [ax, ay] of [[-12.6, -st * .7], [12.6, st * .7]]) { g.beginPath(); g.ellipse(ax, ay + 1, 2.3, 3.8, 0, 0, 7); g.fillStyle = o.gk ? c1 : sk; g.fill(); g.lineWidth = .8; g.strokeStyle = OL; g.stroke(); g.beginPath(); g.ellipse(ax * .93, ay * .4 - .4, 2.9, 2.6, 0, 0, 7); g.fillStyle = c1; g.fill(); g.lineWidth = .8; g.stroke(); }
  // omuzlar ve sırt: forma deseni, ışık
  const sh = () => { g.beginPath(); g.moveTo(-11, -2); g.quadraticCurveTo(-11, -6.4, -6, -6.4); g.lineTo(6, -6.4); g.quadraticCurveTo(11, -6.4, 11, -2); g.lineTo(10, 4.6); g.quadraticCurveTo(9.4, 6.6, 6.5, 6.6); g.lineTo(-6.5, 6.6); g.quadraticCurveTo(-9.4, 6.6, -10, 4.6); g.closePath(); };
  g.save(); sh(); g.clip(); g.fillStyle = c1; g.fillRect(-12, -8, 24, 16); g.fillStyle = c2;
  const pat = o.gk ? 'duz' : o.pat || kitPat(c1, c2);
  if (pat === 'cubuk') { g.fillRect(-7, -8, 3.5, 16); g.fillRect(3.5, -8, 3.5, 16); } else if (pat === 'yatay') g.fillRect(-12, -1.5, 24, 3.6); else if (pat === 'yarim') g.fillRect(0, -8, 12, 16); else if (pat === 'capraz') { g.beginPath(); g.moveTo(-12, -8); g.lineTo(-6, -8); g.lineTo(12, 8); g.lineTo(6, 8); g.fill(); }
  const gr = g.createLinearGradient(0, -7, 0, 7); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = gr; g.fillRect(-12, -8, 24, 16);
  g.restore();
  sh(); g.lineWidth = 1.8; g.strokeStyle = o.me ? '#fff' : 'rgba(0,0,0,.65)'; g.stroke();
  // baş: öne çıkık; saç tepesi, kulaklar, ensede yaka
  g.strokeStyle = Math.abs(lum(c2) - lum(c1)) > 40 ? c2 : '#15120f'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, -1.2, 4.6, Math.PI * .15, Math.PI * .85); g.stroke();
  for (const ex of [-4.9, 4.9]) { g.beginPath(); g.ellipse(ex, -2.4, 1.2, 1.7, 0, 0, 7); g.fillStyle = sk; g.fill(); }
  g.beginPath(); g.ellipse(0, -3.2, 4.4, 5.2, 0, 0, 7); g.fillStyle = sk; g.fill(); g.lineWidth = .8; g.strokeStyle = OL; g.stroke();
  g.beginPath(); g.ellipse(0, -7.6, 1.1, .9, 0, 0, 7); g.fillStyle = mix(sk, '#000', .12); g.fill();   // burun ucu
  // saç modeli üstten: kel parlar, afro iri, uzun saç omuza iner, at kuyruğu ve topuz arkada
  const hs = o.hs ?? 0, hp = (ex, ey, rx, ry, a = 1) => { g.globalAlpha = a; g.beginPath(); g.ellipse(ex, ey, rx, ry, 0, 0, 7); g.fillStyle = hr; g.fill(); g.globalAlpha = 1; };
  if (hs === 5) { g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(-1, -2.6, 1.8, 1.2, 0, 0, 7); g.fill(); }
  else {
    if (hs === 3 || hs === 11) hp(0, -1, 5.6, 5.2); else if (hs === 4 || hs === 9 || hs === 10) hp(0, .4, 4.6, 5.8); else hp(0, -1.6, 4.2, 3.9, hs === 1 ? .78 : hs === 6 ? .3 : 1);
    if (hs === 11) { hp(-3.4, 3.6, 2.4, 2.4); hp(3.4, 3.6, 2.4, 2.4); }
    if (hs === 6) { g.fillStyle = hr; rr(g, -1.3, -5.4, 2.6, 9.4, 1.2); g.fill(); }
    if (hs === 7) { hp(0, 1.4, 2.2, 2.2); g.lineWidth = .6; g.strokeStyle = OL; g.stroke(); }
    if (hs === 8) { hp(0, 5.2, 1.5, 3.2); g.fillStyle = '#f2f2f2'; g.fillRect(-1.2, 2, 2.4, .9); }
    if (hs !== 3 && hs !== 11) { g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = .6; g.beginPath(); for (const a of [-1.2, -.4, .4, 1.2]) { g.moveTo(0, -1.2); g.lineTo(Math.sin(a) * 3.6, -1.2 - Math.cos(a) * 3.2); } g.stroke(); }
  }
  g.restore();
  if (o.me) { g.beginPath(); g.arc(x, y, 16, 0, 7); g.lineWidth = 2.5; g.strokeStyle = '#ffd23f'; g.stroke(); }
}

// ---------- maç ekranı tribün bandı ----------
export class StadView {
  constructor(cv, E) {
    this.cv = cv; this.g = cv.getContext('2d'); this.w = 360; this.h = 96; this.E = { ...ENV0, ...(E || {}) }; this.on = true; this.t = 0; this.last = performance.now();
    const dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = this.w * dpr; cv.height = this.h * dpr; this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const loop = () => { if (!this.on) return; const n = performance.now(), dt = Math.min(.06, (n - this.last) / 1000); if (dt < (GFX.low ? .09 : .03)) return; this.last = n; this.t += dt; if (this.E.flash > 0) this.E.flash = Math.max(0, this.E.flash - dt * .45); this.draw(); };
    this.raf = () => { loop(); if (this.on) requestAnimationFrame(this.raf); }; requestAnimationFrame(this.raf); this.iv = setInterval(loop, 120); this.draw();
  }
  draw() { const g = this.g, E = this.E; backdrop(g, 0, 0, this.w, this.h * 1.36, E, this.t); weather(g, this.w, this.h, E.wx, this.t); }
  cheer(v = 1) { this.E.flash = v; }
  stop() { this.on = false; clearInterval(this.iv); }
}

// ---------- soyunma odası: dolaplar, bank, taktik tahtası ----------
// o: { c1, c2, mood 'ht'|'win'|'loss', me: { skin, hair, boot }, board: [satırlar] }
export function lockerDraw(g, t, W, H, o) {
  g.fillStyle = '#1b1713'; g.fillRect(0, 0, W, H); g.fillStyle = '#14110e'; g.fillRect(0, H * .82, W, H * .18);
  const n = 6, lw = W / n, pat = kitPat(o.c1, o.c2), ht = o.mood === 'ht';
  for (let i = 0; i < n; i++) {
    const x = i * lw; g.fillStyle = i % 2 ? '#2a2520' : '#262119'; g.fillRect(x + 2, H * .08, lw - 4, H * .6); g.fillStyle = mix(o.c1, '#14110e', .45); g.fillRect(x + 2, H * .08, lw - 4, 6);
    if (!(ht && i < 2)) { g.fillStyle = '#0c0a09'; g.fillRect(x + lw / 2 - 1, H * .12, 2, H * .08); kitFill(g, x + lw / 2 - 12, H * .19, 24, 27, 5, o.c1, o.c2, pat); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + lw / 2 - 12, H * .19 + 21, 24, 6); }
  }
  g.fillStyle = '#5b4630'; g.fillRect(0, H * .7, W, 7); g.fillStyle = '#3a2a1e'; for (let x = 18; x < W; x += 72) g.fillRect(x, H * .7, 5, H * .13);
  if (ht) {   // taktik tahtası
    const bx = 8, by = H * .1, bw = lw * 2 - 14, bh = H * .52;
    g.fillStyle = '#e9e2d3'; g.fillRect(bx, by, bw, bh); g.strokeStyle = '#6b4a2c'; g.lineWidth = 3; g.strokeRect(bx, by, bw, bh);
    g.strokeStyle = '#1b1712'; g.lineWidth = 1.2; g.strokeRect(bx + 8, by + 8, bw - 16, bh * .44); g.beginPath(); g.moveTo(bx + bw / 2, by + 8); g.lineTo(bx + bw / 2, by + 8 + bh * .44); g.stroke();
    g.strokeStyle = '#ff6a2b'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(bx + 22, by + bh * .36); g.quadraticCurveTo(bx + bw * .5, by + 10, bx + bw - 26, by + bh * .22); g.stroke(); g.fillStyle = '#ff6a2b'; g.beginPath(); g.arc(bx + bw - 24, by + bh * .22, 3.4, 0, 7); g.fill();
    g.fillStyle = '#1b1712'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '700 10px Barlow, system-ui, sans-serif'; (o.board || []).slice(0, 3).forEach((ln, i) => g.fillText(ln, bx + 9, by + bh * .6 + i * 12.5, bw - 16));
    fig(g, lw * 2 + 14, H * .93, 1.15, { c1: '#23272e', c2: '#ff6a2b', pat: 'duz', hair: '#d8d2c8', pose: POSE.point(t) });
    [.5, .66, .82].forEach((fx, i) => fig(g, W * fx, H * .8, 1, { c1: o.c1, c2: o.c2, pose: POSE.sit(t + i), ...(i === 2 && o.me ? { skin: o.me.skin, hair: o.me.hair, hs: o.me.hs, boot: o.me.boot, me: 1 } : {}) }));
  } else if (o.mood === 'win') {
    [.14, .32, .5, .68, .86].forEach((fx, i) => fig(g, W * fx, H * .95, i === 2 ? 1.25 : 1.08, { c1: o.c1, c2: o.c2, joy: 1, hs: [0, 2, 0, 1, 3][i], pose: POSE.cheer(t + i * .7), ...(i === 2 && o.me ? { skin: o.me.skin, hair: o.me.hair, hs: o.me.hs, boot: o.me.boot } : {}) }));
    if (!GFX.low) for (let i = 0; i < 26; i++) { g.fillStyle = [o.c1, o.c2, '#ffd23f'][i % 3]; g.fillRect((i * 53.7 + Math.sin(t + i) * 9) % W, (i * 31.3 + t * 46) % H, 3.4, 5); }
  } else {
    [.2, .42, .64].forEach((fx, i) => fig(g, W * fx, H * .8, 1, { c1: o.c1, c2: o.c2, pose: POSE.sit(t * .4 + i, 1), ...(i === 1 && o.me ? { skin: o.me.skin, hair: o.me.hair, hs: o.me.hs, boot: o.me.boot } : {}) }));
    fig(g, W * .86, H * .95, 1.12, { c1: o.c1, c2: o.c2, back: true, pose: POSE.idle(t * .5, 1) });
    g.fillStyle = 'rgba(8,10,16,.34)'; g.fillRect(0, 0, W, H);
  }
}
// ---------- sakatlık: yerde oyuncu, sağlık ekibi, sedye ----------
export function injuryDraw(g, t, W, H, o) {
  const E = o.env || o;
  backdrop(g, 0, 0, W, H * .62, E, t);
  const [a, b] = turf(E); let gr = g.createLinearGradient(0, H * .42, 0, H); gr.addColorStop(0, b); gr.addColorStop(1, a); g.fillStyle = gr; g.fillRect(0, H * .42, W, H * .58); grass(g, 0, H * .42, W, H * .58);
  g.strokeStyle = '#a79b8e'; g.lineWidth = 3; g.beginPath(); g.moveTo(W * .7, H * .66); g.lineTo(W * .98, H * .66); g.moveTo(W * .7, H * .76); g.lineTo(W * .98, H * .76); g.stroke(); g.fillStyle = '#e9e2d3'; g.fillRect(W * .74, H * .66, W * .2, H * .1);   // sedye
  fig(g, W * .5, H * .86, 1.2, { wet: E.wx === 'yagmur', mud: E.wx === 'camur', c1: o.c1, c2: o.c2, skin: o.skin, hair: o.hair, hs: o.hs, boot: o.boot, pose: POSE.lie() });
  fig(g, W * .56, H * .93, 1.1, { c1: '#f2f2f2', c2: '#d63b3b', pat: 'duz', pose: POSE.ready(t * .5) });
  g.fillStyle = '#d63b3b'; g.fillRect(W * .64, H * .82, 22, 16); g.fillStyle = '#fff'; g.fillRect(W * .64 + 9, H * .82 + 3, 4, 10); g.fillRect(W * .64 + 6, H * .82 + 6, 10, 4);
  weather(g, W, H, E.wx, t, { tod: E.tod, gy: H * .42 });
}
