// Toprak Saha — maç anı mini oyunları (canvas)
// Oyun arayüzü: update(dt), after(dt), draw(g), down/move/up(x,y). Sonuç m.finish({out,...}).
// Parametreler: skill 0-1, speed 0-1, oppQ 0-1 (rakip kalitesi), hard ~1 (yorgunluk/moral çarpanı), cu/co forma renkleri
import { tt } from './i18n.js';
import { sfx } from './sfx.js';
import { boardAds, boardLogo } from './gelir.js';
import { backdrop, weather, turf, patches, lineSet, fig, topMan, POSE, ENV0, GFX, ball, grass } from './scene.js';

const W = 360, H = 460;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const hyp = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function randn() { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); }

const OUT = {
  gol: [tt('GOL!'), 1], kurtaris: [tt('KALECİ ÇIKARDI'), 0], direk: [tt('DİREK!'), 0], aut: [tt('DIŞARI'), 0], baraj: [tt('BARAJDA'), 0], blok: [tt('SAVUNMADA'), 0], gec: [tt('GEÇ KALDIN'), 0], iska: [tt('ISKA'), 0],
  ok: [tt('PAS YERİNDE'), 1], kesildi: [tt('ARAYA GİRDİLER'), 0], bos: [tt('PAS BOŞA'), 0],
  gecti: [tt('GEÇTİN!'), 1], kaptirdi: [tt('TOPU KAPTIRDIN'), 0],
  kapildi: [tt('TOPU KAPTIN'), 1], gecildi: [tt('RAKİP GEÇTİ'), 0], faul: [tt('FAUL'), 0],
  kurtardi: [tt('KURTARDIN!'), 1], yedi: [tt('GOL OLDU'), 0],
  kacti: [tt('ARKAYA SARKTIN!'), 1], ofsayt: [tt('OFSAYT'), 0],
  bloke: [tt('BLOKE ETTİN!'), 1], acik: [tt('ŞUT ÇIKTI'), 0],
};
// [başlık, ipucu 1, ipucu 2, hareket animasyonu]
export const INTRO = {
  sut: [tt('ŞUT'), tt('Kaleye doğru kaydır. Hızlı kaydır: sert.'), tt('Sol alttaki topta vuruş noktasını seç.'), 'swipe'],
  kafa: [tt('KAFA'), tt('Top başına geldiği an kaydır.'), tt('Halka kapanınca vur.'), 'swipe'],
  vole: [tt('VOLE'), tt('Top yere inmeden kaydır.'), tt('Halka kapanınca vur. Sert gider.'), 'swipe'],
  rovesata: [tt('RÖVEŞATA'), tt('Tam anında kaydır.'), tt('Zor ama tutarsa stat yıkılır.'), 'swipe'],
  orta: [tt('ORTA'), tt('Koşan arkadaşının varacağı yere dokun.'), tt('Kaleciye yakın atma.'), 'tap'],
  korner: [tt('KORNER'), tt('Ceza sahasında bir nokta seç.'), tt('Koşuyu önceden gör.'), 'tap'],
  frikik: [tt('FRİKİK'), tt('Topun yanına vur: falso alır.'), tt('Uçarken parmağını kaydır: top döner.'), 'swipe'],
  penalti: [tt('PENALTI'), tt('Köşene doğru kaydır.'), '', 'swipe'],
  pas: [tt('PAS'), tt('Koşan arkadaşının önüne dokun.'), tt('Araya girmesinler.'), 'tap'],
  calim: [tt('ÇALIM'), tt('Soldaki analogla koş.'), tt('Kırmızı hattan çık. ÇALIM: ani sıçrama.'), 'drag'],
  savunma: [tt('SAVUNMA'), tt('Soldaki analogla önünü kes.'), tt('Halka yeşilken KAY tuşuna bas.'), 'drag'],
  kurtaris: [tt('KURTARIŞ'), tt('Analogla kay ya da kaleye dokunup atıl.'), tt('Şuttan önce sarı çizgi yönü gösterir.'), 'drag'],
  duvar: [tt('FRİKİK'), tt('Analogla kay, top gelince UZAN.'), tt('Kurduğun baraj vuruşun yönünü belirler.'), 'drag'],
  penkurtar: [tt('PENALTI'), tt('Bekle, köşeye kay, UZAN ile atıl.'), tt('Erken oynarsan boş köşe kalır.'), 'drag'],
  kosu: [tt('KOŞU'), tt('Pas çıktıktan sonra, imleç yeşile girince dokun.'), tt('Erken koşarsan ofsayt, geç kalırsan top kaçar.'), 'tap'],
  cikis: [tt('YAN TOP'), tt('Top geldiğinde, imleç yeşile girince dokun.'), tt('Erken çıkarsan kale boş kalır.'), 'tap'],
  ribaund: [tt('DÖNEN TOP'), tt('Savunmadan önce topa dokun.'), tt('Ne kadar çabuk, o kadar net.'), 'tap'],
  markaj: [tt('MARKAJ'), tt('Soldaki analogla adamının dibinde kal.'), tt('Halka yeşilken süre sayılır. PRES: kısa hamle.'), 'drag'],
  birebir: [tt('BİRE BİR'), tt('Analogla forvetle kale arasında dur.'), tt('Halka yeşilken KAPAN. Erken çıkarsan aşırtır.'), 'drag'],
  blok: [tt('ŞUT BLOKU'), tt('Analogla kesik çizginin üstüne gir.'), tt('ŞUT yazısı çıkınca BLOK ile ayağını uzat.'), 'drag'],
  kesme: [tt('PAS ARASI'), tt('Kesik çizgi pasın gideceği yeri gösterir.'), tt('Top yoldayken üstüne dokun.'), 'tap'],
  verkac: [tt('VER-KAÇ'), tt('Çizgi yeşilken arkadaşına dokun.'), tt('Dönüşte sen ve top çemberde buluşunca dokun.'), 'tap'],
  kpas: [tt('KALE ÖNÜ'), tt('Yol yeşilken koşan arkadaşına dokun.'), tt('Kaleye dokunursan kendin vurursun.'), 'tap'],
  asirtma: [tt('AŞIRTMA'), tt('Kaleci üstüne çıksın, bekle.'), tt('Güç çubuğu yeşildeyken dokun.'), 'tap'],
  degaj: [tt('DEGAJ'), tt('Arkadaşına bas ve basılı tut.'), tt('Sarı nokta halkaya girince bırak.'), 'tap'],
  refleks: [tt('REFLEKS'), tt('Şut çıkınca topun gittiği tarafa dokun.'), tt('Top sekebilir. Erken atlarsan ters köşe.'), 'tap'],
  supurme: [tt('SÜPÜRME'), tt('Analogla topa forvetten önce koş.'), tt('Top halkana girince VUR.'), 'drag'],
  ofsayt: [tt('OFSAYT'), tt('Pasör vurmadan hemen önce dokun: hat çıkar.'), tt('Erken çıkarsan forvet bekler, geç kalırsan kaçar.'), 'tap'],
  uzaklastir: [tt('ÇİZGİDEN ÇIKAR'), tt('Analogla topa koş, kale çizgisini geçmeden.'), tt('Top halkana girince VUR.'), 'drag'],
  havatop: [tt('HAVA TOPU'), tt('Analogla gölgenin üstüne git.'), tt('Halka yeşilken ATLA.'), 'drag'],
  diyagonal: [tt('KANAT DEĞİŞTİR'), tt('Parmağını kaydır: yön ve uzunluk.'), tt('Top kanattaki arkadaşının halkasına düşsün.'), 'swipe'],
  koruma: [tt('TOP SAKLA'), tt('Analogla topu rakibin uzağında tut.'), tt('Sıkışınca DÖN.'), 'drag'],
  geri: [tt('GERİ ÇEVİR'), tt('Çizgiye indin. Yol yeşilken arkadaşına dokun.'), tt('Savunmacı yolu kapatmasın.'), 'tap'],
  hiz: [tt('HIZ DÜELLOSU'), tt('Ekrana hızlı hızlı dokun.'), tt('Topa rakipten önce var.'), 'tap'],
  sirt: [tt('SIRTI DÖNÜK'), tt('İbre kaydıkça karşı tarafa dokun.'), tt('İbreyi yeşilde tut, topu sakla.'), 'tap'],
  pres: [tt('ÖNDE BASKI'), tt('Analogla stopere yaklaş.'), tt('Topu açtığında (halka yeşil) KAP.'), 'drag'],
};

// ---------- çizim ----------
// Sahne durumu: ortam (stadyum kademesi, saat, hava), benim ve rakibin forması. Mini.play doldurur.
let EV = { ...ENV0 }, ME = { c1: '#ff6a2b', c2: '#f2f2f2' }, OP = { c1: '#5a6470', c2: '#1b1b1b' }, GY = 0;   // GY: son çizilen sahnede zeminin başladığı y (hava efektleri için)
// Havaya göre oyuncu görünümü: gece projektör gölgeleri, yağmurda ıslak, karda nefes buharı, sıcakta ter
const wxLook = () => ({ night: EV.tod !== 'gun', wet: EV.wx === 'yagmur', breath: EV.wx === 'kar', sweat: EV.wx === 'sicak' });
const clk = () => performance.now() / 1000;
const OKC = () => (GFX.cb ? '#4aa3ff' : '#5dff9e'), BADC = () => (GFX.cb ? '#ffb000' : '#ff4d4d');   // iyi/kötü işaret renkleri (renk körü paletinde mavi/turuncu)
const kitOf = col => (col === ME.c1 ? ME : col === '#ffd23f' ? { c1: '#ffd23f', c2: '#15120f', gk: 1 } : OP);
function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
function text(g, s, x, y, size = 13, col = 'rgba(255,255,255,.85)', w = 600) { g.font = `${w} ${size}px Barlow, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); }
function head(g, s, x, y, size, col) { g.font = `900 ${size}px "Big Shoulders Display", "Arial Narrow", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); }
function timer(g, f) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, W, 6); g.fillStyle = f < .3 ? BADC() : '#ffd23f'; g.fillRect(0, 0, W * clamp(f, 0, 1), 6); }

function pitch(g) {
  const [a, b] = turf(EV);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, i * H / 8, W, H / 8 + 1); }
  if (EV.tier >= 3) { g.fillStyle = 'rgba(255,255,255,.025)'; for (let i = 0; i < 6; i += 2) g.fillRect(i * W / 6, 0, W / 6, H); }   // çapraz biçilmiş çim
  grass(g, 0, 0, W, H); patches(g, 0, 0, W, H, EV, clk(), true); GY = 0;
  if (EV.tod === 'gun' && EV.tier >= 3 && EV.wx !== 'yagmur' && EV.wx !== 'kar') { g.fillStyle = 'rgba(10,20,30,.13)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, H * .2); g.lineTo(0, H * .1); g.fill(); }   // gündüz tribünün gölgesi sahaya düşer
  lineSet(g, EV); g.lineWidth = 2; g.strokeRect(8, 8, W - 16, H - 16);
  g.beginPath(); g.arc(W / 2, H / 2, 46, 0, 7); g.moveTo(8, H / 2); g.lineTo(W - 8, H / 2);
  g.moveTo(15, 8); g.arc(8, 8, 7, 0, Math.PI / 2); g.moveTo(W - 8, 15); g.arc(W - 8, 8, 7, Math.PI / 2, Math.PI); g.moveTo(8, H - 15); g.arc(8, H - 8, 7, -Math.PI / 2, 0); g.moveTo(W - 15, H - 8); g.arc(W - 8, H - 8, 7, Math.PI, Math.PI * 1.5); g.stroke();
  g.setLineDash([]); g.beginPath(); g.arc(W / 2, H / 2, 3, 0, 7); g.fillStyle = g.strokeStyle; g.fill();
  const vg = g.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .78); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  // saha kenarı: reklam panosu ve ilk sıra seyirci (kademeye göre)
  if (EV.tier >= 2) { g.fillStyle = EV.c1; g.globalAlpha = .5; g.fillRect(0, 0, W, 4); g.fillRect(0, H - 4, W, 4); g.globalAlpha = 1; }
}
function man(g, x, y, col, me, sx = 1, sy = 1) {
  const k = kitOf(col), mine = k === ME;
  topMan(g, x, y, { c1: k.c1, c2: k.c2, gk: k.gk, me, sx, sy, t: clk(), ph: (x + y) * .2, night: EV.tod !== 'gun', skin: mine && me ? ME.skin : undefined, hair: mine && me ? ME.hair : undefined, hs: mine && me ? ME.hs : undefined, boot: mine && me ? ME.boot : undefined });
}
function ballD(g, x, y, r = 6) { ball(g, x, y, r, (x * .9 + y * .7) / Math.max(r, 4), EV.wx === 'kar'); }   // dönüş konumdan: yuvarlanan top döner
function trailD(g, tr) { for (let i = 0; i < tr.length; i++) { const p = tr[i]; g.beginPath(); g.arc(p.x, p.y, (p.r || 5) * (i / tr.length), 0, 7); g.fillStyle = `rgba(255,255,255,${(i / tr.length) * .28})`; g.fill(); } }
function pushTrail(tr, x, y, r, max = 9) { tr.push({ x, y, r }); if (tr.length > max) tr.shift(); }

export const GOAL = { gx: 70, gy: 92, gw: 220, gh: 92 };
function mkCrowd(o) { const a = []; for (let i = 0; i < 170; i++) a.push({ x: (i * 37.7) % W, y: 16 + ((i * 53.3) % 58), c: [o.co, '#e9e2d3', '#2b2a28', o.co, '#55504a'][i % 5], p: i * 1.7 }); return a; }
function stadium(g, t, crowd, net, bare) {
  const { gx, gy, gw, gh } = GOAL, gb = gy + gh;
  backdrop(g, 0, 0, W, gb * 1.36, EV, t);
  if (EV.tier >= 2) {   // reklam panosu
    g.fillStyle = '#14110e'; g.fillRect(0, gb - 15, W, 15); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(0, gb - 15, W, 1); g.fillStyle = 'rgba(255,255,255,.04)'; for (let x = 0; x < W; x += 3) g.fillRect(x, gb - 14, 1, 13);
    g.font = '900 10px "Big Shoulders Display", "Arial Narrow", sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = EV.tier >= 4 ? '#f5efe4' : '#ff6a2b';
    // LED pano gerçekteki gibi döner: önce logo, sonra yazı; her biri birkaç saniye kalır, yukarı kayarak değişir
    const ads = (EV.ads && EV.ads.length ? EV.ads : boardAds()).filter(a => a[0] !== '@' || boardLogo(a.slice(1))), col = g.fillStyle, per = 3.4, ph = Math.floor(t / per), k = (t % per) / per;
    const drawAd = (a, dy) => { const lg = a[0] === '@'; for (let x = 14; x < W; x += lg ? 96 : 236) { if (lg) logoI(g, x, gb - 7.5 + dy, 11, col, a.slice(1)); else { g.fillStyle = col; g.fillText(a, x, gb - 7 + dy); } } };
    g.save(); g.beginPath(); g.rect(0, gb - 15, W, 15); g.clip();
    if (GFX.calm) { for (let x = 14, i = 0; x < W; i++) { const a = ads[i % ads.length]; if (a[0] === '@') { logoI(g, x, gb - 7.5, 11, col, a.slice(1)); x += 96; } else { g.fillStyle = col; g.fillText(a, x, gb - 7); x += 236; } } }
    else { const sl = k > .88 ? (k - .88) / .12 : 0; drawAd(ads[ph % ads.length], -15 * sl); if (sl) drawAd(ads[(ph + 1) % ads.length], 15 * (1 - sl)); }
    g.restore();
  } else {   // mahalle sahası: tel örgüye asılı bez afiş
    g.fillStyle = '#efe7d6'; g.fillRect(W / 2 - 96, gb - 36, 192, 15); g.font = '900 9px "Big Shoulders Display", "Arial Narrow", sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; logoI(g, W / 2 - 90, gb - 28.5, 10, '#1b1712'); g.font = '900 9px "Big Shoulders Display", "Arial Narrow", sans-serif'; g.textAlign = 'left'; g.fillStyle = '#1b1712'; g.fillText(tt('BURAYA REKLAM VEREBİLİRSİNİZ'), W / 2 - 42, gb - 28, 132);
  }
  const [ta, tb] = turf(EV); let gr = g.createLinearGradient(0, gb, 0, H); gr.addColorStop(0, tb); gr.addColorStop(1, ta);
  g.fillStyle = gr; g.fillRect(0, gb, W, H - gb);
  g.fillStyle = EV.tier >= 3 ? 'rgba(255,255,255,.055)' : 'rgba(255,255,255,.03)';
  for (let i = 0; i < 10; i += 2) { const y0 = gb + (H - gb) * Math.pow(i / 10, 1.5), y1 = gb + (H - gb) * Math.pow((i + 1) / 10, 1.5); g.fillRect(0, y0, W, y1 - y0); }
  grass(g, 0, gb, W, H - gb); patches(g, 0, gb, W, H - gb, EV, t); GY = gb;
  if (EV.tod === 'gun' && EV.tier >= 3 && EV.wx !== 'yagmur' && EV.wx !== 'kar') { g.fillStyle = 'rgba(10,20,30,.15)'; g.beginPath(); g.moveTo(0, gb); g.lineTo(W, gb); g.lineTo(W, gb + (H - gb) * .3); g.lineTo(0, gb + (H - gb) * .16); g.fill(); }   // tribünün gölgesi
  if (EV.tier <= 3) { g.fillStyle = EV.tier === 1 ? 'rgba(90,62,34,.35)' : 'rgba(120,96,56,.3)'; g.beginPath(); g.ellipse(W / 2, gb + 16, gw * .34, 18, 0, 0, 7); g.fill(); }
  gr = g.createLinearGradient(0, gb, 0, gb + 9); gr.addColorStop(0, 'rgba(0,0,0,.38)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, gb, W, 9);
  if (EV.tier >= 3) for (const [px, i] of [[14, 0], [38, 1], [W - 38, 2], [W - 14, 3]]) photog(g, px, gb - 1, i, EV.flash);   // çizginin gerisinde, pano önünde
  lineSet(g, EV); g.lineWidth = 2; g.beginPath();
  g.moveTo(0, gb); g.lineTo(W, gb); g.moveTo(gx - 26, gb); g.lineTo(gx - 70, gb + 46); g.lineTo(gx + gw + 70, gb + 46); g.lineTo(gx + gw + 26, gb);
  g.moveTo(18, gb); g.lineTo(-40, gb + 150); g.moveTo(W - 18, gb); g.lineTo(W + 40, gb + 150); g.stroke(); g.setLineDash([]);
  if (bare) return;   // kaleci gözü: ağ ve direkler arkada kalır
  // ağ: gol olunca vuruş noktasından dalgalanır
  const dp = 11, bx0 = gx + dp, bx1 = gx + gw - dp, by0 = gy + dp, by1 = gb - 13;   // arka ağın köşeleri: uzakta, dar ve yüksek
  g.fillStyle = 'rgba(0,0,0,.26)'; g.fillRect(gx, gy, gw, gh);
  g.fillStyle = 'rgba(255,255,255,.05)'; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + gw, gy); g.lineTo(bx1, by0); g.lineTo(bx0, by0); g.fill();
  const off = (x, y) => { if (!net) return [x, y]; const d = Math.hypot(x - net.x, y - net.y), a = Math.exp(-d / 46) * Math.exp(-net.t * 2.4) * 12 * Math.cos(net.t * 15 - d / 9); return [x + (x - net.x) / (d + 1) * a * .3, y - a]; };
  g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1; g.beginPath();
  for (let x = bx0; x <= bx1 + .1; x += 10) for (let y = by0, i = 0; y <= by1 + .1; y += 10.5, i++) { const [px, py] = off(x, y); if (i) g.lineTo(px, py); else g.moveTo(px, py); }
  for (let y = by0; y <= by1 + .1; y += 10.5) for (let x = bx0, i = 0; x <= bx1 + .1; x += 10, i++) { const [px, py] = off(x, y); if (i) g.lineTo(px, py); else g.moveTo(px, py); }
  g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.14)'; g.beginPath();   // yan ve üst ağlar
  for (let u = 0; u <= 1.001; u += .125) { g.moveTo(gx, gy + gh * u); g.lineTo(bx0, by0 + (by1 - by0) * u); g.moveTo(gx + gw, gy + gh * u); g.lineTo(bx1, by0 + (by1 - by0) * u); }
  for (let u = 0; u <= 1.001; u += 1 / 3) { g.moveTo(gx + dp * u, gy + dp * u); g.lineTo(gx + dp * u, gb - 13 * u); g.moveTo(gx + gw - dp * u, gy + dp * u); g.lineTo(gx + gw - dp * u, gb - 13 * u); }
  for (let x = gx; x <= gx + gw + .1; x += 20) { g.moveTo(x, gy); g.lineTo(bx0 + (x - gx) / gw * (bx1 - bx0), by0); }
  g.stroke();
  g.strokeStyle = 'rgba(210,210,210,.55)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(bx0, by1); g.lineTo(bx0, by0); g.lineTo(bx1, by0); g.lineTo(bx1, by1); g.lineTo(bx0, by1); g.stroke();
  for (const px of [gx, gx + gw]) { g.beginPath(); g.ellipse(px + 2, gb + 2, 7, 2.2, 0, 0, 7); g.fillStyle = 'rgba(0,0,0,.3)'; g.fill(); }
  g.strokeStyle = '#f6f6f6'; g.lineWidth = 5; g.lineJoin = 'round'; g.lineCap = 'round';
  g.beginPath(); g.moveTo(gx, gb); g.lineTo(gx, gy); g.lineTo(gx + gw, gy); g.lineTo(gx + gw, gb); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(gx + 1.6, gb); g.lineTo(gx + 1.6, gy + 1.6); g.lineTo(gx + gw - 1.6, gy + 1.6); g.moveTo(gx + gw + 1.6, gy); g.lineTo(gx + gw + 1.6, gb); g.stroke();
}
// Kale arkası fotoğrafçı: diz çökmüş, renkli yelek, bize bakan uzun objektif; golde flaş patlar
function photog(g, x, y, i, fl) {
  const d = i % 2 ? 1 : -1, sk = ['#f3cfa6', '#c08a5c', '#e0ac7e', '#8d5a3b'][i];
  g.save(); g.translate(x, y); g.scale(1.6, 1.6);
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(0, 0, 7, 1.6, 0, 0, 7); g.fill();
  g.fillStyle = '#23262b'; rr(g, -5, -4.4, 10, 4.4, 1.6); g.fill();   // dizler
  g.fillStyle = i < 2 ? '#ff7a2b' : '#c9ff3a'; g.beginPath(); g.moveTo(-4.6, -4); g.lineTo(4.6, -4); g.lineTo(4, -12); g.lineTo(-4, -12); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = .5; g.stroke();
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-3, -8.6, 6, 1.8);   // yelekteki bant
  g.fillStyle = sk; g.beginPath(); g.arc(0, -14.6, 2.6, 0, 7); g.fill();
  g.fillStyle = '#1b1712'; g.beginPath(); g.arc(0, -15.2, 2.7, Math.PI, 0); g.fill(); g.fillRect(-3.2, -15.4, 6.4, .8);   // şapka
  g.fillStyle = '#121316'; g.fillRect(d * 1.2 - 2.4, -15.8, 4.8, 3.6);   // makine gövdesi
  const lx = d * 1.2, ly = -12; g.fillStyle = '#e9e6df'; g.beginPath(); g.arc(lx, ly, 2.5, 0, 7); g.fill(); g.fillStyle = '#0b0d10'; g.beginPath(); g.arc(lx, ly, 1.6, 0, 7); g.fill(); g.fillStyle = 'rgba(140,180,255,.7)'; g.fillRect(lx - .9, ly - 1, .8, .8);   // objektif camı
  g.fillStyle = '#8a857c'; g.fillRect(lx - .35, ly + 2.4, .7, 7.6);   // monopod
  if (fl > .3 && Math.sin(performance.now() / 70 + i * 2.3) > .7) { g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(lx, ly, 3.4, 0, 7); g.fill(); g.fillRect(lx - 7, ly - .4, 14, .8); g.fillRect(lx - .4, ly - 7, .8, 14); }
  g.restore();
}
// Pano logosu: sponsorun logosu resim olarak çizilir (oran korunur); resim yoksa hiçbir şey çizilmez
function logoI(g, x, y, h, col, k) { const im = k ? boardLogo(k) : null; if (!im) return 0; const w = h * im.naturalWidth / im.naturalHeight; g.drawImage(im, x, y - h / 2, w, h); return w; }
function keeperD(g, x, base, col, lean, up = 0) {
  const mine = col === ME.c1, d = clamp(lean / 70, -1, 1);
  fig(g, x, base, 1, { ...wxLook(), c1: mine ? '#ffd23f' : col, c2: '#15120f', gk: 1, pat: 'duz', skin: mine ? ME.skin : undefined, hair: mine ? ME.hair : undefined, hs: mine ? ME.hs : 1, mud: EV.wx === 'camur',
    pose: Math.abs(lean) > 5 || up > 2 ? POSE.dive(d, 1, up) : POSE.ready(clk()) });
}
// Önden ya da arkadan oyuncu: ekranın altındakiler kameraya sırtı dönük durur; fr verilirse yön sabit (true: yüzü bize dönük)
function figure(g, x, y, col, s = 1, pose, fr) {
  const k = kitOf(col), mine = k === ME;
  fig(g, x, y, s, { ...wxLook(), c1: k.c1, c2: k.c2, back: fr == null ? y > 250 : !fr, num: mine ? ME.num : '', skin: mine ? ME.skin : undefined, hair: mine ? ME.hair : undefined, hs: mine ? ME.hs : undefined, long: mine && ME.long, boot: mine ? ME.boot : undefined, mud: EV.wx === 'camur', pose: pose || POSE.idle(clk() + x * .03, mine && ME.tired ? 1 : 0) });
}
// Kale arkası tekrar: gol olunca aynı vuruş filenin içinden görünür
function netCam(g, k, c, t) {
  backdrop(g, 0, 0, W, H * .62, { ...EV, flash: Math.max(EV.flash, .6) }, t);
  const [ta, tb] = turf(EV); let gr = g.createLinearGradient(0, H * .45, 0, H); gr.addColorStop(0, tb); gr.addColorStop(1, ta); g.fillStyle = gr; g.fillRect(0, H * .45, W, H * .55); grass(g, 0, H * .45, W, H * .55); patches(g, 0, H * .45, W, H * .55, EV, t); GY = H * .45;
  lineSet(g, EV); g.lineWidth = 2; g.beginPath(); g.moveTo(40, H); g.lineTo(110, H * .52); g.lineTo(250, H * .52); g.lineTo(320, H); g.moveTo(0, H * .52); g.lineTo(W, H * .52); g.stroke(); g.setLineDash([]);
  const X = W / 2 - (c.tx - 180) * 1.45, Y = 70 + (c.ty - 92) / 92 * 290, u = clamp(k / .5, 0, 1), sx = W / 2 - (c.fx - 180) * .4;
  fig(g, sx, H * .57, .5, { ...wxLook(), c1: ME.c1, c2: ME.c2, skin: ME.skin, hair: ME.hair, hs: ME.hs, boot: ME.boot, joy: k >= .5, pose: k < .5 ? POSE.kick(.4 + u * .6) : POSE.cheer(t) });
  const kxs = W / 2 - (c.kx - 180) * 1.3, dir = Math.sign(X - kxs) || 1;
  fig(g, kxs + dir * u * 34, H * .93, 1.9, { ...wxLook(), c1: '#ffd23f', c2: '#15120f', gk: 1, hs: 1, back: true, pose: POSE.dive(dir, u * .9, u * 8) });
  const bx = lerp(sx, X, u), by = lerp(H * .55, Y, u) - Math.sin(u * Math.PI) * 30, br = lerp(2.5, 21, u * u), hit = k > .5 ? k - .5 : -1;
  ballD(g, bx, by + (hit > 0 ? Math.min(60, hit * 120) : 0), br);
  // file: önde, vuruş noktasından dalgalanır
  const off = (x, y) => { if (hit < 0) return [x, y]; const d = Math.hypot(x - X, y - Y), a = Math.exp(-d / 70) * Math.exp(-hit * 4) * 22 * Math.cos(hit * 16 - d / 12); return [x + (x - X) / (d + 1) * a * .4, y + (y - Y) / (d + 1) * a * .4]; };
  g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.2; g.beginPath();
  for (let x = 0; x <= W; x += 20) for (let y = 30, i = 0; y <= H; y += 20, i++) { const [px, py] = off(x, y); if (i) g.lineTo(px, py); else g.moveTo(px, py); }
  for (let y = 30; y <= H; y += 20) for (let x = 0, i = 0; x <= W; x += 20, i++) { const [px, py] = off(x, y); if (i) g.lineTo(px, py); else g.moveTo(px, py); }
  g.stroke();
  g.strokeStyle = '#f6f6f6'; g.lineWidth = 9; g.beginPath(); g.moveTo(4, H); g.lineTo(4, 30); g.lineTo(W - 4, 30); g.lineTo(W - 4, H); g.stroke();
  g.save(); g.transform(1, 0, -.18, 1, 0, 0); g.fillStyle = '#ffd23f'; g.fillRect(16, 44, 112, 22); g.restore(); head(g, tt('KALE ARKASI'), 68, 56, 14, '#14110e');
}

