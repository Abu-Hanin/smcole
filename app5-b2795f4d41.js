
window.__threeReady.then(function () {
'use strict';
const isMobile = window.matchMedia('(max-width: 760px)').matches;
const reduceMotion = false; // البطايق بتلف لوحدها على كل الأجهزة
const yearEl = document.getElementById('footerYear');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// ---------- ساعة الموبايل + إشعارات متحركة ----------
const phoneTime = document.getElementById('phoneTime');
// ساعة الموبايل بنظام 12 ساعة (زي 9:41 م)
function tickClock() {
const d = new Date();
const h = d.getHours() % 12 || 12;
if (phoneTime) phoneTime.innerHTML = h + ':' + String(d.getMinutes()).padStart(2, '0') + '<small class="ampm">' + (d.getHours() < 12 ? 'ص' : 'م') + '</small>';
}
tickClock(); setInterval(tickClock, 20000);
const NOTIFS = [
{ app: 'INSTAGRAM', text: 'بدأ أحدهم بمتابعتك 🎉', ico: 'fab fa-instagram', bg: 'linear-gradient(135deg,#F58529,#DD2A7B,#8134AF)' },
{ app: 'TIKTOK', text: '+12.5K مشاهدة على الفيديو 🔥', ico: 'fab fa-tiktok', bg: '#111' },
{ app: 'YOUTUBE', text: '+1,000 مشترك جديد 🚀', ico: 'fab fa-youtube', bg: '#FF0000' },
{ app: 'FACEBOOK', text: 'أعجب 2,340 شخص بمنشورك 👍', ico: 'fab fa-facebook-f', bg: '#1877F2' },
{ app: 'TELEGRAM', text: '+500 عضو انضموا لقناتك ✈️', ico: 'fab fa-telegram', bg: '#2AABEE' },
{ app: 'SMCOLE', text: 'تم تنفيذ طلبك بنجاح ✅', ico: 'fas fa-bolt', bg: 'linear-gradient(135deg,#7C3AED,#EC4899)' }
];
const notifBox = document.getElementById('phoneNotifs');
let notifIdx = 0;
function pushNotif() {
if (!notifBox) return;
const n = NOTIFS[notifIdx++ % NOTIFS.length];
const el = document.createElement('div');
el.className = 'p-notif';
el.innerHTML = '<div class="pn-ico" style="background:' + n.bg + '"><i class="' + n.ico + '"></i></div><div class="pn-body"><div class="pn-app">' + n.app + '</div><div class="pn-text">' + n.text + '</div></div><div class="pn-time">الآن</div>';
notifBox.prepend(el);
while (notifBox.children.length > 4) notifBox.lastChild.remove();
}
pushNotif(); pushNotif();
setInterval(pushNotif, 2600);

// ميل الموبايل مع الماوس
const phone = document.getElementById('heroPhone');
if (phone && !isMobile) {
document.querySelector('.hero')?.addEventListener('mousemove', (e) => {
const r = phone.getBoundingClientRect();
const dx = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
const dy = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
phone.style.transform = 'rotateY(' + (-14 + dx * 30) + 'deg) rotateX(' + (6 - dy * 20) + 'deg)';
});
}

// ---------- شريط اللوجوهات (تكرار للحركة اللانهائية) ----------
const track = document.querySelector('.logos-track');
if (track) {
// 🔁 حركة متصلة من غير نهاية ولا فراغ: بنكرر اللوجوهات لحد ما نص الشريط يبقى أعرض من الشاشة، والمسافة الأخيرة زي اللي بين اللوجوهات بالظبط فاللفة مبتبانش
const oneSet = track.innerHTML; let setsInHalf = 0;
const fillStrip = (k) => { if (k > setsInHalf) { setsInHalf = k; track.innerHTML = oneSet.repeat(k * 2); } };
track.style.paddingInlineEnd = getComputedStyle(track).columnGap;
fillStrip(Math.max(1, Math.ceil(window.innerWidth / 1100)));
// سرعة هادية على كل الأجهزة: الشريط بيعدي عرض الشاشة في ~16 ثانية (الموبايل أهدى: ~24 ثانية)
const setMarqueeSpeed = () => {
if (!track.offsetWidth) return;
fillStrip(Math.min(12, Math.ceil(track.parentElement.clientWidth / (track.offsetWidth / 2 / setsInHalf))));
const half = track.offsetWidth / 2;
const small = window.innerWidth < 700;
const pxPerSec = small ? Math.max(14, window.innerWidth / 24) : Math.max(40, window.innerWidth / 16);
track.style.animationDuration = (half / pxPerSec).toFixed(1) + 's';
};
setMarqueeSpeed();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(setMarqueeSpeed);
window.addEventListener('resize', () => { clearTimeout(window.__mqT); window.__mqT = setTimeout(setMarqueeSpeed, 200); });
}

// ---------- ميل 3D للبطاقات (tilt) ----------
function bindTilt(el) {
el.addEventListener('pointermove', (e) => {
if (e.pointerType === 'touch') return;
const r = el.getBoundingClientRect();
const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
el.style.transform = 'perspective(900px) rotateY(' + ((px - 0.5) * 16) + 'deg) rotateX(' + ((0.5 - py) * 16) + 'deg) translateZ(10px)';
el.style.setProperty('--mx', (px * 100) + '%');
el.style.setProperty('--my', (py * 100) + '%');
});
el.addEventListener('pointerleave', () => { el.style.transform = ''; });
}
document.querySelectorAll('.tilt').forEach(bindTilt);

// ---------- Three.js ----------
const PLATFORMS = [
{ id: 'facebook', name: 'فيسبوك', glyph: '', color: '#1877F2', c2: '#0B3D91', items: 'متابعين • لايكات • مشاهدات' },
{ id: 'instagram', name: 'إنستجرام', glyph: '', color: '#E1306C', c2: '#833AB4', items: 'متابعين • لايكات • ريلز' },
{ id: 'tiktok', name: 'تيك توك', glyph: '', color: '#FE2C55', c2: '#25F4EE', items: 'متابعين • مشاهدات • لايكات' },
{ id: 'youtube', name: 'يوتيوب', glyph: '', color: '#FF0000', c2: '#7A0000', items: 'مشتركين • مشاهدات • ساعات' },
{ id: 'telegram', name: 'تليجرام', glyph: '', color: '#2AABEE', c2: '#0F5E86', items: 'أعضاء قنوات • مشاهدات' },
{ id: 'twitter', name: 'إكس (تويتر)', glyph: '', color: '#9CA3AF', c2: '#111827', items: 'متابعين • لايكات • ريتويت' },
{ id: 'snapchat', name: 'سناب شات', glyph: '', color: '#FFFC00', c2: '#A39E00', items: 'متابعين • مشاهدات' },
{ id: 'whatsapp', name: 'واتساب', glyph: '', color: '#25D366', c2: '#0B6B33', items: 'أعضاء قنوات • تفاعلات' },
{ id: 'twitch', name: 'تويتش', glyph: '', color: '#9146FF', c2: '#3B1A80', items: 'متابعين • مشاهدات بث' }
];
const CARDS3D = (window.__LP && window.__LP.cards) || PLATFORMS; // بطايق الصفحة المتخصصة — أو كل المنصات في الرئيسية
const cardsFallback = document.getElementById('cardsFallback');
function showCardsFallback() {
if (!cardsFallback) return;
cardsFallback.classList.add('show');
cardsFallback.innerHTML = CARDS3D.map(p => '<div class="feature-card tilt" style="flex:0 0 200px;cursor:pointer" data-pf="' + p.id + '"><div class="f-ico" style="background:' + p.color + '"><i class="fab ' + ({ facebook: 'fa-facebook-f', instagram: 'fa-instagram', tiktok: 'fa-tiktok', youtube: 'fa-youtube', telegram: 'fa-telegram', twitter: 'fa-x-twitter', snapchat: 'fa-snapchat', whatsapp: 'fa-whatsapp', twitch: 'fa-twitch' })[p.id] + '"></i></div><h3>' + p.name + '</h3><p>' + p.items + '</p></div>').join('');
cardsFallback.querySelectorAll('[data-pf]').forEach(el => { bindTilt(el); el.addEventListener('click', () => window.goToPlatform && window.goToPlatform(el.dataset.pf)); });
const c = document.getElementById('cardsCanvas'); if (c) c.style.display = 'none';
const h = document.querySelector('.carousel3d-hint'); if (h) h.style.display = 'none';
}
function webglOK() {
try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; }
}
if (!window.THREE || !webglOK()) {
showCardsFallback();
const tl = document.getElementById('timeline3d');
if (tl) tl.classList.add('no3d');
document.querySelectorAll('.tl-step').forEach(s => s.classList.add('active'));
return;
}
const THREE = window.THREE;
// الموبايل/اللمس: دقة أقل + فريمات محدودة = سلاسة وبطارية أحسن
const lowPower = isMobile || window.matchMedia('(hover: none)').matches;
const DPR = Math.min(window.devicePixelRatio || 1, lowPower ? 1 : 2);
const scenes = [];

// hq = جودة عالية حتى على الموبايل (بطايق المنصات + خطوات التسجيل) — الخلفيات بس اللي بدقة أقل
const DPR_HQ = Math.min(window.devicePixelRatio || 1, 2);
function makeRenderer(canvas, hq) {
const r = new THREE.WebGLRenderer({ canvas, antialias: hq ? true : !isMobile, alpha: true, powerPreference: 'high-performance' });
r.setPixelRatio(hq ? DPR_HQ : DPR);
r.setClearColor(0x000000, 0);
// لو كارت الشاشة فصل الرسم (الصفحة مفتوحة فترة طويلة/سليب) الكانفاس بيتحول أبيض — نخفيه لحد ما يرجع
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); canvas.style.visibility = 'hidden'; }, false);
canvas.addEventListener('webglcontextrestored', () => { canvas.style.visibility = ''; }, false);
return r;
}
// صور حادة من غير تشويش لما البطاقة تصغر أو تلف (mipmaps + anisotropy)
function crispTex(tex, renderer) {
tex.generateMipmaps = true;
tex.minFilter = THREE.LinearMipmapLinearFilter;
tex.magFilter = THREE.LinearFilter;
try { tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); } catch (e) { tex.anisotropy = 4; }
tex.needsUpdate = true;
return tex;
}
// لوجو منصة عالي الجودة (مربع بزوايا دائرية بألوان المنصة + الأيقونة)
function platformLogoCanvas(p, size) {
const S = size || 512;
const c = document.createElement('canvas'); c.width = c.height = S;
const g = c.getContext('2d');
const k = S / 256;
const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
let grd;
if (p.id === 'instagram') { grd = g.createLinearGradient(0, S, S, 0); grd.addColorStop(0, '#FEDA75'); grd.addColorStop(0.3, '#FA7E1E'); grd.addColorStop(0.6, '#D62976'); grd.addColorStop(1, '#4F5BD5'); }
else if (p.id === 'tiktok' || p.id === 'twitter') { grd = g.createLinearGradient(0, 0, S, S); grd.addColorStop(0, '#1F1F1F'); grd.addColorStop(1, '#000000'); }
else { grd = g.createLinearGradient(0, 0, S, S); grd.addColorStop(0, p.color); grd.addColorStop(1, p.c2); }
rr(8 * k, 8 * k, 240 * k, 240 * k, 58 * k); g.fillStyle = grd; g.fill();
// لمعة زجاجية فوق
g.save(); rr(8 * k, 8 * k, 240 * k, 240 * k, 58 * k); g.clip();
const gl = g.createLinearGradient(0, 0, 0, S * 0.6); gl.addColorStop(0, 'rgba(255,255,255,0.32)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
g.fillStyle = gl; g.fillRect(0, 0, S, S * 0.55);
g.restore();
g.lineWidth = 5 * k; g.strokeStyle = 'rgba(255,255,255,0.28)'; rr(10 * k, 10 * k, 236 * k, 236 * k, 56 * k); g.stroke();
g.textAlign = 'center'; g.textBaseline = 'middle';
g.font = '900 ' + Math.round(128 * k) + 'px "Font Awesome 6 Brands"';
const cx = S / 2, cy = S / 2 + 4 * k;
if (p.id === 'tiktok') { g.fillStyle = '#25F4EE'; g.fillText(p.glyph, cx - 5 * k, cy - 4 * k); g.fillStyle = '#FE2C55'; g.fillText(p.glyph, cx + 5 * k, cy + 4 * k); }
g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 14 * k; g.shadowOffsetY = 4 * k;
g.fillStyle = p.id === 'snapchat' ? '#111' : '#fff';
g.fillText(p.glyph, cx, cy);
return c;
}
function fitRenderer(s) {
const w = s.canvas.clientWidth, h = s.canvas.clientHeight;
if (!w || !h) return false;
if (w !== s.w || h !== s.h) {
s.w = w; s.h = h;
s.renderer.setSize(w, h, false);
s.camera.aspect = w / h;
s.camera.updateProjectionMatrix();
if (s.onResize) s.onResize(w, h);
}
return true;
}
function watch(s) {
s.visible = false;
const io = new IntersectionObserver((entries) => { entries.forEach(en => { s.visible = en.isIntersecting; }); }, { rootMargin: '100px' });
io.observe(s.observeEl || s.canvas);
scenes.push(s);
}
function glowTexture(color) {
const c = document.createElement('canvas'); c.width = c.height = 128;
const g = c.getContext('2d');
const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
grd.addColorStop(0, 'rgba(255,255,255,1)');
grd.addColorStop(0.25, color);
grd.addColorStop(1, 'rgba(0,0,0,0)');
g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
return new THREE.CanvasTexture(c);
}
const mouse = { x: 0, y: 0 };
window.addEventListener('pointermove', (e) => { mouse.x = (e.clientX / window.innerWidth) * 2 - 1; mouse.y = (e.clientY / window.innerHeight) * 2 - 1; }, { passive: true });

// ===== 1) HERO: مجرة جسيمات + حلقات مدارية =====
(function initHero() {
const canvas = document.getElementById('heroCanvas');
if (!canvas) return;
const renderer = makeRenderer(canvas);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
camera.position.set(0, 2.2, 13);
const COUNT = lowPower ? 2200 : 9000;
const pos = new Float32Array(COUNT * 3), col = new Float32Array(COUNT * 3);
const cA = new THREE.Color('#7C3AED'), cB = new THREE.Color('#EC4899'), cC = new THREE.Color('#22D3EE');
for (let i = 0; i < COUNT; i++) {
const r = Math.pow(Math.random(), 0.7) * 11;
const branch = (i % 4) / 4 * Math.PI * 2;
const spin = r * 0.55;
const rx = (Math.random() - 0.5) * 0.9 * r * 0.35, ry = (Math.random() - 0.5) * 0.6, rz = (Math.random() - 0.5) * 0.9 * r * 0.35;
pos[i * 3] = Math.cos(branch + spin) * r + rx;
pos[i * 3 + 1] = ry * (1.2 - r / 11);
pos[i * 3 + 2] = Math.sin(branch + spin) * r + rz;
const c = cA.clone().lerp(r < 5 ? cB : cC, Math.min(1, Math.abs(r - 5) / 6));
col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
}
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
const mat = new THREE.PointsMaterial({ size: 0.06, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, map: glowTexture('rgba(200,150,255,0.8)') });
const galaxy = new THREE.Points(geo, mat);
galaxy.position.set(isMobile ? 0 : -6.5, isMobile ? -3 : -1.5, isMobile ? -4 : 0);
galaxy.rotation.x = 0.35;
scene.add(galaxy);
// قلب متوهج
const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(168,85,247,0.9)'), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
core.scale.set(5, 5, 1); core.position.copy(galaxy.position);
scene.add(core);
// حلقات مدارية + كرات بألوان المنصات
const orbitGroup = new THREE.Group();
orbitGroup.position.copy(galaxy.position);
scene.add(orbitGroup);
const orbs = [];
['#1877F2', '#E1306C', '#FF0000', '#25F4EE', '#2AABEE', '#25D366'].forEach((c, i) => {
const ringR = 3.2 + i * 0.9;
const ring = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.008, 6, 160), new THREE.MeshBasicMaterial({ color: 0xA855F7, transparent: true, opacity: 0.18 }));
ring.rotation.x = Math.PI / 2 + (i - 2.5) * 0.08;
orbitGroup.add(ring);
const orb = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(c), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
orb.scale.set(0.9, 0.9, 1);
orb.userData = { r: ringR, speed: 0.25 + Math.random() * 0.25, phase: Math.random() * Math.PI * 2, tilt: ring.rotation.x };
orbitGroup.add(orb);
orbs.push(orb);
});
// نجوم خلفية
const sGeo = new THREE.BufferGeometry();
const sPos = new Float32Array(1200 * 3);
for (let i = 0; i < sPos.length; i++) sPos[i] = (Math.random() - 0.5) * 80;
sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
scene.add(new THREE.Points(sGeo, new THREE.PointsMaterial({ size: 0.16, color: 0xC4B5FD, transparent: true, opacity: 0.85, map: glowTexture('rgba(200,150,255,0.8)'), depthWrite: false, blending: THREE.AdditiveBlending }))); // نجوم مدورة ناعمة (زي نجوم المجرة) بدل المربعات
watch({
canvas, renderer, scene, camera, observeEl: canvas.parentElement,
update(t) {
galaxy.rotation.y = t * 0.06;
orbs.forEach(o => {
const a = t * o.userData.speed + o.userData.phase;
// الكرة ماشية على الحلقة بتاعتها بالظبط (نفس ميل الحلقة)
o.position.set(Math.cos(a) * o.userData.r, Math.sin(a) * o.userData.r * Math.cos(o.userData.tilt), Math.sin(a) * o.userData.r * Math.sin(o.userData.tilt));
});
// الحلقات ثابتة في نفس توزيعها الأول (مبتلفش كمجموعة) — عشان ما تتلخبطش ولا تتكوم على بعض مع الوقت أو بعد الـ scroll
const sy = Math.min(window.scrollY, 900) / 900;
camera.position.x += ((mouse.x * 1.6) - camera.position.x) * 0.04;
camera.position.y += ((2.2 - mouse.y * 1.0 + sy * 2) - camera.position.y) * 0.04;
camera.lookAt(isMobile ? 0 : 1, -0.5 - sy, 0);
}
});
})();

