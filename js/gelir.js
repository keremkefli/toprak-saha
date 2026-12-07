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
//   TS_NATIVE.rewarded(place)   -> true | false          ödüllü reklam; sonuna kadar izlenirse true. Reklam izni (kendi soru
//                                ya da AB'de UMP) ve npa kararı kabukta; tercih yoksa ilk reklamdan önce sorulur
//   TS_NATIVE.interstitial(p)   -> true | false          geçiş reklamı (tam ekran, ödülsüz); gösterildiyse true, yüklenemediyse false
//   TS_NATIVE.interstitialPrep()                         sıradaki geçiş reklamını arka planda yükle (sonuç beklenmez)
//   TS_NATIVE.adChoice()        -> 'evet' | 'hayir' | 'google' | null   Ayarlar > Reklam tercihi (null: kapatıldı, değişmedi)
//   TS_NATIVE.adChoiceState()   -> 'evet' | 'hayir' | null               kayıtlı tercih (null: henüz sorulmadı)
//   TS_NATIVE.sponsorUrl        -> 'https://.../sponsor.json'   sponsor alanlarının içerik adresi (isteğe bağlı)
//
// Ürün kimlikleri mağazada aynen tanımlanmalı (hepsi tüketilmeyen / non-consumable): vip, senaryo, efsane, hamle, kutlama, baslangic, stil.
// Paketler başka ürünlerin hakkını da verir (GRANT): baslangic = vip + hamle, stil = kutlama + stil eşyaları.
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
  { id: 'vip', i: 'crown', n: () => tt('Reklamsız + VIP'), d: () => tt('Maç aralarındaki reklamlar kalkar. Ödüllü reklamların ödülünü izlemeden alırsın; günlük ödül iki kat gelir.'), mock: '₺149,99' },
  { id: 'senaryo', i: 'flag', n: () => tt('Senaryo paketi'), d: () => tt('Kurtarıcı, Dönüş ve Son dans; sonradan eklenecek senaryolar da dahil.'), mock: '₺59,99' },
  { id: 'efsane', i: 'star', n: () => tt('Efsane yolu'), d: () => tt('Emeklilikten sonra hoca, başkan, menajer, yorumcu ya da okul sahibi ol; çocuğunun kariyerini oyna.'), mock: '₺89,99' },
  { id: 'hamle', i: 'bolt', n: () => tt('Çift hamle'), d: () => tt('Her hafta eylem hakkın iki katına çıkar: 3 yerine 6, 4 yerine 8. Daha çok antrenman, daha çok hayat.'), mock: '₺74,99' },
  { id: 'baslangic', i: 'gift', n: () => tt('Başlangıç paketi'), d: () => tt('Reklamsız + VIP ve Çift hamle bir arada. Yalnız ilk hafta, ayrı ayrı almaktan ucuz.'), mock: '₺169,99', was: '₺224,98' },
  { id: 'stil', i: 'shirt', n: () => tt('Stil paketi'), d: () => tt('Altı krampon rengi, dört saç boyası, üç dövme ve Kutlama paketindeki dört gol sevinci.'), mock: '₺49,99' },
  { id: 'kutlama', i: 'smile', n: () => tt('Kutlama paketi'), d: () => tt('Dört yeni gol sevinci: uçak, beşik, korner dansı, gözlük.'), mock: '₺29,99' },
];
const KEY = 'ts_ent', ADK = 'ts_ads';
let ent = (() => { try { return JSON.parse((LS && LS.getItem(KEY)) || '[]'); } catch (e) { return []; } })(), prices = {};
const keep = () => { try { LS && LS.setItem(KEY, JSON.stringify(ent)); } catch (e) { /* dolu */ } };

// Web sürümünde her şey sahip olunmuş sayılır: kilit yalnızca mağaza sürümünde vardır
const GRANT = { baslangic: ['vip', 'hamle'], stil: ['kutlama'] };
const has = id => ent.includes(id) || Object.keys(GRANT).some(b => ent.includes(b) && GRANT[b].includes(id));
export const owns = id => !APP || has(id);
// Başlangıç paketi yalnız ilk açılıştan sonraki 7 gün ve VIP ya da Çift hamle alınmamışsa görünür
const ILK = 'ts_ilk', ilk = (() => { try { let t = +(LS && LS.getItem(ILK)); if (!t) { t = Date.now(); LS && LS.setItem(ILK, String(t)); } return t; } catch (e) { return Date.now(); } })();
export const starterLeft = () => Math.max(0, Math.ceil((ilk + 7 * 864e5 - Date.now()) / 864e5));
export const starterOn = () => APP && !has('vip') && !has('hamle') && starterLeft() > 0;
export const price = id => prices[id] || (PRODUCTS.find(p => p.id === id) || {}).mock || '';

