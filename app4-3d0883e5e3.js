
window.__threeReady.then(function () {
'use strict';
const FORM_SEL = 'input, textarea, select, button, a, label';
let all = [];

function makeCoverflow(section) {
const slider = section.querySelector('.cards-slider');
if (!slider) return null;
const cards = Array.from(slider.querySelectorAll('.service-card'));
if (!cards.length) return null;
const stage = document.createElement('div');
stage.className = 'cf-stage';
const nav = document.createElement('div');
nav.className = 'cf-nav';
slider.replaceWith(stage);
stage.after(nav);

const renderer = new THREE.CSS3DRenderer();
renderer.domElement.className = 'cf-renderer';
stage.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 1, 6000);

const cf = { section, stage, nav, renderer, scene, camera, pos: 0, target: 0, items: [], visible: [], w: 0, h: 0, cardW: 340, raf: null, dragMoved: false };

cards.forEach((card) => {
const wrap = document.createElement('div');
wrap.className = 'cf-item';
wrap.appendChild(card);
const obj = new THREE.CSS3DObject(wrap);
scene.add(obj);
const item = { card, wrap, obj, cur: { x: 0, y: 0, z: -400, ry: 0, s: 0.8, o: 0 }, tgt: null };
// الضغط على بطاقة جانبية يجيبها للنص بدل ما يكتب فيها
wrap.addEventListener('click', (e) => {
if (cf.dragMoved) { e.preventDefault(); e.stopPropagation(); return; }
const idx = cf.visible.indexOf(item);
if (idx !== -1 && idx !== Math.round(cf.target)) { e.preventDefault(); e.stopPropagation(); cf.go(idx); }
}, true);
cf.items.push(item);
});

cf.measure = function () {
const w = stage.clientWidth;
if (!w) return false;
let maxH = 0;
cf.items.forEach(it => { if (it.wrap.style.display !== 'none') maxH = Math.max(maxH, it.card.offsetHeight); });
cf.cardW = cf.items[0].card.offsetWidth || 340;
const h = Math.max(w < 640 ? 340 : 400, maxH + (w < 640 ? 50 : 70));
if (w !== cf.w || h !== cf.h) {
cf.w = w; cf.h = h;
stage.style.height = h + 'px';
renderer.setSize(w, h);
camera.aspect = w / h;
camera.position.set(0, 0, (h / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
camera.updateProjectionMatrix();
}
return true;
};

cf.layout = function (instant) {
cf.visible = cf.items.filter(it => it.card.style.display !== 'none');
cf.items.forEach(it => { it.wrap.style.display = it.card.style.display === 'none' ? 'none' : ''; });
const n = cf.visible.length;
cf.target = Math.max(0, Math.min(n - 1, cf.target));
if (!dragging) cf.pos = cf.target;
// القياس مكلف (بيقرا ارتفاع كل البطايق) — يحصل بس لما المقاس يتغير مش مع كل حركة سحب
if (!cf.w && !cf.measure()) return;
const mobile = cf.w < 640;
const spacing = cf.cardW * (mobile ? 0.5 : 0.7);
cf.visible.forEach((it, i) => {
const d = i - cf.pos;
const ad = Math.abs(d);
const sd = Math.sign(d);
// RTL: البطاقة اللي بعدها على الشمال
it.tgt = {
x: -d * spacing - sd * Math.min(ad, 1) * cf.cardW * (mobile ? 0.12 : 0.2),
y: 0,
z: -Math.min(ad, 4) * (mobile ? 220 : 260),
ry: sd * Math.min(ad, 1) * 0.62,
s: 1 - Math.min(ad, 1) * 0.1,
o: ad > 3.2 ? 0 : 1
};
// الترتيب فوق/تحت وإضاءة البطاقة اللي في النص بيتبعوا مكان البطاقة الفعلي أثناء الحركة (cf.depth جوه tick)
// مش الهدف على طول — عشان البطاقة الجاية متنطّش فوق اللي رايحة قبل ما توصل (ده كان سبب "التخطيفة")
if (instant || !it.cur) cf.depth(it, ad);
it.wrap.style.pointerEvents = ad > 3.2 ? 'none' : 'auto';
// البطايق البعيدة جداً تتخفي خالص (أخف بكتير على الموبايل)
it.wrap.style.visibility = ad > 4 ? 'hidden' : 'visible';
if (instant) it.cur = Object.assign({}, it.tgt);
});
cf.renderNav();
if (instant) cf.apply(); // ترتيب فوري بدون انتظار الأنيميشن
cf.kick();
};
cf.depth = function (it, ad) {
const z = String(1000 - Math.round(ad * 10)), side = Math.round(ad) !== 0;
if (it._z !== z) { it._z = z; it.wrap.style.zIndex = z; }
if (it._side !== side) { it._side = side; it.wrap.classList.toggle('cf-side', side); }
};
cf.apply = function () {
cf.items.forEach(it => {
if (!it.tgt) return;
const c = it.cur;
it.obj.position.set(c.x, c.y, c.z);
it.obj.rotation.y = c.ry;
it.obj.scale.setScalar(c.s);
it.wrap.style.opacity = c.o.toFixed(3);
});
renderer.render(scene, camera);
};

cf.renderNav = function () {
const n = cf.visible.length;
const a = Math.round(cf.target);
let html = '';
if (n > 1 && n <= 14) {
for (let i = 0; i < n; i++) html += '<button type="button" class="cf-dot' + (i === a ? ' on' : '') + '" data-i="' + i + '" aria-label="' + (i + 1) + '"></button>';
}
html += '<span class="cf-count">' + (n ? a + 1 : 0) + ' / ' + n + '</span>';
if (cf._navHtml !== html) {
cf._navHtml = html;
nav.innerHTML = html;
nav.querySelectorAll('.cf-dot').forEach(dot => dot.addEventListener('click', () => cf.go(+dot.dataset.i)));
}
};

cf.go = function (i) {
cf.target = Math.max(0, Math.min(cf.visible.length - 1, i));
cf.layout();
};

cf.tick = function () {
cf.raf = null;
let moving = false;
cf.items.forEach(it => {
if (!it.tgt) return;
const c = it.cur, t = it.tgt;
for (const k of ['x', 'y', 'z', 'ry', 's', 'o']) {
const diff = t[k] - c[k];
if (Math.abs(diff) > (k === 'x' || k === 'z' ? 0.3 : 0.002)) { c[k] += diff * (cf.w < 640 ? 0.4 : 0.22); moving = true; }
else c[k] = t[k];
}
it.obj.position.set(c.x, c.y, c.z);
it.obj.rotation.y = c.ry;
it.obj.scale.setScalar(c.s);
it.wrap.style.opacity = c.o.toFixed(3);
cf.depth(it, Math.min(4, Math.abs(c.z) / (cf.w < 640 ? 220 : 260)));
});
renderer.render(scene, camera);
if (moving) cf.kick();
};
cf.kick = function () { if (!cf.raf) cf.raf = requestAnimationFrame(cf.tick); };

// أسهم القسم (نفس الأزرار الموجودة)
const btns = section.querySelectorAll('.slider-nav .slider-btn');
if (btns.length === 2) {
const prev = btns[0].cloneNode(true), next = btns[1].cloneNode(true);
btns[0].replaceWith(prev); btns[1].replaceWith(next);
prev.addEventListener('click', () => cf.go(Math.round(cf.target) - 1));
next.addEventListener('click', () => cf.go(Math.round(cf.target) + 1));
}

// السحب بالماوس أو بالصباع
let dragging = false, startX = 0, startPos = 0, pid = null;
stage.addEventListener('pointerdown', (e) => {
if (e.pointerType === 'touch') return; // اللمس ليه نظام سريع لوحده تحت
if (e.button !== undefined && e.button !== 0) return;
if (e.target.closest(FORM_SEL) && !e.target.closest('.cf-side')) return;
dragging = true; cf.dragMoved = false; startX = e.clientX; startPos = cf.pos; pid = e.pointerId;
});
// 👆 الموبايل: سحبة واحدة من أي حتة في البطاقة (فوق/تحت/على الزراير) وفي أي اتجاه مايل (يمين-فوق، شمال-تحت...)
// = البطاقة اللي بعدها على طول — بتتقلب أول ما الصباع يتحرك (من غير ما تستنى تشيل صباعك)
// السحب لفوق/تحت بس (عمودي) = سكرول عادي للصفحة
let tX = 0, tY = 0, tOn = false, tFlipped = false;
const swipeDir = (dx, dy) => (Math.abs(dx) > 24 && Math.abs(dx) >= Math.abs(dy) * 0.45) ? (dx > 0 ? 1 : -1) : 0;
const flip = (dir) => {
tFlipped = true;
cf.dragMoved = true;
const ae = document.activeElement;
if (ae && stage.contains(ae) && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)) ae.blur();
cf.go(Math.round(cf.target) + dir);
setTimeout(() => { cf.dragMoved = false; }, 350);
};
stage.addEventListener('touchstart', (e) => {
if (e.touches.length !== 1) { tOn = false; return; }
tX = e.touches[0].clientX; tY = e.touches[0].clientY; tOn = true; tFlipped = false;
}, { passive: true });
stage.addEventListener('touchmove', (e) => {
if (!tOn || tFlipped || e.touches.length !== 1) return;
const t = e.touches[0];
const dir = swipeDir(t.clientX - tX, t.clientY - tY);
if (dir) flip(dir);
}, { passive: true });
stage.addEventListener('touchend', (e) => {
if (!tOn) return;
tOn = false;
if (tFlipped) return;
const t = e.changedTouches[0];
const dir = swipeDir(t.clientX - tX, t.clientY - tY);
if (dir) flip(dir);
}, { passive: true });
stage.addEventListener('touchcancel', () => { tOn = false; }, { passive: true });
window.addEventListener('pointermove', (e) => {
if (!dragging || e.pointerId !== pid) return;
const dx = e.clientX - startX;
if (Math.abs(dx) > 6) cf.dragMoved = true;
if (!cf.dragMoved) return;
const spacing = cf.cardW * (cf.w < 640 ? 0.5 : 0.7);
cf.pos = Math.max(-0.4, Math.min(cf.visible.length - 0.6, startPos + dx / spacing));
cf.target = cf.pos;
cf.layout();
}, { passive: true });
const endDrag = () => {
if (!dragging) return;
dragging = false;
cf.target = Math.round(cf.pos);
cf.layout();
setTimeout(() => { cf.dragMoved = false; }, 0);
};
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);
// عجلة الماوس الأفقية / Shift + عجلة
let wheelLock = 0;
stage.addEventListener('wheel', (e) => {
const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
if (!dx) return;
e.preventDefault();
const now = Date.now();
if (now - wheelLock < 220) return;
wheelLock = now;
cf.go(Math.round(cf.target) + (dx > 0 ? -1 : 1));
}, { passive: false });
// لما الكمية تتكتب وتظهر رسالة خطأ، يتظبط الارتفاع
stage.addEventListener('input', () => { cf.measure(); });

// رسم أولي فوراً: CSS3DRenderer بيضيف البطايق للصفحة وقت الرسم،
// فلازم ترسم حتى لو الصفحة مخفية (عشان البحث وتحويل العملة يلاقوا البطايق)
renderer.render(scene, camera);
cf.layout(true);
// أول ما القسم يظهر أو يتغير مقاسه، يترتب تلقائياً
if (window.ResizeObserver) {
new ResizeObserver(() => { if (stage.clientWidth && stage.clientWidth !== cf.w) { cf.w = 0; cf.layout(true); } }).observe(stage);
}
return cf;
}

window.__initCoverflows = function () {
if (!window.THREE || !THREE.CSS3DRenderer) return; // لو المكتبة ما اتحملتش، يفضل السلايدر العادي
all = [];
document.querySelectorAll('#sectionsContainer .platform-section').forEach(sec => {
const cf = makeCoverflow(sec);
if (cf) all.push(cf);
});
document.body.classList.add('cf-ready');
};
// عرض 3D لقسم واحد بس (القسم المفتوح / نتايج البحث)
window.__cfMake = function (sec) {
if (!window.THREE || !THREE.CSS3DRenderer) return null;
const cf = makeCoverflow(sec);
if (cf) { all.push(cf); document.body.classList.add('cf-ready'); }
return cf;
};
window.__cfDrop = function (sec) { all = all.filter(cf => cf.section !== sec); };
window.__cfReset = function () { all = []; };
window.__cfRefreshAll = function (resetPos) {
all.forEach(cf => { if (resetPos) cf.target = 0; cf.w = 0; cf.layout(true); });
};
window.addEventListener('resize', () => { clearTimeout(window.__cfRT); window.__cfRT = setTimeout(() => window.__cfRefreshAll(), 150); });
// لو الأقسام اتبنت قبل تحميل السكربت ده
if (document.querySelector('#sectionsContainer .cards-slider')) window.__initCoverflows();
});
