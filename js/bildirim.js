// Toprak Saha — yerel bildirimler (yalnız mağaza uygulaması; web sürümünde hiçbir şey yapmaz).
//
// Sunucu yok, dışarıya istek yok: bildirimleri telefonun kendisi kurar (kabuk köprüsü TS_NATIVE.notifySet).
// Kurallar:
//   - Oyuncu "Evet" demeden hiçbir bildirim kurulmaz. Soru bir kez, birkaç hafta oynadıktan sonra gelir (ui.js bildAsk);
//     sonra Ayarlar > Bildirimler'den açılıp kapanır.
//   - Oyun açıkken bildirim gelmez: uygulama öne gelince bekleyenler silinir, arka plana geçince oyunun o anki
//     durumuna göre yeniden kurulur. Düzenli oynayan oyuncu hiç bildirim görmez; yalnız ara verince gelir.
//   - En fazla üç bildirim, hepsi 19:30'da (gece ve sabah yok, günde en fazla bir): en az 8 saat sonraki ilk 19:30,
//     ondan 2 gün ve 6 gün sonra.
//   - İçerik kariyerin durumundan seçilir: günlük ödül serisi, derbi, transfer dönemi, sakatlık, altyapı, şampiyonluk
//     ya da düşme yarışı, rakibin, ailen, basın.
import { tt } from './i18n.js';
import * as G from './core.js';
import { APP, MOCK } from './gelir.js';

const NAT = () => globalThis.TS_NATIVE || null;
const LS = typeof localStorage !== 'undefined' ? localStorage : null;
const K = 'ts_bild';                       // { s: 'evet' | 'hayir', t: ISO }
const SAAT = [19, 30];

const prefOku = () => { try { const o = JSON.parse(LS.getItem(K)); return o && (o.s === 'evet' || o.s === 'hayir') ? o.s : null; } catch (e) { return null; } };
const prefYaz = s => { try { LS.setItem(K, JSON.stringify({ s, t: new Date().toISOString() })); } catch (e) { /* dolu */ } };

// Bildirim desteği: mağaza uygulaması (kabukta notifySet varsa) ya da tarayıcıda sahte mağaza (?app=1, test için)
export const can = () => APP && (MOCK || !!(NAT() && NAT().notifySet));
export const pref = () => (can() ? prefOku() : null);

let soruldu = false;   // bu oturumda soruldu mu (aynı oturumda ikinci kez sorma)
// Otomatik soru zamanı: henüz karar yok ve kariyerde en az 5 hafta oynanmış
export const askDue = () => {
  const s = G.S;
  return can() && !soruldu && prefOku() === null && !!s && !s.over && ((s.season || 1) > 1 || (s.week || 0) >= 5);
};

// Sahte mağazada kurulan bildirimler (tarayıcı testi): window.__bild
async function kur(liste) {
  if (MOCK) { globalThis.__bild = liste; if (liste.length) console.info('[bildirim]', liste.map(n => `${new Date(n.at).toLocaleString()} · ${n.title} · ${n.body}`).join('\n')); return true; }
  const N = NAT(); if (!N || !N.notifySet) return false;
  try { return !!(await N.notifySet(liste)); } catch (e) { return false; }
}

// "Evet" sonrası: telefonun izin sorusu. Dönüş: izin verildi mi
export async function enable() {
  soruldu = true;
  let ok = true;
  if (!MOCK) {
    const N = NAT(); if (!N || !N.notifyAsk) return false;
    try { ok = (await N.notifyAsk()) === 'granted'; } catch (e) { ok = false; }
  }
  prefYaz(ok ? 'evet' : 'hayir');
  return ok;
}
export function decline() { soruldu = true; prefYaz('hayir'); kur([]); }

// ---------- içerik ----------
const pick = a => a[Math.floor(Math.random() * a.length)];
const dene = f => { try { return f(); } catch (e) { return null; } };
// İlk akşam: en az 8 saat sonraki ilk 19:30 (sabah ya da gece oynayana o akşam, öğleden sonra oynayana yarın akşam); n: ondan kaç gün sonra
// Yalnız test derlemesi (ODEME=test): bildirimler arka plana geçtikten 1, 3 ve 7 dakika sonra gelir (telefonda denemek için)
const HIZLI = !!(globalThis.TS_KABUK && globalThis.TS_KABUK.odeme === 'test');
const gun = n => { if (HIZLI) return Date.now() + (n + 1) * 60e3; const d = new Date(); d.setHours(SAAT[0], SAAT[1], 0, 0); while (d.getTime() - Date.now() < 8 * 3600e3) d.setDate(d.getDate() + 1); d.setDate(d.getDate() + n); return d.getTime(); };

function durum() {
  const s = G.S, o = { s, ad: String(s.name || '').split(' ')[0] };
  o.kulup = dene(() => s.clubId && G.club(s.clubId).n);
  const f = dene(() => G.fixture());
  if (f) { o.rakip = dene(() => G.club(f.opp).n); o.derbi = !!dene(() => G.isDerby(s.clubId, f.opp)); o.ev = f.home; }
  o.st = dene(() => G.standing(s.clubId));
  o.d = dene(() => G.daily());
  o.tw = dene(() => G.twin(s.week) || G.twin(s.week + 1));
  return o;
}