// ---------- şut / kafa / frikik / penaltı ----------
// Yön = kaydırma yönü. Sertlik = kaydırma hızı. Yükseklik ve falso = topa vurduğun nokta (sol alttaki top).
// Uçuş sırasında parmağı sağa sola kaydırmak topa ek falso verir. 'sut' anında top koşu hâlindedir.
function shotGame(m, o) {
  const { gx, gy, gw, gh } = GOAL, gb = gy + gh, v = o.variant, pk = o.pk || {}, crowd = mkCrowd(o), trail = [], V = o.vr || {};   // V: maça özel çeşitleme (t süre, sp rakip hızı, acc isabet, n fazladan savunmacı, side dar açı)
  const run = v === 'sut';
  // havadan gelen toplar: win zamanlama payı, hy vuruş yüksekliği, sg isabet çarpanı, hN topun gideceği yükseklik
  const AIR = { kafa: { win: pk.hava ? .34 : .24, hy: 318, sg: 1.5, hN: .1, rd: 0 }, vole: { win: .2, hy: 352, sg: 1.55, hN: .02, rd: .02 }, rovesata: { win: .13, hy: 330, sg: 2.1, hN: .4, rd: .08 } }[v];
  const ball = { x: 180 + (run ? (V.side ? (Math.random() < .5 ? -1 : 1) * rnd(96, 122) : rnd(-46, 46)) : 0), y: run ? 428 : 392 };
  const hit = { x: 0, y: .25 };                 // vuruş noktası: y -1 topun üstü (yerden) … +1 topun altı (havadan), x yan (falso)
  const HW = { x: 46, y: 412, r: 30 };          // vuruş noktası göstergesi
  let phase = AIR ? 'cross' : 'aim', t = 0, tl = (run ? 4.6 : 7) * (V.t || 1), kx = 180, sw = null, sh = null, net = null, bp = null, bv = null, hold = false, lastX = null;
  const tl0 = tl, ks = (1.1 + o.oppQ * 1.1) * o.hard * (V.sp || 1), kAmp = v === 'penalti' ? 8 : 56;
  const fakeSide = V.fake ? (Math.random() < .5 ? -1 : 1) : 0;   // duraksayınca kaleci bir yana kayar
  const defs = [];
  if (run && !o.bonus && !(V.n < 0) && (o.oppQ > .4 || V.n > 0)) defs.push({ x: rnd(100, 260), y: 258, vx: (Math.random() < .5 ? -1 : 1) * (44 + o.oppQ * 46) * o.hard });
  if (run && !o.bonus && V.n > 0) defs.push({ x: rnd(90, 270), y: 300, vx: (Math.random() < .5 ? -1 : 1) * (38 + o.oppQ * 40) * o.hard });
  const wall = v === 'frikik' ? { x: 180 + rnd(-38, 38) - (pk.frikik ? 32 : 40), w: pk.frikik ? 64 : 80, y: 270 } : null;
  const cr = AIR ? { x0: Math.random() < .5 ? -10 : 370, T: rnd(1.2, 1.6) / o.hard, hx: 180, hy: AIR.hy, win: AIR.win } : null;
  if (cr) { ball.x = cr.x0; ball.y = 250; }
  const sigma0 = (20 - o.skill * 14) * o.hard * (v === 'frikik' ? (pk.frikik ? 1.05 : 1.45) : v === 'penalti' ? .6 : 1) * (pk.plase ? .8 : 1) * (V.acc || 1);
  const org = () => (cr ? { x: cr.hx, y: cr.hy } : ball);
  const far = () => clamp((org().y - gb) / 208, .5, 1.2);            // kaleye uzaklık (1 = başlangıç mesafesi)
  const rush = () => (run ? Math.max(V.rushy ? .62 : 0, clamp((428 - ball.y) / 110, 0, 1)) : 0);   // kalecinin açı kapatması
  const spOf = (L, dur) => clamp((L / Math.max(.04, dur) - 300) / 1000, 0, 1);
  const kind = spN => (spN < .35 && hit.y > .55 ? 'AŞIRTMA' : spN < .4 ? 'PLASE' : spN > .7 ? tt('SERT ŞUT') : tt('ŞUT'));

  function aim(dx, dy, spN) {
    const q = org(), hy = cr ? AIR.hN : hit.y;
    const hN = clamp(.1 + (hy + 1) / 2 * .78 + spN * (hy > .3 ? .2 : .06), .04, 1.3);   // 1'in üstü: üstten dışarı
    const ty = gb - 4 - hN * (gh - 4);
    return { tx: clamp(q.x + dx / Math.max(20, -dy) * (q.y - ty), 8, 352), ty, hN };
  }
  function posAt(p) {
    return { x: lerp(sh.from.x, sh.tx, p) + Math.sin(p * Math.PI) * sh.curve, y: lerp(sh.from.y, sh.ty, p) - Math.sin(p * Math.PI) * (12 + (gb - sh.ty) * .22), sy: lerp(Math.max(sh.from.y, 372), gb, p), r: 13 - 7.5 * p };
  }
  function end(res, b) {
    phase = 'end'; bp = { x: b.x, y: b.y, r: b.r || 6 }; bv = { x: 0, y: 0 };
    if (res === 'gol') { m.cam = { fx: sh.from.x, tx: sh.tx, ty: sh.ty, kx }; net = { x: sh.tx, y: sh.ty, t: 0 }; bv = { x: 0, y: 26 }; m.burst(sh.tx, sh.ty, 30, ['#fff', o.cu, '#ffd23f'], 200); m.shake(10); m.flash(.55); sfx.net(); sfx.goal(); }
    else if (res === 'kurtaris') { bv = { x: (b.x < kx ? -1 : 1) * 150, y: -60 }; m.burst(b.x, b.y, 12, ['#fff', '#ffd23f'], 130); m.shake(6); sfx.save(); sfx.ooh(); }
    else if (res === 'direk') { bv = { x: (b.x < 180 ? 1 : -1) * 90, y: 170 }; m.burst(b.x, b.y, 8, ['#fff'], 110); m.shake(8); sfx.post(); sfx.ooh(); }
    else if (res === 'blok' || res === 'baraj') { bv = { x: rnd(-60, 60), y: 150 }; m.burst(b.x, b.y, 8, ['#fff'], 100); m.shake(4); sfx.save(); }
    else if (res === 'aut') { bv = { x: (sh.tx - sh.from.x) * .8, y: -150 }; sfx.ooh(); }
    else sfx.ooh();
    m.finish({ out: res, parry: !!(sh && sh.parry) });
  }
  function release(s) {
    const dx = s.x - s.x0, dy = s.y - s.y0, L = Math.hypot(dx, dy), spN = spOf(L, t - s.t0);
    let q = 1;
    if (cr) { q = 1 - Math.abs(t - cr.T) / cr.win; if (q <= 0) return end('iska', { x: ball.x, y: ball.y, r: 10 }); }
    const a = aim(dx, dy, spN), kd = kind(spN);
    const sg = sigma0 * (.75 + spN * .75) * (.7 + far() * .5) * (kd === 'PLASE' ? .75 : 1) * (cr ? AIR.sg + (1 - q) * 1.6 : 1);
    const tx = a.tx + randn() * sg, ty = a.ty + randn() * sg * .5;
    const side = tx < 150 ? -1 : tx > 210 ? 1 : 0;
    sh = { from: { x: ball.x, y: ball.y }, tx, ty, T: Math.max(cr ? .46 : .3, (.8 - .36 * spN) * clamp(far(), .6, 1.1) * (v === 'frikik' ? 1.2 : 1)), curve: cr ? 0 : -hit.x * 60, p: 0, el: 0, sp: spN, slowed: false, shift: 0,
      rd: v === 'penalti' ? .04 : cr ? .1 + AIR.rd + (1 - o.oppQ) * .12 : .16 + (1 - o.oppQ) * .18, vk: (165 + o.oppQ * 150) * (o.bonus ? .75 : 1) * (cr ? 1.1 : 1), chip: kd === 'AŞIRTMA', rush: rush(),
      pen: v === 'penalti' ? 180 + (fakeSide && Math.random() < .72 ? fakeSide : Math.random() < o.oppQ * .15 * (pk.buz ? .3 : 1) ? side : [-1, 0, 1][Math.floor(Math.random() * 3)]) * 64 : null };
    phase = 'fly'; lastX = null; sfx.kick(); m.shake(3);
  }
  function arrive(b) {
    const { tx, ty } = sh, hN = (gb - ty) / gh;
    const inG = tx > gx + 5 && tx < gx + gw - 5 && ty > gy + 5 && ty <= gb;
    const post = !inG && tx > gx - 6 && tx < gx + gw + 6 && ty > gy - 6 && (Math.abs(tx - gx) <= 6 || Math.abs(tx - gx - gw) <= 6 || Math.abs(ty - gy) <= 6);
    if (!inG) return end(post ? 'direk' : 'aut', b);
    let reach = v === 'penalti' ? (hN > .72 ? 24 : 32) : (28 + o.oppQ * 10) * (hN > .72 ? .74 : 1) * (1 + sh.rush * .3);
    if (sh.chip && sh.rush > .45) reach *= .45;     // öne çıkmış kalecinin üstünden
    const gw8 = o.gkw, weak = (gw8 === 'alt' && hN < .3) || (gw8 === 'ust' && hN > .68) || (gw8 === 'pen' && v === 'penalti') || (gw8 === 'bire' && sh.rush > .4);   // kalecinin zaafı
    if (weak) reach *= .8;
    const d = Math.abs(tx - kx);
    if (d > reach) return end('gol', b);
    // Yetişti ama tutabilecek mi: parmak ucundaki sert şut ağlara gider, gövdeye gelen top kucakta kalır
    const edge = d / reach, wet = EV.wx === 'yagmur' || EV.wx === 'kar' || EV.wx === 'camur';
    const pIn = clamp((edge - .5) * 1.5 * (.55 + sh.sp * .9) * (hN > .68 ? 1.25 : 1) * (1.2 - o.oppQ * .45) * (weak ? 1.3 : 1), 0, .7);
    if (Math.random() < pIn) return end('gol', b);
    sh.parry = edge > .45 || sh.sp > .7 || (wet && Math.random() < .3);   // çelinen top oyunda kalır
    end('kurtaris', b);
  }
  // vuruş sonrası duruş: devam hareketi, golde sevinç
  const mePose = pre => pre || (phase === 'fly' ? POSE.kick(.4 + clamp(sh.el / .32, 0, 1) * .6) : phase === 'end' && m.res && m.res.out === 'gol' ? POSE.cheer(t) : phase === 'end' && sh ? POSE.kick(1) : undefined);
  const setHit = (x, y) => { let hx = (x - HW.x) / (HW.r * .8), hy = (y - HW.y) / (HW.r * .8); const L = Math.hypot(hx, hy); if (L > 1) { hx /= L; hy /= L; } hit.x = hx; hit.y = hy; };
  return {
    _s: { ball, org, hit, aim, kx: () => kx, defs, wall, cr, t: () => t, sigma0, phase: () => phase },
    update(dt) {
      t += dt;
      for (const d of defs) { d.x += d.vx * dt; if (d.x < 80 || d.x > 280) { d.vx *= -1; d.x = clamp(d.x, 80, 280); } }
      if (phase === 'aim' || phase === 'cross') kx = 180 + Math.sin(t * ks) * kAmp + fakeSide * 24 * clamp(t / 1.3, 0, 1);
      if (phase === 'aim') {
        tl -= dt;
        if (run) { ball.y -= 26 * dt; ball.x = clamp(ball.x + Math.sin(t * 1.3) * 14 * dt, 60, 300); }
        if (tl <= 0) end('gec', { x: ball.x, y: ball.y, r: 13 });
      } else if (phase === 'cross') {
        const u = Math.min(t / cr.T, 1.3); ball.x = lerp(cr.x0, cr.hx, u); ball.y = lerp(250, cr.hy - 8, u) - Math.sin(Math.min(u, 1) * Math.PI) * 70;
        if (t > cr.T + cr.win) end('iska', { x: ball.x, y: ball.y, r: 10 });
      } else if (phase === 'fly') {
        const p0 = sh.p; sh.p += dt / sh.T; sh.el += dt; const b = posAt(Math.min(1, sh.p));
        pushTrail(trail, b.x, b.y, b.r);
        const cross = y => { const pb = (sh.from.y - y) / (sh.from.y - gb); return p0 < pb && sh.p >= pb; }, hN = (gb - sh.ty) / gh;
        for (const d of defs) if (cross(d.y) && Math.abs(b.x - d.x) < 15 && hN < .7) return end('blok', b);
        if (wall && cross(wall.y) && b.x > wall.x && b.x < wall.x + wall.w && hN < .6) return end('baraj', b);
        if (sh.el > sh.rd) { const goal = sh.pen != null ? sh.pen : sh.tx, sp = sh.pen != null ? 330 : sh.vk; kx += clamp(goal - kx, -sp * dt, sp * dt); }
        if (!sh.slowed && sh.p > .68) { sh.slowed = true; m.slowmo(.28, .34); }
        if (sh.p >= 1) arrive(b);
      }
    },
    after(dt) { t += dt; if (net) net.t += dt; if (bp) { bp.x += bv.x * dt; bp.y += bv.y * dt; bv.x *= .96; if (net) bp.y = Math.min(bp.y, gb - 6); else bv.y += 220 * dt; } },
    down(x, y) {
      if (phase === 'fly') { lastX = x; return; }
      if (phase !== 'aim' && phase !== 'cross') return;
      if (!cr && Math.hypot(x - HW.x, y - HW.y) < HW.r + 8) { hold = true; setHit(x, y); return; }
      sw = { x0: x, y0: y, x, y, t0: t };
    },
    move(x, y) {
      if (phase === 'fly') { // havada falso: parmağı yana kaydır
        if (lastX != null && sh.pen == null) { const d = clamp((x - lastX) * .45, -42 - sh.shift, 42 - sh.shift); sh.shift += d; sh.tx += d; sh.curve += d * .6; }
        lastX = x; return;
      }
      if (hold) setHit(x, y); else if (sw) { sw.x = x; sw.y = y; }
    },
    up() {
      if (hold) { hold = false; return; }
      if (!sw) return; const s = sw; sw = null;
      if (phase !== 'aim' && phase !== 'cross') return;
      if (s.y - s.y0 > -28 || Math.hypot(s.x - s.x0, s.y - s.y0) < 36) return;
      release(s);
    },
    draw(g) {
      stadium(g, t, crowd, net);
      const lean = sh ? clamp(kx - 180, -70, 70) * (phase === 'aim' ? 0 : 1) : 0, out = phase === 'aim' ? rush() : sh ? sh.rush : 0;
      g.save(); g.translate(kx, gb + out * 26); g.scale(1 + out * .28, 1 + out * .28); g.translate(-kx, -gb);
      keeperD(g, kx, gb, '#ffd23f', sh && sh.el > sh.rd ? lean : 0, sh && sh.ty < gy + 40 ? Math.min(22, sh.p * 20) : 0); g.restore();
      for (const d of defs) figure(g, d.x, d.y, o.co, .82, POSE.ready(t + d.x), true);
      if (wall) for (let i = 0; i < Math.round(wall.w / 20); i++) figure(g, wall.x + 10 + i * 20, wall.y, o.co, .86, phase === 'fly' && sh.p > .3 && sh.p < .75 ? POSE.jump((sh.p - .3) / .45) : undefined, true);
      if (sw && (phase === 'aim' || phase === 'cross')) {
        const dx = sw.x - sw.x0, dy = sw.y - sw.y0, L = Math.hypot(dx, dy);
        if (dy < -10 && L > 18) {
          const spN = spOf(L, t - sw.t0), a = aim(dx, dy, spN), q = org(), col = a.hN > 1 ? BADC() : OKC();
          g.setLineDash([6, 7]); g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath(); g.moveTo(q.x, q.y); g.quadraticCurveTo((q.x + a.tx) / 2 - (cr ? 0 : hit.x * 96), (q.y + a.ty) / 2, a.tx, a.ty); g.stroke(); g.setLineDash([]);
          g.beginPath(); g.arc(a.tx, a.ty, Math.max(7, sigma0), 0, 7); g.strokeStyle = col; g.lineWidth = 2; g.stroke();
          head(g, tt(kind(spN)), q.x, q.y - 34, 15, col);
        }
      }
      if (cr) {
        if (phase === 'cross') { const u = clamp(t / cr.T, 0, 1); g.beginPath(); g.arc(cr.hx, cr.hy - 8, 12 + (1 - u) * 46, 0, 7); g.strokeStyle = Math.abs(t - cr.T) < cr.win / 2 ? OKC() : 'rgba(255,255,255,.7)'; g.lineWidth = 3; g.stroke(); }
        if (v === 'rovesata' && phase !== 'cross') { g.save(); g.translate(cr.hx, cr.hy + 14); g.rotate(Math.PI * .95); figure(g, 0, 22, o.cu, 1.05); g.restore(); }   // havada ters
        else figure(g, cr.hx, cr.hy + 44 - (phase === 'fly' ? 6 : 0), o.cu, 1.05, mePose(phase === 'cross' ? POSE.jump(clamp(1 - (cr.T - t) / .45, 0, .9)) : null));
      } else {
        if (run && phase === 'aim') figure(g, ball.x + 34, ball.y + 62 - (1 - tl / tl0) * 40, o.co, 1, POSE.run(t));   // arkadan yetişen savunmacı
        figure(g, ball.x - 26, ball.y + 34, o.cu, 1.05, mePose(phase === 'aim' ? (sw ? POSE.kick(.3) : run ? POSE.run(t, .8) : null) : null));
      }
      if (phase === 'fly') {
        const b = posAt(Math.min(1, sh.p));
        g.beginPath(); g.ellipse(b.x, b.sy, b.r * 1.1, b.r * .4, 0, 0, 7); g.fillStyle = 'rgba(0,0,0,.3)'; g.fill();
        trailD(g, trail); ballD(g, b.x, b.y, b.r);
        if (sh.pen == null && sh.p < .8) text(g, tt('◄ falso ►'), 180, 440, 13, 'rgba(255,255,255,.75)');
      } else if (phase === 'end' && bp) ballD(g, bp.x, bp.y, bp.r);
      else {
        if (!cr) { g.beginPath(); g.ellipse(ball.x, ball.y + 11, 13, 4.5, 0, 0, 7); g.fillStyle = 'rgba(0,0,0,.3)'; g.fill(); }
        ballD(g, ball.x, ball.y, cr ? lerp(7, 12, clamp(t / cr.T, 0, 1)) : 13);
      }
      if (!cr && (phase === 'aim')) {   // vuruş noktası göstergesi
        g.fillStyle = 'rgba(10,8,7,.6)'; rr(g, HW.x - 40, HW.y - 52, 80, 92, 8); g.fill();
        text(g, tt('VURUŞ'), HW.x, HW.y - 41, 10, 'rgba(255,255,255,.7)', 700);
        ballD(g, HW.x, HW.y, HW.r);
        g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(HW.x - HW.r, HW.y); g.lineTo(HW.x + HW.r, HW.y); g.moveTo(HW.x, HW.y - HW.r); g.lineTo(HW.x, HW.y + HW.r); g.stroke();
        g.beginPath(); g.arc(HW.x + hit.x * HW.r * .8, HW.y + hit.y * HW.r * .8, 7, 0, 7); g.fillStyle = BADC(); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
      }
      if (phase === 'aim') { timer(g, tl / tl0); if (!sw && !hold && t > 1.4 && !run) text(g, tt('Kaleye doğru kaydır'), 180, 330, 14); }
    },
  };
}

