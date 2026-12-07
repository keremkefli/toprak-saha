// Toprak Saha — gelir katmanı: uygulama içi satın alma, ödüllü reklam, sponsor alanları.
//
// Web sürümü (GitHub Pages) bu katmanı kapalı çalıştırır: her şey açık, reklam yok, dışarıya istek yok.
// Mağaza sürümü (Google Play / App Store) yerel kabukta (Capacitor) çalışır ve sayfa yüklenmeden önce
// window.TS_NATIVE köprüsünü tanımlar. Köprünün sözleşmesi (hepsi Promise döner):
//
//   TS_NATIVE.products()        -> [{ id, price }]       mağazadaki yerel fiyat metni, ör. { id: 'vip', price: '₺149,99' }
//   TS_NATIVE.owned()           -> ['vip', ...]           bu hesabın sahip olduğu kalıcı ürünler (açılışta okunur)
//   TS_NATIVE.buy(id)           -> true | false          StoreKit / Play Billing satın alma akışı; iptal ya da hata false
//   TS_NATIVE.restore()         -> ['vip', ...]           "Satın alımları geri yükle" (Apple zorunlu tutar)
//   TS_NATIVE.rewarded(place)   -> true | false          ödüllü reklam; sonuna kadar izlenirse true (AdMob + UMP rızası kabukta)
//   TS_NATIVE.sponsorUrl        -> 'https://.../sponsor.json'   sponsor alanlarının içerik adresi (isteğe bağlı)
//
// Ürün kimlikleri mağazada aynen tanımlanmalı (hepsi tüketilmeyen / non-consumable): vip, senaryo, efsane, kutlama.
// Test: adrese ?app=1 eklenirse mağaza sürümü sahte mağaza ve sahte reklamla açılır; ?app=0 kapatır.
import { tt } from './i18n.js';

const LS = typeof localStorage !== 'undefined' ? localStorage : null;
const QS = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
if (LS && QS.has('app')) { if (QS.get('app') === '0') LS.removeItem('ts_app'); else LS.setItem('ts_app', '1'); }
const NAT = () => globalThis.TS_NATIVE || null;
export const APP = !!(NAT() || (LS && LS.getItem('ts_app') === '1'));   // mağaza sürümü mü
export const MOCK = APP && !NAT();                                      // tarayıcıda sahte mağaza ile test

// ---------- ürünler ----------
export const PRODUCTS = [
  { id: 'vip', i: 'crown', n: () => tt('Reklamsız + VIP'), d: () => tt('Ödüllü reklamların ödülünü izlemeden alırsın. Günlük ödül iki kat gelir.'), mock: '₺149,99' },
  { id: 'senaryo', i: 'flag', n: () => tt('Senaryo paketi'), d: () => tt('Kurtarıcı, Dönüş ve Son dans; sonradan eklenecek senaryolar da dahil.'), mock: '₺59,99' },
  { id: 'efsane', i: 'star', n: () => tt('Efsane yolu'), d: () => tt('Emeklilikten sonra hoca, başkan, menajer, yorumcu ya da okul sahibi ol; çocuğunun kariyerini oyna.'), mock: '₺89,99' },
  { id: 'kutlama', i: 'smile', n: () => tt('Kutlama paketi'), d: () => tt('Dört yeni gol sevinci: uçak, beşik, korner dansı, gözlük.'), mock: '₺29,99' },
];
const KEY = 'ts_ent', ADK = 'ts_ads';
let ent = (() => { try { return JSON.parse((LS && LS.getItem(KEY)) || '[]'); } catch (e) { return []; } })(), prices = {};
const keep = () => { try { LS && LS.setItem(KEY, JSON.stringify(ent)); } catch (e) { /* dolu */ } };

// Web sürümünde her şey sahip olunmuş sayılır: kilit yalnızca mağaza sürümünde vardır
export const owns = id => !APP || ent.includes(id);
export const price = id => prices[id] || (PRODUCTS.find(p => p.id === id) || {}).mock || '';