// ===== 2) بطاقات الخدمات 3D (دوّارة وتفاعلية) =====
(function initCards() {
const canvas = document.getElementById('cardsCanvas');
if (!canvas) return;
const renderer = makeRenderer(canvas, true);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x07040F, 9, 20);
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
const N = CARDS3D.length;
const R = isMobile ? 4.6 : 5.4;
const CW = 2.3, CH = 3.1;
const ring = new THREE.Group();
scene.add(ring);
const cards = [];
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function drawCard(p, back) {
const W = 460, H = 620;
// بنرسم بدقة أعلى (×1.6) عشان الكلام والأيقونات يبقوا حادين على شاشات الموبايل
const Q = 1.6;
const c = document.createElement('canvas'); c.width = Math.round(W * Q); c.height = Math.round(H * Q);
const g = c.getContext('2d');
g.scale(Q, Q);
roundRect(g, 6, 6, W - 12, H - 12, 46);
const bg = g.createLinearGradient(0, 0, W, H);
bg.addColorStop(0, back ? '#1A1233' : '#22144A'); bg.addColorStop(1, '#0B0619');
g.fillStyle = bg; g.fill();
g.save(); g.clip();
const glow = g.createRadialGradient(W * 0.5, H * 0.2, 10, W * 0.5, H * 0.2, W * 0.75);
glow.addColorStop(0, p.color + (back ? '33' : '88')); glow.addColorStop(1, 'rgba(0,0,0,0)');
g.fillStyle = glow; g.fillRect(0, 0, W, H);
g.restore();
g.lineWidth = 4;
const st = g.createLinearGradient(0, 0, W, H); st.addColorStop(0, p.color); st.addColorStop(0.5, '#A855F7'); st.addColorStop(1, '#EC4899');
g.strokeStyle = st; roundRect(g, 6, 6, W - 12, H - 12, 46); g.stroke();
g.textAlign = 'center'; g.textBaseline = 'middle';
if (back) {
g.fillStyle = 'rgba(255,255,255,0.25)'; g.font = '900 120px "Font Awesome 6 Brands"'; g.fillText(p.glyph, W / 2, H / 2);
return crispTex(new THREE.CanvasTexture(c), renderer);
}
// أيقونة
const ig = g.createLinearGradient(W / 2 - 90, 90, W / 2 + 90, 270); ig.addColorStop(0, p.color); ig.addColorStop(1, p.c2);
g.fillStyle = ig; roundRect(g, W / 2 - 90, 80, 180, 180, 48); g.fill();
g.fillStyle = (p.id === 'snapchat') ? '#111' : '#fff';
g.font = '900 100px "Font Awesome 6 Brands"'; g.fillText(p.glyph, W / 2, 172);
g.direction = 'rtl';
g.fillStyle = '#fff'; g.font = '900 ' + (p.fs || 54) + 'px Cairo, sans-serif'; g.fillText(p.name, W / 2, 330);
g.fillStyle = '#C4B5FD'; g.font = '700 27px Cairo, sans-serif'; g.fillText(p.items, W / 2, 390);
g.fillStyle = 'rgba(255,255,255,0.55)'; g.font = '600 24px Cairo, sans-serif'; g.fillText('ضمان • تنفيذ سريع • أرخص سعر', W / 2, 440);
const bt = g.createLinearGradient(80, 0, W - 80, 0); bt.addColorStop(0, '#7C3AED'); bt.addColorStop(1, '#EC4899');
g.fillStyle = bt; roundRect(g, 80, 495, W - 160, 76, 38); g.fill();
g.fillStyle = '#fff'; g.font = '800 32px Cairo, sans-serif'; g.fillText('اطلب الآن', W / 2, 535);
return crispTex(new THREE.CanvasTexture(c), renderer);
}
const planeGeo = new THREE.PlaneGeometry(CW, CH);
CARDS3D.forEach((p, i) => {
const a = (i / N) * Math.PI * 2;
const holder = new THREE.Group();
holder.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
holder.rotation.y = a;
const front = new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ map: drawCard(p, false), transparent: true }));
const back = new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ map: drawCard(p, true), transparent: true }));
back.rotation.y = Math.PI;
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(p.color), blending: THREE.AdditiveBlending, transparent: true, opacity: 0.0, depthWrite: false }));
halo.scale.set(4.2, 5, 1); halo.position.z = -0.05;
holder.add(halo, front, back);
front.userData.pf = p; front.userData.holder = holder; front.userData.halo = halo;
ring.add(holder);
cards.push({ p, holder, front, back, halo, a });
});
// إعادة رسم الأيقونات بعد تحميل الخطوط
const redraw = () => cards.forEach(c => { c.front.material.map.dispose(); c.front.material.map = drawCard(c.p, false); c.back.material.map.dispose(); c.back.material.map = drawCard(c.p, true); c.front.material.needsUpdate = c.back.material.needsUpdate = true; });
if (document.fonts) {
Promise.all([document.fonts.load('900 100px "Font Awesome 6 Brands"'), document.fonts.load('900 54px Cairo'), document.fonts.load('700 27px Cairo')]).then(redraw).catch(() => {});
document.fonts.ready.then(redraw);
}
// أرضية متوهجة + جسيمات
const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 2.5, 64), new THREE.MeshBasicMaterial({ map: glowTexture('rgba(124,58,237,0.55)'), transparent: true, opacity: 0.8, depthWrite: false }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -CH / 2 - 0.25;
scene.add(floor);
const pGeo = new THREE.BufferGeometry(); const pp = new Float32Array(500 * 3);
for (let i = 0; i < 500; i++) { const a = Math.random() * Math.PI * 2, r = R * (0.4 + Math.random() * 1.2); pp[i * 3] = Math.cos(a) * r; pp[i * 3 + 1] = (Math.random() - 0.3) * 5; pp[i * 3 + 2] = Math.sin(a) * r; }
pGeo.setAttribute('position', new THREE.BufferAttribute(pp, 3));
const sparks = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.07, color: 0xD8B4FE, transparent: true, opacity: 0.7, map: glowTexture('rgba(216,180,254,0.9)'), blending: THREE.AdditiveBlending, depthWrite: false }));
scene.add(sparks);