// ---------- pas ----------
function passGame(m, o) {
  const me = { x: 180, y: 410 }, trail = [];
  const mates = [{ x: 70, y: 95, vx: 55 }, { x: 280, y: 200, vx: -45 }, { x: 120, y: 285, vx: 38 }];
  const V = o.vr || {}, sp = (0.75 + o.oppQ * 0.55) * o.hard * (V.sp || 1);
  const defs = [{ x: 200, y: 150, vx: 80 * sp }, { x: 100, y: 245, vx: -95 * sp }, { x: 250, y: 340, vx: 70 * sp }];
  if (V.n > 0) defs.push({ x: 150, y: 195, vx: -86 * sp }); else if (V.n < 0) defs.pop();
  const ri = 13 + o.oppQ * 5 - o.skill * 3, rcv = 17 + o.skill * 5 + ((o.pk || {}).gorus ? 5 : 0), vb = 300 + o.skill * 150;
  let ball = null, tl = 7 * (V.t || 1), hold = null;
  const fire = (x, y) => { if (ball) return; const dx = x - me.x, dy = y - me.y, L = Math.hypot(dx, dy); if (L < 25) return; ball = { x: me.x, y: me.y, dx: dx / L, dy: dy / L, d: 0, len: L + 18 }; sfx.kick(); };
  const done = (out, x) => {
    if (out === 'ok') { m.burst(ball.x, ball.y, 12, ['#fff', OKC()], 120); sfx.up(); }
    else { m.shake(4); if (out === 'kesildi') sfx.save(); sfx.ooh(); }
    m.finish({ out, ...x });
  };
  return {
    update(dt) {
      for (const a of mates) { a.x += a.vx * dt; if (a.x < 35 || a.x > 325) { a.vx *= -1; a.x = clamp(a.x, 35, 325); } }
      for (const d of defs) {
        if (ball) { const dx = ball.x - d.x, dy = ball.y - d.y, L = Math.hypot(dx, dy) || 1, s = 75 * (0.5 + o.oppQ); d.x += dx / L * s * dt; d.y += dy / L * s * dt; }
        else { d.x += d.vx * dt; if (d.x < 30 || d.x > 330) { d.vx *= -1; d.x = clamp(d.x, 30, 330); } }
      }
      if (!ball) { tl -= dt; if (tl <= 0) done('kesildi'); return; }
      ball.x += ball.dx * vb * dt; ball.y += ball.dy * vb * dt; ball.d += vb * dt; pushTrail(trail, ball.x, ball.y, 6);
      for (const d of defs) if (hyp(d, ball) < ri) return done('kesildi');
      if (ball.d > 35) for (const a of mates) if (hyp(a, ball) < rcv) return done('ok', { adv: a.y < 160 });
      if (ball.d >= ball.len) done('bos');
    },
    down(x, y) { hold = { x, y }; },
    move(x, y) { if (hold) { hold.x = x; hold.y = y; } },
    up() { if (hold) { fire(hold.x, hold.y); hold = null; } },
    draw(g) {
      pitch(g);
      g.fillStyle = 'rgba(255,210,63,.12)'; g.fillRect(8, 8, W - 16, 150);
      head(g, tt('İLERİ BÖLGE'), 180, 26, 15, 'rgba(255,255,255,.55)');
      if (hold && !ball) { g.setLineDash([6, 7]); g.strokeStyle = OKC(); g.lineWidth = 2.5; g.beginPath(); g.moveTo(me.x, me.y); g.lineTo(hold.x, hold.y); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(hold.x, hold.y, 9, 0, 7); g.stroke(); }
      for (const a of mates) {
        const s = Math.sign(a.vx); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath();
        g.moveTo(a.x + s * 18, a.y); g.lineTo(a.x + s * 32, a.y); g.lineTo(a.x + s * 26, a.y - 5); g.moveTo(a.x + s * 32, a.y); g.lineTo(a.x + s * 26, a.y + 5); g.stroke();
        man(g, a.x, a.y, o.cu, true);
      }
      for (const d of defs) man(g, d.x, d.y, o.co);
      man(g, me.x, me.y, o.cu, true);
      if (ball) { trailD(g, trail); ballD(g, ball.x, ball.y); } else { ballD(g, me.x + 12, me.y - 10); timer(g, tl / 7); }
    },
  };
}

// ---------- çalım: analogla koş; savunmacılar işaret verip kayar; ÇALIM tuşu ani sıçrama ----------
function dribGame(m, o) {
  const me = { x: 180, y: 425, vx: 0, vy: 0, fx: 0, fy: -1 }, sp = 128 + o.speed * 52, tr = 14 - o.skill * 3, trail = [];
  const V = o.vr || {};
  const defs = (V.n > 0 ? [345, 270, 195, 120] : V.n < 0 ? [300, 170] : [330, 235, 140]).map(y => { const x = rnd(70, 290); return { x, y, hx: x, hy: y, st: 'jog', tm: 0, cd: rnd(.8, 1.3), dx: 0, dy: 0 }; });
  const wind = .48 - o.oppQ * .16 + o.skill * .08 + ((o.pk || {}).bilek ? .09 : 0), dashV = (290 + o.oppQ * 90) * o.hard * (V.sp || 1), lr = 70 + o.oppQ * 18, jog = sp * (.42 + o.oppQ * .2) * o.hard * (V.sp || 1), lead = .08 + o.oppQ * .1;
  let tl = 9 * (V.t || 1), t = 0, dash = 0, dcd = 0;
  const lose = () => { m.burst(me.x, me.y, 10, ['#fff', o.co], 120); m.shake(7); sfx.save(); sfx.ooh(); m.finish({ out: 'kaptirdi' }); };
  return {
    _s: { me, defs },
    act() { if (dcd > 0) return; dash = .16; dcd = 1.1; sfx.swoosh(); m.burst(me.x, me.y + 6, 6, ['#fff'], 60); },
    update(dt) {
      t += dt; tl -= dt; if (tl <= 0) return lose(); dcd -= dt;
      const L = Math.hypot(m.sx, m.sy);
      if (L > .15) { me.fx = m.sx / L; me.fy = m.sy / L; }
      const wx = dash > 0 ? me.fx * sp * 2.3 : m.sx * sp, wy = dash > 0 ? me.fy * sp * 2.3 : m.sy * sp, a = Math.min(1, 14 * dt);
      if (dash > 0) dash -= dt;
      me.vx += (wx - me.vx) * a; me.vy += (wy - me.vy) * a;   // yumuşak hızlanma
      me.x = clamp(me.x + me.vx * dt, 14, 346); me.y = clamp(me.y + me.vy * dt, 40, 446);
      if (Math.abs(me.vx) + Math.abs(me.vy) > 20) pushTrail(trail, me.x, me.y + 4, 9, 7);
      for (const d of defs) {
        const dist = hyp(me, d), act = me.y > d.y - 30 && Math.abs(me.y - d.y) < 150;
        d.cd -= dt;
        if (d.st === 'jog') {
          const tx = act ? me.x : d.hx, ty = act ? me.y - 18 : d.hy, dx = tx - d.x, dy = ty - d.y, D = Math.hypot(dx, dy);
          if (D > 3 && !(act && dist < 34)) { const s = Math.min((act ? jog : jog * .6) * dt, D); d.x += dx / D * s; d.y += dy / D * s; }
          if (dist < tr - 3) return lose();
          if (act && dist < lr && d.cd <= 0) { const px = me.x + me.vx * (wind + lead) - d.x, py = me.y + me.vy * (wind + lead) - d.y, L2 = Math.hypot(px, py) || 1; d.dx = px / L2; d.dy = py / L2; d.st = 'wind'; d.tm = wind; }
        } else if (d.st === 'wind') { d.tm -= dt; if (d.tm <= 0) { d.st = 'dash'; d.tm = .34; sfx.swoosh(); } }
        else if (d.st === 'dash') { d.x += d.dx * dashV * dt; d.y += d.dy * dashV * dt; d.tm -= dt; if (dist < tr) return lose(); if (d.tm <= 0) { d.st = 'down'; d.tm = .95; } }
        else { d.tm -= dt; if (d.tm <= 0) { d.st = 'jog'; d.cd = .5; } }
      }
      if (me.y < 58) { m.burst(me.x, me.y, 16, ['#fff', '#ffd23f', o.cu], 150); sfx.up(); m.finish({ out: 'gecti' }); }
    },
    draw(g) {
      pitch(g);
      g.fillStyle = 'rgba(255,210,63,.2)'; g.fillRect(8, 8, W - 16, 50);
      head(g, tt('CEZA SAHASI'), 180, 33, 18, 'rgba(255,255,255,.8)');
      for (const d of defs) {
        if (d.st === 'wind') { g.save(); g.translate(d.x, d.y); g.rotate(Math.atan2(d.dy, d.dx)); g.fillStyle = 'rgba(255,77,77,.3)'; g.fillRect(0, -tr, dashV * .34, tr * 2); g.restore(); g.beginPath(); g.arc(d.x, d.y, 15 + Math.sin(t * 40) * 3, 0, 7); g.strokeStyle = BADC(); g.lineWidth = 3; g.stroke(); head(g, '!', d.x, d.y - 24, 22, BADC()); man(g, d.x, d.y, o.co); }
        else if (d.st === 'dash') { g.save(); g.translate(d.x, d.y); g.rotate(Math.atan2(d.dy, d.dx)); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(-34, -6, 26, 12); g.restore(); man(g, d.x, d.y, o.co, false, 1.25, .8); }
        else if (d.st === 'down') { g.globalAlpha = .55; man(g, d.x, d.y, o.co, false, 1.3, .6); g.globalAlpha = 1; }
        else man(g, d.x, d.y, o.co);
      }
      trailD(g, trail);
      g.beginPath(); g.moveTo(me.x + me.fx * 26, me.y + me.fy * 26); g.lineTo(me.x + me.fx * 17 - me.fy * 6, me.y + me.fy * 17 + me.fx * 6); g.lineTo(me.x + me.fx * 17 + me.fy * 6, me.y + me.fy * 17 - me.fx * 6); g.closePath(); g.fillStyle = dcd > 0 ? 'rgba(255,255,255,.35)' : '#ffd23f'; g.fill();   // yön oku: sarıysa ÇALIM hazır
      man(g, me.x, me.y, o.cu, true, dash > 0 ? 1.2 : 1, dash > 0 ? .85 : 1); ballD(g, me.x + me.fx * 11, me.y + me.fy * 11, 5);
      timer(g, tl / 9);
    },
  };
}

// ---------- savunma: analogla önünü kes, KAY tuşuyla kayarak gir ----------
function defGame(m, o) {
  const pk = o.pk || {}, at = { x: rnd(90, 270), y: 45, vx: 0 }, me = { x: 180, y: 318, vx: 0, vy: 0, st: 'run', tm: 0, dx: 0, dy: -1 }, trail = [];
  const sa = (92 + o.oppQ * 42) * o.hard * ((o.vr || {}).sp || 1), sp = 118 + o.speed * 48, rc = 11 + o.skill * 6, turn = 3.5 + o.oppQ * 3;
  const slideV = 330, slideT = pk.makas ? .36 : .3, react = .215 - o.oppQ * .13;
  let zt = rnd(0, 6), seen = 0;
  const ballP = () => ({ x: at.x + at.vx * .04, y: at.y + 13 });
  const done = (out, ok) => { m.burst(at.x, at.y, 12, ok ? ['#fff', OKC()] : ['#ffd23f', BADC()], 130); m.shake(ok ? 6 : 8); if (ok) { sfx.save(); sfx.up(); } else sfx.whistle(1); m.finish({ out }); };
  return {
    _s: { me, at, ballP },
    act() {   // topa doğru kay
      if (me.st !== 'run') return;
      const b = ballP(), px = b.x + at.vx * .12 - me.x, py = b.y + sa * .11 - me.y, L = Math.hypot(px, py) || 1;
      me.dx = px / L; me.dy = py / L; me.st = 'slide'; me.tm = slideT; seen = 0; sfx.swoosh();
    },
    update(dt) {
      zt += dt;
      if (me.st === 'run') { const a = Math.min(1, 14 * dt); me.vx += (m.sx * sp - me.vx) * a; me.vy += (m.sy * sp - me.vy) * a; me.x += me.vx * dt; me.y += me.vy * dt; }
      else if (me.st === 'slide') { me.x += me.dx * slideV * dt; me.y += me.dy * slideV * dt; me.tm -= dt; seen += dt; pushTrail(trail, me.x, me.y, 10, 7); if (me.tm <= 0) { me.st = 'down'; me.tm = .8; me.vx = me.vy = 0; } }
      else { me.tm -= dt; if (me.tm <= 0) me.st = 'run'; }
      me.x = clamp(me.x, 14, 346); me.y = clamp(me.y, 30, 446);
      const dx = at.x - me.x, dy = me.y - at.y, near = dy > -10 && dy < 120 && Math.abs(dx) < 90;
      let want = Math.sin(zt * 1.7) * sa * .45;
      if (me.st === 'slide') { if (seen >= react) want = ((at.x - (me.x + me.dx * 40)) >= 0 ? 1 : -1) * sa * 2.4; }   // kaymayı görünce yana kaçar
      else if (near && me.st === 'run') { want = (dx >= 0 ? 1 : -1) * sa * .8; if (at.x < 50) want = Math.abs(want); if (at.x > 310) want = -Math.abs(want); }
      at.vx += (want - at.vx) * Math.min(1, turn * (me.st === 'slide' ? 2.5 : 1) * dt);
      at.x = clamp(at.x + at.vx * dt, 20, 340); at.y += sa * (near && me.st === 'run' ? .72 : .95) * dt;   // önü kesilince yavaşlar
      if (me.st === 'slide') {
        if (hyp(me, ballP()) < rc) return done('kapildi', true);
        if (hyp(me, at) < 12) return done('faul', false);
      } else if (me.st === 'run' && hyp(me, at) < 13) at.vx += (dx >= 0 ? 1 : -1) * 260 * dt * 8;   // omuz omuza: yana iter
      if (at.y > 428) { sfx.ooh(); m.finish({ out: 'gecildi' }); }
    },
    draw(g) {
      pitch(g);
      g.fillStyle = 'rgba(255,77,77,.22)'; g.fillRect(8, 420, W - 16, 32);
      head(g, tt('KALEN'), 180, 437, 16, 'rgba(255,255,255,.8)');
      const b = ballP(), d = hyp(me, b), reach = slideV * slideT, ok = d < reach * .62 && me.y > at.y;
      if (me.st === 'run') { g.beginPath(); g.arc(me.x, me.y, reach * .62, 0, 7); g.strokeStyle = ok ? 'rgba(93,255,158,.8)' : 'rgba(255,255,255,.22)'; g.lineWidth = ok ? 3 : 2; g.setLineDash([5, 6]); g.stroke(); g.setLineDash([]); if (ok) head(g, tt('KAY!'), me.x, me.y + 34, 16, OKC()); }
      man(g, at.x, at.y, o.co); ballD(g, b.x, b.y, 5.5);
      trailD(g, trail);
      if (me.st === 'slide') { g.save(); g.translate(me.x, me.y); g.rotate(Math.atan2(me.dy, me.dx)); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(-36, -6, 28, 12); g.restore(); man(g, me.x, me.y, o.cu, true, 1.25, .8); }
      else if (me.st === 'down') { g.globalAlpha = .6; man(g, me.x, me.y, o.cu, true, 1.3, .6); g.globalAlpha = 1; }
      else man(g, me.x, me.y, o.cu, true);
    },
  };
}

// ---------- orta / korner: koşuyu oku, topu varacağı yere bırak ----------
function crossGame(m, o) {
  const pk = o.pk || {}, corner = o.variant === 'korner', side = Math.random() < .5 ? -1 : 1;
  const me = corner ? { x: side < 0 ? 18 : 342, y: 44 } : { x: side < 0 ? 38 : 322, y: 320 };
  const keeper = { x: 180, y: 56 };
  const mates = [0, 1, 2].map(i => { const x = 105 + i * 75 + rnd(-14, 14), y = rnd(225, 290); return { x, y, tx: clamp(x + rnd(-70, 70), 80, 280), ty: rnd(84, 160), sp: rnd(72, 104), d: rnd(0, .7) }; });
  const defs = mates.map(a => ({ x: a.x + rnd(-22, 22), y: a.y - rnd(16, 30), a, sp: a.sp * (.86 + o.oppQ * .28) }));   // adam adama markaj
  const V = o.vr || {}, flyT = .9 - o.skill * .15, rr = 21 + o.skill * 8 + (pk.gorus ? 5 : 0), sg = (15 - o.skill * 9) * o.hard * (V.acc || 1);
  let ball = null, tl = 6 * (V.t || 1), t = 0, hold = null;
  const end = (out, x) => { if (out === 'ok') { m.burst(ball.to.x, ball.to.y, 14, ['#fff', OKC()], 130); sfx.up(); } else { m.shake(4); sfx.ooh(); } m.finish({ out, ...x }); };
  return {
    _s: { me, mates, defs, keeper, flyT },
    update(dt) {
      t += dt;
      for (const a of mates) if (t > a.d) { const dx = a.tx - a.x, dy = a.ty - a.y, L = Math.hypot(dx, dy); if (L > 2) { const s = Math.min(a.sp * dt, L); a.x += dx / L * s; a.y += dy / L * s; } }
      for (const d of defs) { const dx = d.a.x - d.x, dy = d.a.y - 13 - d.y, L = Math.hypot(dx, dy); if (L > 2) { const s = Math.min(d.sp * dt, L); d.x += dx / L * s; d.y += dy / L * s; } }
      if (!ball) { tl -= dt; if (tl <= 0) { ball = { to: me }; end('kesildi'); } return; }
      ball.p += dt / flyT;
      if (ball.p >= 1) {
        const P = ball.to, dm = Math.min(...mates.map(a => hyp(a, P))), dd = Math.min(...defs.map(d => hyp(d, P)));
        if (hyp(P, keeper) < 36) return end('kesildi');
        if (dm < rr && dm < dd + 5) return end('ok', { adv: true });
        end(dd < rr ? 'kesildi' : 'bos');
      }
    },
    down(x, y) { if (!ball) hold = { x, y }; },
    move(x, y) { if (hold) { hold.x = x; hold.y = y; } },
    up() { if (!hold || ball) return; const h = hold; hold = null; if (h.y > 300) return; ball = { p: 0, to: { x: clamp(h.x + randn() * sg, 20, 340), y: clamp(h.y + randn() * sg, 30, 300) } }; sfx.kick(); },
    draw(g) {
      pitch(g);
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.strokeRect(60, 8, 240, 200); g.strokeRect(120, 8, 120, 70);
      g.fillStyle = '#f4f4f4'; g.fillRect(140, 4, 80, 6);
      g.beginPath(); g.arc(keeper.x, keeper.y, 36, 0, 7); g.fillStyle = 'rgba(255,77,77,.14)'; g.fill();
      for (const a of mates) { g.setLineDash([4, 6]); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(a.tx, a.ty); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(a.tx, a.ty, 4, 0, 7); g.fillStyle = 'rgba(255,255,255,.5)'; g.fill(); }
      for (const d of defs) man(g, d.x, d.y, o.co);
      for (const a of mates) man(g, a.x, a.y, o.cu, true);
      man(g, keeper.x, keeper.y, '#ffd23f'); man(g, me.x, me.y, o.cu, true);
      if (hold && !ball) { g.beginPath(); g.arc(hold.x, hold.y, rr, 0, 7); g.strokeStyle = hold.y > 300 ? BADC() : OKC(); g.lineWidth = 2.5; g.stroke(); }
      if (ball && ball.p != null) { const p = Math.min(1, ball.p), x = lerp(me.x, ball.to.x, p), y = lerp(me.y, ball.to.y, p), h = Math.sin(p * Math.PI); g.beginPath(); g.ellipse(x, y, 6, 3, 0, 0, 7); g.fillStyle = 'rgba(0,0,0,.3)'; g.fill(); ballD(g, x, y - h * 34, 6 + h * 5); g.beginPath(); g.arc(ball.to.x, ball.to.y, rr, 0, 7); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.5; g.stroke(); }
      else if (!ball) { ballD(g, me.x + (side < 0 ? 12 : -12), me.y - 8); timer(g, tl / 6); }
    },
  };
}