export async function init() {
  if (!APP) return;
  const N = NAT(); if (!N) return;
  try { const o = await N.owned(); if (Array.isArray(o)) { ent = [...new Set(o)]; keep(); } } catch (e) { /* çevrimdışı: son bilinen hak geçerli */ }
  try { const p = await N.products(); if (Array.isArray(p)) for (const x of p) prices[x.id] = x.price; } catch (e) { /* fiyatlar sonra */ }
}
// confirm: sahte mağazada onay penceresi (ui verir)
export async function buy(id, confirm) {
  if (!APP || ent.includes(id)) return true;
  const N = NAT(); let ok = false;
  if (N) { try { ok = !!(await N.buy(id)); } catch (e) { ok = false; } }
  else ok = !!(confirm && await confirm(id));
  if (ok) { ent = [...new Set([...ent, id])]; keep(); }
  return ok;
}
export async function restore() {
  if (!APP) return [];
  const N = NAT(); if (!N) return ent;
  try { const o = await N.restore(); if (Array.isArray(o)) { ent = [...new Set([...ent, ...o])]; keep(); } } catch (e) { /* hata */ }
  return ent;
}

// ---------- ödüllü reklam ----------
// Günde en fazla 5 izleme. VIP sahibi reklam izlemeden ödülü alır (sınır yine geçerli).
export const AD_MAX = 5;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const adState = () => { try { const a = JSON.parse((LS && LS.getItem(ADK)) || '{}'); return a.d === today() ? a : { d: today(), n: 0 }; } catch (e) { return { d: today(), n: 0 }; } };
export const adsLeft = () => (APP ? Math.max(0, AD_MAX - adState().n) : 0);
export const vip = () => APP && ent.includes('vip');
// show: sahte reklam ekranı (ui verir). Dönüş: ödül verilsin mi
export async function rewarded(place, show) {
  if (!APP || adsLeft() <= 0) return false;
  let ok = false;
  if (vip()) ok = true;
  else { const N = NAT(); if (N) { try { ok = !!(await N.rewarded(place)); } catch (e) { ok = false; } } else ok = !!(show && await show(place)); }
  if (ok) { const a = adState(); a.n++; try { LS && LS.setItem(ADK, JSON.stringify(a)); } catch (e) { /* dolu */ } }
  return ok;
}

// ---------- sponsor alanları ----------
// Markalara doğrudan satılan yerler: saha kenarı panoları, stadyum adı, gazete şeridi, sosyal akışta sponsorlu gönderi.
// İçerik mağaza sürümünde şirketin sunucusundaki JSON'dan gelir (son hali saklanır); web sürümünde hiç istek atılmaz.
// sponsor.json örneği:
// { "boards": [{ "t": "KUZEY ENERJİ", "logo": "https://.../kuzey.png" }], "stadium": "Kuzey Enerji",
//   "paper": { "t": "Mavi Süt · Şampiyonların sabah kahvaltısı" },
//   "social": [{ "n": "Kuzey Enerji", "h": "kuzeyenerji", "t": "Maç günü enerjin hazır mı?", "c": "#ff6a2b" }] }
const SPK = 'ts_spon';
let SP = (() => { try { return JSON.parse((LS && LS.getItem(SPK)) || 'null'); } catch (e) { return null; } })();
const logos = {};
const loadLogos = () => { if (typeof Image === 'undefined' || !SP || !SP.boards) return; for (const b of SP.boards) if (b.logo && !logos[b.logo]) logos[b.logo] = Object.assign(new Image(), { src: b.logo }); };
loadLogos();
export async function sponsorsLoad() {
  const N = NAT(), url = N && N.sponsorUrl; if (!APP || !url) return;
  try { const r = await fetch(url, { cache: 'no-cache' }); if (r.ok) { SP = await r.json(); LS && LS.setItem(SPK, JSON.stringify(SP)); loadLogos(); } } catch (e) { /* çevrimdışı: son içerik */ }
}
// Panolar: '@' ile başlayan öğe logo resmidir (yüklenmişse), değilse yazı. Satılmamış alan "reklam verin" der.
export function boardAds() {
  const b = APP && SP && SP.boards && SP.boards.length ? SP.boards : null;
  if (!b) return ['TOPRAK SAHA', tt('BURAYA REKLAM VEREBİLİRSİNİZ')];
  return b.flatMap(x => (x.logo ? ['@' + x.logo] : [])).concat(b.map(x => x.t).filter(Boolean));
}
export const boardLogo = k => { const im = logos[k]; return im && im.complete && im.naturalWidth ? im : null; };
export const stadiumSponsor = () => (APP && SP && SP.stadium) || '';
export const paperSponsor = () => (APP && SP && SP.paper && SP.paper.t) || '';
export const socialSponsors = () => (APP && SP && Array.isArray(SP.social) ? SP.social : []);