// تفاعل: سحب + تمرير + ضغط
let rot = 0, targetRot = 0, vel = 0, dragging = false, lastX = 0, downX = 0, downY = 0, lastInteract = 0, hovered = null;
const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
function pick(e) {
const r = canvas.getBoundingClientRect();
ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1; ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
ray.setFromCamera(ndc, camera);
const hit = ray.intersectObjects(cards.map(c => c.front), false)[0];
return hit ? hit.object : null;
}
canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = downX = e.clientX; downY = e.clientY; vel = 0; lastInteract = performance.now(); try { canvas.setPointerCapture(e.pointerId); } catch (er) {} });
canvas.addEventListener('pointermove', (e) => {
if (dragging) { const dx = e.clientX - lastX; lastX = e.clientX; vel = dx * 0.006; targetRot += vel; lastInteract = performance.now(); }
else if (e.pointerType !== 'touch') { hovered = pick(e); canvas.style.cursor = hovered ? 'pointer' : 'grab'; }
});
const end = (e) => {
if (!dragging) return;
dragging = false;
const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
if (moved < 6) {
const obj = pick(e);
if (obj && window.goToPlatform) {
// لف البطاقة للأمام ثم افتح خدماتها
const idx = cards.findIndex(c => c.front === obj);
targetRot = -cards[idx].a + Math.round((targetRot + cards[idx].a) / (Math.PI * 2)) * Math.PI * 2;
setTimeout(() => window.goToPlatform(obj.userData.pf.id), 450);
}
} else {
targetRot += vel * 12;
const step = Math.PI * 2 / N;
targetRot = Math.round(targetRot / step) * step;
}
};
canvas.addEventListener('pointerup', end);
canvas.addEventListener('pointercancel', () => { dragging = false; });
canvas.addEventListener('pointerleave', () => { hovered = null; });