// ---------- kurtarış ----------
// Vuruşçunun bakışı: şuttan hemen önce topun gideceği yöne kısa, kesikli bir ipucu
function cue(g, x0, y0, x1, y1, k) { g.save(); g.globalAlpha = .55 * k; g.strokeStyle = '#ffd23f'; g.lineWidth = 2.5; g.setLineDash([5, 7]); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + (x1 - x0) * .38, y0 + (y1 - y0) * .38); g.stroke(); g.restore(); }
function keepGame(m, o) {
  const { gx, gy, gw, gh } = GOAL, gb = gy + gh, glove = { x: 180, y: gy + 56 }, crowd = mkCrowd(o), trail = [], eye = !!o.pen;   // eye: penaltıda kaleci gözünden
  const bx = f => lerp(180, tx, f), by = f => (eye ? lerp(292, ty, f) - Math.sin(f * Math.PI) * 10 : lerp(396, ty, f) - Math.sin(f * Math.PI) * 14), br = f => (eye ? 3 + 13 * f : 13 - 7 * f);
  // pen: penaltı düellosu (çok hızlı, hep köşe). wall: kurduğun baraj [köşe olasılığı, hız çarpanı]
  const W2 = o.wall || null, T = clamp(0.84 - o.oppQ * 0.22, .54, .84) / o.hard * (o.pen ? .74 : W2 ? W2[1] : 1) / ((o.vr || {}).sp || 1), R = 26 + o.skill * 14 + (o.pen ? 6 : 0), gs = (430 + o.skill * 260) * ((o.pk || {}).refleks ? 1.2 : 1) * (o.pen ? 1.25 : 1);
  const corner = o.pen ? true : Math.random() < (W2 ? W2[0] : .6);
  const tx = corner ? (Math.random() < .5 ? gx + rnd(14, 64) : gx + gw - rnd(14, 64)) : gx + rnd(40, gw - 40);
  const ty = gy + rnd(14, gh - 14);
  let wait = rnd(0.9, 2.1), phase = 'wait', fly = 0, t = 0, net = null, bp = null, bv = null, dive = 0, dived = false;
  return {
    _s: { glove, tx, ty, fly: () => (phase === 'wait' ? -1 : fly), T },
    act() { if (dived) return; dived = true; dive = .26; },   // UZAN: bir kez, kısa ve hızlı atılış
    down() { if (!dived && phase !== 'wait') { dived = true; dive = .26; } },   // kaleye dokun: oraya atıl (top çıktıktan sonra)
    update(dt) {
      t += dt;
      const boost = dive > 0 ? 2.6 : 1; if (dive > 0) dive -= dt;
      if (m.sx || m.sy) { glove.x += m.sx * gs * .8 * boost * dt; glove.y += m.sy * gs * .8 * boost * dt; }   // analog
      else if (m.hasP) {
        const px = clamp(m.px, gx - 8, gx + gw + 8), py = clamp(m.py, gy - 8, gb);
        const dx = px - glove.x, dy = py - glove.y, L = Math.hypot(dx, dy);
        if (L > 1) { const s = Math.min(gs * boost * dt, L); glove.x += dx / L * s; glove.y += dy / L * s; }
      }
      glove.x = clamp(glove.x, gx + 6, gx + gw - 6); glove.y = clamp(glove.y, gy + 6, gb - 8);   // kaleci kalenin içinde kalır
      if (phase === 'wait') { wait -= dt; if (wait <= 0) { phase = 'fly'; sfx.kick(); } }
      else if (phase === 'fly') {
        fly += dt / T; pushTrail(trail, bx(fly), by(fly), br(fly));
        if (fly >= 1) {
          fly = 1; phase = 'end'; bp = { x: tx, y: ty, r: eye ? 16 : 6 };
          const ok = hyp(glove, { x: tx, y: ty }) <= R;
          if (ok) { bv = { x: (tx < 180 ? -1 : 1) * 150, y: -80 }; m.burst(tx, ty, 16, ['#fff', '#ffd23f'], 150); m.shake(8); sfx.save(); sfx.goal(); }
          else { net = { x: tx, y: ty, t: 0 }; bv = { x: 0, y: 26 }; m.shake(6); m.flash(.25); sfx.net(); sfx.conceded(); }
          m.finish({ out: ok ? 'kurtardi' : 'yedi' });
        }
      }
    },
    after(dt) { t += dt; if (net) net.t += dt; if (bp) { bp.x += bv.x * dt; bp.y += bv.y * dt; if (net) bp.y = Math.min(bp.y, gb - 6); } },
    draw(g) {
      if (eye) {   // kaleci gözü: kale çizgisinden penaltı noktasına bakış
        stadium(g, t, crowd, null, true);
        g.beginPath(); g.arc(180, 300, 3, 0, 7); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill();
        fig(g, 168 + (phase === 'wait' ? Math.sin(t * 9) * 2 : 6), 318, .8, { c1: OP.c1, c2: OP.c2, pose: phase === 'wait' ? POSE.run(t, .5) : POSE.kick(.4 + clamp(fly * 1.6, 0, 1) * .6) });
        if (!(phase === 'end' && net)) { if (phase !== 'end') trailD(g, trail); ballD(g, phase === 'end' && bp ? bp.x : bx(fly), phase === 'end' && bp ? bp.y : by(fly), phase === 'end' && bp ? bp.r : br(fly)); }
        g.strokeStyle = '#f6f6f6'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(gx - 6, H); g.lineTo(gx - 6, gy - 6); g.lineTo(gx + gw + 6, gy - 6); g.lineTo(gx + gw + 6, H); g.stroke();
        for (const dx of [-13, 13]) { g.fillStyle = '#fff'; rr(g, glove.x + dx - 10, glove.y - 13, 20, 26, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; g.stroke(); g.fillStyle = ME.c1; g.fillRect(glove.x + dx - 10, glove.y + 9, 20, 5); }
        g.beginPath(); g.arc(glove.x, glove.y, R, 0, 7); g.strokeStyle = '#ffd23f'; g.lineWidth = 2.5; g.stroke();
        if (phase === 'wait') { head(g, tt('HAZIR OL'), 180, 390, 22, 'rgba(255,255,255,.85)'); if (wait < .5) cue(g, bx(0), by(0), tx, ty, 1 - wait / .5); }
        return;
      }
      stadium(g, t, crowd, net);
      keeperD(g, clamp(glove.x - (glove.x - 180) * .3, gx + 24, gx + gw - 24), gb, o.cu, (glove.x - 180) * .5, Math.max(0, gy + 56 - glove.y) * .5);   // gövde kalede kalır, kollar eldivene uzanır
      g.beginPath(); g.arc(glove.x, glove.y, R, 0, 7); g.fillStyle = 'rgba(255,210,63,.2)'; g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 2.5; g.stroke();
      figure(g, 150 + (phase === 'wait' ? Math.sin(t * 9) * 2 : 8), 430, o.co, 1.05, phase === 'wait' ? POSE.run(t, .5) : POSE.kick(.4 + clamp(fly * 1.6, 0, 1) * .6));
      if (phase === 'end' && bp) ballD(g, bp.x, bp.y, bp.r);
      else { trailD(g, trail); ballD(g, bx(fly), by(fly), br(fly)); }
      if (phase === 'wait') { head(g, tt('HAZIR OL'), 180, 300, 22, 'rgba(255,255,255,.85)'); if (wait < .5) cue(g, bx(0), by(0), tx, ty, 1 - wait / .5); }
    },
  };
}

// Zamanlama oyunu. kosu: savunma arkasına koşu (pas çıkınca, imleç yeşildeyken dokun). cikis: kalecinin yan topa çıkışı.
function timeGame(m, o) {
  const V = o.vr || {}, gk = o.variant === 'cikis';
  const zw = clamp((.17 + o.skill * .1 - o.oppQ * .05) / o.hard, .08, .3), z0 = rnd(.48, .76), spd = (.6 + o.oppQ * .4) * o.hard * (V.sp || 1);
  const side = Math.random() < .5 ? -1 : 1, line = [62, 132, 228, 298];
  let wait = rnd(.7, 1.7), p = 0, phase = 'wait', t = 0, okEnd = false;
  const end = (out, ok) => { phase = 'end'; okEnd = ok; if (ok) { m.burst(180, gk ? 96 : 150, 16, ['#fff', OKC()], 140); sfx.up(); if (gk) sfx.save(); } else { m.shake(6); if (gk) { m.flash(.2); sfx.conceded(); } else sfx.whistle(1); } m.finish({ out }); };
  const press = () => {
    if (phase === 'wait' || (phase === 'go' && p < z0)) return end(gk ? 'yedi' : 'ofsayt', false);   // erken: ofsayt ya da boşa çıkış
    if (phase !== 'go') return;
    if (p <= z0 + zw) end(gk ? 'kurtardi' : 'kacti', true); else end(gk ? 'yedi' : 'gec', false);
  };
  return {
    _s: { zone: () => [z0, z0 + zw], p: () => (phase === 'go' ? p : -1) },
    down() { press(); }, act() { press(); },
    update(dt) {
      t += dt;
      if (phase === 'wait') { wait -= dt; if (wait <= 0) { phase = 'go'; sfx.kick(); } }
      else if (phase === 'go') { p += spd * dt; if (p >= 1) end(gk ? 'yedi' : 'gec', false); }
    },
    after(dt) { t += dt; },
    draw(g) {
      pitch(g);
      g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; g.strokeRect(80, 8, 200, 96); g.strokeRect(134, 8, 92, 34);
      g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(140, 2, 80, 6);
      const q = phase === 'wait' ? 0 : Math.min(1, p);
      if (gk) {   // yan top: kale ağzına süzülüyor
        const bx = lerp(side < 0 ? 20 : 340, 180, q), by = lerp(150, 62, q) - Math.sin(q * Math.PI) * 40;
        for (const x of [120, 160, 205, 245]) { man(g, x + Math.sin(t * 2 + x) * 4, 78, o.co, false); man(g, x + 14 + Math.cos(t * 2 + x) * 4, 96, o.cu, false); }
        man(g, 180, okEnd ? 60 : 30, '#ffd23f', true);
        man(g, side < 0 ? 22 : 338, 154, o.co, false);
        ballD(g, bx, by, 6 + Math.sin(q * Math.PI) * 4);
      } else {    // savunma hattı, pasör ve koşu
        const ly = 176 + Math.sin(t * 1.4) * 5;
        g.setLineDash([6, 6]); g.strokeStyle = 'rgba(255,210,63,.55)'; g.beginPath(); g.moveTo(10, ly); g.lineTo(350, ly); g.stroke(); g.setLineDash([]);
        for (const x of line) man(g, x, ly, o.co, false);
        man(g, 180, 60, '#ffd23f', false);
        man(g, 150, 372, o.cu, false);
        const my = phase === 'end' ? (okEnd ? ly - 60 : ly - 18) : ly + 12 - q * 4;
        man(g, 214, my, o.cu, true);
        ballD(g, lerp(160, 226, q), lerp(362, ly - 70, q) - Math.sin(q * Math.PI) * 18, 6);
      }
      // zamanlama çubuğu
      const bx0 = 40, bw = 280, by0 = 418;
      g.fillStyle = 'rgba(0,0,0,.55)'; rr(g, bx0 - 4, by0 - 4, bw + 8, 26, 6); g.fill();
      g.fillStyle = '#7a1f1f'; g.fillRect(bx0, by0, bw, 18);
      g.fillStyle = '#2fbf71'; g.fillRect(bx0 + z0 * bw, by0, zw * bw, 18);
      if (phase !== 'wait') { g.fillStyle = '#fff'; g.fillRect(bx0 + Math.min(1, p) * bw - 2, by0 - 5, 4, 28); }
      head(g, phase === 'wait' ? tt('BEKLE') : phase === 'go' ? tt('ŞİMDİ!') : '', 180, 396, 20, phase === 'go' ? '#ffd23f' : 'rgba(255,255,255,.8)');
    },
  };
}

// Dönen top: kaleciden seken topa savunmacıdan önce dokun. Çabuk dokunursan kaleci toparlanamaz.
function tapGame(m, o) {
  const V = o.vr || {}, T = clamp((1.85 - o.oppQ * .6) / o.hard * (V.t ? .5 + V.t * .5 : 1), .8, 2.2), R = 25 + o.skill * 11;
  const b = { x: 180, y: 62, vx: rnd(-150, 150), vy: rnd(150, 230) }, d = { x: rnd(60, 300), y: rnd(250, 320) }, me = { x: 180, y: 392 };
  let t = 0, miss = 0, done = false, shot = null;
  const end = (out, ok) => { done = true; if (ok) { m.burst(180, 20, 26, ['#fff', o.cu, '#ffd23f'], 190); m.shake(9); m.flash(.5); sfx.net(); sfx.goal(); } else { m.shake(5); sfx.ooh(); if (out === 'kurtaris') sfx.save(); } m.finish({ out }); };
  return {
    _s: { b, R, T },
    down(x, y) {
      if (done) return;
      if (Math.hypot(x - b.x, y - b.y) <= R + 6) { sfx.kick(); shot = { x: b.x, y: b.y, t: 0, ok: t / T < .55 }; end(shot.ok ? 'gol' : 'kurtaris', shot.ok); }
      else if (++miss >= 2) end('iska', false);
    },
    update(dt) {
      t += dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= Math.exp(-1.6 * dt); b.vy *= Math.exp(-1.9 * dt);
      if (b.x < 30 || b.x > 330) { b.vx *= -1; b.x = clamp(b.x, 30, 330); }
      const dx = b.x - d.x, dy = b.y - d.y, L = Math.hypot(dx, dy) || 1, s = L / Math.max(.05, T - t) * 1.02;
      d.x += dx / L * Math.min(s * dt, L); d.y += dy / L * Math.min(s * dt, L);
      if (t >= T || L < 12) end('blok', false);
    },
    after(dt) { if (shot) shot.t += dt; },
    draw(g) {
      pitch(g);
      g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; g.strokeRect(70, 8, 220, 130); g.strokeRect(130, 8, 100, 44);
      g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(132, 2, 96, 6);
      man(g, 180 + Math.sin(t * 3) * 3, 34, '#ffd23f', false, 1.2, .7);   // yerdeki kaleci
      man(g, d.x, d.y, o.co, false); man(g, me.x, me.y, o.cu, true);
      if (shot) { const q = Math.min(1, shot.t / .25); ballD(g, lerp(shot.x, shot.ok ? 180 + (shot.x < 180 ? 30 : -30) : 180, q), lerp(shot.y, shot.ok ? 10 : 34, q), 6); }
      else {
        const f = 1 - t / T; g.beginPath(); g.arc(b.x, b.y, R * (.55 + f * .9), 0, 7); g.lineWidth = 3; g.strokeStyle = f > .38 ? '#2fbf71' : '#ffd23f'; g.stroke();
        ballD(g, b.x, b.y, 7);
      }
      timer(g, 1 - t / T);
    },
  };
}

// Markaj: analogla adamının dibinde kal. Yakın geçen süre barı doldurur.
function trackGame(m, o) {
  const V = o.vr || {}, at = { x: rnd(110, 250), y: 130, vx: 0, vy: 0 }, me = { x: 180, y: 260, vx: 0, vy: 0 };
  const sp = 124 + o.speed * 46, sa = (72 + o.oppQ * 40) * o.hard * (V.sp || 1), R = 42 + o.skill * 14, T = 5.2, need = clamp(.4 + o.oppQ * .16, .4, .62);
  let t = 0, near = 0, turn = 0, boost = 0, cd = 0, inR = false;
  return {
    _s: { me, at, R },
    act() { if (cd > 0) return; boost = .24; cd = 1.3; sfx.swoosh(); },
    update(dt) {
      t += dt; cd -= dt; turn -= dt;
      if (turn <= 0) {   // adam yön değiştirir: kenara yakınsa içeri döner
        let a = rnd(0, Math.PI * 2); if (at.x < 70) a = rnd(-1, 1); else if (at.x > 290) a = Math.PI + rnd(-1, 1); if (at.y < 80) a = Math.PI / 2 + rnd(-1, 1); else if (at.y > 330) a = -Math.PI / 2 + rnd(-1, 1);
        at.vx = Math.cos(a) * sa; at.vy = Math.sin(a) * sa; turn = rnd(.45, .95) - o.oppQ * .18;
      }
      at.x = clamp(at.x + at.vx * dt, 30, 330); at.y = clamp(at.y + at.vy * dt, 50, 360);
      const v = sp * (boost > 0 ? 2 : 1), k = Math.min(1, 12 * dt); if (boost > 0) boost -= dt;
      me.vx += (m.sx * v - me.vx) * k; me.vy += (m.sy * v - me.vy) * k;
      me.x = clamp(me.x + me.vx * dt, 14, 346); me.y = clamp(me.y + me.vy * dt, 40, 446);
      inR = Math.hypot(me.x - at.x, me.y - at.y) <= R; if (inR) near += dt;
      if (near >= T * need) { m.burst(at.x, at.y, 14, ['#fff', OKC()], 130); m.shake(5); sfx.save(); sfx.up(); return m.finish({ out: 'kapildi' }); }
      if (t >= T) { m.shake(7); sfx.ooh(); m.finish({ out: 'gecildi' }); }
    },
    draw(g) {
      pitch(g);
      g.beginPath(); g.arc(at.x, at.y, R, 0, 7); g.fillStyle = inR ? 'rgba(47,191,113,.22)' : 'rgba(255,77,77,.12)'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = inR ? '#2fbf71' : BADC(); g.stroke();
      man(g, at.x, at.y, o.co, false); ballD(g, at.x + at.vx * .05, at.y + 13, 5);
      man(g, me.x, me.y, o.cu, true);
      g.fillStyle = 'rgba(0,0,0,.5)'; rr(g, 60, 16, 240, 14, 5); g.fill();
      g.fillStyle = '#2fbf71'; g.fillRect(62, 18, 236 * clamp(near / (T * need), 0, 1), 10);
      timer(g, 1 - t / T);
    },
  };
}

// ---------- v25: mevkiye özel yeni anlar ----------
function box(g) {   // üstte kale ve ceza sahası
  pitch(g);
  g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; g.strokeRect(70, 8, 220, 130); g.strokeRect(130, 8, 100, 44);
  g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(140, 2, 80, 6);
}
const segD = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1, u = clamp(((px - ax) * dx + (py - ay) * dy) / L, 0, 1); return Math.hypot(px - ax - u * dx, py - ay - u * dy); };