export async function init() {
  if (!APP) return;
  const N = NAT(); if (!N) return;
  try { const o = await N.owned(); if (Array.isArray(o)) { ent = [...new Set(o)]; keep(); } } catch (e) { /* çevrimdışı: son bilinen hak geçerli */ }
  try { const p = await N.products(); if (Array.isArray(p)) for (const x of p) prices[x.id] = x.price; } catch (e) { /* fiyatlar sonra */ }
}
// confirm: sahte mağazada onay penceresi (ui verir)
export async function buy(id, confirm) {
  if (!APP || has(id)) return true;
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
export const vip = () => APP && has('vip');
// Çift hamle: haftalık eylem hakkı iki kat. owns() gibi webde açık sayılmaz; web sürümünün dengesi değişmesin diye yalnız mağaza sürümünde.
export const ciftHamle = () => APP && has('hamle');
// ---------- reklam tercihi (KVKK açık rıza) ----------
// Mağaza sürümünde izni kabuk sorar ve saklar (ts_reklam_onay): ilk ödüllü reklamdan hemen önce kendi sorusu, AB/AEA ve
// İngiltere'de Google'ın UMP formu. "Evet" denmedikçe reklam kişiselleştirilmemiş (npa) istenir. Web tarafı ayrıca sormaz.
// Kabuk yokken (?app=1 tarayıcı testi) aynı akış ui'nin verdiği soruyla denenir; tercih ts_adp'de durur.
// Kabuk: TS_NATIVE.adChoice() -> 'evet' | 'hayir' | 'google' | null; TS_NATIVE.adChoiceState() -> 'evet' | 'hayir' | null.
const APK = 'ts_adp';
let nCh = null;
const nRead = () => {
  const N = NAT(); if (!N || !N.adChoiceState) return;
  try { const v = N.adChoiceState(); if (v && typeof v.then === 'function') v.then(x => { nCh = x || null; }, () => {}); else nCh = v || null; } catch (e) { /* kabuk hatası: eski durum kalır */ }
};
const mockSet = on => { try { LS && LS.setItem(APK, on ? 'evet' : 'hayir'); } catch (e) { /* dolu */ } };
// 'evet' | 'hayir' | null (henüz sorulmadı)
export function adChoiceState() {
  if (NAT()) { nRead(); return nCh; }
  let v = null; try { v = LS ? LS.getItem(APK) : null; } catch (e) { /* yok */ }
  return v === 'evet' || v === 'hayir' ? v : null;
}
// Ayarlar > Reklam tercihi. ask: ui'nin sorusu (true / false / null kapatıldı), yalnız kabuk yokken kullanılır.
export async function adChoice(ask) {
  const N = NAT();
  if (N) { if (!N.adChoice) return null; try { const r = await N.adChoice(); nRead(); return r || null; } catch (e) { return null; } }
  if (!ask) return null;
  const k = await ask(); if (k === null || k === undefined) return null;
  mockSet(k); return k ? 'evet' : 'hayir';
}

// show: sahte reklam ekranı (ui verir); ask: sahte izin sorusu (ui verir). Dönüş: ödül verilsin mi
export async function rewarded(place, show, ask) {
  if (!APP || adsLeft() <= 0) return false;
  let ok = false;
  if (vip()) ok = true;
  else {
    const N = NAT();
    if (N) { try { ok = !!(await N.rewarded(place)); } catch (e) { ok = false; } nRead(); }
    else {
      if (adChoiceState() === null && ask) { const k = await ask(); if (k === null || k === undefined) return false; mockSet(k); }
      ok = !!(show && await show(place));
    }
  }
  if (ok) { const a = adState(); a.n++; try { LS && LS.setItem(ADK, JSON.stringify(a)); } catch (e) { /* dolu */ } }
  return ok;
}

// ---------- geçiş reklamı (hafta arası, zorunlu) ----------
// Oyunda biten her hafta sayılır; her 5 haftada bir, hafta bitip ana sayfaya dönülünce tam ekran reklam çıkar. Web sürümünde
// ve VIP'te hiç yok. İki geçiş reklamı arasında en az 4 dakika. Reklam yüklenemezse (çevrimdışı, stok yok) oyun beklemeden
// sürer, sayaç bir sonraki hafta sonunda yeniden dener. Sayaç cihaz başına: ts_gecis.
const GK = 'ts_gecis', GECIS_HER = 5, GECIS_ARA = 4 * 60 * 1000;
const gState = () => { try { const g = JSON.parse((LS && LS.getItem(GK)) || 'null'); if (g && typeof g.n === 'number') return g; } catch (e) { /* bozuk */ } return { n: 0, t: 0 }; };
const gKeep = g => { try { LS && LS.setItem(GK, JSON.stringify(g)); } catch (e) { /* dolu */ } };
const gOn = () => APP && !vip();
export function weekPlayed() {   // oyunda bir hafta bitti: beş haftada bir geçiş reklamı
  if (!gOn()) return;
  const g = gState(); g.n++; gKeep(g);
  const N = NAT(); if (N && N.interstitialPrep && g.n >= GECIS_HER - 1) { try { N.interstitialPrep(); } catch (e) { /* kabuk hatası */ } }   // sırası gelmeden yüklensin
}
export const interstitialDue = () => { if (!gOn()) return false; const g = gState(); return g.n >= GECIS_HER && Date.now() - g.t >= GECIS_ARA; };
// show: sahte reklam ekranı (?app=1 tarayıcı testi, ui verir). Dönüş: reklam gösterildi mi
export async function interstitial(show) {
  if (!interstitialDue()) return false;
  let ok = false; const N = NAT();
  if (N) { if (!N.interstitial) return false; try { ok = !!(await N.interstitial('mac')); } catch (e) { ok = false; } nRead(); }
  else ok = !!(show && await show());
  if (ok) gKeep({ n: 0, t: Date.now() });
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