// İlk akşam: en güçlü sebep
function birinci(o) {
  const s = o.s, d = o.d;
  if (d && !d.ok && d.n >= 2) {
    const n = d.n + 1;
    return n % 7 === 0
      ? { title: tt`🔥 Seri ${n}. günde: büyük ödül`, body: tt('Bugün gelirsen haftanın ödülü yetenek puanı. Seriyi bozma!') }
      : { title: tt`🔥 Serin ${n}. güne ulaştı`, body: tt('Günlük ödülün hazır. Bugün gelmezsen seri baştan başlar.') };
  }
  if (o.derbi && o.rakip) return { title: tt`⚽ Derbi haftası: ${o.rakip}`, body: pick([tt('Şehir iki renge bölündü. Formayı giymeye hazır mısın?'), tt('Biletler tükendi, tribünler sabahtan doldu. Hoca kadroyu açıklamak üzere.')]) };
  if (s.inj > 0) return { title: tt('🩺 Doktordan haber var'), body: s.inj === 1 ? tt('Bu hafta sahalara dönebilirsin. Hoca seni bekliyor.') : tt`Sahalara dönüşe ${s.inj} hafta kaldı. Fizyo seansını kaçırma.` };
  if (o.tw && !s.aka) return { title: tt('📞 Transfer dönemi açık'), body: tt`Kulüpler oyuncu arıyor. ${o.ad} için masada bir teklif olabilir.` };
  if (s.aka) return { title: tt('🌱 Altyapı maçı yaklaşıyor'), body: tt('A takım hocasının bu hafta tribünde olacağı söyleniyor. Kendini göstermenin tam zamanı.') };
  const st = o.st;
  if (st && s.week >= 26 && st.pos <= 2) return { title: tt`🏆 ${st.lname}: ${st.pos}. sıradasınız`, body: tt('Şampiyonluk yarışında her puan altın. Sıradaki maç seni bekliyor.') };
  if (st && s.week >= 20 && st.pos > st.n - 3) return { title: tt('⚠️ Düşme hattı alarm veriyor'), body: tt('Takımın senin gollerine muhtaç. Taraftar son haftalarda seni bekliyor.') };
  if (o.rakip && o.kulup) return { title: o.ev ? tt`⚽ ${o.kulup} – ${o.rakip}` : tt`⚽ Deplasman: ${o.rakip}`, body: pick([tt('Hoca kadroyu açıklamak üzere. Adın listede olacak mı?'), tt('Soyunma odası hazır, formanın üstünde senin numaran var.'), tt('Rakip seni izlemiş, sana özel adam koyacaklarmış.')]) };
  if (d && d.ok) return { title: tt('🎁 Günlük ödülün hazır'), body: tt('Bugünkü ödülünü al, yeni seriye başla.') };
  return { title: tt('⚽ Antrenman sahası açıldı'), body: tt`Takım arkadaşların ısınmaya başladı. ${o.ad}, sen neredesin?` };
}
// 2 gün sonra: kariyerdeki insanlar
function ikinci(o) {
  const s = o.s, r = s.rival && s.rival.n;
  const a = [
    { title: tt('📣 Hoca seni soruyor'), body: tt('"Üç gündür idmanda yok, haberi olan var mı?"') },
    { title: tt('📱 Ailenden mesaj var'), body: tt('"Maçını izleyecektik, ne zaman oynuyorsun?"') },
  ];
  if (r && !s.aka) a.push({ title: tt`😤 ${r} boş durmuyor`, body: tt('Sen yokken ekstra idman yapıyor. Forma sırası değişmesin.') });
  return pick(a);
}
// 6 gün sonra: basın ve taraftar
function ucuncu(o) {
  return pick([
    { title: tt`📰 Manşet: "${o.ad} nerede?"`, body: tt('Taraftar seni soruyor. Bir haftalık sessizlik yeter mi?') },
    { title: tt('🎺 Tribünlerde adın söyleniyor'), body: tt`"${o.ad}, ${o.ad}!" Taraftar dönüşünü bekliyor.` },
  ]);
}
// Teknik direktör, menajer, okul sahibi, yorumcu kariyerleri
function yonetici() {
  return [
    { title: tt('📋 Yönetim kurulu toplanıyor'), body: tt('Başkan bu haftaki planını görmek istiyor.') },
    { title: tt('📞 Cevapsız aramaların var'), body: tt('Menajerler ve gazeteciler sana ulaşmaya çalışıyor.') },
    { title: tt('📰 Spor sayfaları seni yazıyor'), body: tt('Bir haftadır ortada yoksun. Kulislerde adın konuşuluyor.') },
  ];
}

export function liste() {
  const s = G.S;
  if (!s || s.over) return [{ id: 101, at: gun(1), title: tt('⚽ Yeni bir hikâye seni bekliyor'), body: tt('81 ilden biri, sıfırdan bir kariyer. Bu sefer nereye kadar çıkacaksın?') }];
  if (s.mgr) { const y = yonetici(); return [{ id: 101, at: gun(0), ...y[0] }, { id: 102, at: gun(2), ...y[1] }, { id: 103, at: gun(6), ...y[2] }]; }
  const o = durum();
  return [{ id: 101, at: gun(0), ...birinci(o) }, { id: 102, at: gun(2), ...ikinci(o) }, { id: 103, at: gun(6), ...ucuncu(o) }];
}

// ---------- zamanlama: öne gelince sil, arka plana geçince kur ----------
export async function plan() { if (pref() !== 'evet') return false; return kur(liste()); }
export function clear() { if (pref() === 'evet') kur([]); }

let zaman = 0;
const durumDegisti = aktif => { clearTimeout(zaman); zaman = setTimeout(() => (aktif ? clear() : plan()), aktif ? 0 : 50); };
if (typeof document !== 'undefined' && can()) {
  document.addEventListener('visibilitychange', () => durumDegisti(document.visibilityState === 'visible'));
  globalThis.addEventListener && globalThis.addEventListener('ts-durum', e => durumDegisti(!!e.detail));
  clear();   // açılışta: oyun açıkken bekleyen bildirim kalmasın
}