// Bire bir (kaleci): forvet topla geliyor. Analogla açıyı kapat, yakına gelince KAPAN. Çok erken çıkarsan aşırtır.
function oneGame(m, o) {
  const V = o.vr || {}, k = { x: 180, y: 34 }, f = { x: rnd(110, 250), y: 400 }, R = 30 + o.skill * 16, cov = 15 + o.skill * 11;
  const vf = (62 + o.oppQ * 40) * o.hard * (V.sp || 1), sp = 120 + o.speed * 60, ph = rnd(0, 6);
  let t = 0, dive = 0, ball = null, done = false;
  const end = (out, ok, tx, ty) => {
    done = true; ball = { x0: f.x, y0: f.y - 10, x1: tx, y1: ty, t: 0, lob: out === 'yedi' && k.y > 120 };
    if (ok) { m.burst(k.x, k.y, 18, ['#fff', OKC()], 150); m.shake(6); sfx.save(); sfx.up(); } else { m.shake(7); m.flash(.2); sfx.conceded(); }
    m.finish({ out });
  };
  return {
    _s: { k, f, R },
    act() { if (done || dive > 0) return; dive = .3; sfx.swoosh(); const d = Math.hypot(k.x - f.x, k.y - f.y); if (d <= R) end('kurtardi', true, k.x, k.y); else end('yedi', false, f.x < 180 ? 205 : 155, 12); },
    update(dt) {
      if (done) return; t += dt;
      f.y -= vf * dt; f.x = clamp(f.x + Math.sin(t * 1.7 + ph) * 55 * dt + (180 - f.x) * .25 * dt, 70, 290);
      k.x = clamp(k.x + m.sx * sp * dt, 70, 290); k.y = clamp(k.y + m.sy * sp * dt, 26, 230);
      if (k.y > 120 && f.y - k.y > 110) return end('yedi', false, 180, 14);   // erken çıktın: aşırttı
      if (Math.hypot(k.x - f.x, k.y - f.y) < R * .55) return end('kurtardi', true, k.x, k.y);   // topu ayağından aldın
      if (f.y <= 118) {   // vuruş: kaleyle forvet arasındaki çizgideysen kurtarırsın
        const lx = f.x + (180 - f.x) * (f.y - k.y) / Math.max(1, f.y - 8), off = Math.abs(k.x - lx);
        if (off <= cov && k.y >= 44) end('kurtardi', true, k.x, k.y); else end('yedi', false, k.x < lx ? 214 : 146, 12);
      }
    },
    after(dt) { if (ball) ball.t += dt; },
    draw(g) {
      box(g);
      if (!done) {   // vuruş açısı: kale direklerine üçgen
        g.beginPath(); g.moveTo(f.x, f.y - 8); g.lineTo(140, 8); g.lineTo(220, 8); g.closePath(); g.fillStyle = 'rgba(255,77,77,.13)'; g.fill();
        const d = Math.hypot(k.x - f.x, k.y - f.y);
        g.beginPath(); g.arc(f.x, f.y, R, 0, 7); g.lineWidth = 2.5; g.strokeStyle = d <= R ? OKC() : 'rgba(255,255,255,.3)'; g.stroke();
      }
      man(g, f.x, f.y, o.co, false);
      man(g, k.x, k.y, '#ffd23f', true, dive > 0 ? 1.3 : 1, dive > 0 ? .7 : 1);
      if (ball) { const q = Math.min(1, ball.t / .35); ballD(g, lerp(ball.x0, ball.x1, q), lerp(ball.y0, ball.y1, q) - (ball.lob ? Math.sin(q * Math.PI) * 60 : 0), 6); }
      else ballD(g, f.x, f.y - 12, 6);
      if (!done && f.y < 200) head(g, tt('KAPAN!'), 180, 420, 22, '#ffd23f');
    },
  };
}

// Şut bloku (defans): rakip şut açısı arıyor. Şut çizgisine gir, şut anında BLOK ile ayağını uzat.
function blockGame(m, o) {
  const V = o.vr || {}, s0 = rnd(100, 260), me = { x: s0 < 180 ? rnd(250, 300) : rnd(60, 110), y: rnd(170, 210) }, s = { x: s0, y: 340, vx: (Math.random() < .5 ? -1 : 1) * (60 + o.oppQ * 50) * o.hard };
  const T = clamp(rnd(1.9, 2.7) / o.hard / (V.sp || 1), 1.3, 2.8), sp = 120 + o.speed * 60, R0 = 16 + o.skill * 10;
  let t = 0, slide = 0, cd = 0, shot = null, tx = rnd(146, 214);
  const R = () => R0 + (slide > 0 ? 18 : 0);
  return {
    _s: { me, s, R },
    act() { if (cd > 0 || shot) return; slide = .32; cd = .9; sfx.swoosh(); },
    update(dt) {
      t += dt; slide -= dt; cd -= dt;
      if (!shot) {
        if (t < T - .45) { s.x += s.vx * dt; if (s.x < 90 || s.x > 270) { s.vx *= -1; s.x = clamp(s.x, 90, 270); } tx = lerp(tx, s.x < 180 ? 208 : 152, dt * 2); }
        me.x = clamp(me.x + m.sx * sp * dt, 30, 330); me.y = clamp(me.y + m.sy * sp * dt, 130, 320);
        if (t >= T) {
          shot = { t: 0 }; sfx.kick();
          const d = segD(me.x, me.y, s.x, s.y - 10, tx, 10), ok = d <= R();
          shot.ok = ok; shot.hx = me.x; shot.hy = me.y;
          if (ok) { m.burst(me.x, me.y, 16, ['#fff', OKC()], 150); m.shake(7); sfx.save(); sfx.up(); m.finish({ out: 'bloke' }); }
          else { m.shake(5); sfx.ooh(); m.finish({ out: 'acik' }); }
        }
      }
    },
    after(dt) { if (shot) shot.t += dt; slide -= dt; },
    draw(g) {
      box(g);
      const warn = !shot && t >= T - .45;
      g.setLineDash([6, 7]); g.strokeStyle = warn ? 'rgba(255,77,77,.85)' : 'rgba(255,210,63,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(s.x, s.y - 10); g.lineTo(tx, 10); g.stroke(); g.setLineDash([]);
      g.beginPath(); g.arc(me.x, me.y, R(), 0, 7); g.fillStyle = slide > 0 ? 'rgba(47,191,113,.28)' : 'rgba(255,255,255,.08)'; g.fill();
      for (const x of [120, 240]) man(g, x, 250 + Math.sin(t * 2 + x) * 6, o.cu, false);
      man(g, s.x, s.y, o.co, false); man(g, me.x, me.y, o.cu, true, slide > 0 ? 1.3 : 1, slide > 0 ? .75 : 1);
      if (shot) { const q = Math.min(1, shot.t / .3); const ex = shot.ok ? shot.hx : tx, ey = shot.ok ? shot.hy : 10; ballD(g, lerp(s.x, ex, q) + (shot.ok ? Math.min(1, shot.t * 3) * 40 : 0), lerp(s.y - 10, ey, q), 6); }
      else ballD(g, s.x + 8, s.y - 8, 6);
      if (warn) head(g, tt('ŞUT!'), 180, 420, 22, BADC());
      timer(g, shot ? 0 : 1 - t / T);
    },
  };
}

// Pas arası (orta saha): rakipler topu döndürüyor. Kesik çizgi pasın gideceği yeri gösterir; top yoldayken üstüne dokun.
function cutGame(m, o) {
  const V = o.vr || {}, P = [{ x: 70, y: 130 }, { x: 290, y: 150 }, { x: 110, y: 300 }, { x: 260, y: 320 }];
  const dur = clamp((.78 - o.oppQ * .18) / o.hard / (V.sp || 1), .42, .85), R = 22 + o.skill * 12, me = { x: 180, y: 230 };
  let cur = rnd(0, 4) | 0, nxt = -1, ph = 'hold', pt = 0, hold = rnd(.5, .8), n = 0, miss = 0, done = false, b = { ...P[cur] };
  const pickN = () => { let j; do { j = rnd(0, 4) | 0; } while (j === cur); return j; };
  nxt = pickN();
  const end = (out, ok) => { done = true; if (ok) { m.burst(b.x, b.y, 18, ['#fff', OKC()], 150); m.shake(6); sfx.save(); sfx.up(); } else { m.shake(5); sfx.ooh(); } m.finish({ out }); };
  return {
    _s: { b, R },
    down(x, y) {
      if (done) return; me.x = x; me.y = y;
      if (ph === 'pass' && Math.hypot(x - b.x, y - b.y) <= R + 6) { sfx.kick(); end('kapildi', true); }
      else if (++miss >= 2) end('gecildi', false);
    },
    update(dt) {
      if (done) return; pt += dt;
      if (ph === 'hold') { if (pt >= hold) { ph = 'pass'; pt = 0; sfx.kick(); } }
      else {
        const q = Math.min(1, pt / dur); b.x = lerp(P[cur].x, P[nxt].x, q); b.y = lerp(P[cur].y, P[nxt].y, q);
        if (q >= 1) { cur = nxt; nxt = pickN(); ph = 'hold'; pt = 0; hold = rnd(.35, .6); if (++n >= 4) end('gecildi', false); }
      }
    },
    draw(g) {
      pitch(g);
      if (!done) { g.setLineDash([5, 7]); g.strokeStyle = 'rgba(255,210,63,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(P[cur].x, P[cur].y); g.lineTo(P[nxt].x, P[nxt].y); g.stroke(); g.setLineDash([]); }
      P.forEach((p, i) => man(g, p.x + (i === cur && ph === 'hold' ? 0 : Math.sin(pt * 3 + i) * 3), p.y, o.co, false));
      man(g, me.x, me.y, o.cu, true);
      if (ph === 'pass' && !done) { g.beginPath(); g.arc(b.x, b.y, R, 0, 7); g.lineWidth = 2.5; g.strokeStyle = OKC(); g.stroke(); }
      ballD(g, b.x, b.y - (ph === 'hold' ? 10 : 0), 6);
      g.fillStyle = 'rgba(0,0,0,.5)'; rr(g, 130, 420, 100, 22, 6); g.fill();
      for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(150 + i * 20, 431, 5, 0, 7); g.fillStyle = i < n ? BADC() : 'rgba(255,255,255,.3)'; g.fill(); }
    },
  };
}

// Ver-kaç (kanat): önündeki adam yolu kapatmıyorken arkadaşına ver; dönüşte koşarken çembere girdiğin anda, top da
// çemberdeyken dokun. Çubuktaki yeşil bölge tam olarak ikinizin aynı anda çemberde olduğu süredir.
function wallGame(m, o) {
  const V = o.vr || {}, st = { x: 110, y: 340 }, me = { x: 110, y: 340 }, mt = { x: 270, y: 250 }, d = { x: 170, y: 290 }, run = { x: 205, y: 150 };
  const R = clamp((26 + o.skill * 14 - o.oppQ * 5) / o.hard, 16, 42), spd = (.65 + o.oppQ * .35) * o.hard * (V.sp || 1);
  const b2 = { x: run.x + (run.x - mt.x) * .6, y: run.y + (run.y - mt.y) * .6 }, pb = 1 / 1.6, pc = pb + rnd(-.05, .05);   // top çembere p=.625'te varır; sen biraz önce ya da sonra
  const ballAt = p => ({ x: lerp(mt.x, b2.x, p), y: lerp(mt.y, b2.y, p) });
  const meAt = p => { const q = Math.min(1.35, p / pc); return { x: st.x + (run.x - st.x) * q, y: st.y + (run.y - st.y) * q }; };
  const inC = q => Math.hypot(q.x - run.x, q.y - run.y) <= R;
  let z0 = -1, z1 = -1;   // ikinizin de çemberde olduğu aralık (sayısal)
  for (let p = 0; p <= 1; p += .002) if (inC(ballAt(p)) && inC(meAt(p))) { if (z0 < 0) z0 = p; z1 = p; }
  if (z0 < 0) { z0 = pb - .03; z1 = pb + .03; }
  const zw = z1 - z0, ds = (55 + o.oppQ * 45) * o.hard, T0 = 4.2;
  let ph = 'pas', t = 0, p = 0, dir = 1, done = false, b = { x: me.x + 6, y: me.y - 10 }, okEnd = false;
  const blocked = () => segD(d.x, d.y, me.x, me.y, mt.x, mt.y) < 24;
  const end = (out, ok) => { done = true; okEnd = ok; if (ok) { m.burst(run.x, run.y, 16, ['#fff', OKC()], 150); sfx.up(); } else { m.shake(6); sfx.ooh(); } m.finish({ out }); };
  return {
    _s: { zone: () => [z0, z1], p: () => (ph === 'don' ? p : -1), blocked },
    down() {
      if (done) return;
      if (ph === 'pas') { if (blocked()) { b.x = d.x; b.y = d.y; return end('kaptirdi', false); } ph = 'git'; t = 0; sfx.kick(); return; }
      if (ph === 'don') { if (p >= z0 && p <= z1) end('gecti', true); else end('kaptirdi', false); }
    },
    update(dt) {
      if (done) return; t += dt;
      if (ph === 'pas') {
        d.x += dir * ds * dt; if (d.x < 120 || d.x > 250) { dir *= -1; d.x = clamp(d.x, 120, 250); }
        if (t >= T0) { b.x = d.x; b.y = d.y; end('kaptirdi', false); }
      } else if (ph === 'git') {
        const q = Math.min(1, t / .3); b.x = lerp(me.x, mt.x, q); b.y = lerp(me.y - 10, mt.y, q);
        if (q >= 1) { ph = 'don'; t = 0; p = 0; sfx.kick(); }
      } else {
        p += spd * dt; const mp = meAt(p), bp = ballAt(p); me.x = mp.x; me.y = mp.y; b.x = bp.x; b.y = bp.y;
        if (p >= 1) end('kaptirdi', false);
      }
    },
    draw(g) {
      pitch(g);
      if (ph === 'pas' && !done) { const bl = blocked(); g.strokeStyle = bl ? BADC() : OKC(); g.lineWidth = 3; g.setLineDash(bl ? [4, 6] : []); g.beginPath(); g.moveTo(me.x, me.y - 10); g.lineTo(mt.x, mt.y); g.stroke(); g.setLineDash([]); }
      if (ph !== 'pas') {
        g.setLineDash([5, 7]); g.strokeStyle = 'rgba(255,210,63,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(mt.x, mt.y); g.lineTo(b2.x, b2.y); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(st.x, st.y); g.lineTo(run.x, run.y); g.stroke(); g.setLineDash([]);
        const both = ph === 'don' && p >= z0 && p <= z1, mine = ph === 'don' && inC(me);
        g.beginPath(); g.arc(run.x, run.y, R, 0, 7); g.fillStyle = both ? 'rgba(47,191,113,.35)' : mine ? 'rgba(255,210,63,.18)' : 'rgba(255,255,255,.06)'; g.fill();
        g.lineWidth = both ? 4 : 2; g.strokeStyle = both ? OKC() : '#ffd23f'; g.stroke(); g.lineWidth = 2;
      }
      man(g, d.x, d.y, o.co, false); man(g, mt.x, mt.y, o.cu, false); man(g, me.x, me.y, o.cu, true);
      ballD(g, b.x, b.y, 6);
      if (ph === 'don' || (done && okEnd)) {
        const bx0 = 40, bw = 280, by0 = 418;
        g.fillStyle = 'rgba(0,0,0,.55)'; rr(g, bx0 - 4, by0 - 4, bw + 8, 26, 6); g.fill();
        g.fillStyle = '#7a1f1f'; g.fillRect(bx0, by0, bw, 18); g.fillStyle = '#2fbf71'; g.fillRect(bx0 + z0 * bw, by0, zw * bw, 18);
        g.fillStyle = '#fff'; g.fillRect(bx0 + Math.min(1, p) * bw - 2, by0 - 5, 4, 28);
      } else if (ph === 'pas') { head(g, tt('ARKADAŞINA DOKUN'), 180, 424, 18, 'rgba(255,255,255,.85)'); timer(g, 1 - t / T0); }
    },
  };
}

// Kale önü pas (forvet, kanat, orta saha): ceza sahası önündesin. Arkadaşın içeride koşuyor, arada bir savunmacı ve kaleci var.
// Yol yeşilken arkadaşına dokun: asist pası. Ya da kaleye dokun: kendin vurursun, kaleci köşeyi kapatmışsa çıkarır.
function boxPassGame(m, o) {
  const V = o.vr || {}, me = { x: rnd(125, 235), y: 188 }, gk = { x: 180, y: 28 };
  const mate = { x: me.x < 180 ? 262 : 98, y: rnd(78, 106), vx: (me.x < 180 ? -1 : 1) * (34 + o.oppQ * 10) };
  const d = { x: 180, y: 150 }, w = (1.5 + o.oppQ * 1.3) * o.hard * (V.sp || 1), ph = rnd(0, 6), A = 58 + o.oppQ * 12;
  const lw = clamp(21 - o.skill * 5 + o.oppQ * 3, 12, 26), T = clamp(5.2 / o.hard * (V.t || 1), 3, 6);
  let t = 0, done = false, ball = null, okEnd = false;
  const blocked = () => segD(d.x, d.y, me.x, me.y - 8, mate.x, mate.y) < lw;
  const end = (out, ok, tx, ty) => {
    done = true; okEnd = ok; ball = { x0: me.x + 8, y0: me.y - 10, x1: tx, y1: ty, t: 0, out };
    if (out === 'gol') { m.burst(tx, 10, 24, ['#fff', ME.c1, '#ffd23f'], 180); m.shake(8); m.flash(.45); sfx.net(); sfx.goal(); }
    else if (ok) { m.burst(tx, ty, 14, ['#fff', OKC()], 130); sfx.up(); }
    else { m.shake(5); sfx.ooh(); if (out === 'kurtaris') sfx.save(); }
    m.finish({ out });
  };
  return {
    _s: { blocked, mate: () => mate, gk: () => gk, me },
    down(x, y) {
      if (done) return; sfx.kick();
      if (y < 70 && x > 120 && x < 240) {   // kaleye: kendin vur
        const ax = clamp(x, 146, 214);
        if (segD(d.x, d.y, me.x, me.y - 8, ax, 6) < 15) return end('blok', false, d.x, d.y);
        if (Math.abs(gk.x - ax) < 13 + o.oppQ * 8 - o.skill * 4) return end('kurtaris', false, gk.x, gk.y + 6);
        if (Math.random() < .1 + o.oppQ * .08 - o.skill * .05) return end('aut', false, ax < 180 ? 128 : 232, -10);
        return end('gol', true, ax, 4);
      }
      if (hyp({ x, y }, mate) < 60) {   // arkadaşına: pas
        if (blocked()) return end('kesildi', false, d.x, d.y);
        return end('ok', true, mate.x, mate.y);
      }
    },
    update(dt) {
      if (done) return; t += dt;
      mate.x += mate.vx * dt; if (mate.x < 88 || mate.x > 272) { mate.vx *= -1; mate.x = clamp(mate.x, 88, 272); }
      const cx = (me.x + mate.x) / 2; d.x = clamp(cx + Math.sin(t * w + ph) * A, 60, 300); d.y = lerp(me.y, mate.y, .48) + Math.cos(t * w * .7) * 8;
      const gt = clamp(180 + (me.x - 180) * .35 + Math.sin(t * 1.7) * 10, 150, 210); gk.x += clamp(gt - gk.x, -70 * dt, 70 * dt);
      if (t >= T) end('gec', false, d.x, d.y);
    },
    after(dt) { if (ball) ball.t += dt; },
    draw(g) {
      box(g);
      if (!done) {
        const bl = blocked(); g.strokeStyle = bl ? BADC() : OKC(); g.lineWidth = 3; g.setLineDash(bl ? [4, 6] : []);
        g.beginPath(); g.moveTo(me.x, me.y - 8); g.lineTo(mate.x, mate.y); g.stroke(); g.setLineDash([]);
        g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(140, 8, 80, 30); head(g, tt('ŞUT'), 180, 48, 12, 'rgba(255,255,255,.5)');
      }
      man(g, gk.x, gk.y, '#ffd23f', false, 1.1, 1);
      man(g, d.x, d.y, o.co, false); man(g, mate.x, mate.y, o.cu, true); man(g, me.x, me.y, o.cu, true);
      if (ball) { const q = Math.min(1, ball.t / (ball.out === 'gol' || ball.out === 'aut' ? .45 : .35)); ballD(g, lerp(ball.x0, ball.x1, q), lerp(ball.y0, ball.y1, q), 6); }
      else ballD(g, me.x + 8, me.y - 10, 6);
      if (!done) { head(g, blocked() ? tt('YOL KAPALI') : tt('PAS AÇIK'), 180, 424, 20, blocked() ? 'rgba(255,255,255,.7)' : '#ffd23f'); timer(g, 1 - t / T); }
      else if (okEnd && ball.out === 'ok') head(g, tt('ASİST PASI'), 180, 424, 20, OKC());
    },
  };
}

// Aşırtma (forvet): kaleci üstüne çıksın; güç çubuğu yeşildeyken dokun, top kalecinin üstünden ağlara.
function chipGame(m, o) {
  const V = o.vr || {}, Tk = clamp((2.9 - o.oppQ * .6) / o.hard / (V.sp || 1), 1.8, 3), w = 2.4 * Math.sqrt(o.hard);
  const zw = clamp(.17 + o.skill * .12 - o.oppQ * .05, .1, .32), z0 = .52;
  let t = 0, done = false, pw = 0, ball = null, ky = 40;
  const kp = () => Math.min(1, t / Tk);
  const end = (out, ok) => {
    done = true; ball = { t: 0, out };
    if (ok) { m.burst(180, 20, 26, ['#fff', ME.c1, '#ffd23f'], 190); m.shake(9); m.flash(.5); sfx.net(); sfx.goal(); } else { m.shake(5); sfx.ooh(); if (out === 'kurtaris') sfx.save(); }
    m.finish({ out });
  };
  return {
    _s: { pw: () => pw, zone: [z0, z0 + zw], kp },
    down() {
      if (done) return; sfx.kick();
      if (kp() < .35) return end('kurtaris', false);   // kaleci hâlâ kalesinde: yakalar
      if (pw < z0) end('kurtaris', false); else if (pw > z0 + zw) end('aut', false); else end('gol', true);
    },
    update(dt) {
      if (done) return; t += dt; pw = .5 - .5 * Math.cos(t * w); ky = lerp(40, 300, kp());
      if (kp() >= 1) end('gec', false);
    },
    after(dt) { if (ball) ball.t += dt; },
    draw(g) {
      box(g);
      man(g, 180 + Math.sin(t * 5) * 4, ky, '#ffd23f', false, 1.1, 1);
      man(g, 180, 350, o.cu, true);
      if (ball && ball.out === 'gec') ballD(g, 180, ky + 12, 6);   // kaleci topu ayağından aldı
      else if (ball) {
        const q = Math.min(1, ball.t / .7), ty = ball.out === 'kurtaris' ? ky - 8 : ball.out === 'aut' ? -10 : 16, tx = ball.out === 'aut' ? 196 : 186;
        ballD(g, lerp(180, tx, q), lerp(338, ty, q) - Math.sin(q * Math.PI) * (ball.out === 'aut' ? 150 : 110), 6 + Math.sin(q * Math.PI) * 5);
      } else ballD(g, 186, 338, 6);
      // güç çubuğu (sağda dikey)
      const bx = 326, by = 150, bh = 230;
      g.fillStyle = 'rgba(0,0,0,.55)'; rr(g, bx - 4, by - 4, 22, bh + 8, 6); g.fill();
      g.fillStyle = '#7a1f1f'; g.fillRect(bx, by, 14, bh); g.fillStyle = '#2fbf71'; g.fillRect(bx, by + bh - (z0 + zw) * bh, 14, zw * bh);
      if (!done) { g.fillStyle = '#fff'; g.fillRect(bx - 5, by + bh - pw * bh - 2, 24, 4); }
      if (!done) head(g, kp() < .35 ? tt('BEKLE') : tt('ŞİMDİ!'), 160, 424, 22, kp() < .35 ? 'rgba(255,255,255,.8)' : '#ffd23f');
      timer(g, 1 - kp());
    },
  };
}

