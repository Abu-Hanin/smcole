const CACHE_NAME = 'smcole-v147'; // تم تغيير الإصدار لمسح الكاش القديم من أجهزة المستخدمين
const urlsToCache = [
  '/',
  '/index.html',
  '/app-icon-192.png',
  '/app-icon-160.webp',
  '/app-icon-320.webp',
  '/icon-160.webp',
  '/app-a7b796042b.css',
  '/app1-eefbf33513.js',
  '/app2-cb04606840.js',
  '/app3-58403c5b55.js',
  '/app4-3d0883e5e3.js',
  '/app5-b2795f4d41.js',
  '/pagesA-b18318f5d8.js',
  '/pagesB-3473559f35.js'
];
const ICON = '/app-icon-192.png';
// ملفات الشكل والأكواد (اسمها فيه بصمة — مابتتغيرش أبداً، أي تعديل = اسم جديد)
const HASHED = /^\/(app\d*|pages[AB]|en[AB\d]?)-[0-9a-f]{10}\.(css|js)$/;
// 🌍 ملف ترجمة النسخة الإنجليزي (بيتكتب وقت البناء) — للإشعارات عند العميل اللي مختار إنجليزي بس
const EN_JS = '/en-5d91b001a0.js';
async function enTr() {
  try {
    if (!EN_JS || !(await caches.has('sm-lang')) || !(await caches.match('/__lang', { cacheName: 'sm-lang' }))) return null;
    const r = (await caches.match(EN_JS)) || (await fetch(EN_JS));
    const src = (await r.text()).split('/*rt*/')[0];
    return new Function(src + ';return smMakeTr(DATA.p, smSvc).tr;')();
  } catch (e) { return null; }
}

// 1. التثبيت: تحميل الملفات الأساسية للتطبيق وتخطي الانتظار
self.addEventListener('install', event => {
  self.skipWaiting(); // إجبار التحديث الجديد على العمل فوراً
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // ملفات الشكل والأكواد الأول — كل ملف لوحده (ومحاولة تانية لو فشل)
    // لو ملف شكل/كود ماتحملش → التحديث ده يفشل والنسخة القديمة تفضل شغالة كاملة (بدل صفحة بيضا أو من غير ألوان) ويتعاد بعدين
    for (const u of urlsToCache.filter(u => u !== '/' && u !== '/index.html')) {
      let ok = false;
      for (let i = 0; i < 2 && !ok; i++) {
        try { const r = await fetch(new Request(u, { cache: 'reload' })); if (r && r.ok) { await cache.put(u, r); ok = true; } } catch (e) {}
      }
      if (!ok && HASHED.test(u)) throw new Error('precache ' + u);
    }
    // الصفحة الرئيسية: من السيرفر نفسه برابط فريد (مش من كاش Cloudflare ولا المتصفح) عشان الإصدار الجديد يتحفظ صح
    try {
      const r = await fetch('/?sw=' + Date.now(), { cache: 'reload', credentials: 'same-origin' });
      if (r && r.ok) { await cache.put('/', r.clone()); await cache.put('/index.html', r); }
    } catch (e) {}
  })());
});

// 2. التفعيل: أخذ السيطرة فوراً ومسح أي كاش قديم (مثل v1)
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim()); // السيطرة الفورية على الصفحات المفتوحة
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cache => {
          if (cache !== CACHE_NAME && cache !== 'sm-lang') {
            return caches.delete(cache); // مسح النسخ القديمة
          }
        })
      );
    })
  );
});

