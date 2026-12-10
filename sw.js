// Toprak Saha web oyunu kapandı (oyun artık uygulamada). Bu hizmet işçisi eski önbelleği siler, kendini kaldırır
// ve açık sekmeleri yeni tanıtım sayfasına yeniler. Kayıtlar (localStorage) silinmez: sayfadan aktarım koduyla taşınır.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) await caches.delete(k);
    await self.registration.unregister();
    for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
  })());
});