// ---------- v26: mevkiye özel yeni anlar ----------
// Ortak: arkadaş/rakip/kaleci çizimi man(); sonuçlar mevcut sonuç kodlarıyla (ok/kesildi, kurtardi/yedi, kapildi/gecildi, gecti/kaptirdi)
const unit = (dx, dy) => { const L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L, L]; };
function bar(g, f0, f1, p, y = 418) {   // zamanlama çubuğu: yeşil bölge [f0,f1], beyaz imleç p
  const bx0 = 40, bw = 280;
  g.fillStyle = 'rgba(0,0,0,.55)'; rr(g, bx0 - 4, y - 4, bw + 8, 26, 6); g.fill();
  g.fillStyle = '#7a1f1f'; g.fillRect(bx0, y, bw, 18); g.fillStyle = '#2fbf71'; g.fillRect(bx0 + f0 * bw, y, (f1 - f0) * bw, 18);
  if (p >= 0) { g.fillStyle = '#fff'; g.fillRect(bx0 + clamp(p, 0, 1) * bw - 2, y - 5, 4, 28); }
}
function ring(g, x, y, r, on, fill) { g.beginPath(); g.arc(x, y, r, 0, 7); if (fill) { g.fillStyle = on ? 'rgba(47,191,113,.22)' : 'rgba(255,255,255,.06)'; g.fill(); } g.lineWidth = on ? 3 : 2; g.strokeStyle = on ? OKC() : 'rgba(255,255,255,.3)'; g.stroke(); }
function flight(g, b, dur, arc = 0) {   // b: {x0,y0,x1,y1,t}: topun uçuşu, arc: yükseklik
  const q = Math.min(1, b.t / dur), h = Math.sin(q * Math.PI) * arc;
  if (arc) { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(lerp(b.x0, b.x1, q), lerp(b.y0, b.y1, q) + 4, 6, 3, 0, 0, 7); g.fill(); }
  ballD(g, lerp(b.x0, b.x1, q), lerp(b.y0, b.y1, q) - h, 6 + h / 18);
}

// Uzun degaj (kaleci): arkadaşına bas, basılı tut; uçuş noktası ileri geri gider, halkaya girince bırak.
function degajGame(m, o) {
  const V = o.vr || {}, me = { x: 180, y: 418 }, R = 20 + o.skill * 12, w = (1.5 + o.oppQ * .7) * o.hard * (V.sp || 1), T = clamp(5.5 / o.hard * (V.t || 1), 3.5, 6);
  const mates = [{ x: rnd(60, 120), y: rnd(240, 270) }, { x: rnd(240, 300), y: rnd(160, 190) }, { x: rnd(130, 230), y: rnd(80, 110) }].map((p, i) => ({ ...p, ph: rnd(0, 6), sp: 18 + i * 8 }));
  const opps = mates.map(p => ({ x: p.x, y: p.y, ph: rnd(0, 6) })), Lmax = 380;
  let t = 0, sel = -1, ht = 0, pw = 0, done = false, ball = null;
  const dir = () => { const q = mates[sel]; return unit(q.x - me.x, q.y - me.y); };
  const landAt = () => { const [ux, uy] = dir(); return { x: me.x + ux * pw * Lmax, y: me.y + uy * pw * Lmax }; };
  const end = (out, ok, L) => { done = true; ball = { x0: me.x, y0: me.y - 8, x1: L.x, y1: L.y, t: 0 }; if (ok) { m.burst(L.x, L.y, 14, ['#fff', OKC()], 130); sfx.up(); } else { m.shake(5); sfx.ooh(); } m.finish({ out }); };
  return {
    _s: { mates, opps, me, R, land: () => (sel >= 0 ? landAt() : null) },
    down(x, y) { if (done || sel >= 0) return; let b = -1, bd = 70; mates.forEach((q, i) => { const d = Math.hypot(x - q.x, y - q.y); if (d < bd) { bd = d; b = i; } }); if (b >= 0) { sel = b; ht = 0; sfx.click(); } },
    up() {
      if (done || sel < 0) return; sfx.kick();
      const L = landAt(), q = mates[sel], dm = hyp(L, q), dop = Math.min(...opps.map(p => hyp(L, p)));
      if (dm <= R) end(dop < 14 ? 'kesildi' : 'ok', dop >= 14, L); else end(dop < 24 ? 'kesildi' : 'bos', false, L);
    },
    update(dt) {
      if (done) return; t += dt;
      mates.forEach((q, i) => { q.x = clamp(q.x + Math.sin(t * .9 + q.ph) * q.sp * dt, 30, 330); const p = opps[i], a = t * (1.2 + o.oppQ * .8) + p.ph; p.x = q.x + Math.sin(a) * 30; p.y = q.y - 14 + Math.cos(a * .8) * 16; });
      if (sel >= 0) { ht += dt; pw = .5 - .5 * Math.cos(ht * w); }
      if (t >= T) end('gec', false, { x: me.x, y: me.y - 30 });
    },
    after(dt) { if (ball) ball.t += dt; },
    draw(g) {
      pitch(g);
      g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; g.strokeRect(70, 322, 220, 130); g.strokeRect(130, 408, 100, 44);
      mates.forEach((q, i) => { if (!done) ring(g, q.x, q.y, R, sel === i && hyp(landAt(), q) <= R, sel === i); man(g, q.x, q.y, o.cu, false); });
      opps.forEach(p => man(g, p.x, p.y, o.co, false));
      man(g, me.x, me.y, '#ffd23f', true);
      if (sel >= 0 && !done) {
        const L = landAt(); g.setLineDash([5, 7]); g.strokeStyle = 'rgba(255,210,63,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(me.x, me.y - 8); g.lineTo(mates[sel].x, mates[sel].y); g.stroke(); g.setLineDash([]);
        g.beginPath(); g.arc(L.x, L.y, 7, 0, 7); g.fillStyle = '#ffd23f'; g.fill(); g.strokeStyle = '#15120f'; g.lineWidth = 2; g.stroke();
        head(g, tt('BIRAK!'), 180, 300, 18, hyp(L, mates[sel]) <= R ? OKC() : 'rgba(255,255,255,.5)');
      }
      if (ball) flight(g, ball, .8, 70); else ballD(g, me.x + 10, me.y - 12, 6);
      if (sel < 0 && !done) head(g, tt('ARKADAŞINA BAS, TUT'), 180, 300, 18, 'rgba(255,255,255,.85)');
      timer(g, done ? 0 : 1 - t / T);
    },
  };
}

// Refleks (kaleci): yakın mesafeden şut, bazen savunmacıya çarpıp yön değiştirir. Şuttan sonra topun gittiği tarafa dokun.
function reflexGame(m, o) {
  const V = o.vr || {}, s = { x: rnd(120, 240), y: rnd(150, 175) }, d = { x: 0, y: 98 }, tv = clamp((.66 - o.oppQ * .1) / o.hard / (V.sp || 1), .42, .78), reach = 20 + o.skill * 14;
  d.x = clamp(s.x + rnd(-18, 18), 120, 240);
  const k = { x: 180, y: 30 }; let t = 0, wait = rnd(.9, 1.8), ph = 'wait', st = 0, dive = null, done = false, tx = Math.random() < .5 ? rnd(146, 162) : rnd(198, 214), defl = Math.random() < .5, flip = false;
  const endX = () => (flip ? 360 - tx : tx);
  const ballAt = q => { if (!defl || q < .42) { const qq = defl ? q / .42 : q, ex = defl ? d.x : tx, ey = defl ? d.y : 14; return { x: lerp(s.x, ex, qq), y: lerp(s.y - 10, ey, qq) }; } const qq = (q - .42) / .58; return { x: lerp(d.x, endX(), qq), y: lerp(d.y, 14, qq) }; };
  const end = (out, ok) => { done = true; if (ok) { m.burst(k.x, k.y + 6, 18, ['#fff', OKC()], 150); m.shake(6); sfx.save(); sfx.up(); } else { m.shake(7); m.flash(.2); sfx.conceded(); } m.finish({ out }); };
  return {
    _s: { k, endX: () => endX(), ph: () => ph },
    down(x) {
      if (done || dive) return; dive = { x: clamp(x, 142, 218) }; sfx.swoosh();
      if (ph === 'wait') { tx = dive.x < 180 ? rnd(198, 214) : rnd(146, 162); defl = false; }   // erken atıldın: ters köşe
    },
    update(dt) {
      if (done) return; t += dt;
      if (dive) k.x += clamp(dive.x - k.x, -560 * dt, 560 * dt);
      if (ph === 'wait') { wait -= dt; s.x += Math.sin(t * 4) * 20 * dt; if (wait <= 0) { ph = 'shot'; sfx.kick(); } return; }
      st += dt; const q = st / tv;
      if (defl && !flip && q >= .42) { flip = Math.random() < .7; if (flip) { sfx.kick(); m.shake(3); } }
      if (q >= 1) { if (dive && Math.abs(k.x - endX()) <= reach) end('kurtardi', true); else end('yedi', false); }
    },
    draw(g) {
      box(g);
      for (const x of [110, 250]) man(g, x + Math.sin(t * 2 + x) * 3, 120, o.co, false);
      man(g, d.x, d.y, o.cu, false); man(g, s.x, s.y, o.co, false);
      man(g, k.x, k.y, '#ffd23f', true, dive ? 1.3 : 1, dive ? .75 : 1);
      const b = ph === 'shot' ? ballAt(Math.min(1, st / tv)) : { x: s.x + 6, y: s.y - 10 }; ballD(g, b.x, b.y, 6);
      if (flip && st / tv < .7) head(g, tt('SEKTİ!'), d.x, d.y + 34, 18, '#ffd23f');
      head(g, ph === 'wait' ? tt('BEKLE…') : tt('ŞİMDİ!'), 180, 424, 22, ph === 'wait' ? 'rgba(255,255,255,.7)' : '#ffd23f');
    },
  };
}

// Süpürme (kaleci): savunmanın arkasına top atıldı. Analogla topa forvetten önce var, halkaya girince VUR.
function sweepGame(m, o) {
  const V = o.vr || {}, k = { x: 180, y: 40 }, tgt = { x: rnd(110, 250), y: rnd(150, 185) }, b = { x: tgt.x + rnd(-40, 40), y: 360 }, f = { x: b.x + (Math.random() < .5 ? -50 : 50), y: 330 };
  const sp = 150 + o.speed * 60, fv = (88 + o.oppQ * 44) * o.hard * (V.sp || 1), R = 24 + o.skill * 10;
  let t = 0, down = 0, done = false, clr = null;
  const end = (out, ok) => { done = true; if (ok) { clr = { x0: b.x, y0: b.y, x1: b.x < 180 ? -20 : 380, y1: b.y + 60, t: 0 }; m.burst(b.x, b.y, 16, ['#fff', OKC()], 150); m.shake(6); sfx.kick(); sfx.up(); } else { m.shake(7); m.flash(.2); sfx.conceded(); } m.finish({ out }); };
  return {
    _s: { k, b, f, R },
    act() { if (done || down > 0) return; if (hyp(k, b) <= R) end('kurtardi', true); else { down = .55; sfx.swoosh(); } },
    update(dt) {
      if (done) return; t += dt;
      const [bx, by, bl] = unit(tgt.x - b.x, tgt.y - b.y), bs = Math.min(bl, 230 * Math.exp(-t * .9) * dt + 6 * dt); b.x += bx * bs; b.y += by * bs;
      const [fx, fy] = unit(b.x - f.x, b.y - f.y); f.x += fx * fv * dt; f.y += fy * fv * dt;
      if (down > 0) down -= dt; else { k.x = clamp(k.x + m.sx * sp * dt, 30, 330); k.y = clamp(k.y + m.sy * sp * dt, 26, 330); }
      if (hyp(f, b) < 13) end('yedi', false);
    },
    after(dt) { if (clr) clr.t += dt; },
    draw(g) {
      box(g);
      g.setLineDash([6, 6]); g.strokeStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(10, 250); g.lineTo(350, 250); g.stroke(); g.setLineDash([]);
      for (const x of [70, 140, 220, 290]) man(g, x, 262 + Math.sin(t * 2 + x) * 3, o.cu, false);
      if (!done) ring(g, k.x, k.y, R, hyp(k, b) <= R, true);
      man(g, f.x, f.y, o.co, false); man(g, k.x, k.y, '#ffd23f', true, down > 0 ? 1.3 : 1, down > 0 ? .7 : 1);
      if (clr) flight(g, clr, .5, 40); else ballD(g, b.x, b.y, 6);
      if (!done && hyp(k, b) <= R) head(g, tt('VUR!'), 180, 424, 22, OKC());
    },
  };
}

// Ofsayt tuzağı (defans): pasör vurmadan hemen önce dokun, hat bir adım çıkar. Erken çıkarsan forvet bekler, geç kalırsan kaçar.
function offsideGame(m, o) {
  const V = o.vr || {}, tk = rnd(1.6, 2.6) / ((V.sp || 1) * Math.sqrt(o.hard)), zw = clamp((.32 + o.skill * .2 - o.oppQ * .1) / o.hard, .16, .5), ly0 = 226, fx = rnd(120, 240), px = rnd(120, 240);
  const xs = [70, 140, 220, 290], mi = xs.reduce((a, x, i) => (Math.abs(x - fx) < Math.abs(xs[a] - fx) ? i : a), 0);
  let t = 0, step = -1, done = false, okEnd = false, ly = ly0, fy = ly0 + 8, ball = null;
  const zone = [(tk - zw) / (tk + .5), tk / (tk + .5)];
  const end = (out, ok) => { done = true; okEnd = ok; if (ok) { m.burst(fx, fy, 14, ['#fff', OKC()], 130); sfx.whistle(1); sfx.up(); } else { m.shake(6); sfx.ooh(); } m.finish({ out }); };
  const kick = () => {   // pas çıktı: kararın sonucu
    sfx.kick(); ball = { x0: px, y0: 352, x1: fx + 30, y1: ly0 - 90, t: 0 };
    const at = step < 0 ? 99 : tk - step;
    if (at >= 0 && at <= zw) end('kapildi', true); else end('gecildi', false);
  };
  return {
    _s: { zone, p: () => t / (tk + .5) },
    down() { if (done || step >= 0) return; step = t; sfx.click(); },
    update(dt) {
      if (done) return; t += dt;
      if (step >= 0) ly = Math.min(ly0 + 26, ly + 90 * dt);   // hat topa doğru bir adım çıkar
      fy = step >= 0 && tk - step > zw ? ly + 8 : ly0 + 8;   // erken çıkışta forvet de geri çekilir, ofsayta düşmez
      if (t >= tk) kick();
    },
    after(dt) { if (ball) ball.t += dt; },
    draw(g) {
      pitch(g);
      g.setLineDash([6, 6]); g.strokeStyle = 'rgba(255,210,63,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(10, ly); g.lineTo(350, ly); g.stroke(); g.setLineDash([]);
      xs.forEach((x, i) => man(g, x, ly + (i === mi ? 0 : Math.sin(t * 3 + i) * 2), o.cu, i === mi));
      const run = done && ball && !okEnd ? Math.min(1, ball.t / .6) * 110 : 0;
      man(g, fx + 10, fy - run, o.co, false);
      const wind = clamp(t / tk, 0, 1); man(g, px, 360, o.co, false);
      if (!done) { g.beginPath(); g.arc(px, 360, 22, -Math.PI / 2, -Math.PI / 2 + wind * Math.PI * 2); g.strokeStyle = wind > 1 - zw / tk ? OKC() : '#ffd23f'; g.lineWidth = 3; g.stroke(); }
      if (ball) flight(g, ball, .6, 30); else ballD(g, px + 8, 350, 6);
      if (done && okEnd) head(g, tt('OFSAYT!'), 180, 150, 30, '#ffd23f');
      bar(g, zone[0], zone[1], t / (tk + .5));
      if (step < 0 && !done) head(g, tt('HATTI ÇIKAR: DOKUN'), 180, 396, 18, 'rgba(255,255,255,.85)');
    },
  };
}

// Çizgiden çıkarma (defans): kaleci yerde, top boş kaleye yuvarlanıyor. Analogla topa yetiş, halkana girince VUR.
function clearGame(m, o) {
  const V = o.vr || {}, b = { x: rnd(140, 220), y: rnd(175, 205) }, gx = rnd(150, 210), me = { x: Math.random() < .5 ? rnd(50, 90) : rnd(270, 310), y: rnd(240, 290) }, f = { x: b.x + rnd(-30, 30), y: b.y + 70 };
  const bv = (66 + o.oppQ * 30) * o.hard * (V.sp || 1), fv = (70 + o.oppQ * 30) * o.hard, sp = 130 + o.speed * 60, R = 22 + o.skill * 10;
  let t = 0, swing = 0, done = false, clr = null;
  const end = (out, ok) => { done = true; if (ok) { clr = { x0: b.x, y0: b.y, x1: b.x < 180 ? -20 : 380, y1: b.y + 40, t: 0 }; m.burst(b.x, b.y, 16, ['#fff', OKC()], 150); m.shake(6); sfx.kick(); sfx.save(); sfx.up(); } else { m.shake(7); m.flash(.2); sfx.conceded(); } m.finish({ out }); };
  return {
    _s: { me, b, R },
    act() { if (done || swing > 0) return; if (hyp(me, b) <= R) end('kapildi', true); else { swing = .4; sfx.swoosh(); } },
    update(dt) {
      if (done) return; t += dt; swing -= dt;
      const [bx, by] = unit(gx - b.x, 6 - b.y); b.x += bx * bv * dt; b.y += by * bv * dt;
      const [fx, fy] = unit(b.x - f.x, b.y - f.y); f.x += fx * fv * dt; f.y += fy * fv * dt;
      me.x = clamp(me.x + m.sx * sp * dt, 20, 340); me.y = clamp(me.y + m.sy * sp * dt, 12, 400);
      if (b.y <= 10 || hyp(f, b) < 12) end('gecildi', false);
    },
    after(dt) { if (clr) clr.t += dt; },
    draw(g) {
      box(g);
      man(g, 120, 40, '#ffd23f', false, 1.3, .6);   // yerdeki kaleci
      g.setLineDash([4, 6]); g.strokeStyle = 'rgba(255,77,77,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(gx, 8); g.stroke(); g.setLineDash([]);
      if (!done) ring(g, me.x, me.y, R, hyp(me, b) <= R, true);
      man(g, f.x, f.y, o.co, false); man(g, me.x, me.y, o.cu, true, swing > 0 ? 1.25 : 1, swing > 0 ? .8 : 1);
      if (clr) flight(g, clr, .5, 50); else ballD(g, b.x, b.y, 6);
      if (!done && hyp(me, b) <= R) head(g, tt('VUR!'), 180, 424, 22, OKC());
    },
  };
}

// Hava topu (defans): uzun top iniyor. Analogla gölgenin üstüne git, halka yeşilken ATLA. Forvet de geliyor.
function airGame(m, o) {
  const V = o.vr || {}, s0 = { x: rnd(80, 280), y: 470 }, L = { x: rnd(120, 240), y: rnd(170, 230) }, Tf = clamp(rnd(1.9, 2.5) / ((V.sp || 1) * Math.sqrt(o.hard)), 1.4, 2.6);
  const me = { x: L.x + (Math.random() < .5 ? -1 : 1) * rnd(60, 100), y: L.y - rnd(30, 70) }, f = { x: L.x + rnd(-70, 70), y: L.y + rnd(60, 90) };
  const sp = 140 + o.speed * 55, fv = (52 + o.oppQ * 28) * o.hard, R = 20 + o.skill * 10, win = clamp(.13 + o.skill * .08 - o.oppQ * .04, .08, .22);
  let t = 0, jump = 0, done = false, okEnd = false, clr = null;
  const q = () => Math.min(1, t / Tf), hgt = () => Math.sin(q() * Math.PI * .5 + Math.PI * .5) * 110 * (1 - q()) + (1 - q()) * 20;
  const inWin = () => q() >= 1 - win - .04 && q() <= 1;
  const end = (out, ok) => { done = true; okEnd = ok; if (ok) { clr = { x0: L.x, y0: L.y, x1: L.x + rnd(-120, 120), y1: 470, t: 0 }; m.burst(me.x, me.y - 10, 16, ['#fff', OKC()], 150); m.shake(6); sfx.kick(); sfx.up(); } else { m.shake(6); sfx.ooh(); } m.finish({ out }); };
  return {
    _s: { me, L, R, inWin, q },
    act() {
      if (done || jump > 0) return; jump = .35; sfx.swoosh();
      if (inWin() && hyp(me, L) <= R) end('kapildi', true); else if (q() > .7) end('gecildi', false);
    },
    update(dt) {
      if (done) return; t += dt; jump -= dt;
      if (jump <= 0) { me.x = clamp(me.x + m.sx * sp * dt, 20, 340); me.y = clamp(me.y + m.sy * sp * dt, 40, 420); }
      const [fx, fy, fl] = unit(L.x - f.x, L.y - f.y); if (fl > 24) { f.x += fx * fv * dt; f.y += fy * fv * dt; }
      if (q() >= 1) end('gecildi', false);
    },
    after(dt) { if (clr) clr.t += dt; },
    draw(g) {
      pitch(g);
      const bx = lerp(s0.x, L.x, q()), by = lerp(s0.y, L.y, q()), h = done ? 0 : hgt();
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(L.x, L.y, R, R * .5, 0, 0, 7); g.fill();
      if (!done) { g.beginPath(); g.arc(L.x, L.y, R + h * .5, 0, 7); g.strokeStyle = inWin() ? OKC() : 'rgba(255,210,63,.6)'; g.lineWidth = inWin() ? 3.5 : 2; g.stroke(); }
      man(g, f.x, f.y, o.co, false); man(g, me.x, me.y - (jump > 0 ? 8 : 0), o.cu, true, jump > 0 ? 1.15 : 1, 1);
      if (clr) flight(g, clr, .7, 90);
      else if (!done) { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(bx, by + 4, 6, 3, 0, 0, 7); g.fill(); ballD(g, bx, by - h, 6 + h / 16); }
      else ballD(g, f.x + 8, f.y - 6, 6);
      if (!done) head(g, inWin() ? tt('ATLA!') : tt('GÖLGEYE GİT'), 180, 424, 20, inWin() ? OKC() : 'rgba(255,255,255,.8)');
    },
  };
}

