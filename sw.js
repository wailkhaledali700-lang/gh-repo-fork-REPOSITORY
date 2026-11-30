/* =========================================================
   MEDICAL REFERENCE
   Service Worker — V17.4.3
   ---------------------------------------------------------
   إصلاحات V17.4.3 على V17.4.2:
   - رفع إصدار الكاش بعد تعديل محرك التصنيف حتى تجلب الأجهزة النسخة الجديدة
   إصلاحات V17.4.2 على V17.4.1:
   - install لا يفشل كله لو ملف واحد ناقص (كان cache.addAll يفشل
     كله لو ملف واحد 404، فيبقى الـ SW القديم شغال)
   - فحص حقيقي لملفات JSON: لو السيرفر رجع HTML ب status 200
     بدل JSON، نرجع 404 JSON ولا نمرر HTML للتطبيق
   - لا نرجع index.html إلا لطلبات التنقل فقط (mode=navigate)
   - رسالة CLEAR_DB للواجهة لمسح IndexedDB عند تغير نسخة الحزمة
     لأن الـ SW وحده يمسح Cache Storage فقط، ولا يمسح IndexedDB
     وهذا هو سبب بقاء 1183: التطبيق يقرأ من IndexedDB وليس من packages
   ========================================================= */

// يجب تغيير رقم الكاش مع كل تعديل لملفات الواجهة حتى لا تبقى نسخة قديمة
// من renderer داخل WebView بعد تحديث APK.
const CACHE_NAME = 'medical-app-v13.10.7';

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './css/style.css',
  './js/config.js',
  './js/logger.js',
  './js/db.js',
  './js/app.js',
  './js/app/package-loader.js',
  './css/store-styles.css',
  './js/app/Store/00-store-shared-utils.js',
  './js/app/Store/01-store-config.js',
  './js/app/Store/02-store-data-taxonomies.js',
  './js/app/Store/02b-store-data-classification-maps.js',
  './js/app/Store/02c-store-classification-engine-fixed-1183.js',
  './js/app/Store/03-store-data-drugs-v2.js',
  './js/app/Store/04-store-data-links.js',
  './js/app/Store/05-compat-StoreTaxonomies.js',
  './js/app/Store/05b-medical-classifiers-bridge.js',
  './js/app/Store/06-store-renderer-core.js',
  './js/app/Store/07-store-detail-enhancer.js',
  './js/app/classifiers/medical-classifiers.js',
  './js/app/classifiers/diseases.js',
  './js/app/classifiers/drugs.js',
  './js/app/classifiers/symptoms.js',
  './js/app/classifiers/tests.js',
  './js/app/classifiers/imaging.js',
  './js/app/classifiers/procedures.js',
  './js/app/classifiers/drug-interactions.js',
  './js/app/classifiers/red-flags.js',
  './js/app/classifiers/rules.js',
  './js/app/classifiers/sources.js',
  './js/app/classifiers/clinical-cases.js',
  './manifest.webmanifest'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // نضيف ملف ملف، لو ملف فشل لا نفشل الكل
      await Promise.allSettled(
        ASSETS_TO_CACHE.map((url) =>
          cache.add(url).catch(() => console.warn('[SW] skip missing:', url))
        )
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME && name.startsWith('medical-app-')) {
            return caches.delete(name);
          }
        })
      );
      await self.clients.claim();
      // نبه كل النوافذ المفتوحة أن الـ SW تغير، حتى تفحص نسخة الحزمة
      const clients = await self.clients.matchAll({ includeUncontrolled: true });
      clients.forEach((c) => c.postMessage({ type: 'SW_UPDATED', version: CACHE_NAME }));
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  if (
    event.request.method !== 'GET' ||
    !event.request.url.startsWith(self.location.origin)
  ) {
    return;
  }

  const url = new URL(event.request.url);
  const isJson = url.pathname.endsWith('.json');
  const isPackage = url.pathname.indexOf('/packages/') !== -1;
  // ملفات الحزم والـ JSON: دائما من الشبكة
  if (isPackage || isJson) {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' })
        .then((networkResponse) => {
          // حماية من HTML بدل JSON: لو السيرفر رجع صفحة لملف json
          if (isJson) {
            const ct = networkResponse.headers.get('content-type') || '';
            if (!networkResponse.ok || (ct && !ct.includes('json') && !ct.includes('text/plain'))) {
              return new Response('{"error":"not found"}', {
                status: 404,
                headers: { 'Content-Type': 'application/json' }
              });
            }
            // لو الجسم يبدأ بـ < فهو HTML وليس JSON
            return networkResponse.clone().text().then((txt) => {
              const t = txt.trim();
              if (t.startsWith('<')) {
                return new Response('{"error":"not found - html returned instead of json"}', {
                  status: 404,
                  headers: { 'Content-Type': 'application/json' }
                });
              }
              try {
                JSON.parse(t);
              } catch (_) {
                return new Response('{"error":"invalid json response"}', {
                  status: 502,
                  headers: { 'Content-Type': 'application/json' }
                });
              }
              return networkResponse;
            });
          }
          return networkResponse;
        })
        .catch(() => {
          if (isJson) {
            return new Response('{"error":"not found"}', {
              status: 404,
              headers: { 'Content-Type': 'application/json' }
            });
          }
          return caches.match(event.request);
        })
    );
    return;
  }

  // باقي الملفات: كاش أولا ثم شبكة
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) return cachedResponse;
      return fetch(event.request)
        .then((networkResponse) => {
          return caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, networkResponse.clone());
            return networkResponse;
          });
        })
        .catch(() => {
          // نرجع index.html فقط لو الطلب كان صفحة تنقل، وليس لأي ملف
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('offline', { status: 503 });
        });
    })
  );
});