// 3. استراتيجية (الإنترنت أولاً - Network First) — لملفات الموقع نفسه بس
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let sameOrigin = false;
  try { sameOrigin = new URL(req.url).origin === self.location.origin; } catch (e) {}
  if (!sameOrigin) return; // طلبات السيرفر (Supabase) والخطوط بتعدي عادي من غير كاش
  // فحص التحديثات (version.json) وجلب النسخة الجديدة من الصفحة: من النت على طول ومن غير ما تتحفظ هنا
  const p0 = new URL(req.url).pathname;
  if (p0 === '/version.json' || (req.mode !== 'navigate' && (p0 === '/' || p0 === '/index.html'))) return;
  // 🖼️ الصور الثابتة (زي لوجو إنستاباي): من الجهاز على طول لو متحفظة — مبتختفيش ولا بتتحمّل من الأول كل مرة
  // (أي إصدار جديد للموقع بيغيّر CACHE_NAME فبيمسح القديمة ويحمّل الجديدة)
  if (/\.(png|jpe?g|webp|svg|gif|ico)$/i.test(new URL(req.url).pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(cache => cache.match(req).then(hit => hit || fetch(req).then(response => {
        if (response && response.status === 200 && response.type === 'basic') cache.put(req, response.clone());
        return response;
      })))
    );
    return;
  }
  // ⚡ الصفحة الرئيسية (الموقع والأبلكيشن): بتفتح على طول من النسخة المحفوظة على الجهاز — حتى لو النت بطيء
  //    وفي نفس الوقت بنجيب النسخة الجديدة من النت في الخلفية ونحفظها (بتظهر من الفتحة الجاية)
  //    أول زيارة خالص (مفيش نسخة محفوظة) → من النت عادي
  const path = new URL(req.url).pathname;
  // 🎨 ملفات الشكل والأكواد: من الجهاز على طول لو متحفظة (مابتتغيرش) — ولو مش موجودة من النت
  //    (قبل كده لو النت وقع لحظة الفتح كانت بترجع الصفحة نفسها مكان ملف الألوان → الموقع يبان من غير ألوان أو أبيض)
  if (HASHED.test(path)) {
    event.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(response => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
        }
        return response;
      }))
    );
    return;
  }
  if (req.mode === 'navigate' && (path === '/' || path === '/index.html')) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match('/');
      // النسخة الجديدة في الخلفية: برابط فريد عشان تيجي من السيرفر نفسه (مش نسخة قديمة محفوظة في Cloudflare)
      const fresh = fetch('/?swr=' + Date.now(), { cache: 'no-store', credentials: 'same-origin' }).then(response => {
        if (response && response.status === 200 && response.type === 'basic') cache.put('/', response.clone());
        return response;
      }).catch(() => null);
      if (cached) { event.waitUntil(fresh); return cached; }
      const net = await fresh;
      return net || (await caches.match('/index.html')) || fetch(req);
    })());
    return;
  }
  event.respondWith(
    fetch(req)
      .then(response => {
        // إذا نجح الاتصال بالإنترنت، نقوم بتحديث الكاش بالنسخة الجديدة ثم عرضها
        if (response && response.status === 200 && response.type === 'basic') {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(req, responseToCache);
          });
        }
        return response; // عرض التحديث فوراً للعميل
      })
      .catch(() => {
        // في حالة انقطاع الإنترنت عن العميل، نستخدم النسخة المخزنة في الكاش
        // الصفحة بس هي اللي ترجع للنسخة المحفوظة — أي ملف تاني مايتبدلش بالصفحة أبداً
        return caches.match(req).then(r => r || (req.mode === 'navigate' ? (path.indexOf('/en/') === 0 ? caches.match('/en/').then(x => x || caches.match('/index.html')) : caches.match('/index.html')) : Response.error()));
      })
  );
});

// 4. استقبال إشعار من السيرفر (حتى لو الموقع/التطبيق مقفول)
self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { title: 'SMCOLE', body: event.data ? event.data.text() : '' }; }
  // الأرقام من غير أصفار زيادة بعد العلامة (10.000000 → 10)
  const trimNum = t => String(t == null ? '' : t).replace(/(\d+)\.(\d*?)0+(?!\d)/g, (m, a, b) => b ? a + '.' + b : a);
  data.body = trimNum(data.body || '');
  const title = trimNum(data.title || 'SMCOLE');
  const link = data.link || '';
  // كل إشعار لوحده في كارت منفصل (مش بيتجمعوا ولا واحد بيمسح التاني)
  const isChat = link === 'support';
  event.waitUntil(enTr().then(tr =>
    self.registration.showNotification(tr ? tr(title) : title, {
      body: tr ? tr(data.body || '') : (data.body || ''),
      icon: ICON,
      badge: ICON,
      tag: 'smcole-' + (data.id || '') + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      data: { link: link },
      dir: tr ? 'ltr' : 'rtl',
      lang: tr ? 'en' : 'ar',
      vibrate: isChat ? [80, 40, 80, 40, 80] : [120, 60, 120],
      timestamp: Date.now()
    })
  ));
});

// 5. الضغط على إشعار الجهاز: يفتح الموقع (أو يرجع له) على الصفحة المطلوبة
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || '';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if ('focus' in client) {
          client.postMessage({ type: 'smcole-open', link: link });
          return client.focus();
        }
      }
      return self.clients.openWindow('/' + (link ? '?open=' + encodeURIComponent(link) : ''));
    })
  );
});