// Kanat değiştirme (orta saha): parmağını kaydır; yön ve uzunluk topun nereye düşeceğini belirler. Kanattaki arkadaşının halkasına düşür.
function switchGame(m, o) {
  const V = o.vr || {}, left = Math.random() < .5, me = { x: left ? 90 : 270, y: 380 }, mate = { x: left ? 300 : 60, y: rnd(110, 160), vy: -(22 + o.oppQ * 10) };
  const fb = { x: mate.x + (left ? -40 : 40), y: mate.y + 30 }, R = 24 + o.skill * 12, T = clamp(6 / o.hard * (V.t || 1), 3.6, 6.5);
  const crowd = [{ x: me.x + (left ? 40 : -40), y: me.y - 40 }, { x: me.x, y: me.y - 90 }, { x: 180, y: 300 }];
  let t = 0, st = null, cur = null, done = false, ball = null;
  const landOf = (a, b) => { const [ux, uy, Ls] = unit(b.x - a.x, b.y - a.y), d = clamp(Ls * 2.5, 40, 440); return { x: me.x + ux * d, y: me.y - 8 + uy * d }; };
  const end = (out, ok, L) => { done = true; ball = { x0: me.x, y0: me.y - 8, x1: L.x, y1: L.y, t: 0 }; if (ok) { m.burst(L.x, L.y, 14, ['#fff', OKC()], 130); sfx.up(); } else { m.shake(5); sfx.ooh(); } m.finish({ out }); };
  return {
    _s: { me, mate, fb, R },
    down(x, y) { if (!done) { st = { x, y }; cur = { x, y }; } },
    move(x, y) { if (st) cur = { x, y }; },
    up(x, y) {
      if (done || !st) return; cur = { x, y }; const sw = Math.hypot(x - st.x, y - st.y); if (sw < 16) { st = null; return; }
      sfx.kick(); const L = landOf(st, cur), dm = hyp(L, mate), dfb = Math.min(hyp(L, fb), ...crowd.map(c => hyp(L, c)));
      st = null; if (dm <= R && dfb > dm + 4) end('ok', true, L); else if (dfb < 28) end('kesildi', false, L); else end('bos', false, L);
    },
    update(dt) {
      if (done) return; t += dt;
      mate.y = clamp(mate.y + mate.vy * dt, 60, 220); fb.x = lerp(fb.x, mate.x + (left ? -1 : 1) * (26 + Math.sin(t * 2) * 14), dt * (1 + o.oppQ)); fb.y = lerp(fb.y, mate.y + 16, dt * 1.5);
      crowd.forEach((c, i) => { c.x += Math.sin(t * 2 + i) * 30 * dt; });
      if (t >= T) end('gec', false, { x: crowd[0].x, y: crowd[0].y });
    },
    after(dt) { if (ball) ball.t += dt; },
    draw(g) {
      pitch(g);
      if (!done) ring(g, mate.x, mate.y, R, !!(st && cur && hyp(landOf(st, cur), mate) <= R), true);
      man(g, mate.x, mate.y, o.cu, false); man(g, fb.x, fb.y, o.co, false); crowd.forEach(c => man(g, c.x, c.y, o.co, false));
      man(g, me.x, me.y, o.cu, true);
      if (st && cur && !done) {
        const L = landOf(st, cur); g.setLineDash([5, 7]); g.strokeStyle = 'rgba(255,210,63,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(me.x, me.y - 8); g.quadraticCurveTo((me.x + L.x) / 2, Math.min(me.y, L.y) - 70, L.x, L.y); g.stroke(); g.setLineDash([]);
        g.beginPath(); g.arc(L.x, L.y, 7, 0, 7); g.fillStyle = '#ffd23f'; g.fill();
      }
      if (ball) flight(g, ball, .9, 90); else ballD(g, me.x + 8, me.y - 10, 6);
      if (!done && !st) head(g, tt('KAYDIR: YÖN + UZUNLUK'), 180, 424, 18, 'rgba(255,255,255,.85)');
      timer(g, done ? 0 : 1 - t / T);
    },
  };
}

// Top saklama (orta saha): rakip arkandan bastırıyor. Analogla topu ondan uzak tarafta tut; sıkışınca DÖN.
function shieldGame(m, o) {
  const V = o.vr || {}, me = { x: 180, y: 250 }, pr = { x: 180, y: 190 }, T = clamp(3.4 * o.hard * (V.t ? 1 / V.t : 1), 2.6, 4.4), sa = (74 + o.oppQ * 40) * o.hard * (V.sp || 1);
  let t = 0, ang = Math.PI / 2, cd = 0, done = false, lunge = 0, side = Math.random() < .5 ? 1 : -1, sw = rnd(.9, 1.5);
  const ball = () => ({ x: me.x + Math.cos(ang) * 16, y: me.y + Math.sin(ang) * 16 + 4 });
  const end = (out, ok) => { done = true; if (ok) { m.burst(me.x, me.y, 14, ['#fff', OKC()], 130); sfx.up(); } else { m.shake(6); sfx.ooh(); } m.finish({ out }); };
  return {
    _s: { me, pr, ball, T },
    act() { if (done || cd > 0) return; ang += Math.PI; cd = 1.1; sfx.swoosh(); },
    update(dt) {
      if (done) return; t += dt; cd -= dt; lunge -= dt;
      if (Math.hypot(m.sx, m.sy) > .3) { const ta = Math.atan2(m.sy, m.sx); let d = ta - ang; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; ang += clamp(d, -6 * dt, 6 * dt); }
      me.x = clamp(me.x + m.sx * 30 * dt, 120, 240); me.y = clamp(me.y + m.sy * 30 * dt, 200, 300);
      sw -= dt; if (sw <= 0) { side = -side; sw = rnd(.9, 1.5); }
      const b = ball(), v = sa * (lunge > 0 ? 2.1 : 1); let [ux, uy] = unit(b.x - pr.x, b.y - pr.y); [ux, uy] = unit(ux - uy * side * .6, uy + ux * side * .6); pr.x += ux * v * dt; pr.y += uy * v * dt;   // yandan dolanır
      if (lunge < -.8 && Math.random() < dt * 1.4) lunge = .3;
      const [px, py, pl] = unit(pr.x - me.x, pr.y - me.y); if (pl < 22) { pr.x = me.x + px * 22; pr.y = me.y + py * 22; }   // vücudun arada: içinden geçemez
      if (hyp(pr, b) < 11) end('kesildi', false); else if (t >= T) end('ok', true);
    },
    draw(g) {
      pitch(g);
      g.beginPath(); g.arc(me.x, me.y, 30, 0, 7); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2; g.stroke();
      for (const [x, y] of [[80, 120], [290, 140], [100, 380]]) man(g, x + Math.sin(t * 2 + x) * 4, y, o.cu, false);
      man(g, pr.x, pr.y, o.co, false, lunge > 0 ? 1.2 : 1, 1); man(g, me.x, me.y, o.cu, true);
      const b = ball(); ballD(g, b.x, b.y, 6);
      g.fillStyle = 'rgba(0,0,0,.5)'; rr(g, 60, 16, 240, 14, 5); g.fill(); g.fillStyle = '#2fbf71'; g.fillRect(62, 18, 236 * clamp(t / T, 0, 1), 10);
      if (!done && hyp(pr, b) < 26) head(g, cd > 0 ? tt('SIKIŞTIN') : tt('DÖN!'), 180, 424, 22, cd > 0 ? BADC() : '#ffd23f');
    },
  };
}

// Geri çevirme (kanat): çizgiye indin, çizgi boyunca kaleye yaklaşıyorsun. İçeri koşan arkadaşına yol yeşilken dokun.
function cutbackGame(m, o) {
  const V = o.vr || {}, side = Math.random() < .5 ? 1 : -1, me = { x: 180 + side * 150, y: 34 }, gk = { x: 180 + side * 30, y: 24 };
  const mates = [{ x: 180 - side * 20, y: 200, tx: 180 - side * 10, ty: 112 }, { x: 180 + side * 40, y: 230, tx: 180 + side * 20, ty: 70 }];
  const d = { x: 180 + side * 70, y: 90 }, mv = 40 * o.hard, lw = clamp(20 - o.skill * 5 + o.oppQ * 4, 12, 26), T = clamp(3.4 / o.hard * (V.t || 1), 2.4, 4);
  let t = 0, done = false, ball = null;
  const blocked = q => segD(d.x, d.y, me.x, me.y + 6, q.x, q.y) < lw;
  const end = (out, ok, q) => { done = true; ball = { x0: me.x, y0: me.y + 6, x1: q.x, y1: q.y, t: 0 }; if (ok) { m.burst(q.x, q.y, 14, ['#fff', OKC()], 130); sfx.up(); } else { m.shake(5); sfx.ooh(); } m.finish({ out }); };
  return {
    _s: { mates, blocked, me },
    down(x, y) { if (done) return; let b = null, bd = 60; for (const q of mates) { const dd = Math.hypot(x - q.x, y - q.y); if (dd < bd) { bd = dd; b = q; } } if (!b) return; sfx.kick(); if (blocked(b)) end('kesildi', false, { x: d.x, y: d.y }); else end('ok', true, b); },
    update(dt) {
      if (done) return; t += dt;
      me.x += -side * 34 * dt; me.x = side > 0 ? Math.max(me.x, 240) : Math.min(me.x, 120);
      for (const q of mates) { q.x = lerp(q.x, q.tx, dt * .9); q.y = lerp(q.y, q.ty, dt * .9); }
      const tgt = mates[Math.floor(t * .8) % 2], mx = (me.x + tgt.x) / 2, my = (me.y + tgt.y) / 2;
      d.x += clamp(mx - d.x, -mv * dt * 2, mv * dt * 2); d.y += clamp(my - d.y, -mv * dt, mv * dt);
      gk.x = lerp(gk.x, 180 + side * 26, dt);
      if (t >= T) end('gec', false, { x: d.x, y: d.y });
    },
    after(dt) { if (ball) ball.t += dt; },
    draw(g) {
      box(g);
      if (!done) for (const q of mates) { const bl = blocked(q); g.strokeStyle = bl ? BADC() : OKC(); g.lineWidth = 3; g.setLineDash(bl ? [4, 6] : []); g.beginPath(); g.moveTo(me.x, me.y + 6); g.lineTo(q.x, q.y); g.stroke(); g.setLineDash([]); }
      man(g, gk.x, gk.y, '#ffd23f', false); man(g, d.x, d.y, o.co, false); man(g, 180 - side * 60, 150, o.co, false);
      for (const q of mates) man(g, q.x, q.y, o.cu, false);
      man(g, me.x, me.y, o.cu, true);
      if (ball) flight(g, ball, .35); else ballD(g, me.x - side * 8, me.y + 8, 6);
      if (!done) { head(g, tt('ARKADAŞINA DOKUN'), 180, 424, 18, 'rgba(255,255,255,.85)'); timer(g, 1 - t / T); }
    },
  };
}

// Hız düellosu (kanat, forvet): topu savunmanın arkasına attın. Ekrana hızlı hızlı dokun, topa rakipten önce var.
function sprintGame(m, o) {
  const V = o.vr || {}, b = { x: 180, y: 120 }, me = { x: 150, y: 380, v: 60 }, d = { x: 215, y: 372 }, dv = (118 + o.oppQ * 46) * o.hard * (V.sp || 1);
  const kick = 26 + o.speed * 16, vmax = 175 + o.speed * 50;
  let t = 0, done = false, taps = 0, okEnd = false;
  const end = (out, ok) => { done = true; okEnd = ok; if (ok) { m.burst(b.x, b.y, 16, ['#fff', OKC()], 150); sfx.up(); } else { m.shake(6); sfx.ooh(); } m.finish({ out }); };
  const tap = () => { if (done) return; me.v = Math.min(vmax, me.v + kick); taps++; if (taps % 2) sfx.click(); };
  return {
    _s: { me, d, b },
    down() { tap(); }, act() { tap(); },
    update(dt) {
      if (done) return; t += dt; me.v = Math.max(50, me.v - 95 * dt);
      b.y = Math.max(110, b.y - 4 * dt);
      const [mx, my, ml] = unit(b.x - me.x, b.y - me.y); me.x += mx * me.v * dt; me.y += my * me.v * dt;
      const [dx, dy, dl] = unit(b.x - d.x, b.y - d.y); d.x += dx * dv * dt; d.y += dy * dv * dt;
      if (ml < 12) end('gecti', true); else if (dl < 12) end('kaptirdi', false);
    },
    draw(g) {
      pitch(g);
      g.setLineDash([6, 6]); g.strokeStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(me.x, me.y); g.moveTo(b.x, b.y); g.lineTo(d.x, d.y); g.stroke(); g.setLineDash([]);
      man(g, 180, 40, '#ffd23f', false);
      man(g, d.x, d.y, o.co, false); man(g, me.x, me.y, o.cu, true); ballD(g, b.x, b.y, 6);
      g.fillStyle = 'rgba(0,0,0,.5)'; rr(g, 60, 16, 240, 14, 5); g.fill(); g.fillStyle = me.v > dv ? '#2fbf71' : '#ffd23f'; g.fillRect(62, 18, 236 * clamp(me.v / vmax, 0, 1), 10);
      if (!done) head(g, tt('DOKUN! DOKUN!'), 180, 424, 24, Math.sin(t * 14) > 0 ? '#ffd23f' : '#fff');
    },
  };
}

// Sırtı dönük (forvet): stoper arkandan itiyor; ibre kaydıkça karşı tarafa dokun, ibreyi yeşilde tut.
function holdGame(m, o) {
  const V = o.vr || {}, T = clamp(2.6 * Math.sqrt(o.hard), 2.2, 3.4), zw = clamp(.42 + o.skill * .18 - o.oppQ * .1, .3, .6), push = (1.1 + o.oppQ * .8) * o.hard * (V.sp || 1);
  let t = 0, n = 0, v = 0, ft = 0, f = 0, done = false, okEnd = false, held = 0;
  const end = (out, ok) => { done = true; okEnd = ok; if (ok) { m.burst(180, 260, 14, ['#fff', OKC()], 130); sfx.up(); } else { m.shake(6); sfx.ooh(); } m.finish({ out }); };
  return {
    _s: { n: () => n, zw },
    down(x) { if (done) return; v += x < 180 ? -1.05 : 1.05; sfx.click(); },
    update(dt) {
      if (done) return; t += dt; ft -= dt;
      if (ft <= 0) { f = (Math.random() < .5 ? -1 : 1) * push * rnd(.8, 1.3); ft = rnd(.6, 1.1); }
      v += f * dt * 2.2; v *= Math.exp(-3 * dt); n += v * dt;
      if (Math.abs(n) <= zw) held += dt;
      if (Math.abs(n) >= 1 || t > T * 2.2) end('kaptirdi', false); else if (held >= T) end('gecti', true);
    },
    draw(g) {
      box(g);
      const lean = n * 14;
      man(g, 180 + lean * .6, 236, o.co, false);
      man(g, 180 + lean, 258, o.cu, true); ballD(g, 180 + lean * 1.4, 276, 6);
      man(g, 110, 330, o.cu, false); man(g, 250, 170, o.co, false);
      const bx0 = 40, bw = 280, y = 418, cx = bx0 + bw / 2;
      g.fillStyle = 'rgba(0,0,0,.55)'; rr(g, bx0 - 4, y - 4, bw + 8, 26, 6); g.fill();
      g.fillStyle = '#7a1f1f'; g.fillRect(bx0, y, bw, 18); g.fillStyle = '#2fbf71'; g.fillRect(cx - zw * bw / 2, y, zw * bw, 18);
      g.fillStyle = '#fff'; g.fillRect(cx + clamp(n, -1, 1) * bw / 2 - 2, y - 5, 4, 28);
      g.fillStyle = 'rgba(0,0,0,.5)'; rr(g, 60, 16, 240, 14, 5); g.fill(); g.fillStyle = '#2fbf71'; g.fillRect(62, 18, 236 * clamp(held / T, 0, 1), 10);
      if (!done) { head(g, '◀', 40, 380, 30, n > zw * .6 ? '#ffd23f' : 'rgba(255,255,255,.35)'); head(g, '▶', 320, 380, 30, n < -zw * .6 ? '#ffd23f' : 'rgba(255,255,255,.35)'); head(g, tt('KARŞI TARAFA DOKUN'), 180, 392, 16, 'rgba(255,255,255,.8)'); }
    },
  };
}

// Önde baskı (forvet, orta saha): stoper topla oyalanıyor. Analogla yaklaş; topu ayağından açtığı an (halka yeşil) KAP.
function pressGame(m, o) {
  const V = o.vr || {}, cb = { x: rnd(120, 240), y: 130, vx: 0 }, me = { x: 180, y: 360 }, sp = 140 + o.speed * 55, R = 30 + o.skill * 10, T = clamp(5.4 / o.hard * (V.t || 1), 3.6, 6);
  let t = 0, loose = 0, nextL = rnd(.7, 1.2), cd = 0, done = false, okEnd = false, bo = 0;
  const ball = () => ({ x: cb.x + cb.vx * .1, y: cb.y + 14 + bo });
  const end = (out, ok) => { done = true; okEnd = ok; if (ok) { m.burst(me.x, me.y, 16, ['#fff', OKC()], 150); m.shake(5); sfx.save(); sfx.up(); } else { m.shake(5); sfx.ooh(); } m.finish({ out }); };
  return {
    _s: { me, cb, ball, R, loose: () => loose > 0 },
    act() {
      if (done || cd > 0) return; cd = .6; sfx.swoosh();
      const d = hyp(me, ball()); if (d > R) return;
      if (loose > 0) end('kapildi', true); else if (Math.random() < .6) end('gecildi', false);
    },
    update(dt) {
      if (done) return; t += dt; cd -= dt; nextL -= dt;
      if (nextL <= 0 && loose <= 0) { loose = clamp(.42 - o.oppQ * .12, .22, .45) / o.hard; nextL = rnd(.9, 1.5); }
      if (loose > 0) { loose -= dt; bo = Math.min(22, bo + 120 * dt); } else bo = Math.max(0, bo - 90 * dt);
      const want = (me.x < cb.x ? 1 : -1) * (60 + o.oppQ * 40) * o.hard; cb.vx += (want - cb.vx) * Math.min(1, 3 * dt); cb.x = clamp(cb.x + cb.vx * dt, 50, 310);
      me.x = clamp(me.x + m.sx * sp * dt, 20, 340); me.y = clamp(me.y + m.sy * sp * dt, 60, 430);
      if (t >= T) end('gecildi', false);
    },
    draw(g) {
      pitch(g);
      g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; g.strokeRect(70, 8, 220, 90); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(140, 2, 80, 6);
      man(g, 180, 30, '#ffd23f', false); man(g, cb.x > 180 ? 90 : 270, 150, o.co, false);
      const b = ball(); if (!done) ring(g, b.x, b.y, 13, loose > 0, true);
      man(g, cb.x, cb.y, o.co, false); ballD(g, b.x, b.y, 6);
      if (!done) ring(g, me.x, me.y, R, hyp(me, b) <= R && loose > 0, false);
      man(g, me.x, me.y, o.cu, true);
      if (!done) head(g, loose > 0 && hyp(me, b) <= R ? tt('KAP!') : loose > 0 ? tt('TOP AÇILDI') : tt('YAKLAŞ'), 180, 424, 20, loose > 0 ? OKC() : 'rgba(255,255,255,.8)');
      timer(g, done ? 0 : 1 - t / T);
    },
  };
}

export const GAMES = {
  sut: (m, o) => shotGame(m, { ...o, variant: 'sut' }), kafa: (m, o) => shotGame(m, { ...o, variant: 'kafa' }),
  frikik: (m, o) => shotGame(m, { ...o, variant: 'frikik' }), penalti: (m, o) => shotGame(m, { ...o, variant: 'penalti' }),
  vole: (m, o) => shotGame(m, { ...o, variant: 'vole' }), rovesata: (m, o) => shotGame(m, { ...o, variant: 'rovesata' }),
  orta: (m, o) => crossGame(m, { ...o, variant: 'orta' }), korner: (m, o) => crossGame(m, { ...o, variant: 'korner' }),
  pas: passGame, calim: dribGame, savunma: defGame, kurtaris: keepGame, duvar: keepGame, penkurtar: (m, o) => keepGame(m, { ...o, pen: 1 }),
  kosu: (m, o) => timeGame(m, { ...o, variant: 'kosu' }), cikis: (m, o) => timeGame(m, { ...o, variant: 'cikis' }), ribaund: tapGame, markaj: trackGame,
  birebir: oneGame, blok: blockGame, kesme: cutGame, verkac: wallGame, asirtma: chipGame, kpas: boxPassGame,
  degaj: degajGame, refleks: reflexGame, supurme: sweepGame, ofsayt: offsideGame, uzaklastir: clearGame, havatop: airGame,
  diyagonal: switchGame, koruma: shieldGame, geri: cutbackGame, hiz: sprintGame, sirt: holdGame, pres: pressGame,
};
const PADS = { calim: tt('ÇALIM'), savunma: tt('KAY'), markaj: tt('PRES'), kurtaris: tt('UZAN'), duvar: tt('UZAN'), penkurtar: tt('UZAN'), birebir: tt('KAPAN'), blok: tt('BLOK'), supurme: tt('VUR'), uzaklastir: tt('VUR'), havatop: tt('ATLA'), koruma: tt('DÖN'), pres: tt('KAP') };   // analog + eylem tuşu kullanan oyunlar