watch({
canvas, renderer, scene, camera,
onResize(w) { camera.position.set(0, 1.2, R + (w < 600 ? 7.4 : 6.2)); camera.lookAt(0, -0.2, R - 2); },
update(t, dt) {
if (!dragging && performance.now() - lastInteract > 3500 && !reduceMotion) targetRot -= dt * 0.18;
rot += (targetRot - rot) * Math.min(1, dt * 6);
ring.rotation.y = rot;
ring.rotation.x += ((mouse.y * 0.06) - ring.rotation.x) * 0.05;
sparks.rotation.y = -t * 0.05;
cards.forEach((c, i) => {
const worldA = c.a + rot;
const facing = Math.cos(worldA); // 1 = في المقدمة
const isHover = hovered === c.front;
const s = 1 + Math.max(0, facing) * 0.12 + (isHover ? 0.08 : 0);
c.holder.scale.setScalar(c.holder.scale.x + (s - c.holder.scale.x) * 0.15);
c.holder.position.y = Math.sin(t * 1.4 + i) * 0.12 + (isHover ? 0.25 : 0);
c.halo.material.opacity += ((facing > 0.9 || isHover ? 0.55 : 0) - c.halo.material.opacity) * 0.1;
});
}
});
})();

// ===== 3) التايم لاين 3D (يتحرك مع السكرول) =====
(function initTimeline() {
const section = document.getElementById('timeline3d');
const canvas = document.getElementById('timelineCanvas');
if (!section || !canvas) return;
const renderer = makeRenderer(canvas, true);
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x07040F, 0.03);
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
const curve = new THREE.CatmullRomCurve3([
new THREE.Vector3(-9, -1, 4), new THREE.Vector3(-5, 1.5, 0), new THREE.Vector3(-1, -1.2, -4),
new THREE.Vector3(3, 1.8, -8), new THREE.Vector3(7, -0.8, -12), new THREE.Vector3(11, 1.2, -16), new THREE.Vector3(15, 0, -20)
]);
// أنبوب متوهج
scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 300, 0.07, 10, false), new THREE.MeshBasicMaterial({ color: 0xC084FC })));
scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 300, 0.32, 16, false), new THREE.MeshBasicMaterial({ color: 0x7C3AED, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending })));
// العقد (الخطوات) = لوجوهات المنصات 3D (بلاطة لوجو بسُمك + منصات صغيرة بتلف حواليها)
const NODE_T = [0.14, 0.38, 0.62, 0.86];
const PF = {}; PLATFORMS.forEach(p => PF[p.id] = p);
const NODE_PF = ['facebook', 'instagram', 'tiktok', 'youtube'];
const SAT_PF = [['telegram', 'whatsapp'], ['twitter', 'snapchat'], ['twitch', 'telegram'], ['whatsapp', 'twitter']];
const logoTiles = [];
function roundedShape(s, r) {
const h = s / 2, sh = new THREE.Shape();
sh.moveTo(-h + r, -h); sh.lineTo(h - r, -h); sh.quadraticCurveTo(h, -h, h, -h + r); sh.lineTo(h, h - r); sh.quadraticCurveTo(h, h, h - r, h);
sh.lineTo(-h + r, h); sh.quadraticCurveTo(-h, h, -h, h - r); sh.lineTo(-h, -h + r); sh.quadraticCurveTo(-h, -h, -h + r, -h);
return sh;
}
function logoTile(p, size) {
const grp = new THREE.Group();
const depth = size * 0.16;
const body = new THREE.Mesh(
new THREE.ExtrudeGeometry(roundedShape(size * 0.97, size * 0.22), { depth, bevelEnabled: true, bevelThickness: size * 0.03, bevelSize: size * 0.03, bevelSegments: 3, curveSegments: 10 }),
new THREE.MeshBasicMaterial({ color: new THREE.Color(p.id === 'tiktok' || p.id === 'twitter' ? '#1a1a1a' : p.c2) })
);
body.position.z = -depth / 2;
const tex = crispTex(new THREE.CanvasTexture(platformLogoCanvas(p, 512)), renderer);
const faceMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
const plane = new THREE.PlaneGeometry(size * 1.02, size * 1.02);
const front = new THREE.Mesh(plane, faceMat); front.position.z = depth / 2 + size * 0.032;
const back = new THREE.Mesh(plane, faceMat); back.position.z = -depth / 2 - size * 0.032; back.rotation.y = Math.PI;
grp.add(body, front, back);
logoTiles.push({ p, faceMat });
return grp;
}
const nodes = NODE_T.map((tt, i) => {
const g = new THREE.Group();
g.position.copy(curve.getPointAt(tt));
const p = PF[NODE_PF[i]];
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(p.color), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.6 }));
halo.scale.set(3.4, 3.4, 1);
const tile = logoTile(p, 1.25);
// منصات صغيرة بتلف حوالين اللوجو الكبير
const sats = new THREE.Group();
SAT_PF[i].forEach((id, k) => {
const st = logoTile(PF[id], 0.5);
st.userData.a = k * Math.PI;
sats.add(st);
});
// رقم الخطوة
const lc = document.createElement('canvas'); lc.width = lc.height = 256;
const lg = lc.getContext('2d'); lg.fillStyle = '#fff'; lg.font = '900 144px Cairo, sans-serif'; lg.textAlign = 'center'; lg.textBaseline = 'middle'; lg.fillText('0' + (i + 1), 128, 136);
const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: crispTex(new THREE.CanvasTexture(lc), renderer), transparent: true, depthWrite: false }));
label.scale.set(1.1, 1.1, 1); label.position.y = 1.95;
g.add(halo, tile, sats, label);
scene.add(g);
return { g, tile, sats, halo, label, act: 0 };
});
// إعادة رسم اللوجوهات بعد ما خط الأيقونات يتحمّل
if (document.fonts) {
const redrawLogos = () => logoTiles.forEach(o => { const old = o.faceMat.map; o.faceMat.map = crispTex(new THREE.CanvasTexture(platformLogoCanvas(o.p, 512)), renderer); o.faceMat.needsUpdate = true; if (old) old.dispose(); });
document.fonts.load('900 128px "Font Awesome 6 Brands"').then(redrawLogos).catch(() => {});
}
// جسيمات تجري على المسار
const FLOW = isMobile ? 120 : 260;
const fGeo = new THREE.BufferGeometry(); const fPos = new Float32Array(FLOW * 3);
const fOff = Array.from({ length: FLOW }, () => ({ u: Math.random(), s: 0.02 + Math.random() * 0.05, j: new THREE.Vector3((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5) }));
fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
scene.add(new THREE.Points(fGeo, new THREE.PointsMaterial({ size: 0.16, color: 0xF0ABFC, map: glowTexture('rgba(240,171,252,0.9)'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
// نجوم + شبكة أرضية
const sGeo = new THREE.BufferGeometry(); const sp = new Float32Array(1500 * 3);
for (let i = 0; i < 1500; i++) { sp[i * 3] = (Math.random() - 0.5) * 70; sp[i * 3 + 1] = (Math.random() - 0.3) * 30; sp[i * 3 + 2] = 10 - Math.random() * 50; }
sGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
scene.add(new THREE.Points(sGeo, new THREE.PointsMaterial({ size: 0.22, color: 0xC4B5FD, transparent: true, opacity: 0.85, map: glowTexture('rgba(200,150,255,0.8)'), depthWrite: false, blending: THREE.AdditiveBlending }))); // نجوم مدورة ناعمة بدل المربعات
const grid = new THREE.GridHelper(80, 60, 0x7C3AED, 0x2A1B4D);
grid.position.y = -4; grid.material.transparent = true; grid.material.opacity = 0.35;
scene.add(grid);

const stepsEls = Array.from(document.querySelectorAll('.tl-step'));
const bar = document.getElementById('tlProgressBar');
let prog = 0, smooth = 0, lastStep = -1;
// الموبايل: التايم لاين بيمشي لوحده (من غير ما يقفل السكرول) — الكمبيوتر: بيتحرك مع السكرول
const autoPlay = lowPower;
if (autoPlay) section.classList.add('tl-auto');
let autoStart = null;
function readProgress() {
if (autoPlay) return;
const r = section.getBoundingClientRect();
const total = r.height - window.innerHeight;
prog = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
}
window.addEventListener('scroll', readProgress, { passive: true });
readProgress();
const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
watch({
canvas, renderer, scene, camera, observeEl: section,
update(t) {
if (autoPlay) {
// كل خطوة 3.2 ثانية، وبعد الخطوة الرابعة يرجع للأول
if (autoStart === null) autoStart = t;
const cyc = ((t - autoStart) / 3.2) % 4;
prog = Math.min(0.999, (Math.floor(cyc) + Math.min(1, (cyc % 1) * 1.6) * 0.98) / 4 + 0.001);
if (Math.floor(cyc) === 0 && smooth > 0.8) smooth = 0; // رجوع سريع للبداية
}
smooth += (prog - smooth) * 0.08;
const u = 0.02 + smooth * 0.8;
curve.getPointAt(Math.min(u, 1), tmpA);
curve.getPointAt(Math.min(u + 0.12, 1), tmpB);
// الموبايل: الكاميرا أبعد شوية وفي النص عشان اللوجو الكبير يبان كامل
const back = isMobile ? 15.5 : 10;
camera.position.set(tmpA.x - (isMobile ? 0.4 : 2.5) + mouse.x * 0.8, tmpA.y + (isMobile ? 3 : 3.4) - mouse.y * 0.5, tmpA.z + back);
camera.lookAt(tmpB.x, tmpB.y, tmpB.z);
let step = Math.min(3, Math.floor(smooth * 4.0001));
if (step !== lastStep) {
lastStep = step;
stepsEls.forEach((el, i) => { el.classList.toggle('active', i === step); el.classList.toggle('done', i < step); });
}
if (bar) bar.style.width = (smooth * 100).toFixed(1) + '%';
nodes.forEach((n, i) => {
const target = i === step ? 1 : (i < step ? 0.45 : 0.15);
n.act += (target - n.act) * 0.08;
const s = 0.8 + n.act * 0.6;
n.g.scale.setScalar(s);
// اللوجو الكبير بيلف حوالين نفسه بهدوء + بيطفو — والمنصات الصغيرة بتدور حواليه
n.tile.rotation.y = t * 0.9 + i * 1.3;
n.tile.rotation.x = Math.sin(t * 0.8 + i) * 0.18;
n.tile.position.y = Math.sin(t * 1.3 + i) * 0.12;
n.sats.children.forEach((st, k) => {
const a = st.userData.a + t * 0.85 + i;
st.position.set(Math.cos(a) * 1.55, Math.sin(a * 1.4) * 0.35, Math.sin(a) * 1.55);
st.rotation.y = -a + Math.PI / 2;
st.scale.setScalar(0.7 + n.act * 0.3);
});
n.halo.material.opacity = 0.15 + n.act * 0.75 + Math.sin(t * 3 + i) * 0.05;
n.label.material.opacity = 0.3 + n.act * 0.7;
});
for (let i = 0; i < FLOW; i++) {
const f = fOff[i];
f.u = (f.u + f.s * 0.016) % 1;
curve.getPointAt(f.u, tmpA);
fPos[i * 3] = tmpA.x + f.j.x; fPos[i * 3 + 1] = tmpA.y + f.j.y; fPos[i * 3 + 2] = tmpA.z + f.j.z;
}
fGeo.attributes.position.needsUpdate = true;
grid.position.z = (t * 0.6) % (80 / 60);
}
});
})();

// ===== 4) خلفية الصفحات الداخلية (جسيمات + أشكال هندسية عائمة) =====
(function initPageBg() {
const canvas = document.getElementById('pageBgCanvas');
const main = document.getElementById('mainContent');
if (!canvas || !main) return;
if (lowPower) return; // في الموبايل: خلفية ثابتة خفيفة بدل الـ 3D
const renderer = makeRenderer(canvas);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
camera.position.z = 14;
const C = isMobile ? 900 : 1800;
const pos = new Float32Array(C * 3), col = new Float32Array(C * 3);
const palette = [new THREE.Color('#7C3AED'), new THREE.Color('#A855F7'), new THREE.Color('#EC4899'), new THREE.Color('#22D3EE')];
for (let i = 0; i < C; i++) {
pos[i * 3] = (Math.random() - 0.5) * 50; pos[i * 3 + 1] = (Math.random() - 0.5) * 34; pos[i * 3 + 2] = (Math.random() - 0.5) * 30;
const c = palette[i % 4]; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
}
const g = new THREE.BufferGeometry();
g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
g.setAttribute('color', new THREE.BufferAttribute(col, 3));
const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.12, vertexColors: true, map: glowTexture('rgba(255,255,255,0.9)'), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
scene.add(pts);
// أيقونات السوشيال ميديا الطايرة (فيسبوك، إنستجرام، تيك توك، يوتيوب، تليجرام...)
const SOCIAL = [
{ g: '', bg: ['#1877F2', '#0B4FB3'] }, { g: '', bg: ['#F58529', '#DD2A7B', '#8134AF'] },
{ g: '', bg: ['#111111', '#2b2b2b'], tt: true }, { g: '', bg: ['#FF0000', '#B30000'] },
{ g: '', bg: ['#2AABEE', '#1A7FB8'] }, { g: '', bg: ['#1A1A1A', '#3a3a3a'] },
{ g: '', bg: ['#25D366', '#128C4A'] }, { g: '', bg: ['#FFFC00', '#E6D800'], dark: true },
{ g: '', bg: ['#9146FF', '#5B21B6'] }, { g: '', bg: ['#111111', '#333333'] }
];
function roundRectPath(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function socialTexture(s) {
const c = document.createElement('canvas'); c.width = c.height = 256;
const g = c.getContext('2d');
const grd = g.createLinearGradient(0, 0, 256, 256);
s.bg.forEach((col, i) => grd.addColorStop(i / Math.max(1, s.bg.length - 1), col));
roundRectPath(g, 16, 16, 224, 224, 60); g.fillStyle = grd; g.fill();
g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,0.22)'; g.stroke();
g.textAlign = 'center'; g.textBaseline = 'middle';
g.font = '900 120px "Font Awesome 6 Brands"';
if (s.tt) { g.fillStyle = '#25F4EE'; g.fillText(s.g, 124, 134); g.fillStyle = '#FE2C55'; g.fillText(s.g, 134, 142); }
g.fillStyle = s.dark ? '#111' : '#fff'; g.fillText(s.g, 128, 138);
const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
const shapes = [];
const iconGeo = new THREE.PlaneGeometry(1.9, 1.9);
const ICON_COUNT = 14;
for (let i = 0; i < ICON_COUNT; i++) {
const s = SOCIAL[i % SOCIAL.length];
const m = new THREE.Mesh(iconGeo, new THREE.MeshBasicMaterial({ map: socialTexture(s), transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }));
// موزعة على الجوانب عشان متغطيش على البطايق
const side = i % 2 === 0 ? -1 : 1;
m.position.set(side * (8 + Math.random() * 9), (Math.random() - 0.5) * 18, -3 - Math.random() * 12);
const sc = 0.7 + Math.random() * 0.7; m.scale.setScalar(sc);
m.userData = { s, rx: (Math.random() - 0.5) * 0.25, ry: 0.15 + Math.random() * 0.35, fy: Math.random() * Math.PI * 2, base: m.position.y };
scene.add(m); shapes.push(m);
}
// إعادة رسم الأيقونات بعد ما خط الأيقونات يتحمل
if (document.fonts) document.fonts.load('900 120px "Font Awesome 6 Brands"').then(() => shapes.forEach(m => { m.material.map.dispose(); m.material.map = socialTexture(m.userData.s); m.material.needsUpdate = true; })).catch(() => {});
const s = {
canvas, renderer, scene, camera,
isActive() { const on = main.style.display === 'none' && !document.body.classList.contains('auth-locked'); canvas.classList.toggle('on', on); return on; },
update(t, dt) {
pts.rotation.y = t * 0.015; pts.rotation.x = Math.sin(t * 0.1) * 0.05;
shapes.forEach(m => {
// دوران هادي حوالين نفسها + طفو لفوق وتحت
m.rotation.y = Math.sin(t * m.userData.ry + m.userData.fy) * 0.9;
m.rotation.x = Math.sin(t * 0.3 + m.userData.fy) * 0.25;
m.position.y = m.userData.base + Math.sin(t * 0.5 + m.userData.fy) * 0.8;
});
camera.position.x += (mouse.x * 1.2 - camera.position.x) * 0.03;
camera.position.y += (-mouse.y * 0.8 - camera.position.y) * 0.03;
camera.lookAt(0, 0, 0);
}
};
scenes.push(s);
})();

// ميل 3D لبطايق الخدمات وبطايق الدفع والطلبات (event delegation — تشتغل حتى مع البطايق اللي بتتبني بعدين)
const TILT_SEL = '.service-card, .payment-selector-card, .order-card, .oc3d, .pay-card3d, .profile-stat-mini';
let tiltEl = null;
document.addEventListener('pointermove', (e) => {
if (e.pointerType === 'touch') return;
const el = e.target.closest && e.target.closest(TILT_SEL);
if (tiltEl && tiltEl !== el) { tiltEl.style.transform = ''; tiltEl = null; }
if (!el) return;
// لا تميّل البطاقة أثناء الكتابة في خاناتها
if (document.activeElement && el.contains(document.activeElement) && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) { el.style.transform = ''; return; }
tiltEl = el;
const r = el.getBoundingClientRect();
const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
const k = el.classList.contains('service-card') ? 8 : 6;
el.style.transform = 'perspective(1000px) rotateY(' + ((px - 0.5) * k) + 'deg) rotateX(' + ((0.5 - py) * k) + 'deg) translateY(-4px)';
el.style.setProperty('--mx', (px * 100) + '%');
el.style.setProperty('--my', (py * 100) + '%');
}, { passive: true });

// ===== حلقة الرسم الموحدة (تتوقف تلقائياً لما القسم مش ظاهر) =====
const clock = new THREE.Clock();
const FRAME_MS = 0; // نفس سلاسة الكمبيوتر على الموبايل (60 فريم)
let lastFrame = 0;
function loop(now) {
requestAnimationFrame(loop);
if (FRAME_MS && now - lastFrame < FRAME_MS) return;
lastFrame = now || 0;
const dt = Math.min(clock.getDelta(), 0.05);
const t = clock.elapsedTime;
if (document.hidden) return;
for (const s of scenes) {
if (!(s.isActive ? s.isActive() : s.visible)) continue;
if (!fitRenderer(s)) continue;
s.update(t, dt);
s.renderer.render(s.scene, s.camera);
}
}
requestAnimationFrame(loop);
});