// Gol tekrarı: oyunun son ~3,5 saniyesi küçük karelerle halka tamponda tutulur; gol olursa kareler JPEG'e çevrilip sonuca eklenir (res.clip)
const RW = 216, RH = 276, RF = 1 / 16, RN = 72;
export class Mini {
  constructor(cv) {
    this.cv = cv; this.g = cv.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.px = W / 2; this.py = H / 2; this.hasP = false; this.game = null; this.res = null; this.started = false;
    this.p = []; this.sh = 0; this.slow = 1; this.slowT = 0; this.fl = 0; this.it = 0; this.sx = 0; this.sy = 0;
    // analog çubuk ve eylem tuşu: parmak sahayı kapatmasın diye sahanın altında durur
    this.pad = cv.parentElement.querySelector('.pad');
    if (this.pad) {
      const st = this.pad.querySelector('.stick'), nub = st.firstElementChild, btn = this.pad.querySelector('.pbtn'); let sid = null;
      const begin = () => { if (this.game && !this.started) { this.started = true; sfx.whistle(1); } };
      const mv = e => { const r = st.getBoundingClientRect(), R = r.width / 2, k = R * .6; let x = (e.clientX - r.left - R) / k, y = (e.clientY - r.top - R) / k; const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; } this.sx = x; this.sy = y; nub.style.transform = `translate(${x * k}px,${y * k}px)`; };
      st.addEventListener('pointerdown', e => { e.preventDefault(); sid = e.pointerId; try { st.setPointerCapture(sid); } catch (x) { /* sentetik */ } begin(); mv(e); });
      st.addEventListener('pointermove', e => { if (e.pointerId === sid) mv(e); });
      const end = e => { if (e.pointerId !== sid) return; sid = null; this.sx = this.sy = 0; nub.style.transform = ''; };
      st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
      btn.addEventListener('pointerdown', e => { e.preventDefault(); if (!this.started) return begin(); if (this.game && !this.res && this.game.act) this.game.act(); });
      const keys = {}, K = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
      const kb = () => { let x = 0, y = 0; for (const k in keys) if (keys[k]) { x += K[k][0]; y += K[k][1]; } const L = Math.hypot(x, y) || 1; this.sx = x / L; this.sy = y / L; };
      window.addEventListener('keydown', e => { if (!this.game || this.pad.hidden) return; if (K[e.key]) { e.preventDefault(); begin(); keys[e.key] = 1; kb(); } else if (e.key === ' ') { e.preventDefault(); if (this.started && !this.res && this.game.act) this.game.act(); else begin(); } });
      window.addEventListener('keyup', e => { if (K[e.key]) { keys[e.key] = 0; kb(); } });
    }
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    cv.addEventListener('pointerdown', e => {
      e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* sentetik olay */ }
      [this.px, this.py] = pos(e); this.hasP = true;
      if (this.res && this.cam && this.endT > 1.5) { this.endT = 9; return; }   // tekrarı geç
      if (!this.game || this.res) return;
      if (!this.started) { this.started = true; this.skipUp = true; this.hasP = false; sfx.whistle(1); return; }   // başlatma dokunuşu oyunu yönlendirmesin
      if (this.game.down) this.game.down(this.px, this.py);
    });
    cv.addEventListener('pointermove', e => { [this.px, this.py] = pos(e); if (this.game && this.started && !this.res && this.game.move) this.game.move(this.px, this.py); });
    const up = e => { [this.px, this.py] = pos(e); if (this.skipUp) { this.skipUp = false; return; } if (this.game && this.started && !this.res && this.game.up) this.game.up(this.px, this.py); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  burst(x, y, n, cols, spd = 170) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), s = rnd(.3, 1) * spd; this.p.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, l: rnd(.4, 1), c: cols[i % cols.length], r: rnd(1.5, 4) }); } }
  shake(v) { this.sh = Math.max(this.sh, v); }
  slowmo(f, d) { this.slow = f; this.slowT = d; }
  recFrame(rdt) {
    if (GFX.low) return;
    if (!this.rp) this.rp = Array.from({ length: RN }, () => { const c = document.createElement('canvas'); c.width = RW; c.height = RH; return c; });
    this.rt += rdt; if (this.rt < RF) return; this.rt = 0;
    this.rp[this.ri].getContext('2d').drawImage(this.cv, 0, 0, RW, RH); this.ri = (this.ri + 1) % RN; this.rn = Math.min(RN, this.rn + 1);
  }
  recClip() {
    const out = [];
    try { for (let i = 0; i < this.rn; i++) out.push(this.rp[(this.ri - this.rn + i + RN) % RN].toDataURL('image/jpeg', .7)); } catch (e) { return null; }
    return out.length > 10 ? out : null;
  }
  flash(a) { this.fl = a; }
  finish(r) {
    if (this.res) return; this.res = r; this.endT = 0;
    if (r.out === 'gol' || r.out === 'kurtardi') { EV.flash = 1; if (!GFX.low) this.burst(W / 2, -10, 46, [ME.c1, ME.c2, '#fff'], 280); }   // tribün ayağa kalkar, konfeti
  }
  play(kind, o) {
    return new Promise(resolve => {
      const tok = this.tok = (this.tok || 0) + 1;   // yeni oyun açılınca eskisinin döngüsü durur
      this.res = null; this.started = false; this.hasP = false; this.endT = 0; this.kind = kind; this.ri = 0; this.rn = 0; this.rt = 0; this.p = []; this.sh = 0; this.slow = 1; this.slowT = 0; this.fl = 0; this.it = 0;
      EV = { ...ENV0, c1: o.co || ENV0.c1, ...(o.env || {}), flash: 0 }; this.cam = null;
      ME = { c1: o.cu || '#ff6a2b', c2: o.cu2 || '#f2f2f2', skin: o.skin, hair: o.hair, hs: o.hs, num: o.num, long: o.long, boot: o.boot, tired: o.tired > 1 }; OP = { c1: o.co || '#5a6470', c2: o.co2 || '#1b1b1b' };
      this.game = GAMES[kind](this, o); this.sx = this.sy = 0;
      if (this.pad) { const P = PADS[kind]; this.pad.hidden = !P; this.cv.parentElement.classList.toggle('haspad', !!P); if (P) this.pad.querySelector('.pbtn').textContent = P; }
      let last = performance.now();
      // rAF arka planda durabilir; zamanlayıcı yedeği oyunun takılmasını önler.
      const next = f => { let done = false, ra = 0, to = 0; const run = () => { if (done) return; done = true; cancelAnimationFrame(ra); clearTimeout(to); f(performance.now()); }; ra = requestAnimationFrame(run); to = setTimeout(run, 60); };
      const loop = now => {
        if (tok !== this.tok || !this.game) return;
        const rdt = Math.min(0.033, (now - last) / 1000); last = now;
        if (this.slowT > 0) { this.slowT -= rdt; if (this.slowT <= 0) this.slow = 1; }
        const dt = rdt * this.slow, g = this.g;
        if (this.started && !this.res) this.game.update(dt); else if (this.res && this.game.after) this.game.after(dt);
        for (const q of this.p) { q.x += q.vx * rdt; q.y += q.vy * rdt; q.vy += 320 * rdt; q.l -= rdt; }
        this.p = this.p.filter(q => q.l > 0);
        g.save();
        if (this.sh > .3) { g.translate(rnd(-this.sh, this.sh), rnd(-this.sh, this.sh)); this.sh *= Math.exp(-9 * rdt); }
        this.game.draw(g); weather(g, W, H, EV.wx, clk(), { tod: EV.tod, gy: GY, lens: true }); if (EV.flash > 0) EV.flash = Math.max(0, EV.flash - rdt * .45);
        for (const q of this.p) { g.globalAlpha = clamp(q.l * 2, 0, 1); g.fillStyle = q.c; g.fillRect(q.x - q.r, q.y - q.r, q.r * 2, q.r * 2); }
        g.globalAlpha = 1; g.restore();
        if (this.started && (!this.res || this.endT < 1.3)) this.recFrame(rdt);
        if (this.fl > .01) { g.fillStyle = `rgba(255,255,255,${this.fl})`; g.fillRect(0, 0, W, H); this.fl *= Math.exp(-7 * rdt); }
        if (!this.started) { this.it += rdt; this.intro(); }
        if (this.res) {
          this.endT += rdt;
          const rep = !!this.cam && this.res.out === 'gol' && !GFX.low && !GFX.calm;   // golde kale arkası tekrar
          if (this.res.out === 'faul' || (this.res.out === 'ofsayt' && EV.lines !== false)) fig(g, W - 58, H - 22, 1.5, { c1: '#15120f', c2: '#ffd23f', pat: 'duz', pose: POSE.card(), card: this.res.out === 'faul' ? '#ffd23f' : '#ff6a2b' });   // hakem
          if (rep && this.endT > 1.5) netCam(g, clamp((this.endT - 1.5) / 1.4, 0, 1), this.cam, clk());
          else if (this.endT > .4) this.banner(Math.min(1, (this.endT - .4) / .18));
          if (this.endT > (rep ? 3.3 : 1.75)) { const r = this.res; this.game = null; if (r.out === 'gol' && this.rn) { const c = this.recClip(); if (c) Object.defineProperty(r, 'clip', { value: c }); } resolve(r); return; }
        }
        next(loop);
      };
      next(loop);
    });
  }
  intro() {
    const g = this.g, I = INTRO[this.kind], k = this.it, cx = W / 2, cy = 330, u = (k % 1.4) / 1.4;
    g.fillStyle = 'rgba(10,8,7,.78)'; g.fillRect(0, 0, W, H);
    g.save(); g.translate(cx, 150); const cs = getComputedStyle(document.documentElement), th = cs.getPropertyValue('--or').trim() || '#ff6a2b', on = cs.getPropertyValue('--on').trim() || '#14110e';
    g.transform(1, 0, -.18, 1, 0, 0); g.fillStyle = th; g.fillRect(-124, -34, 248, 68); g.restore();
    head(g, I[0], cx, 152, 52, on);
    text(g, I[1], cx, 214, 16, '#f5efe4', 600); if (I[2]) text(g, I[2], cx, 238, 14, 'rgba(245,239,228,.7)', 500);
    // hareket ipucu: parmak animasyonu
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; g.setLineDash([5, 6]);
    if (I[3] === 'swipe') {
      const e = Math.min(1, u * 1.6);
      g.beginPath(); g.moveTo(cx, cy + 34); g.lineTo(cx + 16, cy - 40); g.stroke(); g.setLineDash([]);
      g.beginPath(); g.arc(cx + 16 * e, cy + 34 - 74 * e, 12, 0, 7); g.fillStyle = `rgba(255,210,63,${u > .65 ? 1 - (u - .65) / .35 : 1})`; g.fill();
    } else if (I[3] === 'tap') {
      g.setLineDash([]); g.beginPath(); g.arc(cx, cy, 12 + u * 22, 0, 7); g.strokeStyle = `rgba(255,210,63,${1 - u})`; g.stroke();
      g.beginPath(); g.arc(cx, cy, 11, 0, 7); g.fillStyle = '#ffd23f'; g.fill();
    } else {
      g.beginPath(); g.moveTo(cx - 50, cy + 20); g.quadraticCurveTo(cx, cy - 50, cx + 50, cy + 10); g.stroke(); g.setLineDash([]);
      const bx = (1 - u) * (1 - u) * (cx - 50) + 2 * (1 - u) * u * cx + u * u * (cx + 50), by = (1 - u) * (1 - u) * (cy + 20) + 2 * (1 - u) * u * (cy - 50) + u * u * (cy + 10);
      g.beginPath(); g.arc(bx, by, 12, 0, 7); g.fillStyle = '#ffd23f'; g.fill();
    }
    g.setLineDash([]);
    if (Math.sin(k * 5) > -.3) text(g, tt('BAŞLAMAK İÇİN DOKUN'), cx, 410, 13, '#ffd23f', 700);
  }
  banner(a) {
    const g = this.g, [txt, good] = OUT[this.res.out] || ['', 0], s = 1.5 - a * .5;
    g.save(); g.translate(W / 2, 232); g.transform(1, 0, -.18, 1, 0, 0); g.globalAlpha = a;
    g.fillStyle = good ? (GFX.cb ? '#2f7fe0' : '#2fbf71') : (GFX.cb ? '#c98200' : '#d63b3b'); g.fillRect(-W / 2 - 30, -40, W + 60, 80);
    g.fillStyle = 'rgba(0,0,0,.16)'; for (let x = -W / 2; x < W / 2 + 30; x += 22) g.fillRect(x, -40, 8, 80);
    g.restore();
    g.save(); g.translate(W / 2, 234); g.scale(s, s); g.globalAlpha = a; head(g, txt, 0, 0, txt.length > 11 ? 38 : 56, '#fff'); g.restore();
  }
}

// ---------- canlı 2B maç görünümü: anlar arasında topun sahada dolaşması ----------
// Biz soldan sağa oynarız. Diziliş 4-4-2; me: oyuncunun dizilişteki sırası.
const FORM = [[.05, .5], [.2, .14], [.2, .38], [.2, .62], [.2, .86], [.42, .12], [.42, .38], [.42, .62], [.42, .88], [.64, .34], [.64, .66]];
export const PSLOT = { KL: 0, DF: 2, OS: 6, KN: 8, FV: 9 };
export class Pitch {
  constructor(cv, { cu = '#ff6a2b', co = '#5a6470', me = -1, flip = false, wx = '', env = null } = {}) {
    this.env = env || { tier: 3, wx }; this.tf = turf(this.env);
    this.cv = cv; this.g = cv.getContext('2d'); this.w = 360; this.h = 150;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = this.w * dpr; cv.height = this.h * dpr; this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.cu = cu; this.co = co; this.me = me; this.flip = flip; this.wx = wx; this.on = true; this.t = 0; this.last = performance.now();
    this.us = FORM.map(([x, y]) => ({ x, y, hx: x, hy: y })); this.op = FORM.map(([x, y]) => ({ x: 1 - x, y, hx: 1 - x, hy: y }));
    this.b = { x: .5, y: .5, tx: .5, ty: .5, sp: 1.2 }; this.pos = true; this.next = .6; this.push = 0; this.flash = 0; this.fu = true; this.ring = 0; this.lock = 0; this.trail = [];
    const loop = () => { if (!this.on) return; const n = performance.now(), dt = Math.min(.05, (n - this.last) / 1000); if (dt > .012) { this.last = n; this.step(dt); this.draw(); } };
    this.raf = () => { loop(); if (this.on) requestAnimationFrame(this.raf); }; requestAnimationFrame(this.raf);
    this.iv = setInterval(loop, 60);   // sekme arka plandayken de aksın
  }
  stop() { this.on = false; clearInterval(this.iv); }
  // top bizde mi: hat ileri ya da geri kayar
  poss(us) { this.pos = us; this.push = us ? .1 : -.1; this.next = 0; }
  // atak: top rakip (ya da bizim) ceza sahasına doğru taşınır
  attack(us) { this.pos = us; this.push = us ? .2 : -.2; const p = (us ? this.us : this.op)[9 + (Math.random() < .5 ? 0 : 1)]; this.b.tx = p.x; this.b.ty = p.y; this.b.sp = 1.5; this.next = .5; }
  goal(us) { this.b.tx = us ? 1.01 : -.01; this.b.ty = .5 + (Math.random() - .5) * .12; this.b.sp = 3.2; this.lock = 1.5; this.flash = 1.5; this.fu = us; }
  // an sana geliyor: top oyuncunun ayağına
  // duran toplarda top yerine konur: penaltı noktası, frikik yeri, korner bayrağı; oyuncu topun başına geçer
  focus(k) {
    if (this.me < 0) return; const p = this.us[this.me], r = Math.random(), up = r < .5;
    const SP = {
      penalti: [.895, .5, .86, .5], penkurtar: [.105, .5, .02, .5],
      frikik: [.74, .3 + r * .4, .71, .3 + r * .4], duvar: [.26, .3 + r * .4, this.me === 0 ? .03 : .2, .5],
      korner: [.99, up ? .02 : .98, .975, up ? .04 : .96],
    }[k];
    this.pos = true; this.ring = 2.2;
    if (!SP) { this.pin = null; this.b.tx = p.x; this.b.ty = p.y; this.b.sp = 2; this.lock = 1.6; return; }
    this.pos = k !== 'penkurtar' && k !== 'duvar'; this.push = 0;
    this.b.x = this.b.tx = SP[0]; this.b.y = this.b.ty = SP[1]; this.trail = [];
    this.pin = { x: SP[2], y: SP[3] }; p.x = SP[2]; p.y = SP[3]; this.lock = 2.6;
  }
  step(dt) {
    this.t += dt; const b = this.b;
    if (this.lock > 0) { this.lock -= dt; if (this.lock <= 0) this.pin = null; if (this.lock <= 0 && (b.tx > 1 || b.tx < 0)) { b.x = b.tx = .5; b.y = b.ty = .5; this.push = 0; this.pos = !this.fu; this.next = .7; } }
    else if ((this.next -= dt) <= 0) {   // paslaşma: topa sahip takımın bir oyuncusuna
      if (Math.random() < .16) { this.pos = !this.pos; this.push = this.pos ? .08 : -.08; }
      const T = this.pos ? this.us : this.op, p = T[1 + Math.floor(Math.random() * 10)];
      b.tx = p.x; b.ty = p.y; b.sp = .9 + Math.random() * .8; this.next = .55 + Math.random() * .7;
    }
    const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy), v = b.sp * dt;
    if (d > v) { b.x += dx / d * v; b.y += dy / d * v; } else { b.x = b.tx; b.y = b.ty; }
    this.trail.push([b.x, b.y]); if (this.trail.length > 7) this.trail.shift();
    const mv = (T, sign) => T.forEach((p, i) => {
      if (this.pin && T === this.us && i === this.me) { p.x += (this.pin.x - p.x) * Math.min(1, dt * 8); p.y += (this.pin.y - p.y) * Math.min(1, dt * 8); return; }
      const k = i === 0 ? .03 : .22, tx = clamp(p.hx + (b.x - .5) * k + this.push * sign * (i ? 1 : .2), .02, .98), ty = p.hy + (b.y - p.hy) * (i ? .16 : .3) + Math.sin(this.t * 1.3 + i * 2.1) * .012;
      p.x += (tx - p.x) * Math.min(1, dt * 2.6); p.y += (ty - p.y) * Math.min(1, dt * 2.6);
    });
    mv(this.us, 1); mv(this.op, 1);
    if (this.flash > 0) this.flash -= dt; if (this.ring > 0) this.ring -= dt;
  }
  draw() {
    const g = this.g, W = this.w, H = this.h, fl = this.flip, X = x => 8 + (fl ? 1 - x : x) * (W - 16), Y = y => 6 + y * (H - 12);   // deplasmanda saha aynalanır: skor tabelasıyla aynı yön
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? this.tf[0] : this.tf[1]; g.fillRect(i * W / 12, 0, W / 12 + 1, H); }
    grass(g, 0, 0, W, H, .8); patches(g, 0, 0, W, H, this.env, this.t, true);
    lineSet(g, this.env); g.lineWidth = 1.2;
    g.strokeRect(8, Y(0), W - 16, Y(1) - Y(0)); g.beginPath(); g.moveTo(X(.5), Y(0)); g.lineTo(X(.5), Y(1)); g.stroke();
    g.beginPath(); g.arc(X(.5), Y(.5), 17, 0, 6.3); g.stroke();
    g.strokeRect(8, Y(.24), 42, Y(.76) - Y(.24)); g.strokeRect(W - 50, Y(.24), 42, Y(.76) - Y(.24));
    g.strokeRect(8, Y(.38), 15, Y(.62) - Y(.38)); g.strokeRect(W - 23, Y(.38), 15, Y(.62) - Y(.38));
    g.beginPath(); g.arc(37, Y(.5), 12, -1.03, 1.03); g.moveTo(W - 37 + 12 * Math.cos(Math.PI - 1.03), Y(.5) + 12 * Math.sin(Math.PI - 1.03)); g.arc(W - 37, Y(.5), 12, Math.PI - 1.03, Math.PI + 1.03);
    for (const [cx, cy, a] of [[8, Y(0), 0], [W - 8, Y(0), Math.PI / 2], [W - 8, Y(1), Math.PI], [8, Y(1), Math.PI * 1.5]]) { g.moveTo(cx + 4 * Math.cos(a), cy + 4 * Math.sin(a)); g.arc(cx, cy, 4, a, a + Math.PI / 2); }
    g.stroke(); g.setLineDash([]);
    g.fillStyle = 'rgba(255,255,255,.75)'; for (const [cx, cy] of [[X(.5), Y(.5)], [37, Y(.5)], [W - 37, Y(.5)]]) { g.beginPath(); g.arc(cx, cy, 1.4, 0, 6.3); g.fill(); }
    for (const gx of [2, W - 8]) { g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(gx, Y(.43), 6, Y(.57) - Y(.43)); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.4; g.strokeRect(gx, Y(.43), 6, Y(.57) - Y(.43)); }
    const vg = g.createRadialGradient(W / 2, H / 2, H * .4, W / 2, H / 2, W * .62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    if (this.flash > 0) { g.fillStyle = this.fu ? `rgba(47,191,113,${Math.min(.5, this.flash * .5)})` : `rgba(255,77,77,${Math.min(.5, this.flash * .5)})`; g.fillRect(this.fu !== fl ? W / 2 : 0, 0, W / 2, H); }
    const dot = (p, c, hi) => {
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(X(p.x), Y(p.y) + 4, 4.5, 2, 0, 0, 6.3); g.fill();
      g.fillStyle = c; g.beginPath(); g.arc(X(p.x), Y(p.y), hi ? 5.2 : 4.3, 0, 6.3); g.fill();
      g.strokeStyle = hi ? '#ffd23f' : 'rgba(0,0,0,.55)'; g.lineWidth = hi ? 2 : 1; g.stroke();
      g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.arc(X(p.x) - 1.3, Y(p.y) - 1.4, 1.7, 0, 6.3); g.fill();
    };
    this.op.forEach(p => dot(p, this.co)); this.us.forEach((p, i) => dot(p, this.cu, i === this.me));
    if (this.ring > 0 && this.me >= 0) { const p = this.us[this.me], r = 8 + (2.2 - this.ring) % .7 * 16; g.strokeStyle = `rgba(255,210,63,${.9 - ((2.2 - this.ring) % .7) / .7 * .8})`; g.lineWidth = 2; g.beginPath(); g.arc(X(p.x), Y(p.y), r, 0, 6.3); g.stroke(); }
    this.trail.forEach(([x, y], i) => { g.fillStyle = `rgba(255,255,255,${i / 28})`; g.beginPath(); g.arc(X(x), Y(y), 2, 0, 6.3); g.fill(); });
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(X(this.b.x) + 1, Y(this.b.y) + 2.4, 3, 1.3, 0, 0, 6.3); g.fill(); ball(g, X(this.b.x), Y(this.b.y), 3.2, 0, (this.wx || this.env.wx) === 'kar');
    weather(g, W, H, this.wx || this.env.wx, this.t, { tod: this.env.tod, gy: 0 });
  }
}
